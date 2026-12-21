// Kiosk flow: welcome -> school lunch? -> (main -> fruit -> treat) -> snack -> summary -> done.
// TT (Maddie's stuffed tiger) cheers her on along the way.
(function () {
  const app = document.getElementById('app');
  let menu = null;
  let kidId = null;       // whose profile is open; null = the first kid, or the picker is showing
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
  // Browsers (iPads especially) keep sound off until her first tap, and a touch only counts once the finger
  // lifts. Until then TT holds what he wants to say, and plays it the moment she taps anywhere.
  let unlocked = false, pendingSpeech = [];
  try { unlocked = ensureCtx().state === 'running'; } catch (e) {}
  function unlockAudio(e) {
    if (unlocked) return;
    try {
      const ctx = ensureCtx();
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);   // a silent blip opens iOS audio
    } catch (e) {}
    unlocked = true;
    if (current === 'welcome') { const b = app.querySelector('.tt-hero .bubble'); if (b && !b.hidden) ttSay(line('helloBubble')); }
    const held = pendingSpeech; pendingSpeech = [];
    // If that first tap was a button (like Let's go!), the next screen talks instead.
    const onButton = e && e.target && e.target.closest && e.target.closest('button');
    if (held.length && !onButton) say(held);
  }
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true }));

  const clips = new Map();
  function clip(text) {
    const mode = menu.wiseguy ? 'wiseguy' : 'normal';
    const key = mode + '|' + menu.voice + '|' + text;
    if (!clips.has(key)) {
      // Respelled words get the respelling in the URL too, so a changed pronunciation isn't stuck in the browser cache.
      const said = TTLINES.spoken(text, mode);
      const p = fetch(`api/tts?mode=${mode}&v=${encodeURIComponent(menu.voice)}&text=${encodeURIComponent(text)}${said !== text ? '&say=' + encodeURIComponent(said) : ''}`)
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
      setTimeout(done, Math.max(6000, text.split(/\s+/).length * 700));   // safety net if onend never fires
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
  function afterSpeech(fn, minMs = 1200, maxMs = 16000) {
    const screen = screenGen;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    Promise.race([Promise.all([wait(minMs), speechDone()]), wait(maxMs)])
      .then(() => { if (screen === screenGen) fn(); });
  }
  // say('text') or say(['phrase', 'phrase']). queue:true waits for what is already playing.
  function say(parts, { queue: wait = false } = {}) {
    if (!menu || !menu.readAloud) return;
    if (!unlocked) { pendingSpeech = (wait ? pendingSpeech : []).concat(parts).filter(Boolean); return; }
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
          readAlong(text, buf.duration);
        });
      } catch (e) {
        if (mine === token) { readAlong(text, 0.45 * text.split(/\s+/).length + 0.3); await deviceSay(text); }
      }
    }
    playing = false;
    if (queue.length) pump(); else settleIdle();
  }

  // ---------- read-along ----------
  // Any text on screen marked data-read="..." lights up word by word while TT says that exact phrase,
  // so she sees which written word goes with each spoken one. Timing is spread by word length.
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wordsHTML = s => String(s).split(/\s+/).filter(Boolean).map(w => `<span class="w">${esc(w)}</span>`).join(' ');
  const readable = (s, tag = 'span', cls = '') => `<${tag} class="${cls}" data-read="${esc(s)}">${wordsHTML(s)}</${tag}>`;
  function readAlong(text, secs) {
    app.classList.add('speaking');
    clearTimeout(app._speaking);
    app._speaking = later(() => app.classList.remove('speaking'), secs * 1000);
    app.querySelectorAll('[data-read]').forEach(el => { if (el.dataset.read === text) karaoke(el, secs); });
  }
  function karaoke(el, secs) {
    const ws = [...el.querySelectorAll('.w')];
    if (!ws.length) return;
    (el._kt || []).forEach(clearTimeout); el._kt = [];
    const wt = ws.map(w => w.textContent.replace(/[^A-Za-z0-9']/g, '').length + 2);
    const total = wt.reduce((a, b) => a + b, 0), span = Math.max(0.3, secs - 0.2) * 1000;
    let t = 60;
    ws.forEach((w, i) => { el._kt.push(setTimeout(() => ws.forEach(x => x.classList.toggle('lit', x === w)), t)); t += span * wt[i] / total; });
    el._kt.push(setTimeout(() => ws.forEach(x => x.classList.remove('lit')), t + 200));
  }

  // ---------- TT ----------
  const ttHTML = (cls, line) => `<div class="tt ${cls}">${line ? `<div class="bubble">${line}</div>` : '<div class="bubble" hidden></div>'}${TT}</div>`;
  const ttEl = () => app.querySelector('.tt');
  function ttDo(move) {
    const t = ttEl(); if (!t) return;
    t.classList.remove(move); void t.offsetWidth; t.classList.add(move);
    later(() => t.classList.remove(move), 1200);
  }
  // Slide a bubble sideways if it would poke off either edge of the screen.
  function fitBubble(b) {
    b.style.animation = 'none'; b.style.marginRight = '';
    const r = b.getBoundingClientRect(), pad = 10;
    const shift = r.left < pad ? pad - r.left : r.right > innerWidth - pad ? innerWidth - pad - r.right : 0;
    if (shift) b.style.marginRight = `${-shift}px`;
    void b.offsetWidth; b.style.animation = '';
  }
  function ttSay(line, { speak = false, ms = Math.max(2600, line.length * 75) } = {}) {   // longer lines stay up longer
    const t = ttEl(); if (!t) return;
    const b = t.querySelector('.bubble');
    b.dataset.read = line; b.innerHTML = wordsHTML(line); b.hidden = false;
    fitBubble(b);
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
  const card = (item, i) => `<button class="card" data-i="${i}" style="--i:${i}" aria-label="${esc(item.name)}">
      <div class="art">${artFor(item)}</div>${readable(item.name, 'div', 'word')}</button>`;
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

  // nudge: true = remind her to pick after 18s, 'repeat' = just say the prompt again, false = stay quiet.
  function frame({ title, speak, body, back = true, dir, corner = true, hear = true, onBack, nudge = true }) {
    timers.forEach(clearTimeout); timers = []; screenGen++;
    app.classList.toggle('with-tt', corner);
    app.classList.toggle('study', body.includes('class="challenge'));
    app.classList.toggle('packing', body.includes('class="bento'));
    app.classList.remove('speaking');
    app.innerHTML = `
      <header class="bar">
        <button class="round ${back ? '' : 'hide'}" id="back" aria-label="Go back">${ICON.back}</button>
        <div class="title"><h1>${title}</h1>${paws()}</div>
        <button class="round ${hear ? '' : 'hide'}" id="hear" aria-label="Say it again">${ICON.speaker}</button>
      </header>
      <section class="screen ${dir === 'back' ? 'back-in' : ''}">${body}</section>
      ${corner ? ttHTML('tt-corner') : ''}`;
    document.getElementById('back').onclick = onBack || goBack;
    document.getElementById('hear').onclick = () => { sfx.tap(); say(speak); ttDo('wave'); };
    const c = app.querySelector('.tt-corner');
    if (c) c.onclick = () => { ttDo('jump'); ttSay(rand(L().giggle), { speak: true }); };
    say(speak);
    // If she gets distracted, TT gently reminds her what to do.
    // The clock restarts whenever she taps, so TT never talks over her while she's busy.
    nudgeFn = !(speak && back && nudge) ? null
      : nudge === 'repeat' ? () => { ttDo('wave'); say(speak); }
      : () => { ttDo('wave'); const n = line(current === 'summary' ? 'sendNudge' : 'pickOne'); ttSay(n); say([n, ...[].concat(speak)]); };
    armNudge();
  }

  let nudgeFn = null, nudgeT = null;
  function armNudge() { clearTimeout(nudgeT); if (nudgeFn) { const fn = nudgeFn; nudgeT = later(() => { if (nudgeFn === fn) fn(); }, 18000); } }
  const stopNudge = () => { nudgeFn = null; clearTimeout(nudgeT); };
  document.addEventListener('pointerdown', () => { if (nudgeFn) armNudge(); }, { capture: true });

  function go(name, dir) {
    if (dir !== 'back') stack.push(name);
    current = name;
    SCREENS[name](dir);
  }
  function goBack() {
    if (editing) { editing = false; current = 'summary'; SCREENS.summary('back'); return; }
    if (stack.length < 2) return;
    sfx.back();
    stack.pop();
    current = stack[stack.length - 1];
    SCREENS[current]('back');
  }

  // The same compartments drive the progress strip and final editable lunchbox.
  let editing = false, savedSnack = null;
  const lid = () => lunchboxHTML(learn().lunchbox || [], 'book-lid', learn().lunchboxColor);
  function compartments() {
    const slots = [];
    if (pick.buying) {
      const take = pick.route === 'togo';
      slots.push({ key: take ? 'togo' : 'school', tag: take ? 'On the Go' : 'School lunch', item: take ? pick.togo : menu.schoolLunch });
    } else {
      for (const [key, tag] of [['main','Lunch'],['fruit','Fruit'],['treat','Treat']]) {
        if (menu[key + 's'].length) slots.push({ key, tag, item: pick[key] });
      }
    }
    if (menu.snacks.length) slots.push({ key: 'snack', tag: 'Snack', item: pick.snack });
    return slots;
  }
  function packBox(review, active) {
    const slots = compartments();
    const [color,,edge] = LUNCHBOX_COLORS[learn().lunchboxColor] || LUNCHBOX_COLORS.purple;
    const tag = review ? 'button' : 'div';
    return `<div class="bento ${review ? 'review' : 'strip'}" style="--case:${color};--edge:${edge};--count:${slots.length}" ${review ? '' : 'aria-hidden="true"'}>
      <div class="cover">${lid()}</div>
      <div class="wells">${slots.map(({key, tag: label, item}) => {
        const skipped = key === 'treat' && pick.treat === null;
        const name = item ? item.name : skipped ? 'No thanks' : '';
        return `<${tag} class="well ${key === active ? 'waiting' : ''}" data-slot="${key}" ${review ? `aria-label="Change ${label}, ${esc(name)}"` : ''}>
          ${review ? `<span class="well-label">${label}</span>` : ''}
          <span class="art">${item ? artFor(item) : skipped ? ICON.none : '<span class="empty-slot">+</span>'}</span>
          ${review ? readable(name,'span','well-name') : ''}
        </${tag}>`;
      }).join('')}</div></div>`;
  }
  function packChoice(key, item, from) {
    const target = app.querySelector(`[data-slot="${key}"] .art`);
    if (!target) return;
    const dest = target.getBoundingClientRect();
    const source = from.getBoundingClientRect();
    target.innerHTML = item.none ? ICON.none : artFor(item);
    target.parentElement.classList.remove('waiting');
    if (item.none || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const slide = target.animate([
      { transform: `translate(${source.left + source.width/2 - dest.left - dest.width/2}px,${source.top + source.height/2 - dest.top - dest.height/2}px) scale(2) rotate(-14deg)` },
      { transform: 'translateY(-8px) scale(1.15)', offset: .8 },
      { transform: 'none' }
    ], {duration: 620, easing: 'ease-out'});
    slide.onfinish = () => { if (target.isConnected) ttDo('jump'); };
    if (Math.random() < .24) flyToTT(from);
    else ttDo('hungry');
  }

  function chooser({ key, items, title, speak, next, extra, dir, section = key, cat }) {
    const list = extra ? items.concat([extra]) : items;
    frame({ title, speak, dir, body: `<div class="grid ${cols(list.length)}">${list.map(card).join('')}</div>${key === 'togo' ? '' : packBox(false, key)}` });
    prefetch(list.map(i => i.name));
    let chosen = false;
    app.querySelectorAll('.card').forEach(el => el.onclick = () => {
      if (chosen) return; chosen = true;   // ignore a second excited tap
      stopNudge();
      const item = list[+el.dataset.i];
      app.querySelectorAll('.card').forEach(c => c !== el && c.classList.add('dim'));
      el.classList.add('picked');
      sfx.tap();
      pick[key] = item.none ? null : item;
      if (key !== 'togo') packChoice(key, item, el.querySelector('.art'));
      // Queue the whole reaction now (the food's name, then TT's line) so we know when he's done.
      if (item.none) { const ok = line(item.lineKey || 'noThanks'); say([item.name, ok]); ttDo('nod'); ttSay(ok); }
      else {
        const yum = rand(L().yum);
        say([item.name, yum]);
        if (key === 'togo') ttDo('nod');
        later(() => ttSay(yum), 500);
      }
      if (editing) return afterSpeech(() => { editing = false; current = 'summary'; SCREENS.summary(); }, 850);
      afterSpeech(() => challengeThen(section, { section, items, picked: item.none ? null : item, cat }, () => next(item)), 1500);
    });
  }

  // Skip a step if every option in it has been switched off in admin.
  const flow = {
    afterSchool: () => menu.mains.length ? go('main') : flow.afterMain(),
    afterMain: () => go(menu.fruits.length ? 'fruit' : menu.treats.length ? 'treat' : menu.snacks.length ? 'snack' : 'summary'),
    afterFruit: () => go(menu.treats.length ? 'treat' : menu.snacks.length ? 'snack' : 'summary'),
    afterTreat: () => go(menu.snacks.length ? 'snack' : 'summary'),
  };

  // ---------- reading challenges ----------
  // A short reading game after each part of the menu (and one before it starts):
  //   word     - TT says one of her trick words; she finds it among 3-4 word tiles.
  //   find     - TT says a food; she finds its name with no pictures to help.
  //   match    - tap a word, then its picture, until every pair is matched.
  //   sentence - tap word tiles in order to build "My snack is Funyuns." TT reads it back.
  // Wrong taps just wiggle; after two misses the right answer glows, so she always finishes.
  // Trick-word results go to the server, which gives a word one star per night she gets it
  // right on the first try (up to 3 stars).
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const small = () => innerWidth < 600;
  const learn = () => menu.learning || { challenges: 'off', words: [], stars: {} };
  const mathOn = () => !!(learn().math && learn().math.on);
  let ch = { done: new Set(), used: new Set(), last: null, gained: 0, stickers: 0 };
  // Which games fit each section, in order of preference. The same game won't run twice in a row.
  const CH_PLAN = { start: ['word'], school: ['word'], main: ['match', 'find'], fruit: ['find', 'match'], treat: ['word', 'match'], snack: ['sentence', 'word'] };
  // With math on: reading at the start and after lunch, math after fruit, treat and snack. Lunch then picks
  // between the matching game and the sentence game so the sentence game still comes up.
  // The four math games rotate: ones she hasn't played this time come first, in a random order.
  const MATH_GAMES = ['count', 'next', 'add', 'sub'], MATH_SECTIONS = ['fruit', 'treat', 'snack'];
  const planFor = section => {
    if (!mathOn()) return CH_PLAN[section] || ['word'];
    if (section === 'main') return Math.random() < 0.5 ? ['sentence', 'match', 'find'] : ['match', 'sentence', 'find'];
    if (!MATH_SECTIONS.includes(section)) return CH_PLAN[section] || ['word'];
    const played = ch.mathPlayed || new Set();
    const math = shuffle(MATH_GAMES).sort((a, b) => played.has(a) - played.has(b));
    return math.concat(CH_PLAN[section] || ['word']);   // reading is the fallback
  };
  const CH_OK = {
    count: c => !!(c.picked || (c.items || []).length),
    add: c => !!(c.picked || (c.items || []).length),
    sub: c => !!(c.picked || (c.items || []).length),
    next: () => true,
    word: () => learn().words.length >= 3,
    match: c => (c.items || []).length >= 2,
    find: c => (c.items || []).length >= 2,
    sentence: c => !!(c.picked && c.cat && sentenceTpls(c).length),
  };
  // Sentence templates that have at least one of her trick words to blank out.
  const sentenceTpls = c => TTLINES.SENTENCES.filter(t => t.replace(/\.$/, '').split(' ').some(w => w !== '{x}' && trickOf(w.replace('{cat}', c.cat))));
  function challengeThen(section, ctx, next) {
    const mode = learn().challenges;
    if (mode === 'off' || (mode === 'ends' && section !== 'start' && section !== 'snack') || ch.done.has(section)) return next();
    const plan = planFor(section);
    const type = plan.find(t => t !== ch.last && CH_OK[t](ctx)) || plan.find(t => CH_OK[t](ctx));
    if (!type) return next();
    ch.done.add(section); ch.last = type;
    if (MATH_GAMES.includes(type)) (ch.mathPlayed = ch.mathPlayed || new Set()).add(type);
    CH[type](ctx, next);
  }
  // Back from a challenge returns to the menu screen she just finished (it won't ask again).
  const backToPick = () => { sfx.back(); stopSpeech(); SCREENS[current]('back'); };
  function chFrame(title, speak, body, kind = 'Reading') {
    frame({ title, speak, onBack: backToPick, nudge: 'repeat', body: `<div class="challenge${kind === 'Math' ? ' math' : ''}"><div class="ch-badge">${kind === 'Math' ? `<span class="reward-book">${ICON.star}</span>` : `<span class="reward-book">${ICON.book}</span>${ICON.star}`}<span>${kind} challenge</span></div>${body}</div>` });
  }
  // Her trick-word list spells "I" with a capital; everything else is lowercase.
  const trickOf = v => learn().words.find(w => w.toLowerCase() === String(v).toLowerCase());
  function pickTrick() {
    const lr = learn(), st = lr.stars || {};
    let pool = lr.words.filter(w => !ch.used.has(w) && (st[w] || 0) < 3);
    if (!pool.length || Math.random() < 0.2) pool = lr.words.filter(w => !ch.used.has(w));   // sometimes review a learned word
    if (!pool.length) pool = lr.words;
    pool = shuffle(pool).sort((a, b) => (st[a] || 0) - (st[b] || 0));
    return pool[Math.floor(Math.random() * Math.min(3, pool.length))];
  }
  function starBurst() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const s = document.createElement('div');
    s.className = 'star-pop'; s.innerHTML = ICON.star;
    document.body.appendChild(s);
    const book = app.querySelector('.reward-book');
    if (book) {
      const b = book.getBoundingClientRect();
      s.style.setProperty('--dx', (b.left+b.width/2-innerWidth/2)+'px');
      s.style.setProperty('--dy', (b.top+b.height/2-innerHeight*.42)+'px');
      s.classList.add('collect');
      later(() => book.classList.add('earned'), 950);
    }
    setTimeout(() => s.remove(), 1400);
  }
  // Send results, celebrate any new star, then move on once TT is done talking.
  async function finish(results, next) {
    const screen = screenGen, menu0 = menu;
    let gained = [], newSticker = false;
    if (results.length) {
      try {
        const r = await fetch(forKid('api/learn'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ results }) });
        if (r.ok) {
          const j = await r.json(); gained = j.gained || [];
          if (menu !== menu0) return;   // someone else has the iPad now
          if (j.stars) menu.learning.stars = j.stars;
          if (j.math) menu.learning.math = j.math;
          if (j.stickers > (menu.learning.stickers || 1)) {
            ch.stickers += j.stickers - (menu.learning.stickers || 1); newSticker = isSparkly(j.stickers - 1) ? 'sparkly' : true;
            if (newSticker === 'sparkly') ch.sparkly = true;
            menu.learning.stickers = j.stickers;
          }
        }
      } catch (e) { /* stars are a bonus; never block the order */ }
    }
    if (screen !== screenGen) return;
    if (!gained.length) return afterSpeech(next, 1300);
    ch.gained += gained.length;
    afterSpeech(() => {
      sfx.win(); starBurst(); ttDo('jump');
      // Third star on a word unlocks a sticker for her lunchbox.
      const s = line(newSticker === 'sparkly' ? 'stickerSparkly' : newSticker ? 'stickerNew' : prek() ? 'pkStar' : gained.every(g => g.startsWith('math:')) ? 'mathStar' : 'newStar'); say(s); ttSay(s);
      if (newSticker === 'sparkly') { confetti(); sfx.win(); }
      afterSpeech(next, 1500);
    }, 400);
  }
  // Shared tap handling for "find the right tile" games. These tiles are deliberately not read-along
  // (no data-read): TT says the answer, so lighting it up would give it away.
  // game/q go to the parents' report card with the answer and any wrong taps.
  // ask: what TT repeats after a miss. cheer: what he says when she finds it. skill: a math skill to credit.
  function quiz({ target, isRight, trick, skill, next, reveal, game, q, ask = target, cheer = target, yay: yayKey = 'right' }) {
    let misses = 0, over = false;
    const wrong = [], tileLabel = el => el.dataset.label || (el.querySelector(':scope > span:not(.tile-pic)') || el).textContent.trim();
    const tiles = [...app.querySelectorAll('.tile')];
    tiles.forEach(el => el.onclick = () => {
      if (over) return;
      if (isRight(el.dataset.v)) {
        over = true;
        el.classList.add('right');
        // Only highlight the answer once she finds it.
        el.dataset.read = cheer;
        const label = el.querySelector(':scope > span:not(.tile-pic)') || (el.dataset.label ? null : el);
        if (label) label.innerHTML = wordsHTML(target);
        sfx.yes(); ttDo('jump');
        tiles.forEach(t => t !== el && t.classList.add('dim'));
        const yay = line(yayKey);
        say([cheer, yay]); later(() => ttSay(yay), 400);
        finish([{ word: trick || undefined, skill, firstTry: misses === 0, game, q, answer: target, wrong }], next);
      } else {
        misses++; sfx.no(); ttDo('encourage');
        if (!wrong.includes(tileLabel(el))) wrong.push(tileLabel(el));
        el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
        const again = line('tryAgain');
        say([].concat(again, ask)); ttSay(again);
        if (misses >= 2) {
          const good = tiles.find(t => isRight(t.dataset.v));
          if (good) { good.classList.add('hint'); if (reveal) reveal(good); }
        }
      }
    });
  }

  // Drag a tile with her finger and drop it on a target. A copy follows the finger; the target under it
  // lights up. onDrop(target) returns true if it was right; otherwise the copy slides back home.
  // A tap without dragging is left to the tile's normal click handler.
  // slop: how far outside a target still counts. zone: drop anywhere inside it to use the nearest target.
  function makeDraggable(el, { targets, onDrop, slop = 12, zone }) {
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => {
      if (el.classList.contains('done') || el.classList.contains('used')) return;
      const sx = e.clientX, sy = e.clientY, home = el.getBoundingClientRect();
      let ghost = null, over = null;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      const near = (b, x, y, pad) => x >= b.left - pad && x <= b.right + pad && y >= b.top - pad && y <= b.bottom + pad;
      const dist = (t, x, y) => { const b = t.getBoundingClientRect(); return Math.hypot(x - (b.left + b.width / 2), y - (b.top + b.height / 2)); };
      const hit = (x, y) => {
        const z = zone && zone(), inZone = z && near(z.getBoundingClientRect(), x, y, slop);
        const ts = targets().filter(t => inZone || near(t.getBoundingClientRect(), x, y, slop));
        return ts.sort((a, b) => dist(a, x, y) - dist(b, x, y))[0];   // the closest one wins
      };
      const move = ev => {
        if (!ghost) {
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 10) return;
          ghost = el.cloneNode(true);
          ghost.classList.add('ghost'); ghost.classList.remove('sel', 'hint', 'shake');
          Object.assign(ghost.style, { left: home.left + 'px', top: home.top + 'px', width: home.width + 'px', height: home.height + 'px' });
          document.body.appendChild(ghost);
          el.classList.add('lifted'); sfx.tap();
        }
        ghost.style.transform = `translate(${ev.clientX - sx}px, ${ev.clientY - sy}px) scale(1.06) rotate(-2deg)`;
        const t = hit(ev.clientX, ev.clientY);
        if (t !== over) { if (over) over.classList.remove('drop-over'); over = t; if (over) over.classList.add('drop-over'); }
      };
      const up = () => {
        el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        if (!ghost) return;   // just a tap
        el._dragged = true; setTimeout(() => { el._dragged = false; }, 80);   // swallow the click that follows a drag
        if (over) over.classList.remove('drop-over');
        el.classList.remove('lifted');
        if (over && onDrop(over)) { ghost.remove(); return; }
        ghost.style.transition = 'transform .25s ease'; ghost.style.transform = 'translate(0, 0)';
        setTimeout(() => ghost.remove(), 260);
      };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  }

  const CH = {
    word(ctx, next) {
      const lr = learn();
      const target = ctx.section === 'start' && lr.words.includes(lr.wordOfDay) && !ch.used.has(lr.wordOfDay) ? lr.wordOfDay : pickTrick();
      ch.used.add(target);
      const n = small() ? 3 : 4;
      const opts = shuffle([target, ...shuffle(lr.words.filter(w => w.toLowerCase() !== target.toLowerCase())).slice(0, n - 1)]);
      chFrame(ctx.section === 'start' ? "Today's word!" : 'Find the word!', [line(ctx.section === 'start' ? 'todayWord' : 'findWord'), target],
        `<div class="tiles n${n}">${opts.map((w, i) => `<button class="tile" style="--i:${i}" data-v="${esc(w)}">${esc(w)}</button>`).join('')}</div>`);
      prefetch([target, line('right'), line('tryAgain')]);
      quiz({ target, isRight: v => v === target, trick: target, next, game: 'word', q: `${ctx.section === 'start' ? "Today's word" : 'Find the word'}: "${target}"` });
    },

    find(ctx, next) {
      const target = ctx.picked && ctx.items.includes(ctx.picked) ? ctx.picked : rand(ctx.items);
      const opts = shuffle([target, ...shuffle(ctx.items.filter(i => i !== target)).slice(0, 2)]);
      chFrame('Which one says it?', [line('findFood'), target.name],
        `<div class="tiles food n${opts.length}">${opts.map((it, i) => `<button class="tile" style="--i:${i}" data-v="${esc(it.id)}">
          <span class="tile-pic" hidden>${artFor(it)}</span><span>${esc(it.name)}</span></button>`).join('')}</div>`);
      // Second miss: the right tile glows and shows its picture.
      quiz({ target: target.name, isRight: v => v === target.id, next, game: 'find', q: `Find the food name "${target.name}" (no pictures)`, reveal: el => { const p = el.querySelector('.tile-pic'); if (p) p.hidden = false; } });
    },

    match(ctx, next) {
      const others = shuffle(ctx.items.filter(i => i !== ctx.picked));
      const set = (ctx.picked && ctx.items.includes(ctx.picked) ? [ctx.picked, ...others] : others).slice(0, 3);
      chFrame('Match them up!', line('matchQ'), `<div class="match">
          <div class="col">${shuffle(set).map(it => `<button class="mt mw" data-side="w" data-id="${esc(it.id)}">${readable(it.name)}</button>`).join('')}</div>
          <div class="col">${shuffle(set).map(it => `<button class="mt mp" data-side="p" data-id="${esc(it.id)}" aria-label="${esc(it.name)} picture"><span class="art">${artFor(it)}</span></button>`).join('')}</div>
        </div>`);
      prefetch(set.map(i => i.name));
      let sel = null, matched = 0, misses = 0;
      const wrongBy = {}, nameOf = id => (set.find(i => i.id === id) || {}).name;
      const all = [...app.querySelectorAll('.mt')];
      const partner = el => all.find(x => x.dataset.side !== el.dataset.side && x.dataset.id === el.dataset.id);
      // Try a word against a picture. Returns true when they match.
      function pair(w, p) {
        all.forEach(x => x.classList.remove('sel', 'hint')); sel = null;
        if (w.dataset.id === p.dataset.id) {
          [w, p].forEach(x => x.classList.add('done', 'c' + matched));
          bookConnect(w, p, matched);
          matched++; sfx.yes();
          say(set.find(i => i.id === w.dataset.id).name);
          if (matched === set.length) {
            const d = line('matchDone');
            say(d, { queue: true }); later(() => { ttDo('jump'); ttSay(d); }, 600);
            finish(set.map(it => ({ game: 'match', q: `Match "${it.name}" to its picture`, answer: it.name,
              wrong: (wrongBy[it.id] || []).map(n => n + ' picture'), firstTry: !(wrongBy[it.id] || []).length })), next);
          }
          return true;
        }
        misses++; sfx.no(); ttDo('encourage');
        (wrongBy[w.dataset.id] = wrongBy[w.dataset.id] || []).push(nameOf(p.dataset.id));
        p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake');
        if (misses >= 2) partner(w).classList.add('hint');   // show where this word goes
        const a = line('tryAgain'); say(a); ttSay(a);
        return false;
      }
      all.forEach(el => {
        if (el.dataset.side === 'w') makeDraggable(el, { targets: () => all.filter(x => x.dataset.side === 'p' && !x.classList.contains('done')), onDrop: p => pair(el, p) });
        el.onclick = () => {
          if (el._dragged || el.classList.contains('done')) return;
          // Nothing picked yet, or another tile on the same side: (re)select this one.
          if (!sel || sel.dataset.side === el.dataset.side) {
            all.forEach(x => x.classList.remove('sel', 'hint'));
            sel = el; el.classList.add('sel'); sfx.tap();
            if (misses >= 2) partner(el).classList.add('hint');
            return;
          }
          const [w, p] = sel.dataset.side === 'w' ? [sel, el] : [el, sel];
          pair(w, p);
        };
      });
    },

    // TT reads the whole sentence first; two of its trick words are blanks she fills from two tiles.
    sentence(ctx, next) {
      const tpl = rand(sentenceTpls(ctx));
      const text = TTLINES.sentence(tpl, ctx.cat, ctx.picked.name);
      const toks = tpl.replace(/\.$/, '').split(' ').map(t => t === '{x}' ? { v: ctx.picked.name, food: ctx.picked } : { v: t.replace('{cat}', ctx.cat) });
      const sayTok = v => trickOf(v) || v;   // "My" is spoken from the "my" clip
      // Blank out two trick words (left to right); everything else is already written in.
      const blanks = shuffle(toks.map((t, i) => (trickOf(t.v) ? i : -1)).filter(i => i >= 0)).slice(0, 2).sort((a, b) => a - b);
      const pieces = toks.map((t, i) => blanks.includes(i)
        ? `<span class="slot w" data-i="${i}"></span>`
        : t.food ? `<span class="nowrap"><span class="mini">${artFor(t.food)}</span><span class="w">${esc(t.v)}</span></span>` : `<span class="w">${esc(t.v)}</span>`);
      // The period rides with the last word so it never wraps onto a line by itself.
      const lineHTML = pieces.slice(0, -1).join(' ') + ` <span class="nowrap">${pieces[pieces.length - 1]}<span class="dot">.</span></span>`;
      chFrame('Fill in the words!', [line('sentenceQ'), text], `<div class="sentence">
          <div class="slots" data-read="${esc(text)}">${lineHTML}</div>
          <div class="tiles words">${shuffle(blanks).map((i, k) => `<button class="tile" style="--i:${k}" data-v="${esc(toks[i].v)}">${esc(toks[i].v)}</button>`).join('')}</div>
        </div>`);
      prefetch([...blanks.map(i => sayTok(toks[i].v)), text, line('readIt')]);
      const slots = [...app.querySelectorAll('.slot')], tiles = [...app.querySelectorAll('.tile')];
      const results = [], misses = {}, tried = {};
      const blankText = i => toks.map((t, j) => (j === i ? '___' : t.v)).join(' ') + '.';
      // Put a word tile into a blank. Returns true when it belongs there.
      function place(el, slot) {
        if (el.classList.contains('used') || slot.classList.contains('filled')) return false;
        const i = +slot.dataset.i, want = toks[i];
        if (el.dataset.v === want.v) {
          slot.textContent = want.v; slot.classList.add('filled');
          el.classList.add('used'); tiles.forEach(t => t.classList.remove('hint')); slots.forEach(sl => sl.classList.remove('hint'));
          sfx.tap(); say(sayTok(want.v));
          results.push({ word: trickOf(want.v), firstTry: !misses[i], game: 'sentence', q: blankText(i), answer: want.v, wrong: tried[i] || [] });
          if (slots.every(sl => sl.classList.contains('filled'))) {
            sfx.yes(); ttDo('jump');
            const r = line('readIt'); ttSay(r);
            say([r, text], { queue: true });
            app.querySelector('.slots').classList.add('built');
            finish(results, next);
          }
          return true;
        }
        misses[i] = (misses[i] || 0) + 1; sfx.no();
        (tried[i] = tried[i] || []).push(el.dataset.v);
        el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
        say(sayTok(el.dataset.v));   // hear what she tried
        if (misses[i] >= 2) {
          const good = tiles.find(t => !t.classList.contains('used') && t.dataset.v === want.v);
          if (good) { good.classList.add('hint'); slot.classList.add('hint'); }
        }
        return false;
      }
      const open = () => slots.filter(sl => !sl.classList.contains('filled'));
      tiles.forEach(el => {
        // Dropping anywhere on the sentence counts; the nearest open blank gets the word.
        makeDraggable(el, { targets: open, onDrop: slot => place(el, slot), slop: 40, zone: () => app.querySelector('.slots') });
        el.onclick = () => { if (!el._dragged && open().length) place(el, open()[0]); };   // a tap fills the next blank
      });
    },
  };

  // ---------- math challenges ----------
  //   count - count pictures of her food (tap each one and TT counts along), then drag the number.
  //   next  - a number train with an empty car: "What comes after 46?" Drag the right number in.
  // Levels come from the server (see server.js "math progress"); the server moves her up and down.
  const mathLevel = k => ((learn().math || {}).levels || {})[k] || 0;
  let lastNum = { count: 0, next: 0, add: '', sub: '' };
  // Number tiles she drags into one answer box (or taps). Wrong ones wiggle and TT says the number she tried;
  // after two misses the right tile glows.
  function numAnswer({ answer, opts, slot, skill, next, onRight, q }) {
    const wrong = [];
    const wrap = app.querySelector('.num-tiles');
    wrap.innerHTML = opts.map((n, i) => `<button class="tile num" style="--i:${i}" data-v="${n}">${n}</button>`).join('');
    const tiles = [...wrap.querySelectorAll('.tile')];
    let misses = 0, over = false;
    function place(el) {
      if (over) return false;
      if (+el.dataset.v === answer) {
        over = true;
        el.classList.add('used'); slot.textContent = answer; slot.classList.add('filled'); slot.classList.remove('hint');
        tiles.forEach(t => t !== el && t.classList.add('dim'));
        sfx.yes(); ttDo('jump');
        const yay = line('mathRight');
        say([String(answer), yay]); later(() => ttSay(yay), 400);
        if (onRight) onRight();
        finish([{ skill, firstTry: misses === 0, game: skill, q, answer: String(answer), wrong }], next);
        return true;
      }
      misses++; sfx.no(); ttDo('encourage');
      if (!wrong.includes(el.dataset.v)) wrong.push(el.dataset.v);
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
      const again = line('tryAgain');
      say([el.dataset.v, again]); ttSay(again);
      if (misses >= 2) { const good = tiles.find(t => +t.dataset.v === answer); good.classList.add('hint'); slot.classList.add('hint'); }
      return false;
    }
    tiles.forEach(el => {
      makeDraggable(el, { targets: () => (over ? [] : [slot]), onDrop: () => place(el), slop: 60 });
      el.onclick = () => { if (!el._dragged) place(el); };
    });
  }
  const numOpts = (answer, wrong) => shuffle([answer, ...wrong.slice(0, 2)]);
  // Two wrong answers close to the right one (one off first, then two off), kept between lo and hi.
  const nearMiss = (n, lo, hi) => {
    const near = [n - 2, n - 1, n + 1, n + 2].filter(x => x >= lo && x <= hi);
    return shuffle(near.filter(x => Math.abs(x - n) === 1)).concat(shuffle(near.filter(x => Math.abs(x - n) === 2)));
  };
  const mathFood = ctx => (ctx.picked && !ctx.picked.none ? ctx.picked : rand(ctx.items));
  // A little group of food pictures, up to 5 in a row (not tappable).
  const picGroup = (food, k, cls = '') => `<div class="grp ${cls}" style="--c:${Math.min(5, k)}">${Array.from({ length: k }, (_, i) => `<span class="cnt pic" data-i="${i}"><span class="art">${countArt(food)}</span></span>`).join('')}</div>`;
  const rint = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

  Object.assign(CH, {
    count(ctx, next) {
      if (prek()) return prekCount(ctx, next);
      const lv = mathLevel('count');
      const food = mathFood(ctx);
      let n;
      do { n = (lv === 2 ? 11 : 1) + Math.floor(Math.random() * 10); } while (n === lastNum.count);
      lastNum.count = n;
      // Easy levels line them up in ten frames (rows of 5), like her class does; level 1 scatters them.
      const scatter = lv === 1;
      let body;
      if (scatter) {
        const cells = shuffle(Array.from({ length: 20 }, (_, i) => i)).slice(0, n);   // a 5x4 grid, jiggled
        body = `<div class="cnt-field scatter">${cells.map((c, i) => `<button class="cnt" style="--x:${(c % 5) * 20 + 3 + Math.random() * 6}%;--y:${Math.floor(c / 5) * 25 + 2 + Math.random() * 6}%;--r:${Math.round((Math.random() - .5) * 30)}deg" data-i="${i}" aria-label="count"><span class="art">${countArt(food)}</span><b></b></button>`).join('')}</div>`;
      } else {
        const frames = Math.ceil(n / 10);
        body = `<div class="cnt-field${frames > 1 ? ' two' : ''}">${Array.from({ length: frames }, (_, f) => `<div class="ten">${Array.from({ length: 10 }, (_, k) => {
          const i = f * 10 + k;
          return i < n ? `<button class="cnt" data-i="${i}" aria-label="count"><span class="art">${countArt(food)}</span><b></b></button>` : '<span class="cnt empty"></span>';
        }).join('')}</div>`).join('')}</div>`;
      }
      chFrame('Count them!', line('countQ'), `${body}
        <div class="num-row"><span class="num-eq"><span class="mini art">${countArt(food)}</span><span class="eq">=</span><span class="num-slot"></span></span><div class="tiles num-tiles"></div></div>`, 'Math');
      const wrong = nearMiss(n, 1, 20);
      prefetch([String(n), line('countFind'), line('mathRight'), line('tryAgain')]);
      // Tap each picture once to mark it with a check, so she can keep her place. She does the counting:
      // TT stays quiet and no numbers show, so the answer isn't given away.
      let counted = 0;
      app.querySelectorAll('.cnt[data-i]').forEach(el => el.onclick = () => {
        if (el.classList.contains('on')) return;
        counted++; el.classList.add('on'); el.querySelector('b').innerHTML = '&#10003;'; sfx.tap();
        if (counted === n) say(line('countFind'));
      });
      numAnswer({ answer: n, opts: numOpts(n, wrong), slot: app.querySelector('.num-slot'), skill: 'count', next, q: `Count the ${food.name}${scatter ? ' (mixed up)' : ''}` });
    },

    next(ctx, next) {
      const lv = mathLevel('next'), max = [20, 50, 99][lv];
      const dir = Math.random() < 0.5 ? 'after' : 'before';
      let n;
      do { n = dir === 'after' ? 1 + Math.floor(Math.random() * (max - 1)) : 2 + Math.floor(Math.random() * (max - 1)); } while (n === lastNum.next);
      lastNum.next = n;
      const answer = dir === 'after' ? n + 1 : n - 1;
      const q = TTLINES.nextQ(dir, n);
      // Wrong answers she's likely to pick: the other direction, the digits swapped (47 vs 74), ten off, two off.
      const swap = answer >= 10 && answer % 10 !== Math.floor(answer / 10) && answer % 10 ? +String(answer).split('').reverse().join('') : null;
      const ok = x => x !== null && x !== answer && x >= 0 && x <= 100;
      const opp = dir === 'after' ? n - 1 : n + 1;
      const pool = [...new Set([swap, ...shuffle([answer + 10, answer - 10]), answer + 2, answer - 2].filter(ok).filter(x => x !== opp))];
      const wrong = [opp, ...(lv === 0 ? pool.filter(x => x !== swap) : pool)].filter(ok);
      const cars = dir === 'after' ? [n - 1, n, null] : [null, n, n + 1];
      chFrame(dir === 'after' ? 'What comes after?' : 'What comes before?', q, `<p class="num-q">${esc(q)}</p>
        <div class="train">${ICON.train}${cars.map((c,i) => `<div class="car${c >= 100 ? ' wide-number' : ''}" style="--index:${i}">${c === null ? '<span class="num-slot"></span>' : c}</div>`).join('')}</div>
        <div class="num-row"><div class="tiles num-tiles"></div></div>`, 'Math');
      prefetch([q, String(answer), line('mathRight'), line('tryAgain')]);
      numAnswer({ answer, opts: numOpts(answer, wrong), slot: app.querySelector('.num-slot'), skill: 'next', next, q,
        onRight: () => app.querySelector('.train').classList.add('solved') });
    },

    // Two groups of her food: 3 + 2 = ?  On the top level the first group is just a number, so she counts on from it.
    add(ctx, next) {
      const lv = mathLevel('add'), food = mathFood(ctx), max = lv === 0 ? 5 : 10;
      let a, b;
      do { a = rint(1, max - 1); b = rint(1, max - a); } while (lastNum.add === `${a}+${b}` || (lv > 0 && a + b < 4));
      lastNum.add = `${a}+${b}`;
      const answer = a + b, q = TTLINES.addQ(a, b);
      const left = lv === 2 ? `<span class="num-card">${a}</span>` : picGroup(food, a);
      chFrame('Add them up!', q, `<p class="num-q">${a} + ${b} = ?</p>
        <div class="add-row">${left}<span class="op">+</span>${picGroup(food, b)}<span class="op">=</span><span class="num-slot"></span></div>
        <div class="num-row"><div class="tiles num-tiles"></div></div>`, 'Math');
      prefetch([q, String(answer), line('mathRight'), line('tryAgain')]);
      numAnswer({ answer, opts: numOpts(answer, nearMiss(answer, 1, 10)), slot: app.querySelector('.num-slot'), skill: 'add', next, q: `${a} + ${b} = ?` });
    },

    // "Maddie has 5 snacks. TT eats 2. How many are left?" Two of them fly into TT's mouth and leave outlines behind.
    sub(ctx, next) {
      const lv = mathLevel('sub'), food = mathFood(ctx), max = lv === 0 ? 5 : 10;
      let n, m;
      do { n = rint(2, max); m = Math.random() < 0.1 ? n : rint(1, n - 1); } while (lastNum.sub === `${n}-${m}`);   // now and then TT eats them all
      lastNum.sub = `${n}-${m}`;
      const answer = n - m, q = TTLINES.subQ(menu.kidName, n, m);
      chFrame('How many are left?', q, `${lv === 2 ? `<p class="num-q">${n} &minus; ${m} = ?</p>` : ''}
        <div class="sub-row">${picGroup(food, n, 'grp-big')}</div>
        <div class="num-row"><span class="num-eq"><span class="mini art">${countArt(food)}</span><span class="eq">=</span><span class="num-slot"></span></span><div class="tiles num-tiles"></div></div>`, 'Math');
      prefetch([q, String(answer), line('mathRight'), line('tryAgain')]);
      // TT eats the last few, one at a time, while he's asking.
      const pics = [...app.querySelectorAll('.sub-row .pic')], screen = screenGen;
      later(() => {
        if (screen !== screenGen) return;
        ttSay(line('ttEats'));
        pics.slice(n - m).reverse().forEach((el, k) => later(() => {
          if (screen !== screenGen) return;
          flyToTT(el); el.classList.add('eaten');
        }, k * 500));
      }, 2200);
      numAnswer({ answer, opts: numOpts(answer, nearMiss(answer, 0, 10)), slot: app.querySelector('.num-slot'), skill: 'sub', next, q: `${n} take away ${m} = ? (TT eats ${m})` });
    },
  });

  const NUM_GAMES = [['count', 'Counting', ['1-10', 'Mixed up', '11-20']], ['next', 'Number train', ['To 20', 'To 50', 'To 99']],
    ['add', 'Adding', ['To 5', 'To 10', 'Count on']], ['sub', 'TT eats', ['From 5', 'From 10', '7 - 3']]];
  const PREK_GAMES = [['count', 'Counting', ['1-3', '1-5', '1-10']], ['shape', 'Shapes', ['Colors', 'Shapes', 'Both']], ['more', 'More', ['Easy', 'To 6', 'Close']]];
  function numBook() {
    const m = learn().math;
    if (!m || !m.on) return '';
    return `<div class="numbook">${(prek() ? PREK_GAMES : NUM_GAMES).map(([k, name, lvs]) => `<div class="nb"><span class="nb-name">${name}</span><div class="nb-levels">${lvs.map((lab, lv) =>
      k === 'next' && lv > [20, 50, 99].indexOf(m.max) ? '' : `<div class="nb-lv${(m.levels || {})[k] === lv ? ' now' : ''}"><span class="wb-stars">${[0, 1, 2].map(i => `<span class="${i < ((m.stars || {})[k] || [])[lv] ? 'on' : ''}">${ICON.star}</span>`).join('')}</span>${lab}</div>`).join('')}</div></div>`).join('')}</div>`;
  }

  // ---------- her stickers around the welcome and done screens ----------
  // The stickers she put on her lunchbox (or, if it's empty, the ones she's unlocked), scattered around the
  // edges behind everything. They float a little and never block a tap.
  const DECO_SLOTS = [[4, 9, -12], [96, 8, 10], [3, 52, 8], [97, 50, -9], [5, 92, 7], [95, 91, -6], [30, 4, 6], [70, 96, -8]];
  function stickerDeco() {
    const lr = learn();
    let picks = [...new Set((lr.lunchbox || []).map(it => it.i))];
    if (!picks.length) picks = Array.from({ length: Math.min(lr.stickers || 1, STICKERS.length) }, (_, i) => i);
    const slots = DECO_SLOTS.slice(0, Math.min(innerWidth < 600 ? 4 : 8, picks.length)).filter((_, i) => !(i === 1 && manyKids()));   // the switch button sits there
    // Repeat her stickers to fill the spots when she has only a few, but don't put the same one next to itself.
    return `<div class="deco" aria-hidden="true">${slots.map(([x, y, r], k) =>
      `<div class="deco-stk" style="left:${x}%;top:${y}%;--r:${r}deg;--d:${(k * 0.7) % 3}s">${stickerSVG(picks[k % picks.length])}</div>`).join('')}</div>`;
  }

  // Who is playing: the avatars, and a corner button on the home screens to hand the iPad over.
  const avatarImg = (cls = 'maddie') => `<img class="${cls}" src="${esc(menu.avatar || 'maddie')}.svg" width="260" height="330" alt="${esc(menu.kidName)} waving and dancing" draggable="false">`;
  const manyKids = () => (menu && menu.kids || []).length > 1;
  const switchBtn = () => (manyKids() ? `<button class="who-switch" id="switch" aria-label="Someone else's turn"><span class="faces">${menu.kids.map(k => `<span class="face${k.id === menu.kidId ? ' me' : ''}"><img src="${esc(k.avatar)}.svg" alt="" draggable="false"></span>`).join('')}</span></button>` : '');
  const prek = () => menu.level === 'prek';

  // "My words" and "My lunchbox" buttons on the home screens.
  function pillsHTML(lr) {
    if (!lr.words.length || lr.challenges === 'off') return '';
    const starCount = lr.words.reduce((n, w) => n + ((lr.stars || {})[w] || 0), 0);
    return `<div class="pills"><button class="pill" id="mywords">${ICON.star}<span>${prek() ? 'My letters' : 'My words'}</span><b>${starCount}</b></button>
      <button class="pill" id="mylunchbox"><span class="pill-box">${lunchboxHTML(lr.lunchbox || [], 'tiny', lr.lunchboxColor)}</span><span>My lunchbox</span><b>${lr.stickers || 1}</b></button></div>`;
  }
  function wireHome() {
    const mw = document.getElementById('mywords');
    if (mw) mw.onclick = () => { sfx.tap(); go('words'); };
    const mlb = document.getElementById('mylunchbox');
    if (mlb) mlb.onclick = () => { sfx.tap(); go('lunchbox'); };
    ttEl().onclick = () => { ttDo('jump'); ttSay(rand(L().giggle), { speak: true }); };
    const sw = document.getElementById('switch');
    if (sw) sw.onclick = () => { sfx.back(); start(); };
    parentDoor();
  }
  function parentDoor() {
    // Parent door: press and hold the sign for 2 seconds to open the menu editor (not in the public demo).
    const sign = document.getElementById('sign');
    let hold;
    if (!window.LUNCH_DEMO) sign.addEventListener('pointerdown', () => { hold = setTimeout(() => location.href = '/admin', 2000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => sign.addEventListener(ev, () => clearTimeout(hold)));
  }

  // Lunch is already ordered, so a round is just three games for stars: a reading game, then
  // a number game (or matching), then a sentence or matching game, using foods from her menu.
  function playRound() {
    if (prek()) return prekRound();
    const before = { gained: ch.gained, stickers: ch.stickers }, first = !ch.done.has('start');
    ch.done.add('start');
    const sections = [first ? 'start' : 'school', mathOn() ? 'fruit' : 'main', mathOn() ? 'main' : 'snack'];
    const lists = [['lunch', 'mains'], ['fruit', 'fruits'], ['treat', 'treats'], ['snack', 'snacks']].filter(([, k]) => (menu[k] || []).length >= 2);
    const step = k => {
      if (k >= sections.length) return SCREENS.played(before);
      const section = sections[k], [cat, key] = lists.length ? rand(lists) : [null, null];
      const items = key ? menu[key] : [];
      const ctx = { section, items, picked: items.length ? rand(items) : null, cat };
      const plan = planFor(section);
      const type = plan.find(t => t !== ch.last && CH_OK[t](ctx)) || plan.find(t => CH_OK[t](ctx));
      if (!type) return step(k + 1);
      ch.last = type;
      if (MATH_GAMES.includes(type)) (ch.mathPlayed = ch.mathPlayed || new Set()).add(type);
      current = 'welcome';   // the back arrow in a game goes home
      CH[type](ctx, () => step(k + 1));
    };
    step(0);
  }

  // ---------- preschool games (level 'prek') ----------
  // Nothing here needs reading: TT asks, and every answer is a big tap.
  //   letter - find the letter TT names (her own name's letters first)
  //   pic    - find the food TT names among pictures; its word appears once she finds it
  //   count  - tap each picture and TT counts along, then find that number
  //   shape  - find a color, then a shape, then a colored shape
  //   more   - which group has more
  const LOOKALIKE = ['MNW', 'EFL', 'IJL', 'OQCGD', 'BPR', 'VUY', 'KX', 'SZ', 'TI', 'AH'];
  const alike = (a, b) => LOOKALIKE.some(g => g.includes(a) && g.includes(b));
  // She works on six letters at a time; a new one joins when one reaches 3 stars. Now and then an old one comes back.
  function pickLetter() {
    const lr = learn(), st = lr.stars || {};
    const learning = lr.words.filter(w => (st[w] || 0) < 3).slice(0, 6), known = lr.words.filter(w => (st[w] || 0) >= 3);
    if (!ch.used.size && learning.includes(lr.wordOfDay)) return lr.wordOfDay;
    const fresh = learning.filter(w => !ch.used.has(w));
    if (known.length && (!learning.length || Math.random() < 0.2)) return rand(known);
    return rand(fresh.length ? fresh : learning);
  }
  const shapeSVG = (shape, fill) => {
    const el = { circle: '<circle cx="50" cy="50" r="40"/>', square: '<rect x="13" y="13" width="74" height="74" rx="5"/>', triangle: '<path d="M50 10 92 86H8z"/>',
      star: '<path d="M50 6 63 37 96 40 71 62 79 95 50 77 21 95 29 62 4 40 37 37z"/>', heart: '<path d="M50 90C8 60 4 38 12 25 22 10 42 12 50 28 58 12 78 10 88 25 96 38 92 60 50 90z"/>' }[shape];
    return `<svg viewBox="0 0 100 100" fill="${fill}" stroke="#3d2b1f" stroke-width="3.5" stroke-linejoin="round" aria-hidden="true">${el}</svg>`;
  };
  Object.assign(CH, {
    letter(ctx, next) {
      const target = pickLetter();
      ch.used.add(target);
      const opts = shuffle([target, ...shuffle(TTLINES.LETTERS.filter(l => l !== target && !alike(l, target))).slice(0, 2)]);
      const ask = TTLINES.letterQ(target);
      chFrame('Find the letter!', ask, `<div class="tiles n3 pk">${opts.map((l, i) => `<button class="tile" style="--i:${i}" data-v="${l}">${l}</button>`).join('')}</div>`);
      quiz({ target, isRight: v => v === target, trick: target, next, game: 'letter', q: `Find the letter ${target}`, ask, cheer: TTLINES.letterIs(target), yay: 'pkRight' });
    },
    pic(ctx, next) {
      const items = shuffle(ctx.items).slice(0, 3), target = rand(items);
      chFrame('Find the food!', [line('pkFood'), target.name], `<div class="tiles n3 pk pics">${items.map((it, i) => `<button class="tile" style="--i:${i}" data-v="${esc(it.id)}" data-label="${esc(it.name)}" aria-label="picture ${i + 1}">
          <span class="tile-pic">${artFor(it)}</span><span></span></button>`).join('')}</div>`);
      quiz({ target: target.name, isRight: v => v === target.id, next, game: 'pic', q: `Find the ${target.name} (pictures)`, yay: 'pkRight' });
    },
    shape(ctx, next) {
      const lv = mathLevel('shape'), C = Object.keys(TTLINES.COLORS), S = TTLINES.SHAPES;
      let opts, name;
      do {
        const c = shuffle(C), s = shuffle(S);
        opts = lv === 0 ? [0, 1, 2].map(i => ({ c: c[i], s: s[0] }))
          : lv === 1 ? [0, 1, 2].map(i => ({ c: c[0], s: s[i] }))
          : [{ c: c[0], s: s[0] }, { c: c[0], s: s[1] }, { c: c[1], s: s[0] }];   // the wrong ones each match on one thing
        name = lv === 0 ? opts[0].c : lv === 1 ? opts[0].s : `${opts[0].c} ${opts[0].s}`;
        // Red, orange and yellow sit close together, so they never share a screen.
      } while (name === ch.lastShape || opts.filter(o => ['red', 'orange', 'yellow'].includes(o.c)).map(o => o.c).filter((c, i, a) => a.indexOf(c) === i).length > 1);
      ch.lastShape = name;
      const right = opts[0], ask = TTLINES.findQ(lv === 0 ? name + ' one' : name);
      chFrame(lv === 0 ? 'Find the color!' : 'Find the shape!', ask, `<div class="tiles n3 pk pics">${shuffle(opts).map((o, i) => `<button class="tile" style="--i:${i}" data-v="${o.c}-${o.s}" data-label="${lv === 0 ? o.c : lv === 1 ? o.s : `${o.c} ${o.s}`}" aria-label="picture ${i + 1}">
          <span class="tile-pic">${shapeSVG(o.s, TTLINES.COLORS[o.c])}</span><span></span></button>`).join('')}</div>`, 'Math');
      quiz({ target: name, isRight: v => v === `${right.c}-${right.s}`, skill: 'shape', next, game: 'shape', q: ask, ask, cheer: TTLINES.thatIs(name), yay: 'pkRight' });
    },
    more(ctx, next) {
      const lv = mathLevel('more'), food = mathFood(ctx), max = [6, 6, TTLINES.MORE_MAX][lv];
      let big, few;
      do {
        big = rint(lv === 2 ? 3 : 4, max);
        few = lv === 0 ? rint(1, big - 3) : lv === 1 ? big - rint(2, 3) : big - rint(1, 2);
      } while (few < 1 || ch.lastMore === `${big}/${few}`);
      ch.lastMore = `${big}/${few}`;
      const ask = line('pkMore');
      chFrame('Which has more?', ask, `<div class="tiles n2 pk groups">${shuffle([big, few]).map((n, i) => `<button class="tile" style="--i:${i}" data-v="${n}" data-label="${n}" aria-label="group ${i + 1}">${picGroup(food, n)}</button>`).join('')}</div>`, 'Math');
      quiz({ target: String(big), isRight: v => +v === big, skill: 'more', next, game: 'more', q: `Which has more, ${Math.min(big, few)} or ${Math.max(big, few)}?`, ask, cheer: TTLINES.moreIs(big, few), yay: 'pkRight' });
    },
  });
  // Counting for a 3-year-old: TT says each number as she taps, then she finds that number.
  function prekCount(ctx, next) {
    const food = mathFood(ctx), max = [3, 5, 10][mathLevel('count')];
    let n;
    do { n = rint([1, 2, 4][mathLevel('count')], max); } while (n === lastNum.count);
    lastNum.count = n;
    chFrame('Count them!', line('pkCount'), `<div class="cnt-field pk-count" style="--c:${Math.min(5, n)}">${Array.from({ length: n }, (_, i) => `<button class="cnt" data-i="${i}" aria-label="count"><span class="art">${countArt(food)}</span><b></b></button>`).join('')}</div>
      <div class="num-row"><span class="num-eq"><span class="num-slot"></span></span><div class="tiles num-tiles"></div></div>`, 'Math');
    const ask = TTLINES.numberQ(n);
    prefetch([...Array.from({ length: n }, (_, i) => String(i + 1)), ask]);
    let counted = 0;
    app.querySelectorAll('.cnt[data-i]').forEach(el => el.onclick = () => {
      if (el.classList.contains('on')) return;
      counted++; el.classList.add('on'); el.querySelector('b').textContent = counted; sfx.tap();
      say(counted === n ? [String(counted), ask] : String(counted));
    });
    numAnswer({ answer: n, opts: numOpts(n, nearMiss(n, 1, Math.max(3, max))), slot: app.querySelector('.num-slot'), skill: 'count', next, q: `Count the ${food.name}: ${n}` });
  }
  // A round is three games: a letter, a number or shape game, then a food picture or another number game.
  function prekRound() {
    const before = { gained: ch.gained, stickers: ch.stickers };
    const lists = ['mains', 'fruits', 'treats', 'snacks'].map(k => menu[k] || []).filter(l => l.length >= 3);
    const played = ch.mathPlayed = ch.mathPlayed || new Set();
    const math = mathOn() ? shuffle(['count', 'shape', 'more']).sort((a, b) => played.has(a) - played.has(b)) : ['letter', 'letter'];
    const games = ['letter', math[0], lists.length && Math.random() < 0.6 ? 'pic' : math[1]].filter(g => lists.length || !['pic', 'count', 'more'].includes(g));
    const step = k => {
      if (k >= games.length) return SCREENS.played(before);
      const items = lists.length ? rand(lists) : [];
      if (mathOn() && games[k] !== 'letter' && games[k] !== 'pic') { if (played.size >= 3) played.clear(); played.add(games[k]); }
      current = 'welcome';
      CH[games[k]]({ section: 'play', items, picked: null }, () => step(k + 1));
    };
    step(0);
  }

  // ---------- screens ----------
  const SCREENS = {
    // Shown first when there is more than one kid, and whenever the iPad has been put down for a while.
    who() {
      editing = false; savedSnack = null; pick = {}; stack = []; current = 'who';
      frame({
        title: '', back: false, hear: false, speak: line('whoQ'),
        body: `<div class="who"><div class="sign" id="sign"><h2>Who's playing?</h2></div>
          <div class="who-row">${menu.kids.map((k, i) => `<button class="who-card" data-kid="${esc(k.id)}" style="--i:${i}"><img src="${esc(k.avatar)}.svg" width="260" height="330" alt="" draggable="false"><span>${esc(k.name)}</span></button>`).join('')}</div></div>`,
      });
      parentDoor();
      let chosen = false;
      app.querySelectorAll('.who-card').forEach(el => el.onclick = async () => {
        if (chosen) return; chosen = true;
        sfx.yes(); el.classList.add('picked');
        const screen = screenGen;
        try {
          const m = await loadMenu(el.dataset.kid);
          if (screen !== screenGen) return;
          kidId = el.dataset.kid; menu = m;
          warmClips(); SCREENS.welcome();
        } catch (e) { if (screen === screenGen) start(); }
      });
    },

    // Home for a kid who doesn't order lunch: just the games.
    playHome() {
      const tint = Object.values(TTLINES.COLORS);
      frame({
        title: '', back: false, corner: false, hear: false,
        speak: [line('hello'), line('letsPlay')],
        body: `${stickerDeco()}${switchBtn()}<div class="welcome play-home">
            <div class="sign" id="sign"><span class="book-title">${esc(menu.kidName)}’s Sticker Book</span><h2>Hi ${esc(menu.kidName)}!</h2><p>Let's play!</p></div>
            ${ttHTML('tt-hero wave', esc(line('helloBubble')))}
            <div class="parade name-tiles" aria-hidden="true">${menu.kidName.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 9).split('').map((l, i) => `<b style="--t:${tint[i % tint.length]}">${l}</b>`).join('')}</div>
            <div class="go"><button class="big pulse" id="play">${ICON.star} Play!</button>${pillsHTML(learn())}</div>
          </div>`,
      });
      const play = document.getElementById('play');
      play.onclick = () => { if (play.disabled) return; play.disabled = true; sfx.yes(); playRound(); };
      wireHome();
    },

    welcome() {
      editing = false; savedSnack = null; pick = {}; stack = ['welcome']; current = 'welcome';
      ch = { done: new Set(), used: new Set(), last: null, gained: 0, stickers: 0 };
      if (menu.lunch === false) return SCREENS.playHome();
      if (menu.ordered) return SCREENS.allSet();
      const lr = learn();
      const when = menu.forLabel;
      const parade = ['tacos', 'apple', 'goldfish', 'pbj', 'strawberries'].map(k => `<span>${ART[k]}</span>`).join('');
      frame({
        title: '', back: false, corner: false, hear: false,
        speak: [line('hello'), line('letsPick')],
        body: `${stickerDeco()}${switchBtn()}<div class="welcome">
            <div class="sign" id="sign"><span class="book-title">${esc(menu.kidName)}’s Sticker Book</span><h2>Hi ${esc(menu.kidName)}!</h2><p>Let's pick your lunch for ${esc(when)}!</p></div>
            ${ttHTML('tt-hero wave', esc(unlocked ? line('helloBubble') : (menu.wiseguy ? 'Ay, tap me!' : 'Tap me!')))}
            <div class="parade">${parade}</div>
            <div class="go"><button class="big pulse" id="start">Let's go!</button>${pillsHTML(lr)}</div>
          </div>`,
      });
      let starting = false;
      document.getElementById('start').onclick = async () => {
        if (starting) return; starting = true;   // ignore a second excited tap while the menu is checked
        sfx.yes();
        // The iPad may have sat on this screen since yesterday: check the day before starting.
        const fresh = await loadMenu().catch(() => null);
        if (fresh) {
          const changed = fresh.forDate !== menu.forDate || !!fresh.ordered;   // or lunch got ordered meanwhile
          menu = fresh;
          if (changed) return SCREENS.welcome();
        }
        challengeThen('start', { section: 'start' }, () => menu.schoolLunch ? go('school') : flow.afterSchool());
      };
      wireHome();
    },

    // Lunch for this day is already sent (one order a day). Show what she picked, and she can still
    // play the reading and number games for stars. It unlocks when the next school day's menu comes up.
    allSet() {
      const lr = learn(), canPlay = lr.words.length && lr.challenges !== 'off';
      frame({
        title: '', back: false, corner: false, hear: false,
        speak: [line('allSet'), canPlay ? line('playQ') : line('doneBye')],
        body: `${stickerDeco()}${switchBtn()}<div class="welcome all-set">
            <div class="sign" id="sign"><span class="book-title">${esc(menu.kidName)}’s Sticker Book</span><h2>All set, ${esc(menu.kidName)}!</h2><p>Your lunch for ${esc(menu.forLabel)} is packed.</p></div>
            ${ttHTML('tt-hero wave', esc(line('allSetBubble')))}
            <div class="parade packed">${menu.ordered.items.map(it => `<span>${artFor(it)}</span>`).join('')}</div>
            <div class="go">${canPlay ? `<button class="big pulse" id="play">${ICON.star} Play for stars</button>` : ''}${pillsHTML(lr)}</div>
          </div>`,
      });
      const play = document.getElementById('play');
      if (play) play.onclick = async () => {
        if (play.disabled) return; play.disabled = true;
        sfx.yes();
        // A parent may have cleared the order, or the day rolled over: check before playing.
        const fresh = await loadMenu().catch(() => null);
        if (fresh) {
          const changed = fresh.forDate !== menu.forDate || !fresh.ordered;
          menu = fresh;
          if (changed) return SCREENS.welcome();
        }
        playRound();
      };
      wireHome();
    },

    // After a round of games: cheer, then play again or go home.
    played(before) {
      stack = []; current = 'played';
      const stars = ch.gained - before.gained, stickers = ch.stickers - before.stickers;
      frame({
        title: '', back: false, corner: false, hear: false,
        speak: [line('playDone'), line('playMore')],
        body: `${stickerDeco()}<div class="done played">
          <div class="done-text">
            <div class="stamp">GREAT PLAYING</div>
            <h2>Great playing, ${esc(menu.kidName)}!</h2>
            ${stickers ? `<div class="got-stars${ch.sparkly ? ' sparkly-chip' : ''}">${ICON.star}<span>${ch.sparkly ? 'New SPARKLY sticker for your lunchbox!' : 'New sticker for your lunchbox!'}</span></div>` : ''}
            ${stars ? `<div class="got-stars">${ICON.star}<span>+${stars} new ${stars === 1 ? 'star' : 'stars'}!</span></div>` : ''}
          </div>
          <div class="done-go"><button class="big pulse" id="more">${ICON.star} Play again</button><button class="link" id="home">All done</button></div>
          <div class="buddies">${avatarImg()}
          ${ttHTML('dance', esc(line('doneBubble')))}<span class="friend-heart">${ICON.heart}</span></div>
        </div>`,
      });
      sfx.win(); if (stars || stickers) confetti();
      document.getElementById('more').onclick = () => { sfx.tap(); playRound(); };
      document.getElementById('home').onclick = () => { sfx.tap(); start(); };
      later(start, 60000);
    },

    school(dir) {
      const s = menu.schoolLunch;
      frame({
        title: `School lunch ${esc(menu.forLabel)}`, dir,
        speak: [line('schoolIs'), s.name, line('wantIt')],
        // Big check and X: she can't read the labels yet, so yes/no is the clearest choice.
        body: `<div class="school">
            <div class="card"><div class="art">${artFor(s)}</div>${readable(s.name, 'div', 'word')}</div>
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
        afterSpeech(() => challengeThen('school', { section: 'school' }, () => go(menu.snacks.length ? 'snack' : 'summary')), 1400);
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
          afterSpeech(() => challengeThen('school', { section: 'school' }, flow.afterSchool), 1300);
        }
      };
    },

    togo(dir) {
      chooser({
        key: 'togo', section: 'school', items: togos(), title: 'On the Go lunch', speak: line('togoQ'), dir,
        extra: { id: 'pack', name: 'Pack my lunch', none: true, lineKey: 'packIt', image: null, art: null },
        next: item => {
          if (item.none) { pick.route = 'pack'; pick.buying = false; flow.afterSchool(); }
          else { pick.route = 'togo'; pick.buying = true; go(menu.snacks.length ? 'snack' : 'summary'); }
        },
      });
      // "Pack my lunch" shows her own lunchbox, stickers and all.
      const last = app.querySelector('.card:last-child .art'); if (last) last.innerHTML = lunchboxHTML(learn().lunchbox || [], 'on-card', learn().lunchboxColor);
    },

    main(dir) {
      pick.buying = false; pick.route = 'pack';
      chooser({ key: 'main', cat: 'lunch', items: menu.mains, title: 'What do you want for lunch?', speak: line('mainQ'), next: flow.afterMain, dir });
    },
    fruit(dir) {
      chooser({ key: 'fruit', cat: 'fruit', items: menu.fruits, title: 'Pick a fruit!', speak: line('fruitQ'), next: flow.afterFruit, dir });
    },
    treat(dir) {
      chooser({
        key: 'treat', cat: 'treat', items: menu.treats, title: 'Want a treat?', speak: line('treatQ'), next: flow.afterTreat, dir,
        extra: { id: 'none', name: 'No thanks', none: true, image: null, art: null },
      });
      // An empty plate is a valid choice.
      const last = app.querySelector('.card:last-child .art'); if (last) last.innerHTML = ICON.none;
    },
    snack(dir) {
      if (savedSnack && dir !== 'back' && !editing) {
        pick.snack = savedSnack; savedSnack = null; return go('summary');
      }
      chooser({ key: 'snack', cat: 'snack', items: menu.snacks, title: 'Pick a snack!', speak: line('snackQ'), next: () => go('summary'), dir });
    },

    summary(dir) {
      const rows = compartments().filter(r => r.item);
      frame({
        title: "Here's your order!", dir,
        speak: [line('orderIntro'), ...rows.map(r => r.item.name), line('tapSend')],
        body: `<div class="change-tip">Tap a picture to change it</div>${packBox(true)}
          <div class="actions">
            <button class="big pulse" id="send">${ICON.send} Send it!</button>
            <div class="error" id="err" hidden></div>
            <button class="link" id="over">${ICON.reset} Start over</button>
          </div>`,
      });
      later(() => { ttDo('wave'); ttSay(line('yummy')); }, 700);
      document.getElementById('over').onclick = () => { sfx.back(); SCREENS.welcome(); };
      const btn = document.getElementById('send');
      const box = app.querySelector('.review');
      box.querySelectorAll('.well').forEach(well => well.onclick = () => {
        if (btn.disabled) return;
        const key = well.dataset.slot;
        sfx.tap(); stopSpeech();
        if (key === 'school' || key === 'togo') {
          // Changing the lunch route also changes which sides are available.
          savedSnack = pick.snack; stack = ['welcome']; pick = {}; go('school', 'back');
        } else {
          editing = true; current = key; SCREENS[key]('back');
        }
      });
      btn.onclick = async () => {
        const screen = screenGen;
        document.getElementById('err').hidden = true;
        btn.disabled = true; btn.classList.remove('pulse'); btn.textContent = 'Sending...';
        // While it sends, she can't leave the screen (an answer arriving later would jump screens).
        stopNudge();
        document.getElementById('over').hidden = true; document.getElementById('back').classList.add('hide');
        sfx.tap();
        try {
          box.classList.add('closed');
          const r = await fetch('api/order', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000),
            body: JSON.stringify({
              forDate: menu.forDate, buying: !!pick.buying, togo: pick.route === 'togo' && pick.togo ? pick.togo.id : null,
              main: pick.main && pick.main.id, fruit: pick.fruit && pick.fruit.id,
              treat: pick.treat && pick.treat.id, snack: pick.snack && pick.snack.id,
            }),
          });
          if (screen !== screenGen) return;
          if (r.status === 409 || r.status === 423) return refresh();   // an old day's menu, or lunch was already ordered
          if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.status);
          await new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350));
          if (screen !== screenGen) return;
          box.classList.add('delivered');
          if (matchMedia('(prefers-reduced-motion: reduce)').matches) go('done');
          else later(() => go('done'), 1050);
        } catch (e) {
          if (screen !== screenGen) return;
          box.classList.remove('closed');
          btn.disabled = false; btn.textContent = 'Try again'; btn.classList.add('pulse');
          document.getElementById('over').hidden = false; document.getElementById('back').classList.remove('hide');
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
        body: `${stickerDeco()}<div class="done">
          <div class="done-text">
            <div class="stamp">ORDER PLACED</div>
            <h2>Great job, ${esc(menu.kidName)}!</h2>
            ${readable(line('done2'), 'p')}
            ${ch.stickers ? `<div class="got-stars${ch.sparkly ? ' sparkly-chip' : ''}">${ICON.star}<span>${ch.sparkly ? 'New SPARKLY sticker for your lunchbox!' : 'New sticker for your lunchbox!'}</span></div>` : ''}
            ${ch.gained ? `<div class="got-stars">${ICON.star}<span>+${ch.gained} new ${ch.gained === 1 ? 'star' : 'stars'} tonight!</span></div>` : ''}
          </div>
          <div class="done-go"><button class="big" id="home">All done</button></div>
          <div class="buddies">${avatarImg()}
          ${ttHTML('dance', esc(line('doneBubble')))}<span class="friend-heart">${ICON.heart}</span></div>
        </div>`,
      });
      sfx.win(); confetti();
      document.getElementById('home').onclick = () => { sfx.tap(); start(); };
      later(start, 25000);
    },

    // Her lunchbox: drag stickers from the tray onto it, drag them around, tap to spin, drag off to remove.
    lunchbox(dir) {
      const lr = learn(), have = Math.min(lr.stickers || 1, STICKERS.length);
      let items = (lr.lunchbox || []).map(it => ({ ...it })), color = lr.lunchboxColor || 'purple';
      const toNext = lr.words.length ? Math.min(...lr.words.filter(w => (lr.stars[w] || 0) < 3).map(w => 3 - (lr.stars[w] || 0)).concat([99])) : 99;
      frame({
        title: 'My lunchbox', speak: line('lunchboxQ'), dir, nudge: false,
        body: `<div class="lunchbox-screen">
            <div class="lb-stage">${lunchboxHTML(items, 'lb-big', color)}</div>
            <div class="lb-side">
              <div class="lb-colors">${Object.keys(LUNCHBOX_COLORS).map(c => `<button class="swatch${c === color ? ' on' : ''}" data-c="${c}" style="--c:${LUNCHBOX_COLORS[c][0]}" aria-label="${c}"></button>`).join('')}</div>
              <p class="lb-hint">${have >= STICKERS.length ? 'You have every sticker!' : `Get 3 stars on a ${prek() ? 'letter' : 'word'}${mathOn() ? ' or a number game' : ''} for a new sticker!${toNext < 99 ? ` <b>${toNext} more ${toNext === 1 ? 'star' : 'stars'}</b> to go.` : ''}`}</p>
              <div class="lb-tray">${STICKERS.map((s, i) => i < have
                ? `<button class="tray-stk${items.some(it => it.i === i) ? ' used' : ''}" data-i="${i}" aria-label="sticker">${stickerSVG(i)}</button>`
                : `<div class="tray-stk locked${isSparkly(i) ? ' secret' : ''}" aria-hidden="true">${stickerSVG(i)}${isSparkly(i) ? twinkleSVG : ''}</div>`).join('')}</div>
            </div>
          </div>`,
      });
      const box = app.querySelector('.lb-stage .lbox');
      let saveT = null;
      const save = () => {
        menu.learning.lunchbox = items; menu.learning.lunchboxColor = color;
        clearTimeout(saveT);
        const url = forKid('api/lunchbox');   // fixed now, in case the iPad changes hands before it saves
        saveT = setTimeout(() => fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, color }) }).catch(() => {}), 500);
      };
      const draw = () => {
        box.querySelectorAll('.lb-stk').forEach(n => n.remove());
        box.insertAdjacentHTML('beforeend', items.map((it, k) => `<div class="lb-stk" data-k="${k}" style="left:${it.x}%;top:${it.y}%;--r:${it.r}deg">${stickerSVG(it.i)}</div>`).join(''));
        box.querySelectorAll('.lb-stk').forEach(wire);
        // Stickers already on the lunchbox look used in the tray (one of each).
        app.querySelectorAll('.tray-stk[data-i]').forEach(t => t.classList.toggle('used', items.some(it => it.i === +t.dataset.i)));
      };
      // Where a finger is, in percent of the lunchbox (null if it's off the lunchbox).
      const spot = (x, y) => {
        const b = box.getBoundingClientRect(), px = (x - b.left) / b.width * 100, py = (y - b.top) / b.height * 100;
        return px >= 2 && px <= 98 && py >= 8 && py <= 98 ? { x: Math.round(px * 10) / 10, y: Math.round(py * 10) / 10 } : null;
      };
      // Shared finger tracking: a ghost sticker follows the finger; onEnd gets where it was let go.
      function track(e, el, onEnd, onTap) {
        const sx = e.clientX, sy = e.clientY, r = el.getBoundingClientRect();
        let ghost = null;
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
        const move = ev => {
          if (!ghost) {
            if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
            ghost = document.createElement('div'); ghost.className = 'stk-ghost'; ghost.innerHTML = el.querySelector('svg').outerHTML;
            const size = Math.max(r.width, box.getBoundingClientRect().width * 0.2);
            Object.assign(ghost.style, { width: size + 'px', height: size + 'px' });
            document.body.appendChild(ghost); el.classList.add('lifted');
          }
          ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
          box.classList.toggle('drop-over', !!spot(ev.clientX, ev.clientY));
        };
        const up = ev => {
          el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
          box.classList.remove('drop-over'); el.classList.remove('lifted');
          if (!ghost) return onTap && onTap();
          ghost.remove();
          onEnd(spot(ev.clientX, ev.clientY));
        };
        el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      }
      // A sticker already on the lunchbox: drag to move, drag off to peel it off, tap to spin it.
      function wire(n) {
        n.style.touchAction = 'none';
        n.addEventListener('pointerdown', e => {
          const k = +n.dataset.k;
          track(e, n, at => {
            if (at) { items[k].x = at.x; items[k].y = at.y; sfx.tap(); }
            else { items.splice(k, 1); sfx.back(); }
            draw(); save();
          }, () => { items[k].r = ((items[k].r + 30 + 180) % 360) - 180; sfx.tap(); draw(); save(); });
        });
      }
      // Paint the lunchbox: tap a color.
      app.querySelectorAll('.swatch').forEach(b => b.onclick = () => {
        color = b.dataset.c; sfx.tap(); ttDo('jump');
        box.querySelector('.lbox-art').outerHTML = lunchboxSVG(color);
        app.querySelectorAll('.swatch').forEach(x => x.classList.toggle('on', x === b));
        save();
      });
      app.querySelectorAll('.tray-stk:not(.locked)').forEach(t => {
        t.style.touchAction = 'none';
        t.addEventListener('pointerdown', e => {
          const i = +t.dataset.i;
          // Only one of each sticker. Dragging from the tray puts it wherever she lets go (or moves it there
          // if it's already on); a tap drops a new one in a random spot, or wiggles the one that's already on.
          const add = at => {
            if (!at) return;
            const k = items.findIndex(it => it.i === i);
            if (k >= 0) { items[k].x = at.x; items[k].y = at.y; sfx.tap(); }
            else { items.push({ i, x: at.x, y: at.y, r: Math.round(Math.random() * 30 - 15) }); sfx.yes(); ttDo('jump'); }
            draw(); save();
          };
          const tap = () => {
            const k = items.findIndex(it => it.i === i);
            if (k < 0) return add({ x: 20 + Math.random() * 60, y: 35 + Math.random() * 50 });
            sfx.tap(); ttSay(line('stickerUsed'), { speak: true });
            const el = box.querySelector(`.lb-stk[data-k="${k}"]`);
            if (el) { el.classList.remove('wiggle'); void el.offsetWidth; el.classList.add('wiggle'); }
          };
          track(e, t, add, tap);
        });
      });
      draw();
    },

    // Her word book: every trick word with up to 3 stars. Tap a word to hear TT say it.
    // With math on, the number games show their stars too: 3 levels each, 3 stars per level.
    words(dir) {
      const lr = learn(), st = lr.stars || {};
      frame({
        title: prek() ? 'My letters' : 'My words', speak: line(prek() ? 'myLetters' : 'myWords'), dir, nudge: false,
        body: `<div class="wordbook">${lr.words.map((w, i) => `<button class="wb${(st[w] || 0) >= 3 ? ' gold' : ''}" style="--i:${i}" data-w="${esc(w)}">
            ${readable(w, 'span', 'wb-word')}<span class="wb-stars">${[0, 1, 2].map(k => `<span class="${k < (st[w] || 0) ? 'on' : ''}">${ICON.star}</span>`).join('')}</span></button>`).join('')}</div>${numBook()}`,
      });
      if (!prek()) prefetch(lr.words);
      app.querySelectorAll('.wb').forEach(el => el.onclick = () => {
        sfx.tap(); say(prek() ? TTLINES.letterIs(el.dataset.w) : el.dataset.w);
        el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      });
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

  // ---------- the test copy ----------
  // On /test/ a tag in the corner says so, and starts it over with a fresh copy of the real progress.
  if (/^\/test\//.test(location.pathname)) {
    document.title = 'TEST Lunch Counter';
    const tag = document.createElement('div');
    tag.className = 'test-tag';
    tag.innerHTML = '<b>Test copy.</b> Nothing here is saved or sent. <button type="button">Start over</button>';
    tag.querySelector('button').onclick = async () => { await fetch('api/reset', { method: 'POST' }).catch(() => {}); location.reload(); };
    document.body.appendChild(tag);
  }

  // ---------- boot ----------
  // Reload the menu each time we return to the welcome screen so admin edits show up.
  const forKid = path => path + (menu && menu.kidId ? '?kid=' + encodeURIComponent(menu.kidId) : '');
  const loadMenu = async (id = kidId) => { const r = await fetch('api/menu' + (id ? '?kid=' + encodeURIComponent(id) : ''), { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); };
  // Warm up today's fixed lines (only the current day's versions of the {when} lines).
  function warmClips() {
    const days = /\b(tomorrow|Monday|Tuesday|Wednesday|Thursday|Friday)\b/;
    prefetch([...TTLINES.fixedPhrases(menu.wiseguy ? 'wiseguy' : 'normal', menu.kidName)].filter(t => !days.test(t) || t.includes(menu.forLabel)));
  }
  // start() goes back to "Who's playing?" (or straight home when there's only one kid);
  // refresh() reloads the same kid's home screen.
  const start = () => { kidId = null; return refresh(); };
  async function refresh() {
    const id = kidId;
    try {
      const m = await loadMenu(id);
      if (id !== kidId) return;   // she picked someone while this was loading
      menu = m;
      if (!kidId && manyKids()) return SCREENS.who();
      warmClips();
      SCREENS.welcome();
    } catch (e) {
      app.innerHTML = `<section class="screen"><p class="error">Can't reach the lunch counter. Check the Wi-Fi!</p>
        <button class="big" onclick="location.reload()">Try again</button></section>`;
    }
  }
  start();
  // With more than one kid, an iPad nobody has touched for 5 minutes goes back to "Who's playing?",
  // even in the middle of a game, so the next kid's answers don't count as this one's.
  const IDLE_MS = 5 * 60e3;
  let lastTouch = Date.now();
  const putDown = () => manyKids() && current !== 'who' && Date.now() - lastTouch > IDLE_MS;
  document.addEventListener('pointerdown', () => { lastTouch = Date.now(); }, { capture: true });
  setInterval(() => { if (!document.hidden && putDown()) { lastTouch = Date.now(); start(); } }, 15e3);
  // Coming back to the iPad (or sitting on a home screen a long time): refresh tomorrow's menu.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (onHome() || putDown())) start(); });
  const onHome = () => current === 'who' || !!app.querySelector('.welcome');
  setInterval(() => { if (onHome() && !document.hidden) start(); }, 30 * 60e3);
})();
