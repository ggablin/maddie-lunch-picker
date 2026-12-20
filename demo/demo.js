// GitHub Pages demo shim. Loaded only in the Pages build (see .github/workflows/pages.yml).
// There is no server on Pages, so this answers the kiosk's API calls in the browser:
// the sample menu comes from seed-menu.json, orders go nowhere, and TT uses the device voice.
// Add ?wiseguy=1 to the URL to try wiseguy mode's lines.
(function () {
  window.LUNCH_DEMO = true;
  const realFetch = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const wiseguy = new URLSearchParams(location.search).get('wiseguy') === '1';

  function nextSchoolDay() {
    for (let i = 1; i <= 7; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      if (d.getDay() !== 0 && d.getDay() !== 6) return { date: d, label: i === 1 ? 'tomorrow' : DAYS[d.getDay()] };
    }
  }

  let seed = null;
  async function menu() {
    seed = seed || await realFetch('seed-menu.json').then(r => r.json());
    const { date, label } = nextSchoolDay();
    const avail = list => (list || []).filter(i => i.available !== false).map(({ id, name, art, image }) => ({ id, name, art, image }));
    const lunch = Object.values(seed.schoolLunch || {}).find(e => e && e.name && !e.noSchool) || { name: 'Tacos', art: 'tacos' };
    return {
      kidName: seed.kidName || 'Maddie', readAloud: true, sounds: true,
      wiseguy, tts: false, voice: '',
      forDate: date.toISOString().slice(0, 10), forLabel: label,
      schoolLunch: { name: lunch.name, art: lunch.art || 'tray', image: null },
      mains: avail(seed.mains), fruits: avail(seed.fruits), treats: avail(seed.treats), snacks: avail(seed.snacks),
      learning: learning(),
    };
  }

  // Reading stars live in this browser's storage in the demo (same rule as the server: one star per day, up to 3).
  const today = () => new Date().toLocaleDateString('en-CA');
  const days = () => JSON.parse(localStorage.getItem('demoReading') || '{}');
  function learning() {
    const words = window.TTLINES.TRICK_WORDS, d = days();
    const stars = Object.fromEntries(words.map(w => [w, Math.min(3, (d[w] || []).length)]));
    const open = words.filter(w => stars[w] < 3);
    return { challenges: 'all', words, stars, wordOfDay: (open.length ? open : words)[new Date().getDate() % (open.length || words.length)],
      math: { on: true, max: 99, levels: { count: 0, next: 0 }, stars: { count: [0, 0, 0], next: [0, 0, 0] } },   // demo: math plays, progress isn't kept
      stickers: 1 + Object.values(stars).filter(n => n >= 3).length, lunchbox: JSON.parse(localStorage.getItem('demoLunchbox') || '[]'), lunchboxColor: localStorage.getItem('demoLunchboxColor') || 'purple' };
  }
  async function learn(req) {
    const { results = [] } = await req.json(), d = days(), before = learning().stars;
    for (const r of results) if (r.word && r.firstTry && !(d[r.word] = d[r.word] || []).includes(today())) d[r.word].push(today());
    localStorage.setItem('demoReading', JSON.stringify(d));
    const stars = learning().stars;
    return { stars, gained: Object.keys(stars).filter(w => stars[w] > before[w]), stickers: learning().stickers };
  }

  window.fetch = (input, init) => {
    const path = new URL(typeof input === 'string' ? input : input.url, location.href).pathname;
    if (path.endsWith('/api/menu')) return menu().then(m => json(m));
    if (path.endsWith('/api/order')) return Promise.resolve(json({ ok: true, demo: true }));
    if (path.endsWith('/api/lunchbox')) return new Request(input, init).json().then(b => { localStorage.setItem('demoLunchbox', JSON.stringify(b.items || [])); if (b.color) localStorage.setItem('demoLunchboxColor', b.color); return json({ ok: true }); });
    if (path.endsWith('/api/learn')) return learn(new Request(input, init)).then(j => json(j));
    if (path.endsWith('/api/tts')) return Promise.resolve(json({ error: 'No voice server in the demo' }, 404));
    return realFetch(input, init);
  };

  // A small corner tag so nobody mistakes the demo for the real kiosk, with a wiseguy-mode toggle.
  document.addEventListener('DOMContentLoaded', () => {
    const tag = document.createElement('div');
    tag.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:20;font:600 13px/1.3 system-ui,sans-serif;background:rgba(255,255,255,.92);border:2px solid #3d2b1f;border-radius:10px;padding:6px 10px;color:#3d2b1f';
    const other = wiseguy ? location.pathname : location.pathname + '?wiseguy=1';
    tag.innerHTML = `Demo: no real orders are sent. <a href="${other}" style="color:#c4501a">${wiseguy ? 'Regular TT' : 'Try wiseguy mode'}</a>`;
    document.body.appendChild(tag);
  });
})();
