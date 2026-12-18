// Kiosk flow: welcome -> school lunch? -> (main -> fruit -> treat) -> snack -> summary -> done.
// TT (Maddie's stuffed tiger) cheers her on along the way.
(function () {
  const app = document.getElementById('app');
  let menu = null;
  let pick = {};          // { buying, main, fruit, treat, snack } holding item objects
  let stack = [];         // screen history for the back button
  let current = null;
  let timers = [];        // per-screen timers, cleared on every screen change
  let screenGen = 0;      // bumps on every screen change, so stale callbacks know to stand down
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const rand = a => a[Math.floor(Math.random() * a.length)];

  // ---------- sound + speech ----------
  let audio = null;
  function tone(freqs, dur = 0.09, type = 'sine') {
    if (!menu || !menu.sounds) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      freqs.forEach((f, i) => {
        const t = audio.currentTime + i * dur;
        const osc = audio.createOscillator(), g = audio.createGain();
        osc.type = type; osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.6);
        osc.connect(g).connect(audio.destination);
        osc.start(t); osc.stop(t + dur * 1.8);
      });
    } catch (e) { /* audio is a bonus, never block the flow */ }
  }
  const sfx = {
    tap: () => tone([660, 990], 0.07),
    yes: () => tone([523, 659, 784], 0.08, 'triangle'),
    no: () => tone([392, 330], 0.1, 'triangle'),
    back: () => tone([500, 380], 0.06),
    gulp: () => tone([300, 220, 520], 0.06, 'square'),
    roar: () => tone([180, 160, 140, 120], 0.07, 'sawtooth'),
    win: () => tone([523, 659, 784, 1047, 784, 1047], 0.1, 'triangle'),
  };

  // ---------- TT's voice ----------
  // TT does all the talking, in his ElevenLabs voice (regular or wiseguy). Each phrase is one clip
  // from /api/tts; clips play one after another through Web Audio, which iPads allow once she taps.
  // If a clip can't be fetched, that phrase falls back to the device voice so she is never stuck.
  const L = () => TTLINES.LINES[menu && menu.wiseguy ? 'wiseguy' : 'normal'];
  // A line can be a single string or a list to pick from at random (so TT doesn't repeat himself).
  const line = key => { const v = L()[key]; return TTLINES.fill(Array.isArray(v) ? rand(v) : v, { kid: menu.kidName, when: menu.forLabel }); };
  const ensureCtx = () => {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    return audio;
  };
  document.addEventListener('pointerdown', () => { try { ensureCtx(); } catch (e) {} }, { capture: true });

  const clips = new Map();
  function clip(text) {
    const mode = menu.wiseguy ? 'wiseguy' : 'normal';
    const key = mode + '|' + text;
    if (!clips.has(key)) {
      const p = fetch(`api/tts?mode=${mode}&v=${encodeURIComponent(menu.voice)}&text=${encodeURIComponent(text)}`)
        .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(b => ensureCtx().decodeAudioData(b));
      p.catch(() => clips.delete(key));   // let a failed clip be retried later
      clips.set(key, p);
    }
    return clips.get(key);
  }
  const prefetch = texts => { if (menu && menu.tts && menu.readAloud) texts.forEach(t => clip(t).catch(() => {})); };

  let deviceVoice = null;
  function pickVoice() {
    const vs = speechSynthesis.getVoices().filter(v => /^en(-|_)US/i.test(v.lang));
    deviceVoice = vs.find(v => /Samantha|Ava|Allison|Susan|Google US/i.test(v.name)) || vs[0] || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function deviceSay(text) {
    return new Promise(done => {
      if (!('speechSynthesis' in window)) return done();
      const u = new SpeechSynthesisUtterance(text.replace(/&/g, ' and '));
      if (deviceVoice) u.voice = deviceVoice;
      u.rate = 0.95; u.pitch = 1.1;
      u.onend = u.onerror = done;
      speechSynthesis.speak(u);
      setTimeout(done, 6000);
    });
  }

  let queue = [], playing = false, token = 0, source = null, idleWaiters = [];
  const isQuiet = () => !playing && !queue.length;
  function settleIdle() { if (isQuiet()) { idleWaiters.forEach(fn => fn()); idleWaiters = []; } }
  // Resolves once TT has finished everything queued (right away if he's quiet).
  const speechDone = () => isQuiet() ? Promise.resolve() : new Promise(done => idleWaiters.push(done));
  function stopSpeech() {
    token++; queue = [];
    try { source && source.stop(); } catch (e) {}
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }
  // Move to the next screen only after TT finishes his sentence, so he isn't cut off mid-word.
  // Waits at least minMs (for the tap animation) and at most maxMs (so a slow clip can't stall her).
  // Skipped if she has already left this screen (for example, tapped Back).
  function afterSpeech(fn, minMs = 1200, maxMs = 7000) {
    const screen = screenGen;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    Promise.race([Promise.all([wait(minMs), speechDone()]), wait(maxMs)])
      .then(() => { if (screen === screenGen) fn(); });
  }
  // say('text') or say(['phrase', 'phrase']). queue:true waits for what is already playing.
  function say(parts, { queue: wait = false } = {}) {
    if (!menu || !menu.readAloud) return;
    if (!wait) stopSpeech();
    queue.push(...[].concat(parts).filter(Boolean));
    pump();
  }
  async function pump() {
    if (playing) return;
    playing = true;
    const mine = token;
    while (queue.length && mine === token) {
      const text = queue.shift();
      try {
        if (!menu.tts) throw new Error('no tts');
        const buf = await Promise.race([clip(text), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 6000))]);
        if (mine !== token) break;
        await new Promise(done => {
          const ctx = ensureCtx();
          source = ctx.createBufferSource();
          source.buffer = buf; source.connect(ctx.destination);
          source.onended = () => { source = null; done(); }; source.start();
        });
      } catch (e) {
        if (mine === token) await deviceSay(text);
      }
    }
    playing = false;
    if (queue.length) pump(); else settleIdle();
  }

  // ---------- TT ----------
  const ttHTML = (cls, line) => `<div class="tt ${cls}">${line ? `<div class="bubble">${line}</div>` : '<div class="bubble" hidden></div>'}${TT}</div>`;
  const ttEl = () => app.querySelector('.tt');
  function ttDo(move) {
    const t = ttEl(); if (!t) return;
    t.classList.remove(move); void t.offsetWidth; t.classList.add(move);
    later(() => t.classList.remove(move), 1200);
  }
  function ttSay(line, { speak = false, ms = 2600 } = {}) {
    const t = ttEl(); if (!t) return;
    const b = t.querySelector('.bubble');
    b.textContent = line; b.hidden = false;
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(b._h); b._h = setTimeout(() => { b.hidden = true; }, ms);
    if (speak) say(line, { queue: true });
  }

  // The picked food shrinks and flies into TT, who gulps it down.
  function flyToTT(fromEl) {
    const t = ttEl();
    if (!t || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = fromEl.getBoundingClientRect();
    const mouth = t.querySelector('.tt-mouth ellipse');
    const b = (mouth || t).getBoundingClientRect();
    ttDo('munch');
    const f = document.createElement('div');
    f.className = 'flyer'; f.innerHTML = fromEl.innerHTML;
    Object.assign(f.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    document.body.appendChild(f);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    f.animate([
      { transform: 'translate(0,0) scale(1) rotate(0)' },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 120}px) scale(.6) rotate(-20deg)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(20deg)`, opacity: 0.6 },
    ], { duration: 650, easing: 'ease-in' }).onfinish = () => { f.remove(); sfx.gulp(); ttDo('jump'); };
  }

  // Little burst of colored dots wherever she taps.
  const SPARK = ['#ff4f9a', '#ffc93c', '#5aa9e6', '#2fb65a', '#8e5cc7', '#ff8c42'];
  document.addEventListener('pointerdown', e => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < 8; i++) {
      const s = document.createElement('div'), ang = (i / 8) * Math.PI * 2, d = 40 + Math.random() * 30;
      s.className = 'spark';
      s.style.cssText = `left:${e.clientX - 7}px;top:${e.clientY - 7}px;background:${SPARK[i % 6]};--dx:${Math.cos(ang) * d}px;--dy:${Math.sin(ang) * d}px`;
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 650);
    }
  });

  // ---------- helpers ----------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const card = (item, i) => `<button class="card" data-i="${i}" style="--i:${i}" aria-label="${esc(item.name)}">
      <div class="art">${artFor(item)}</div><div class="word">${esc(item.name)}</div></button>`;
  const cols = n => n >= 5 ? 'five' : n === 4 ? 'four' : n === 3 ? 'three' : '';

  // The steps on her current path, for the paw-print progress trail.
  // pick.route: 'main' (school lunch), 'togo' (an On the Go item), 'pack', or undefined (not decided yet).
  const togos = () => (menu.schoolLunch && menu.schoolLunch.onTheGo) || [];
  function steps() {
    const s = [];
    if (menu.schoolLunch) s.push('school');
    if (pick.route !== 'main') {
      if (togos().length) s.push('togo');
      if (pick.route !== 'togo') {
        if (menu.mains.length) s.push('main');
        if (menu.fruits.length) s.push('fruit');
        if (menu.treats.length) s.push('treat');
      }
    }
    if (menu.snacks.length) s.push('snack');
    s.push('summary');
    return s;
  }
  function paws() {
    const s = steps(), at = s.indexOf(current);
    if (at < 0) return '';
    return `<div class="paws" aria-hidden="true">${s.map((_, i) => `<span class="${i < at ? 'on' : i === at ? 'now' : ''}">${ICON.paw}</span>`).join('')}</div>`;
  }

  function frame({ title, speak, body, back = true, dir, corner = true, hear = true }) {
    timers.forEach(clearTimeout); timers = []; screenGen++;
    app.classList.toggle('with-tt', corner);
    app.innerHTML = `
      <header class="bar">
        <button class="round ${back ? '' : 'hide'}" id="back" aria-label="Go back">${ICON.back}</button>
        <div class="title"><h1>${title}</h1>${paws()}</div>
        <button class="round ${hear ? '' : 'hide'}" id="hear" aria-label="Say it again">${ICON.speaker}</button>
      </header>
      <section class="screen ${dir === 'back' ? 'back-in' : ''}">${body}</section>
      ${corner ? ttHTML('tt-corner') : ''}`;
    document.getElementById('back').onclick = goBack;
    document.getElementById('hear').onclick = () => { sfx.tap(); say(speak); ttDo('wave'); };
    const c = app.querySelector('.tt-corner');
    if (c) c.onclick = () => { sfx.roar(); ttDo('jump'); ttSay(rand(L().giggle), { speak: true }); };
    say(speak);
    // If she gets distracted, TT gently reminds her what to do.
    if (speak && back) later(() => { ttDo('wave'); const nudge = line(current === 'summary' ? 'sendNudge' : 'pickOne'); ttSay(nudge); say([nudge, ...[].concat(speak)]); }, 18000);
  }

  function go(name, dir) {
    if (dir !== 'back') stack.push(name);
    current = name;
    SCREENS[name](dir);
  }
  function goBack() {
    if (stack.length < 2) return;
    sfx.back();
    stack.pop();
    current = stack[stack.length - 1];
    SCREENS[current]('back');
  }

  // A list screen: tap one item, it pops and flies to TT, then we move on.
  function chooser({ key, items, title, speak, next, extra, dir }) {
    const list = extra ? items.concat([extra]) : items;
    frame({ title, speak, dir, body: `<div class="grid ${cols(list.length)}">${list.map(card).join('')}</div>` });
    prefetch(list.map(i => i.name));
    let chosen = false;
    app.querySelectorAll('.card').forEach(el => el.onclick = () => {
      if (chosen) return; chosen = true;   // ignore a second excited tap
      const item = list[+el.dataset.i];
      app.querySelectorAll('.card').forEach(c => c !== el && c.classList.add('dim'));
      el.classList.add('picked');
      sfx.tap();
      pick[key] = item.none ? null : item;
      // Queue the whole reaction now (the food's name, then TT's line) so we know when he's done.
      if (item.none) { const ok = line(item.lineKey || 'noThanks'); say([item.name, ok]); ttDo('nod'); ttSay(ok); }
      else {
        const yum = rand(L().yum);
        say([item.name, yum]);
        flyToTT(el.querySelector('.art'));
        later(() => ttSay(yum), 500);
      }
      afterSpeech(() => next(item), 1500);
    });
  }

  // Skip a step if every option in it has been switched off in admin.
  const flow = {
    afterSchool: () => go(menu.mains.length ? 'main' : 'snack'),
    afterMain: () => go(menu.fruits.length ? 'fruit' : menu.treats.length ? 'treat' : 'snack'),
    afterFruit: () => go(menu.treats.length ? 'treat' : 'snack'),
    afterTreat: () => go(menu.snacks.length ? 'snack' : 'summary'),
  };

  // ---------- screens ----------
  const SCREENS = {
    welcome() {
      pick = {}; stack = ['welcome']; current = 'welcome';
      const when = menu.forLabel;
      const parade = ['tacos', 'apple', 'goldfish', 'pbj', 'strawberries'].map(k => `<span>${ART[k]}</span>`).join('');
      frame({
        title: '', back: false, corner: false, hear: false,
        speak: [line('hello'), line('letsPick')],
        body: `<div class="welcome">
            <div class="sign" id="sign"><h2>Hi ${esc(menu.kidName)}!</h2><p>Let's pick your lunch for ${esc(when)}!</p></div>
            ${ttHTML('tt-hero wave', esc(line('helloBubble')))}
            <div class="parade">${parade}</div>
            <div class="go"><button class="big pulse" id="start">Let's go!</button></div>
          </div>`,
      });
      document.getElementById('start').onclick = () => {
        sfx.yes();
        go(menu.schoolLunch ? 'school' : (menu.mains.length ? 'main' : 'snack'));
      };
      ttEl().onclick = () => { sfx.roar(); ttDo('jump'); ttSay(rand(L().giggle), { speak: true }); };
      // Parent door: press and hold the sign for 2 seconds to open the menu editor (not in the public demo).
      const sign = document.getElementById('sign');
      let hold;
      if (!window.LUNCH_DEMO) sign.addEventListener('pointerdown', () => { hold = setTimeout(() => location.href = '/admin', 2000); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => sign.addEventListener(ev, () => clearTimeout(hold)));
    },

    school(dir) {
      const s = menu.schoolLunch;
      frame({
        title: `School lunch ${esc(menu.forLabel)}`, dir,
        speak: [line('schoolIs'), s.name, line('wantIt')],
        body: `<div class="school">
            <div class="card"><div class="art">${artFor(s)}</div><div class="word">${esc(s.name)}</div></div>
            <div class="yesno">
              <div><button class="yn yes" id="yes" aria-label="Yes, school lunch">${ICON.check}</button><span class="yn-label">Yes!</span></div>
              <div><button class="yn no" id="no" aria-label="No thanks">${ICON.x}</button><span class="yn-label">${togos().length ? 'No' : 'Pack'}</span></div>
            </div></div>`,
      });
      let chosen = false;
      document.getElementById('yes').onclick = () => {
        if (chosen) return; chosen = true;
        const yes = line('yesSchool'); sfx.yes(); say(yes);
        ttDo('nod'); ttSay(yes);
        pick = { buying: true, route: 'main' };
        afterSpeech(() => go(menu.snacks.length ? 'snack' : 'summary'), 1400);
      };
      document.getElementById('no').onclick = () => {
        if (chosen) return; chosen = true;
        sfx.no(); ttDo('tilt');
        if (togos().length) {
          // Not the main lunch: offer the On the Go items next. Her tap cuts off TT's question, like every other tap.
          stopSpeech();
          pick = {};
          ttSay(line('togoBubble'));
          afterSpeech(() => go('togo'), 500);
        } else {
          say(line('packIt')); ttSay(line('packBubble'));
          pick = { buying: false, route: 'pack' };
          afterSpeech(flow.afterSchool, 1300);
        }
      };
    },

    togo(dir) {
      chooser({
        key: 'togo', items: togos(), title: 'On the Go lunch', speak: line('togoQ'), dir,
        extra: { id: 'pack', name: 'Pack my lunch', none: true, lineKey: 'packIt', image: null, art: null },
        next: item => {
          if (item.none) { pick.route = 'pack'; pick.buying = false; flow.afterSchool(); }
          else { pick.route = 'togo'; pick.buying = true; go(menu.snacks.length ? 'snack' : 'summary'); }
        },
      });
      // The "Pack my lunch" card gets the big red X, matching the No button she just pressed.
      const last = app.querySelector('.card:last-child .art'); if (last) last.innerHTML = `<div class="pack-x">${ICON.x}</div>`;
    },

    main(dir) {
      pick.buying = false; pick.route = 'pack';
      chooser({ key: 'main', items: menu.mains, title: 'What do you want for lunch?', speak: line('mainQ'), next: flow.afterMain, dir });
    },
    fruit(dir) {
      chooser({ key: 'fruit', items: menu.fruits, title: 'Pick a fruit!', speak: line('fruitQ'), next: flow.afterFruit, dir });
    },
    treat(dir) {
      chooser({
        key: 'treat', items: menu.treats, title: 'Want a treat?', speak: line('treatQ'), next: flow.afterTreat, dir,
        extra: { id: 'none', name: 'No thanks', none: true, image: null, art: null },
      });
      // The "No thanks" card uses the crossed-circle art.
      const last = app.querySelector('.card:last-child .art'); if (last) last.innerHTML = ICON.none;
    },
    snack(dir) {
      chooser({ key: 'snack', items: menu.snacks, title: 'Pick a snack!', speak: line('snackQ'), next: () => go('summary'), dir });
    },

    summary(dir) {
      const rows = [];
      if (pick.route === 'togo' && pick.togo) rows.push({ tag: 'On the Go', item: pick.togo });
      else if (pick.buying) rows.push({ tag: 'School lunch', item: menu.schoolLunch });
      else {
        if (pick.main) rows.push({ tag: 'Lunch', item: pick.main });
        if (pick.fruit) rows.push({ tag: 'Fruit', item: pick.fruit });
        if (pick.treat) rows.push({ tag: 'Treat', item: pick.treat });
      }
      if (pick.snack) rows.push({ tag: 'Snack', item: pick.snack });
      frame({
        title: "Here's your order!", dir,
        speak: [line('orderIntro'), ...rows.map(r => r.item.name), line('tapSend')],
        body: `<div class="ticket"><div class="ticket-row">${rows.map((r, i) => `
            <div class="item" style="animation: cardIn .5s ${i * 120}ms backwards cubic-bezier(.3,1.4,.5,1)"><div class="tag">${r.tag}</div><div class="art">${artFor(r.item)}</div><div class="word">${esc(r.item.name)}</div></div>`).join('')}
          </div></div>
          <div class="actions">
            <button class="big pulse" id="send">Send it!</button>
            <div class="error" id="err" hidden></div>
            <button class="link" id="over">Start over</button>
          </div>`,
      });
      later(() => { ttDo('wave'); ttSay(line('yummy')); }, 700);
      document.getElementById('over').onclick = () => { sfx.back(); SCREENS.welcome(); };
      const btn = document.getElementById('send');
      btn.onclick = async () => {
        btn.disabled = true; btn.classList.remove('pulse'); btn.textContent = 'Sending...';
        sfx.tap();
        try {
          const r = await fetch('api/order', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              buying: !!pick.buying, togo: pick.route === 'togo' && pick.togo ? pick.togo.id : null,
              main: pick.main && pick.main.id, fruit: pick.fruit && pick.fruit.id,
              treat: pick.treat && pick.treat.id, snack: pick.snack && pick.snack.id,
            }),
          });
          if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.status);
          go('done');
        } catch (e) {
          btn.disabled = false; btn.textContent = 'Try again'; btn.classList.add('pulse');
          const err = document.getElementById('err');
          err.hidden = false; err.textContent = line('oops');
          ttDo('tilt');
          say(line('oops'));
        }
      };
    },

    done() {
      stack = []; current = 'done';
      frame({
        title: '', back: false, corner: false, hear: false,
        speak: [line('done1'), line('done2'), line('doneBye')],
        body: `<div class="done">
          <div class="done-text">
            <div class="stamp">ORDER PLACED</div>
            <h2>Great job, ${esc(menu.kidName)}!</h2>
            <p>${esc(line('done2'))}</p>
          </div>
          <div class="done-go"><button class="big" id="home">All done</button></div>
          <img class="maddie" src="maddie.svg" width="260" height="330" alt="Maddie waving and dancing" draggable="false">
          ${ttHTML('dance', esc(line('doneBubble')))}
        </div>`,
      });
      sfx.win(); confetti();
      document.getElementById('home').onclick = () => { sfx.tap(); start(); };
      later(start, 25000);
    },
  };

  // ---------- confetti ----------
  function confetti() {
    const cv = document.getElementById('confetti'), cx = cv.getContext('2d');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio;
    cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    // Party colors plus tiger orange-and-black stripes for TT.
    const colors = ['#ff4f9a', '#ffc93c', '#5aa9e6', '#2fb65a', '#8e5cc7', '#ff8c42', '#d9762c', '#3d2b1f'];
    const bits = Array.from({ length: 180 }, () => ({
      x: innerWidth / 2 + (Math.random() - .5) * 240, y: innerHeight * .35,
      vx: (Math.random() - .5) * 18, vy: -Math.random() * 17 - 6,
      r: Math.random() * Math.PI, vr: (Math.random() - .5) * .4,
      w: 10 + Math.random() * 10, h: 6 + Math.random() * 8, c: colors[Math.floor(Math.random() * colors.length)],
    }));
    const t0 = performance.now();
    (function step(t) {
      cx.clearRect(0, 0, innerWidth, innerHeight);
      bits.forEach(b => {
        b.vy += .45; b.vx *= .99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); cx.fillStyle = b.c; cx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); cx.restore();
      });
      if (t - t0 < 4500) requestAnimationFrame(step); else cx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  // ---------- boot ----------
  // Reload the menu each time we return to the welcome screen so admin edits show up.
  async function start() {
    try {
      menu = await (await fetch('api/menu', { cache: 'no-store' })).json();
      // Warm up today's fixed lines (only the current day's versions of the {when} lines).
      const days = /\b(tomorrow|Monday|Tuesday|Wednesday|Thursday|Friday)\b/;
      prefetch([...TTLINES.fixedPhrases(menu.wiseguy ? 'wiseguy' : 'normal', menu.kidName)].filter(t => !days.test(t) || t.includes(menu.forLabel)));
      SCREENS.welcome();
    } catch (e) {
      app.innerHTML = `<section class="screen"><p class="error">Can't reach the lunch counter. Check the Wi-Fi!</p>
        <button class="big" onclick="location.reload()">Try again</button></section>`;
    }
  }
  start();
})();
