(function () {
  const $ = id => document.getElementById(id);
  const LISTS = [
    { key: 'mains', title: 'Packed lunch', hint: 'Shown when she taps the red X on school lunch.' },
    { key: 'fruits', title: 'Fruit' },
    { key: 'treats', title: 'Treats', hint: 'A "No thanks" choice is added automatically.' },
    { key: 'snacks', title: 'Snacks' },
  ];
  const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
  let pin = localStorage.getItem('lunchPin') || '';
  let menu = null, nextDay = null, today = null, days = 15, dirty = false;

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600); }
  function setDirty(v = true) { dirty = v; $('dirty').hidden = !v; $('save').disabled = !v; }

  // ---------- tabs: #today, #menu, #report, #learning, #settings ----------
  const TABS = ['today', 'menu', 'report', 'learning', 'settings'];
  function route() {
    const tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
    TABS.forEach(t => { $('panel-' + t).hidden = t !== tab; });
    document.querySelectorAll('#tabs a').forEach(a => { const on = a.dataset.tab === tab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if ((tab === 'report' || tab === 'today') && menu) loadReport();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  // ---------- which kid the Report card and Words & math tabs are about ----------
  let kid = 'maddie';
  const kids = () => [{ id: 'maddie', name: menu.kidName || 'Maddie', avatar: 'maddie' }, ...(menu.kids || [])];
  // Her settings: the first kid's are on the menu itself, everyone else's are on her entry in menu.kids.
  const cfg = () => (kid === 'maddie' ? menu : menu.kids.find(k => k.id === kid) || menu);
  const isPrek = () => kid !== 'maddie';
  function renderKidbars() {
    const list = kids().filter(k => !k.off || k.id === kid);
    document.querySelectorAll('.kidbar').forEach(bar => {
      bar.hidden = list.length < 2;
      bar.innerHTML = `<div class="seg" role="group" aria-label="Kid">${list.map(k => `<button data-kid="${esc(k.id)}" class="${k.id === kid ? 'on' : ''}" aria-pressed="${k.id === kid}">${esc(k.name)}</button>`).join('')}</div>`;
      bar.querySelectorAll('button').forEach(b => b.onclick = () => pickKid(b.dataset.kid));
    });
  }
  function pickKid(id) { kid = id; learning = learningBy[kid] || null; renderKidbars(); renderReading(); renderMath(); if (!$('panel-report').hidden) loadReport(); }

  // Report card data, fetched fresh each time the tab opens (she may have played since).
  let reportRun = 0;
  async function loadReport() {
    const run = ++reportRun, report = id => api('/api/admin/report?kid=' + encodeURIComponent(id));
    try {
      if (!$('panel-report').hidden) {
        const d = await report(kid);
        if (run === reportRun) AdminReport.render($('report'), d);   // skip it if she switched kids meanwhile
        return;
      }
      const shown = kids().filter(k => !k.off), all = await Promise.all(shown.map(k => report(k.id)));
      if (run !== reportRun) return;
      const box = $('today-report'); box.innerHTML = '';
      all.forEach(d => {
        const el = document.createElement('div'); el.className = 'today-kid'; box.appendChild(el);
        const body = document.createElement('div');
        if (all.length > 1) { const h = document.createElement('h4'); h.textContent = d.kidName; el.appendChild(h); }
        el.appendChild(body); AdminReport.today(body, d);
        const a = body.querySelector('a[href="#report"]'); if (a) a.onclick = () => pickKid(d.kidId);
      });
    } catch (e) { $($('panel-report').hidden ? 'today-report' : 'report').innerHTML = `<section><p class="empty">${esc(e.message)}</p></section>`; }
  }
  window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  async function api(path, opts = {}) {
    const r = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin, ...(opts.headers || {}) } });
    const body = await r.json().catch(() => ({}));
    if (r.status === 401) { showLogin(); throw new Error('Wrong PIN'); }
    if (!r.ok) throw new Error(body.error || `Error ${r.status}`);
    return body;
  }

  function showLogin() { $('ui').hidden = true; $('login').hidden = false; $('pin').focus(); }
  $('go').onclick = async () => { pin = $('pin').value.trim(); try { await load(); localStorage.setItem('lunchPin', pin); } catch (e) { toast(e.message); } };
  $('pin').onkeydown = e => { if (e.key === 'Enter') $('go').click(); };

  async function load() {
    const data = await api('/api/admin/menu');
    menu = data.menu; nextDay = data.nextDay; today = data.today;
    learningBy = data.learning; learning = learningBy[kid] || null; photoMaker = data.photoMaker;
    const opts = (list, val) => list.map(v => `<option value="${v.id}" ${v.id === val ? 'selected' : ''}>${esc(v.name)}</option>`).join('');
    $('ttVoice').innerHTML = opts(data.voices.normal, menu.ttVoice || data.voices.normal[0].id);
    $('wiseguyVoice').innerHTML = opts(data.voices.wiseguy, menu.wiseguyVoice || data.voices.wiseguy[0].id);
    $('tts-status').textContent = data.tts
      ? 'TT talks with ElevenLabs voices.'
      : 'ElevenLabs is not connected (set ELEVENLABS_API_KEY on the server), so TT uses the iPad voice for now.';
    $('warm').disabled = !data.tts;
    $('nutrisliceUrl').value = menu.nutrisliceUrl === undefined ? data.defaultNutrislice : menu.nutrisliceUrl;
    showSync(data.menuSync);
    menu.schoolLunch = menu.schoolLunch || {};
    $('login').hidden = true; $('ui').hidden = false;
    render(); loadOrders(); setDirty(false); route();
  }

  // The built-in drawing shown only when an item has no photo. Labeled so it isn't mistaken for a menu item.
  const ART_NAMES = { tray: 'Lunch tray', turkey: 'Sandwich', pbj: 'PB&J', mac: 'Mac & cheese', grilledcheese: 'Grilled cheese', hotdog: 'Hot dog' };
  const artName = k => ART_NAMES[k] || k.charAt(0).toUpperCase() + k.slice(1);
  const artSelect = (val) => `<label class="artpick"><span>Picture if no photo</span><select data-f="art">${ART_KEYS.map(k => `<option value="${k}" ${k === val ? 'selected' : ''}>${esc(artName(k))}</option>`).join('')}</select></label>`;
  const thumb = item => `<div class="thumb" data-f="photo" title="Tap to use a photo">${item && (item.image || item.art) ? artFor(item) : ''}</div>`;

  // ---------- photo upload: shrink on the device first so uploads stay small ----------
  let photoTarget = null;
  $('file').onchange = async () => {
    const f = $('file').files[0]; $('file').value = '';
    if (!f || !photoTarget) return;
    try {
      const img = await createImageBitmap(f);
      const scale = Math.min(1, 800 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const { url } = await api('/api/admin/upload', { method: 'POST', body: JSON.stringify({ dataUrl: c.toDataURL('image/jpeg', 0.85) }) });
      photoTarget.image = url; setDirty(); render(); toast('Photo added. Tap Save.');
    } catch (e) { toast('Photo failed: ' + e.message); }
  };
  // ---------- photo maker: ask OpenAI for a food photo of the item ----------
  let photoMaker = false;
  const SPARKLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';
  const makeBtn = () => `<button class="icon ghost make-photo" data-f="gen" title="Make a photo" aria-label="Make a photo">${SPARKLE}</button>`;
  async function makePhoto(item, btn) {
    if (!photoMaker) return toast('To make photos, add GEMINI_API_KEY in Railway.');
    if (!(item.name || '').trim()) return toast('Type the name first.');
    if (item.image && !confirm(`Replace the photo of ${item.name} with a new one?`)) return;
    btn.disabled = true; btn.classList.add('busy'); toast(`Making a photo of ${item.name}... (about 20 seconds)`);
    try {
      const { url } = await api('/api/admin/make-photo', { method: 'POST', body: JSON.stringify({ name: item.name }) });
      item.image = url; setDirty(); render(); toast('Photo made. Tap Save.');
    } catch (e) { toast(e.message); btn.disabled = false; btn.classList.remove('busy'); }
  }

  function choosePhoto(item) {
    if (item.image && confirm('Remove this photo and go back to the default food picture?')) { delete item.image; setDirty(); render(); return; }
    if (item.image) return;
    photoTarget = item; $('file').click();
  }

  // ---------- school lunch days ----------
  function upcoming() {
    const out = []; let [y, m, d] = today.split('-').map(Number);
    let dt = new Date(Date.UTC(y, m - 1, d));
    while (out.length < days) {
      dt = new Date(dt.getTime() + 864e5);
      const wd = dt.getUTCDay(); if (wd === 0 || wd === 6) continue;
      out.push(dt.toISOString().slice(0, 10));
    }
    return out;
  }
  function renderSchool() {
    $('school').innerHTML = upcoming().map(date => {
      const e = menu.schoolLunch[date] || {};
      const label = new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
      return `<div class="date-row ${e.noSchool ? 'noschool' : ''}" data-date="${date}">
        <div class="d">${label}${date === nextDay ? '<small>Kiosk asks about this</small>' : ''}${e.source === 'nutrislice' ? `<span class="hint" style="display:block;margin:0;font-size:12px" title="${esc((e.onTheGo || []).map(t => t.name).join(', '))}">from school menu${(e.onTheGo || []).length ? ` + ${e.onTheGo.length} On the Go` : ''}</span>` : ''}</div>
        ${thumb(e.name ? { art: e.art || 'tray', image: e.image } : { art: 'tray' })}
        <input type="text" data-f="name" placeholder="No school lunch listed" value="${esc(e.name)}">
        ${artSelect(e.art || 'tray')}
        <div class="tools">${makeBtn()}<label class="chk"><input type="checkbox" data-f="noSchool" ${e.noSchool ? 'checked' : ''}> No school</label></div>
      </div>`;
    }).join('');
    $('school').querySelectorAll('.date-row').forEach(row => {
      const date = row.dataset.date;
      // Touching a day by hand marks it "manual", so the school-menu sync never overwrites it.
      const entry = () => {
        const e = (menu.schoolLunch[date] = menu.schoolLunch[date] || { art: 'tray' });
        delete e.source; e.manual = true;
        return e;
      };
      const tidy = () => {};   // keep emptied manual days: an empty manual day means "no school lunch", not "fill from menu"
      row.querySelector('[data-f=name]').oninput = ev => { entry().name = ev.target.value.trim(); tidy(); setDirty(); };
      row.querySelector('[data-f=art]').onchange = ev => { entry().art = ev.target.value; setDirty(); renderSchool(); };
      row.querySelector('[data-f=noSchool]').onchange = ev => { entry().noSchool = ev.target.checked || undefined; tidy(); setDirty(); renderSchool(); };
      row.querySelector('[data-f=photo]').onclick = () => choosePhoto(entry());
      row.querySelector('[data-f=gen]').onclick = ev => makePhoto(entry(), ev.currentTarget);
    });
  }
  $('more-days').onclick = () => { days += 15; renderSchool(); };

  function showSync(s) {
    if (!s) return;
    const when = s.at ? new Date(s.at).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : '';
    $('sync-status').textContent = s.ok === null ? s.detail : `${s.ok ? 'Last sync' : 'Sync failed'}${when ? ' ' + when : ''}: ${s.detail}`;
  }
  $('nutrisliceUrl').oninput = e => { menu.nutrisliceUrl = e.target.value.trim(); setDirty(); };
  $('sync').onclick = async () => {
    if (dirty) return toast('Save first, then sync.');
    $('sync').disabled = true; $('sync-status').textContent = 'Syncing...';
    try {
      const r = await api('/api/admin/menu-sync', { method: 'POST' });
      menu = r.menu; menu.schoolLunch = menu.schoolLunch || {}; nextDay = r.nextDay;
      showSync(r); renderSchool();
    } catch (e) { $('sync-status').textContent = e.message; }
    $('sync').disabled = false;
  };

  // ---------- item lists ----------
  function renderLists() {
    $('lists').innerHTML = LISTS.map(L => `<section data-list="${L.key}">
      <h3>${L.title}</h3>${L.hint ? `<p class="hint">${L.hint}</p>` : '<p class="hint">Switch off anything you are out of and it disappears from the kiosk.</p>'}
      ${menu[L.key].map((it, i) => `<div class="row ${it.available === false ? 'off' : ''}" data-i="${i}">
        ${thumb(it)}
        <input type="text" data-f="name" value="${esc(it.name)}">
        ${artSelect(it.art)}
        <div class="tools">
          ${makeBtn()}
          <label class="switch" title="Available"><input type="checkbox" data-f="available" ${it.available !== false ? 'checked' : ''}><span></span></label>
          <button class="icon ghost" data-f="del" aria-label="Delete">${TRASH}</button>
        </div></div>`).join('')}
      <button data-f="add" class="ghost">+ Add item</button></section>`).join('');

    $('lists').querySelectorAll('section').forEach(sec => {
      const list = menu[sec.dataset.list];
      sec.querySelector('[data-f=add]').onclick = () => {
        const name = prompt('Name (this is the word she reads):'); if (!name) return;
        const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-4);
        list.push({ id, name: name.trim(), art: 'tray', available: true }); setDirty(); renderLists();
      };
      sec.querySelectorAll('.row').forEach(row => {
        const it = list[+row.dataset.i];
        row.querySelector('[data-f=name]').oninput = e => { it.name = e.target.value; setDirty(); };
        row.querySelector('[data-f=art]').onchange = e => { it.art = e.target.value; setDirty(); renderLists(); };
        row.querySelector('[data-f=available]').onchange = e => { it.available = e.target.checked; row.classList.toggle('off', !it.available); setDirty(); };
        row.querySelector('[data-f=photo]').onclick = () => choosePhoto(it);
        row.querySelector('[data-f=gen]').onclick = e => makePhoto(it, e.currentTarget);
        row.querySelector('[data-f=del]').onclick = () => { if (confirm(`Delete ${it.name}? (Switching it off is usually enough.)`)) { list.splice(+row.dataset.i, 1); setDirty(); renderLists(); } };
      });
    });
  }

  // ---------- reading ----------
  let learningBy = {}, learning = null;
  const trickList = () => { const w = cfg().trickWords; return w && w.length ? w : (learning && learning.defaultWords) || []; };
  // Gift stickers: saved right away (separate from the menu Save button).
  $('gift-save').onclick = async () => {
    const count = Number($('gift').value);
    try {
      const r = await api('/api/admin/gift-stickers?kid=' + encodeURIComponent(kid), { method: 'POST', body: JSON.stringify({ count }) });
      learning.gift = r.gift; learning.stickers = r.stickers; $('gift-out').textContent = `Done. She has ${r.stickers} stickers unlocked.`;
    } catch (e) { $('gift-out').textContent = e.message; }
  };
  function renderReading() {
    $('gift').value = learning && Number.isInteger(learning.gift) ? learning.gift : 3;
    if (learning && learning.stickers) $('gift-out').textContent = `She has ${learning.stickers} stickers unlocked (TT, gifts, one per ${isPrek() ? 'letter' : 'word'} with 3 stars, and one per math level with 3 stars).`;
    document.querySelectorAll('[data-level]').forEach(el => { el.hidden = el.dataset.level === 'k' && isPrek(); });
    $('words-label').textContent = isPrek() ? 'Letters, in the order she learns them (starts with the letters in her name)' : 'Trick words (from her class list; separate with spaces or commas)';
    $('trick-reset').textContent = isPrek() ? 'Use the whole alphabet, her name first' : 'Use the kindergarten list';
    $('words-th').textContent = isPrek() ? 'Letter' : 'Word';
    $('words-hint').textContent = isPrek()
      ? 'She works on six letters at a time. A letter earns a star each day she finds it on the first try; at 3 stars the next letter joins in.'
      : 'A word earns a star each night she reads it right on the first try, up to 3 stars.';
    $('challenges').value = menu.challenges || 'all';
    $('trickWords').value = trickList().join(' ');
    $('wod').textContent = learning && learning.wordOfDay ? `Today's ${isPrek() ? 'letter' : 'word'}: "${learning.wordOfDay}"` : '';
    const d = (learning && learning.detail) || {};
    $('progress').innerHTML = trickList().map(w => {
      const s = d[w] || {}, n = Math.min(3, (s.days || []).length);
      return `<tr><td><b>${esc(w)}</b></td><td class="stars">${'&#9733;'.repeat(n)}${'&#9734;'.repeat(3 - n)}</td>
        <td>${s.seen ? `${s.firstTry || 0} of ${s.seen}` : '<span class="hint">not yet</span>'}</td><td>${esc(s.last || '')}</td></tr>`;
    }).join('');
  }
  $('challenges').onchange = e => { menu.challenges = e.target.value; setDirty(); };
  // ---------- math ----------
  const MATH_GAMES = [['count', 'Counting', ['1-10 in rows', '1-10 mixed up', '11-20']], ['next', 'Number train', ['to 20', 'to 50', 'to 99']],
    ['add', 'Adding', ['sums to 5', 'sums to 10', 'counting on']], ['sub', 'Take away (TT eats)', ['from 5', 'from 10', 'with 7 - 3 written']]];
  const PREK_GAMES = [['count', 'Counting', ['1 to 3', '1 to 5', '1 to 10']], ['shape', 'Colors and shapes', ['colors', 'shapes', 'colored shapes']], ['more', 'Which has more?', ['easy to see', 'up to 6', 'close together']]];
  function renderMath() {
    $('math').value = cfg().math === 'off' ? 'off' : 'on';
    $('math').options[0].textContent = isPrek() ? 'On (numbers, colors, shapes)' : 'On (after fruit, treat and snack)';
    $('math').options[1].textContent = isPrek() ? 'Off (letters and pictures only)' : 'Off (reading only)';
    $('mathMax').value = String(menu.mathMax || 99);
    const d = (learning && learning.mathDetail) || {}, m = (learning && learning.math) || {};
    $('math-progress').innerHTML = (isPrek() ? PREK_GAMES : MATH_GAMES).map(([k, name, lvs]) => {
      const s = d[k] || {}, lv = (m.levels || {})[k] || 0;
      const stars = lvs.map((lab, i) => { const n = Math.min(3, ((s.days || {})[i] || []).length); return `${esc(lab)} ${'&#9733;'.repeat(n)}${'&#9734;'.repeat(3 - n)}`; }).join('<br>');
      return `<tr><td><b>${name}</b></td><td>${esc(lvs[lv])}</td><td class="stars">${stars}</td>
        <td>${s.seen ? `${s.firstTry || 0} of ${s.seen}` : '<span class="hint">not yet</span>'}</td><td>${esc(s.last || '')}</td></tr>`;
    }).join('');
  }
  $('math').onchange = e => { cfg().math = e.target.value; setDirty(); };
  $('mathMax').onchange = e => { menu.mathMax = Number(e.target.value); setDirty(); };
  $('trickWords').oninput = e => {
    // Letters can be typed with or without spaces: "MILE" is four letters.
    const words = [...new Set(isPrek() ? e.target.value.toUpperCase().replace(/[^A-Z]/g, '') : e.target.value.split(/[\s,]+/).map(w => w.trim()).filter(Boolean))];
    if (words.length) cfg().trickWords = words; else delete cfg().trickWords;
    setDirty();
  };
  $('trick-reset').onclick = () => { delete cfg().trickWords; setDirty(); renderReading(); };

  function renderKids() {
    $('kids').innerHTML = kids().map(k => `<div class="kid-row" data-kid="${esc(k.id)}"><img src="/${esc(k.avatar)}.svg" alt="">
      <label>Name <input type="text" data-f="name" maxlength="20" value="${esc(k.name)}"><small>${k.id === 'maddie' ? 'Orders lunch, kindergarten reading and math' : 'Games only, preschool letters, counting, colors and shapes'}</small></label>
      ${k.id === 'maddie' ? '<span></span>' : `<label class="switch" title="On the kiosk"><input type="checkbox" data-f="on" aria-label="${esc(k.name)} on the kiosk" ${k.off ? '' : 'checked'}><span></span></label>`}</div>`).join('');
    $('kids').querySelectorAll('.kid-row').forEach(row => {
      const first = row.dataset.kid === 'maddie', k = first ? null : menu.kids.find(x => x.id === row.dataset.kid);
      row.querySelector('[data-f=name]').oninput = e => {
        const v = e.target.value.trim(); if (!v) return;   // a blank box keeps the old name
        if (first) menu.kidName = v; else k.name = v;
        setDirty(); renderKidbars();
      };
      const on = row.querySelector('[data-f=on]');
      if (on) on.onchange = () => { if (on.checked) delete k.off; else k.off = true; setDirty(); if (k.off && kid === k.id) pickKid('maddie'); else renderKidbars(); };
    });
  }
  function render() {
    renderSchool(); renderLists(); renderReading(); renderMath(); renderKids(); renderKidbars();
    $('readAloud').checked = menu.readAloud !== false;
    $('sounds').checked = menu.sounds !== false;
    $('wiseguy').checked = !!menu.wiseguy;
  }
  $('wiseguy').onchange = e => { menu.wiseguy = e.target.checked; setDirty(); };
  $('ttVoice').onchange = e => { menu.ttVoice = e.target.value; setDirty(); };
  $('wiseguyVoice').onchange = e => { menu.wiseguyVoice = e.target.value; setDirty(); };
  $('warm').onclick = async () => {
    if (dirty) return toast('Save first, then record.');
    $('warm').disabled = true; $('warm-out').textContent = 'Recording... (first time can take a minute or two)';
    try {
      const r = await api('/api/admin/voice-warm', { method: 'POST' });
      $('warm-out').textContent = r ? `${r.total} phrases ready, ${r.made} newly recorded${r.failed ? `, ${r.failed} failed: ${r.lastError}` : ''}.` : 'Already recording in the background. Try again in a minute.';
    } catch (e) { $('warm-out').textContent = e.message; }
    $('warm').disabled = false;
  };
  $('readAloud').onchange = e => { menu.readAloud = e.target.checked; setDirty(); };
  $('sounds').onchange = e => { menu.sounds = e.target.checked; setDirty(); };

  $('save').onclick = async () => {
    for (const L of LISTS) if (menu[L.key].some(i => !i.name.trim())) return toast(`Every ${L.title.toLowerCase()} item needs a name`);
    $('save').disabled = true;
    try { await api('/api/admin/menu', { method: 'PUT', body: JSON.stringify(menu) }); setDirty(false); toast('Saved. The kiosk picks it up on its next order.'); }
    catch (e) { toast(e.message); }
    $('save').disabled = !dirty;
  };

  $('test').onclick = async () => {
    $('test').disabled = true; $('test-out').textContent = 'Sending...';
    try {
      const { results } = await api('/api/admin/test-notify', { method: 'POST' });
      $('test-out').textContent = results.map(r => `${r.channel}: ${r.ok ? 'sent' : 'FAILED'}${r.detail ? ' - ' + r.detail : ''}`).join('\n');
    } catch (e) { $('test-out').textContent = e.message; }
    $('test').disabled = false;
  };

  // One order per lunch day. This clears the next school day's order so the kiosk lets her pick again.
  $('unlock').onclick = async () => {
    if (!confirm('Clear the order for the next school day so she can pick again?')) return;
    $('unlock').disabled = true;
    try { await api('/api/admin/order', { method: 'DELETE' }); toast('Cleared. Reload the iPad, or it updates within 30 minutes.'); loadOrders(); }
    catch (e) { toast(e.message); }
    $('unlock').disabled = false;
  };

  // An ordered item's picture, found by name in the menu (orders store names only).
  function pickPic(list, name) {
    const it = (menu[list] || []).find(x => x.name === name);
    return it && (it.image || it.art) ? artFor(it) : '';
  }
  async function loadOrders() {
    const orders = await api('/api/admin/orders');
    const next = orders.find(o => o.forDate === nextDay);
    $('unlock').hidden = !next;
    const nd = new Date(nextDay + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' });
    $('today-sub').textContent = new Date(today + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
    $('next-title').textContent = `Lunch for ${nd}`;
    const OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    const WAIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    $('next-status').innerHTML = next
      ? `<span class="status ok">${OK}Ordered ${esc(new Date(next.placedAt).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }))}</span>`
      : `<span class="status wait">${WAIT}Not ordered yet</span>`;
    const sl = (menu.schoolLunch || {})[nextDay];
    const picks = !next ? [] : next.buying ? [['School lunch', next.schoolLunch, artFor({ art: (sl && sl.art) || 'tray', image: sl && sl.image })]]
      : [['Lunch', next.main, pickPic('mains', next.main)], ['Fruit', next.fruit, pickPic('fruits', next.fruit)], ['Treat', next.treat, pickPic('treats', next.treat)]];
    if (next) picks.push(['Snack', next.snack, pickPic('snacks', next.snack)]);
    $('next-picks').innerHTML = picks.filter(p => p[1]).map(([label, name, pic]) => `<div class="pick"><span class="ph">${pic}</span><span><small>${label}</small>${esc(name)}</span></div>`).join('');
    $('order-lock').textContent = next
      ? `She already ordered for ${new Date(nextDay + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })}, so ordering is locked until the next school day.`
      : 'She can order once per lunch day. After that the kiosk shows her order and only the games.';
    $('orders').innerHTML = orders.length ? orders.slice(0, 40).map(o => `<tr>
      <td>${new Date(o.forDate + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })}</td>
      <td>${o.buying ? `School: ${esc(o.schoolLunch)}` : esc([o.main, o.fruit, o.treat].filter(Boolean).join(', '))}</td>
      <td>${esc(o.snack || '')}</td>
      <td>${new Date(o.placedAt).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</td></tr>`).join('')
      : '<tr><td colspan="4" class="hint">No orders yet.</td></tr>';
  }

  // Show the order email as it looks right now, in a new tab.
  $('preview').onclick = async () => {
    const w = window.open('', '_blank');
    try {
      const r = await fetch('/api/admin/email-preview', { headers: { 'x-admin-pin': pin } });
      if (!r.ok) throw new Error(`Error ${r.status}`);
      const html = await r.text();
      if (w) { w.document.open(); w.document.write(html); w.document.close(); } else toast('Allow pop-ups to see the preview.');
    } catch (e) { if (w) w.close(); toast(e.message); }
  };

  if (pin) load().catch(() => showLogin()); else showLogin();
})();
