// Maddie's Lunch Picker - zero-dependency Node server.
// Serves the kiosk PWA, the admin page, the menu config, and sends the order notification.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

// Load .env for local runs (Railway sets real variables). Strips Windows \r line endings.
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* no .env file */ }

const { fixedPhrases, spoken, TRICK_WORDS, sentencePhrases, mathPhrases, letterOrder, prekPhrases } = require('./public/lines.js');

const PORT = Number(process.env.PORT) || 3000;
// On Railway, mount a volume at /data so menu edits, photos and order history survive deploys.
const DATA_DIR = process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : path.join(__dirname, 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const MENU_FILE = path.join(DATA_DIR, 'menu.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const report = require('./report.js');
// Public address, for links and pictures in emails.
const BASE_URL = (process.env.PUBLIC_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN : 'http://localhost:' + (Number(process.env.PORT) || 3000))).replace(/\/$/, '');
const PUBLIC_DIR = path.join(__dirname, 'public');
const TZ = process.env.TZ_NAME || 'America/New_York';
const ON_RAILWAY = !!process.env.RAILWAY_ENVIRONMENT;
// Locally the admin PIN defaults to "dev"; on Railway it must be set or admin stays locked.
const ADMIN_PIN = process.env.ADMIN_PIN || (ON_RAILWAY ? null : 'dev');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ---------- storage ----------
function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJson(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file); // atomic swap so a crash never leaves half a file
}
if (!fs.existsSync(MENU_FILE)) {
  writeJson(MENU_FILE, readJson(path.join(__dirname, 'seed-menu.json'), {}));
  console.log('Seeded menu at', MENU_FILE);
}
const getMenu = () => readJson(MENU_FILE, {});
// The test copy at /test/ plays like the real kiosk (same menu, same voices) but keeps its progress and orders here:
// a throwaway folder outside DATA_DIR, emptied whenever the server starts. Nothing under /test/ can write to DATA_DIR,
// apart from voice clips, which are shared.
const TEST_DIR = path.join(os.tmpdir(), 'lunch-test-' + (Number(process.env.PORT) || 3000));
const resetTest = () => { fs.rmSync(TEST_DIR, { recursive: true, force: true }); fs.mkdirSync(TEST_DIR, { recursive: true }); };
resetTest();
const ordersFile = test => (test ? path.join(TEST_DIR, 'orders.json') : ORDERS_FILE);
const getOrders = test => readJson(ordersFile(test), []);

// ---------- kids ----------
// The first kid is the one who orders lunch. Her settings live at the top level of menu.json and her progress in
// /data/learning.json and /data/attempts.json, exactly where they were before there were profiles.
// Everyone else is an entry in menu.kids and keeps progress in /data/kids/<id>/, so kids can't touch each other's stats.
//   { id, name, avatar, level: 'prek', off?: true, trickWords?: ['M', ...] (letters), math?: 'on'|'off' }
const FIRST_KID = 'maddie';
const AVATARS = ['maddie', 'millie'];
const DEFAULT_KIDS = [{ id: 'millie', name: 'Millie', avatar: 'millie', level: 'prek' }];
const moreKids = menu => (Array.isArray(menu.kids) ? menu.kids : DEFAULT_KIDS);
const kidList = menu => [{ id: FIRST_KID, name: menu.kidName || 'Maddie', avatar: FIRST_KID }, ...moreKids(menu).filter(k => !k.off).map(({ id, name, avatar }) => ({ id, name, avatar }))];
// The menu as one kid sees it: shared foods and voice, with her own name, level and learning settings.
// No id means the first kid. An unknown id returns null, never another kid's profile.
function kidMenu(menu, id, test = false) {
  if (!id || id === FIRST_KID) return { ...menu, test, kidId: FIRST_KID, kidName: menu.kidName || 'Maddie', avatar: FIRST_KID, level: 'k', lunch: true };
  const k = moreKids(menu).find(x => x.id === id);
  return k ? { ...menu, test, kidId: k.id, kidName: k.name, avatar: k.avatar, level: 'prek', lunch: false, trickWords: k.trickWords, math: k.math, challenges: 'all' } : null;
}
function kidFile(m, name) {
  if (m.test) {
    const file = path.join(TEST_DIR, m.kidId + '-' + name);
    // Starts as a copy of her real progress, so the test shows the words and levels she has now.
    if (!fs.existsSync(file)) { const real = kidFile({ ...m, test: false }, name); if (fs.existsSync(real)) fs.copyFileSync(real, file); }
    return file;
  }
  if (m.kidId === FIRST_KID) return path.join(DATA_DIR, name);
  const dir = path.join(DATA_DIR, 'kids', m.kidId);
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, name);
}
// Admin edits the whole menu, so it always gets the kids spelled out.
const adminMenu = () => { const m = getMenu(); return { ...m, kids: moreKids(m) }; };

// ---------- dates ----------
// Today's date in the family's time zone, as YYYY-MM-DD.
function todayISO() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return p; // en-CA formats as YYYY-MM-DD
}
function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}
function weekday(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sun .. 6 Sat
}
// The next school day after today: a weekday the menu hasn't marked as "no school".
function nextSchoolDay(menu) {
  const today = todayISO();
  for (let i = 1; i <= 30; i++) {
    const day = addDays(today, i);
    const wd = weekday(day);
    if (wd === 0 || wd === 6) continue;
    const entry = (menu.schoolLunch || {})[day];
    if (entry && entry.noSchool) continue;
    return { date: day, isTomorrow: i === 1 };
  }
  return { date: addDays(today, 1), isTomorrow: true };
}
function dayLabel(iso, isTomorrow) {
  if (isTomorrow) return 'tomorrow';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}
function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

// ---------- notifications ----------
function orderText(kid, order) {
  const when = longDate(order.forDate);
  const lunch = order.buying
    ? `Buying school lunch (${order.schoolLunch})`
    : `Packing: ${[order.main, order.fruit, order.treat].filter(Boolean).join(', ') || 'just a snack'}`;
  return `${kid}'s lunch for ${when}: ${lunch}. Snack: ${order.snack || 'none'}.`;
}

async function notify(subject, text, html) {
  const results = [];
  const emails = (process.env.NOTIFY_EMAILS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (process.env.RESEND_API_KEY && emails.length) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        signal: AbortSignal.timeout(10000),
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.NOTIFY_FROM || 'Lunch Picker <onboarding@resend.dev>', to: emails, subject, text, ...(html ? { html } : {}) }),
      });
      results.push({ channel: 'email', ok: r.ok, status: r.status, detail: r.ok ? undefined : (await r.text()).slice(0, 300) });
    } catch (e) { results.push({ channel: 'email', ok: false, detail: e.message }); }
  }
  // Text messages through Twilio. NOTIFY_PHONES is a comma list like +18565551234,+18565555678.
  const phones = (process.env.NOTIFY_PHONES || '').split(',').map(s => s.trim()).filter(Boolean);
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: tok, TWILIO_FROM: from } = process.env;
  if (sid && tok && from && phones.length) {
    for (const to of phones) {
      try {
        const r = await fetch(`${process.env.TWILIO_BASE_URL || 'https://api.twilio.com'}/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
          method: 'POST', signal: AbortSignal.timeout(10000),
          headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${tok}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ To: to, From: from, Body: text }),
        });
        // Only the last 4 digits go in results, which end up in the logs.
        results.push({ channel: `text …${to.slice(-4)}`, ok: r.ok, status: r.status, detail: r.ok ? undefined : (await r.text()).slice(0, 300) });
      } catch (e) { results.push({ channel: `text …${to.slice(-4)}`, ok: false, detail: e.message }); }
    }
  }
  if (process.env.NTFY_TOPIC) {
    // ntfy.sh: free push notifications to the ntfy phone app. Pick a long random topic name.
    try {
      const server = process.env.NTFY_SERVER || 'https://ntfy.sh';
      const r = await fetch(`${server}/${encodeURIComponent(process.env.NTFY_TOPIC)}`, {
        method: 'POST', signal: AbortSignal.timeout(10000),
        headers: { Title: subject, Tags: 'lunch' },
        body: text,
      });
      results.push({ channel: 'push', ok: r.ok, status: r.status });
    } catch (e) { results.push({ channel: 'push', ok: false, detail: e.message }); }
  }
  if (!results.length) results.push({ channel: 'none', ok: false, detail: 'No notification channel configured (set TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_FROM + NOTIFY_PHONES for texts, RESEND_API_KEY + NOTIFY_EMAILS for email, or NTFY_TOPIC)' });
  return results;
}

// ---------- TT's voice (ElevenLabs) ----------
// Each phrase is generated once, saved under DATA_DIR/tts, and served from disk after that.
const TTS_DIR = path.join(DATA_DIR, 'tts');
fs.mkdirSync(TTS_DIR, { recursive: true });
const ELEVEN_KEY = () => process.env.ELEVENLABS_API_KEY || '';
const ELEVEN_MODEL = process.env.ELEVENLABS_MODEL || 'eleven_v4';
const ELEVEN_BASE = process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io';   // override only for local testing
const VOICES = {
  normal: [
    { id: 'XjGYkUkzth8BPs29fmcV', name: 'Teddy Twinkle (cute cartoon boy)' },
    { id: 'yDJNUgk9tZXFACeZjI8W', name: 'Kubie (quirky kid character)' },
    { id: 'loY1uopAz31XyhAEhNSa', name: 'VALF (young playful boy)' },
  ],
  wiseguy: [
    { id: 'R4IkkmPmU48OPyawVggB', name: 'Tony (Jersey wiseguy, custom)' },
    { id: 'cpCVbs5Y9KWoD7oczpKj', name: 'Bronx Guy' },
    { id: 'QzTKubutNn9TjrB7Xb2Q', name: 'Jerry B. (New York mobster)' },
    { id: 'HL5gV63zyFQqj0CXhajI', name: 'Jacob L. (gritty crime boss)' },
    { id: 'OTMqA7lryJHXgAnPIQYt', name: 'Crazy Eddie (cartoon gangster)' },
    { id: 's2wvuS7SwITYg8dqsJdn', name: 'Old Italian Man' },
  ],
};
const voiceFor = (menu, mode) => mode === 'wiseguy'
  ? (menu.wiseguyVoice || VOICES.wiseguy[0].id)
  : (menu.ttVoice || VOICES.normal[0].id);

// The only text TT will ever send to ElevenLabs: his fixed lines plus the words on the menu.
function allowedPhrases(menu) {
  const kids = kidList(menu).map(k => kidMenu(menu, k.id));
  const set = new Set(['No thanks', 'Pack my lunch']);
  for (const k of kids) for (const mode of ['normal', 'wiseguy']) for (const t of fixedPhrases(mode, k.kidName)) set.add(t);
  for (const k of ['mains', 'fruits', 'treats', 'snacks']) for (const i of menu[k] || []) if (i.name) set.add(i.name.trim());
  for (const e of Object.values(menu.schoolLunch || {})) {
    if (e && e.name) set.add(e.name.trim());
    for (const t of (e && e.onTheGo) || []) set.add(t.name.trim());
  }
  for (const k of kids) for (const t of readingPhrases(k)) set.add(t);
  return set;
}
// Reading challenges: each trick word on its own, plus the sentences she can build from the menu.
// For a preschooler the "words" are letters, starting with the ones in her name.
const trickWords = menu => (Array.isArray(menu.trickWords) && menu.trickWords.length ? menu.trickWords : menu.level === 'prek' ? letterOrder(menu.kidName) : TRICK_WORDS);
// Math phrases are always allowed; they're only pre-recorded while math challenges are on.
const readingPhrases = (menu, warm) => menu.level === 'prek' ? prekPhrases() : new Set([...trickWords(menu), ...sentencePhrases(menu), ...(!warm || mathOn(menu) ? mathPhrases(menu.kidName || 'Maddie') : [])]);

const ttsKey = (voice, text) => crypto.createHash('sha1').update(`${voice}|${ELEVEN_MODEL}|${text}`).digest('hex');
const inflight = new Map();

// ElevenLabs allows only a few requests at once (5 on this plan). Keep ours to 3 and queue the rest,
// so the kiosk's prefetch and the server's warm-up can't trip "too many concurrent requests".
const MAX_ELEVEN = Number(process.env.ELEVENLABS_CONCURRENCY) || 3;
let elevenActive = 0;
const elevenWaiting = [];
async function withElevenSlot(fn) {
  if (elevenActive >= MAX_ELEVEN) await new Promise(r => elevenWaiting.push(r));
  elevenActive++;
  try { return await fn(); }
  finally { elevenActive--; const next = elevenWaiting.shift(); if (next) next(); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
let genCount = { day: '', n: 0 };   // cap new generations per day so a bug can't burn the credit balance

async function ttsFile(voice, text) {
  const file = path.join(TTS_DIR, ttsKey(voice, text) + '.mp3');
  if (fs.existsSync(file)) return file;
  if (inflight.has(file)) return inflight.get(file);
  const job = (async () => {
    if (!ELEVEN_KEY()) throw new Error('ELEVENLABS_API_KEY is not set');
    const day = todayISO();
    if (genCount.day !== day) genCount = { day, n: 0 };
    if (genCount.n >= 800) throw new Error('Daily voice generation limit reached');
    const call = model => fetch(`${ELEVEN_BASE}/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': ELEVEN_KEY(), 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: model }),
    });
    // Retry a busy/rate-limited answer a few times with a growing pause before giving up.
    let r;
    for (let attempt = 0; attempt < 4; attempt++) {
      r = await withElevenSlot(() => call(ELEVEN_MODEL));
      if (r.status !== 429) break;
      await r.text().catch(() => {});
      await sleep(1000 * 2 ** attempt);
    }
    // If the configured model isn't available on this account, fall back to a long-standing one.
    if (!r.ok && r.status === 400 && ELEVEN_MODEL !== 'eleven_multilingual_v2') r = await withElevenSlot(() => call('eleven_multilingual_v2'));
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const buf = Buffer.from(await r.arrayBuffer());
    genCount.n++;   // only successful recordings count toward the daily cap
    fs.writeFileSync(file + '.tmp', buf);
    fs.renameSync(file + '.tmp', file);
    return file;
  })();
  inflight.set(file, job);
  try { return await job; } finally { inflight.delete(file); }
}

// Pre-generate every phrase the kiosk might need, so Maddie never waits on a first-time clip.
let warming = null;
function warmVoices() {
  if (warming || !ELEVEN_KEY()) return warming;
  warming = (async () => {
    const menu = getMenu(), kids = kidList(menu).map(k => kidMenu(menu, k.id));
    const menuWords = new Set(['No thanks', 'Pack my lunch']);
    for (const k of ['mains', 'fruits', 'treats', 'snacks']) for (const i of menu[k] || []) if (i.name) menuWords.add(i.name.trim());
    for (const e of Object.values(menu.schoolLunch || {})) {
      if (e && e.name) menuWords.add(e.name.trim());
      for (const t of (e && e.onTheGo) || []) menuWords.add(t.name.trim());
    }
    // Only the active mode is warmed; the other mode fills in on demand if it is switched on.
    const mode = menu.wiseguy ? 'wiseguy' : 'normal', voice = voiceFor(menu, mode);
    const jobs = [...new Set([...menuWords, ...kids.flatMap(k => [...fixedPhrases(mode, k.kidName), ...readingPhrases(k, true)])])].map(t => [voice, spoken(t, mode)]);
    let made = 0, failed = 0, lastError = null;
    for (const [voice, text] of jobs) {
      const existed = fs.existsSync(path.join(TTS_DIR, ttsKey(voice, text) + '.mp3'));
      try { await ttsFile(voice, text); if (!existed) made++; } catch (e) { failed++; lastError = e.message; }
    }
    console.log(`Voice warm-up: ${jobs.length} phrases, ${made} new, ${failed} failed${lastError ? ' (' + lastError + ')' : ''}`);
    return { total: jobs.length, made, failed, lastError };
  })().finally(() => { setTimeout(() => { warming = null; }, 0); });
  return warming;
}

// ---------- photo maker (Gemini or OpenAI images) ----------
// Makes a food photo for a menu item from its name, in the style of the app's food art
// (one serving, plain background). Saved in uploads like a photo a parent took.
// Uses Gemini when GEMINI_API_KEY is set, otherwise OpenAI.
const OPENAI_KEY = () => process.env.OPENAI_API_KEY || '';
const GEMINI_KEY = () => process.env.GEMINI_API_KEY || '';
const GEMINI_IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-3';
const photoMakerOn = () => !!(GEMINI_KEY() || OPENAI_KEY());
const OPENAI_IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2.6-flare';
let photoCount = { day: '', n: 0 };
async function makeFoodPhoto(name) {
  if (!photoMakerOn()) throw new Error('Add GEMINI_API_KEY or OPENAI_API_KEY in Railway to make photos');
  const day = todayISO();
  if (photoCount.day !== day) photoCount = { day, n: 0 };
  if (photoCount.n >= 25) throw new Error('That is enough photos for today. Try again tomorrow.');
  const food = String(name).replace(/[^\w &',.()-]/g, '').trim().slice(0, 80);
  if (!food) throw new Error('Give the item a name first');
  const prompt = `A realistic, appetizing photo of ${food}, the way it looks in a kid's school lunch. One serving, centered, `
    + 'the whole food fully in frame with space around it, soft natural studio light, gentle shadow. No plate or packaging '
    + 'unless it is part of the food. No text, no hands, no people.';
  const saved = (buf, ext) => {
    photoCount.n++;
    const file = 'gen-' + crypto.randomBytes(8).toString('hex') + ext;
    fs.writeFileSync(path.join(UPLOAD_DIR, file), buf);
    return '/uploads/' + file;
  };
  if (GEMINI_KEY()) {
    const img = await geminiImage(prompt + ' Plain white background.');
    return saved(img.buf, img.ext);
  }
  const call = extra => fetch(`${process.env.OPENAI_BASE_URL || 'https://api.openai.com'}/v1/images/generations`, {
    method: 'POST', signal: AbortSignal.timeout(180000),
    headers: { Authorization: `Bearer ${OPENAI_KEY()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: OPENAI_IMAGE_MODEL, prompt: prompt + (extra.background ? ' Transparent background.' : ' Plain white background.'), size: '1024x1024', quality: 'medium', output_format: 'webp', n: 1, ...extra }),
  });
  let r = await call({ background: 'transparent' });
  // If this model won't do transparent backgrounds, ask for a plain white one instead.
  if (r.status === 400) { await r.text().catch(() => {}); r = await call({}); }
  if (!r.ok) throw new Error(`OpenAI ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const b64 = ((await r.json()).data || [])[0]?.b64_json;
  if (!b64) throw new Error('OpenAI sent back no picture');
  return saved(Buffer.from(b64, 'base64'), '.webp');
}

// Gemini moved image generation to the Interactions API; older keys and models still answer
// generateContent. Try the new one first and fall back if the endpoint or model isn't there.
async function geminiImage(prompt) {
  const base = (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com') + '/v1beta';
  const headers = { 'x-goog-api-key': GEMINI_KEY(), 'Content-Type': 'application/json' };
  const post = (url, body) => fetch(url, { method: 'POST', signal: AbortSignal.timeout(180000), headers, body: JSON.stringify(body) });
  let r = await post(base + '/interactions', {
    model: GEMINI_IMAGE_MODEL, input: prompt,
    response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: '1:1', image_size: '1K' },
  });
  if (r.status === 404 || r.status === 400) {
    const first = (await r.text().catch(() => '')).slice(0, 200);
    r = await post(`${base}/models/${encodeURIComponent(GEMINI_IMAGE_MODEL)}:generateContent`, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
    });
    if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 300)} (first try: ${first})`);
  } else if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const img = findImage(await r.json());
  if (!img) throw new Error('Gemini sent back no picture (it may have refused the name)');
  const ext = /png/.test(img.mime) ? '.png' : /webp/.test(img.mime) ? '.webp' : '.jpg';
  return { buf: Buffer.from(img.data, 'base64'), ext };
}
// The two Gemini APIs put the picture in different places; find the first base64 image anywhere.
function findImage(o, depth = 0) {
  if (!o || typeof o !== 'object' || depth > 12) return null;
  const mime = o.mime_type || o.mimeType;
  if (typeof o.data === 'string' && o.data.length > 100 && /^image\//.test(mime || '')) return { data: o.data, mime };
  for (const v of Object.values(o)) { const f = findImage(v, depth + 1); if (f) return f; }
  return null;
}

// ---------- school lunch from Nutrislice ----------
// The district publishes menus on Nutrislice, which has a public JSON feed per week:
//   https://<district>.api.nutrislice.com/menu/api/weeks/school/<school>/menu-type/<type>/YYYY/MM/DD/
// We read the next 4 weeks and fill in each school day's main lunch (name + food photo).
// Days a parent edited by hand (no source: 'nutrislice') are never overwritten.
const DEFAULT_NUTRISLICE = 'https://wdeptfordk12.nutrislice.com/menu/oakview-elementary/lunch';
const parseNutrislice = url => {
  const m = /^https?:\/\/([a-z0-9-]+)\.nutrislice\.com\/menu\/([^/?#]+)\/([^/?#]+)/i.exec((url || '').trim());
  return m && { district: m[1], school: m[2], type: m[3] };
};
// Shorter names read better to a 5-year-old (and to TT).
const cleanName = n => n.replace(/\b(Enriched|Homemade|Classic American|Fresh|Seasoned)\b/gi, '').replace(/\s+/g, ' ').trim();
const ART_GUESS = [[/pizza|cruncher/i, 'pizza'], [/burger/i, 'burger'], [/taco/i, 'tacos'], [/nugget|tender|popcorn chicken/i, 'nuggets'],
  [/hot ?dog/i, 'hotdog'], [/hoagie|sandwich|wrap|\bsub\b/i, 'turkey'], [/mac/i, 'mac'], [/grilled cheese/i, 'grilledcheese'], [/pasta|spaghetti|alfredo|ziti|meatball|lasagna/i, 'pasta']];
const guessArt = n => (ART_GUESS.find(([re]) => re.test(n)) || [null, 'tray'])[1];
let menuSync = { at: null, ok: null, detail: 'Not synced yet' };

async function syncSchoolMenu() {
  const cfg = getMenu().nutrisliceUrl;
  const src = parseNutrislice(cfg === undefined ? DEFAULT_NUTRISLICE : cfg);
  if (!src) { menuSync = { at: new Date().toISOString(), ok: false, detail: 'No Nutrislice link set' }; return menuSync; }
  try {
    const days = new Map();
    for (let i = 0; i < 4; i++) {
      const [y, m, d] = addDays(todayISO(), i * 7).split('-');
      const url = `https://${src.district}.api.nutrislice.com/menu/api/weeks/school/${src.school}/menu-type/${src.type}/${y}/${m}/${d}/`;
      const r = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(`Nutrislice ${r.status} for week of ${y}-${m}-${d}`);
      for (const day of (await r.json()).days || []) days.set(day.date, day.menu_items || []);
    }
    const mains = {}, togo = {}, holidays = new Set();
    for (const [date, items] of days) {
      if (items.some(i => i.is_holiday || (!i.food && /\bno school\b|\bclosed\b|\bholiday\b|\bbreak\b/i.test(i.text || '')))) holidays.add(date);
      // The first entree after the "Lunch" heading is the day's main meal; "On the Go" items are the daily alternates.
      const lunchAt = items.findIndex(i => i.is_section_title && /lunch/i.test(i.text || ''));
      const main = items.find((i, k) => k > lunchAt && i.food && i.category === 'entree');
      if (main) mains[date] = main.food;
      // "On the Go" is the grab-and-go section: its entrees (not the dinner roll) are the alternates.
      const togoAt = items.findIndex(i => i.is_section_title && /on the go/i.test(i.text || ''));
      if (togoAt >= 0) {
        const nextSection = items.findIndex((i, k) => k > togoAt && i.is_section_title);
        const seen = new Set();
        togo[date] = items.slice(togoAt + 1, nextSection < 0 ? undefined : nextSection)
          .filter(i => i.food && i.category === 'entree')
          .map(i => { const name = cleanName(i.food.name); return { id: String(i.food.id), name, art: guessArt(name), image: i.food.image_url || null }; })
          .filter(t => !seen.has(t.name) && seen.add(t.name));
      }
    }
    const lastPublished = Object.keys(mains).sort().pop();
    const menu = getMenu();   // re-read so a parent's save in the meantime isn't lost
    menu.schoolLunch = menu.schoolLunch || {};
    let filled = 0, off = 0;
    for (const date of [...days.keys()].sort()) {
      if (date <= todayISO() || weekday(date) === 0 || weekday(date) === 6) continue;
      const existing = menu.schoolLunch[date];
      if (existing && existing.source !== 'nutrislice') continue;   // a parent set this day by hand
      if (mains[date] && !holidays.has(date)) {
        const name = cleanName(mains[date].name);
        menu.schoolLunch[date] = { name, art: guessArt(name), image: mains[date].image_url || null, onTheGo: togo[date] || [], source: 'nutrislice' };
        filled++;
      } else if (holidays.has(date) || (lastPublished && date < lastPublished)) {
        // A weekday with no menu in the middle of published weeks means no school (e.g. winter break).
        menu.schoolLunch[date] = { noSchool: true, source: 'nutrislice' };
        off++;
      }
    }
    writeJson(MENU_FILE, menu);
    menuSync = { at: new Date().toISOString(), ok: true, detail: `${filled} school lunches and ${off} days off, through ${lastPublished || 'n/a'}` };
  } catch (e) {
    menuSync = { at: new Date().toISOString(), ok: false, detail: e.message };
  }
  console.log('School menu sync:', menuSync.ok ? 'ok' : 'FAILED', '-', menuSync.detail);
  return menuSync;
}

// ---------- reading progress ----------
// learning.json: { words: { the: { seen, firstTry, days: [YYYY-MM-DD...], last } }, wod: { day, word } }
// A word earns one star per day she reads it right on the first try, up to 3 stars.
// Everything below takes a kid's view of the menu (kidMenu), which says whose files to use.
const getAttempts = m => { const a = readJson(kidFile(m, 'attempts.json'), []); return Array.isArray(a) ? a : []; };
// The order email: the lunch with pictures, plus today's report card from the question log.
function orderEmail(kid, order, menu) {
  const rep = report.dayReport(getAttempts(menu), todayISO(), getLearning(menu));
  const pics = orderPics(order, menu, (menu.schoolLunch || {})[order.forDate]);
  return { rep, html: report.orderEmailHTML({ kid, order, when: longDate(order.forDate), pics, rep, base: BASE_URL }) };
}
const getLearning = m => { const L = readJson(kidFile(m, 'learning.json'), {}); L.words = L.words || {}; return L; };
const saveLearning = (m, L) => writeJson(kidFile(m, 'learning.json'), L);
const starsMap = (L, words) => Object.fromEntries(words.map(w => [w, Math.min(3, ((L.words[w] || {}).days || []).length)]));
// Today's word: one of the words with the fewest stars, the same all day so the whole evening agrees.
function wordOfDay(L, words, m) {
  const day = todayISO();
  if (!words.length) return null;
  if (L.wod && L.wod.day === day && words.includes(L.wod.word)) return L.wod.word;
  const st = starsMap(L, words);
  let pool = words.filter(w => st[w] < 3).length ? words.filter(w => st[w] < 3) : words;
  if (m.level === 'prek') pool = pool.slice(0, 6);   // the letters she's working on now
  const fewest = Math.min(...pool.map(w => st[w]));
  const low = pool.filter(w => st[w] === fewest && w !== (L.wod && L.wod.word));
  const from = low.length ? low : pool;
  const word = from[parseInt(crypto.createHash('sha1').update(day).digest('hex').slice(0, 8), 16) % from.length];
  L.wod = { day, word };
  saveLearning(m, L);
  return word;
}
const LUNCHBOX_COLORS = ['purple', 'pink', 'blue', 'green', 'orange', 'yellow'];
// Stickers for her lunchbox: one to start, plus one for every word with 3 stars.
// Parents can also gift stickers (admin > Reading). She starts with a gift of 3 so she can try decorating
// right away; the next one she earns by reading is the 5th, the first sparkly sticker.
const STARTER_GIFT = 3;
const giftStickers = L => (Number.isInteger(L.bonusStickers) ? L.bonusStickers : STARTER_GIFT);
const stickersUnlocked = (L, words, m) => 1 + giftStickers(L) + Object.values(starsMap(L, words)).filter(n => n >= 3).length + mathStickers(L, m);

// ---------- math progress ----------
// L.math = { count: { level, streak, miss, seen, firstTry, last, days: { 0: [YYYY-MM-DD...], 1: [...], 2: [...] } }, next: {...} }
// Each game has 3 levels. Five right on the first try in a row moves her up; two misses in a row move her down.
// Every level earns a star per night she gets it right on the first try; 3 stars on a level = a sticker.
//   count: 0 = 1-10 in rows, 1 = 1-10 scattered, 2 = 11-20 in ten frames
//   next:  0 = numbers to 20, 1 = to 50, 2 = to 99 (admin can cap it with "Highest number")
//   add:   0 = sums to 5, 1 = sums to 10, 2 = sums to 10 counting on (first group shown as a number)
//   sub:   0 = from 5 or less, 1 = from 10 or less, 2 = from 10 or less with the number sentence (7 - 3 = ?)
// Preschool (level 'prek') has its own three:
//   count: 0 = 1-3, 1 = 1-5, 2 = 1-10   shape: 0 = colors, 1 = shapes, 2 = both   more: 0 = far apart, 1 = to 6, 2 = close
const mathSkills = m => (m.level === 'prek' ? ['count', 'shape', 'more'] : ['count', 'next', 'add', 'sub']);
const MATH_MAXES = [20, 50, 99];
const mathOn = menu => menu.math !== 'off';
const mathCap = (menu, skill) => skill === 'next' ? Math.max(0, MATH_MAXES.indexOf(MATH_MAXES.includes(menu.mathMax) ? menu.mathMax : 99)) : 2;
const mathSkill = (L, skill) => { L.math = L.math || {}; const m = L.math[skill] = L.math[skill] || {}; m.level = m.level || 0; m.days = m.days || {}; return m; };
const mathStars = (L, m) => Object.fromEntries(mathSkills(m).map(k => [k, [0, 1, 2].map(lv => Math.min(3, (((L.math || {})[k] || {}).days || {})[lv]?.length || 0))]));
const mathStickers = (L, m) => Object.values(mathStars(L, m)).flat().filter(n => n >= 3).length;
const mathPublic = (L, menu) => ({
  on: mathOn(menu), max: MATH_MAXES[mathCap(menu, 'next')], stars: mathStars(L, menu),
  levels: Object.fromEntries(mathSkills(menu).map(k => [k, Math.min(mathCap(menu, k), ((L.math || {})[k] || {}).level || 0)])),
});
function learningPublic(menu) {
  const words = trickWords(menu), L = getLearning(menu);
  return {
    challenges: ['all', 'ends', 'off'].includes(menu.challenges) ? menu.challenges : 'all', words, stars: starsMap(L, words), wordOfDay: wordOfDay(L, words, menu),
    math: mathPublic(L, menu), stickers: stickersUnlocked(L, words, menu), lunchbox: oneEach(Array.isArray(L.lunchbox) ? L.lunchbox : []), lunchboxColor: L.lunchboxColor || 'purple',
  };
}

// ---------- http helpers ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp',
};
function send(res, status, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, { 'Content-Type': isObj ? 'application/json' : 'text/plain', 'Cache-Control': 'no-store', ...headers });
  res.end(isObj ? JSON.stringify(body) : body);
}
function serveFile(res, root, rel) {
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(root)) return send(res, 403, 'Forbidden');
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'Not found');
    // Short cache so menu/app edits show up on the iPad without a reinstall.
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'public, max-age=60' });
    res.end(buf);
  });
}
function readBody(req, limit = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('Too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch { reject(new Error('Bad JSON')); } });
    req.on('error', reject);
  });
}
function isAdmin(req) {
  if (!ADMIN_PIN) return false;
  const given = String(req.headers['x-admin-pin'] || '');
  const a = Buffer.from(given), b = Buffer.from(ADMIN_PIN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Light rate limit on order submits so a leaked URL can't spam our inboxes.
const recentOrders = [];
function rateLimited() {
  const now = Date.now();
  while (recentOrders.length && now - recentOrders[0] > 3600e3) recentOrders.shift();
  if (recentOrders.length >= 15) return true;
  recentOrders.push(now);
  return false;
}

// ---------- menu shaping ----------
const LISTS = ['mains', 'fruits', 'treats', 'snacks'];
// Only one of each sticker on her lunchbox. If an old save has copies, keep the last one (it sits on top).
const oneEach = items => items.filter((it, k) => !items.slice(k + 1).some(b => b && it && b.i === it.i));

function publicMenu(menu = kidMenu(getMenu())) {
  const { date, isTomorrow } = nextSchoolDay(menu);
  const entry = (menu.schoolLunch || {})[date];
  const out = {
    kidId: menu.kidId, kidName: menu.kidName, avatar: menu.avatar, level: menu.level, lunch: menu.lunch,
    kids: kidList(getMenu()), test: menu.test || undefined,
    readAloud: menu.readAloud !== false,
    sounds: menu.sounds !== false,
    wiseguy: !!menu.wiseguy,
    tts: !!ELEVEN_KEY(),
    voice: voiceFor(menu, menu.wiseguy ? 'wiseguy' : 'normal'),
    forDate: date,
    forLabel: dayLabel(date, isTomorrow),
    schoolLunch: entry && entry.name && !entry.noSchool
      ? { name: entry.name, art: entry.art || 'tray', image: entry.image || null, onTheGo: (entry.onTheGo || []).map(({ id, name, art, image }) => ({ id, name, art, image })) }
      : null,
    learning: learningPublic(menu),
  };
  for (const k of LISTS) out[k] = (menu[k] || []).filter(i => i.available !== false && i.name && i.name.trim()).map(({ id, name, art, image }) => ({ id, name: name.trim(), art, image }));
  // One order per lunch: once she has sent one for this day, the kiosk shows it instead of the menu.
  const o = menu.lunch && getOrders(menu.test).find(x => x.forDate === date);
  out.ordered = o ? { placedAt: o.placedAt, items: orderPics(o, menu, entry) } : null;
  return out;
}
// What she ordered, with pictures, for the "your lunch is all set" screen. Orders store names, so match by name.
function orderPics(o, menu, entry) {
  const byName = (list, name) => {
    const i = name && (menu[list] || []).find(x => x.name && x.name.trim() === name);
    return name ? { name, art: i ? i.art : null, image: i ? i.image || null : null } : null;
  };
  let lunch = [];
  if (o.buying) {
    const togo = /^On the Go: /.test(o.schoolLunch || '') ? o.schoolLunch.slice(11) : null;
    const t = togo && entry ? (entry.onTheGo || []).find(x => x.name === togo) : null;
    lunch = [togo ? { name: togo, art: t ? t.art : 'tray', image: t ? t.image || null : null }
      : { name: o.schoolLunch, art: (entry && entry.art) || 'tray', image: (entry && entry.image) || null }];
  } else lunch = [byName('mains', o.main), byName('fruits', o.fruit), byName('treats', o.treat)];
  return [...lunch, byName('snacks', o.snack)].filter(Boolean);
}
function validMenu(m) {
  if (!m || typeof m !== 'object') return 'Menu must be an object';
  for (const k of LISTS) {
    if (!Array.isArray(m[k])) return `${k} must be a list`;
    for (const i of m[k]) if (!i.id || !i.name) return `Every item in ${k} needs an id and name`;
  }
  if (m.schoolLunch && typeof m.schoolLunch !== 'object') return 'schoolLunch must be an object keyed by date';
  for (const d of Object.keys(m.schoolLunch || {})) if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return `Bad date ${d}`;
  if (m.trickWords !== undefined && (!Array.isArray(m.trickWords) || m.trickWords.length > 200
    || m.trickWords.some(w => typeof w !== 'string' || !/^[A-Za-z'-]{1,20}$/.test(w)))) return 'Trick words must be single words (letters only)';
  if (m.kids !== undefined) {
    if (!Array.isArray(m.kids) || m.kids.length > 6) return 'kids must be a list of up to 6';
    const ids = new Set([FIRST_KID]);
    for (const k of m.kids) {
      if (!k || typeof k.id !== 'string' || !/^[a-z0-9-]{1,20}$/.test(k.id) || ids.has(k.id)) return 'Every kid needs her own id';
      ids.add(k.id);
      if (typeof k.name !== 'string' || !k.name.trim() || k.name.length > 20) return 'Every kid needs a name (up to 20 letters)';
      if (!AVATARS.includes(k.avatar)) return 'Bad avatar';
      if (k.trickWords !== undefined && (!Array.isArray(k.trickWords) || k.trickWords.some(w => !/^[A-Z]$/.test(w)))) return 'Letters must be single capital letters';
      if (k.math !== undefined && !['on', 'off'].includes(k.math)) return 'Bad math setting';
    }
  }
  if (m.challenges !== undefined && !['all', 'ends', 'off'].includes(m.challenges)) return 'Bad reading challenge setting';
  if (m.math !== undefined && !['on', 'off'].includes(m.math)) return 'Bad math setting';
  if (m.mathMax !== undefined && !MATH_MAXES.includes(m.mathMax)) return 'Highest number must be 20, 50 or 99';
  return null;
}

// ---------- routes ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  // /test/... is the same kiosk on throwaway data. Only the kiosk's own calls exist there: no admin, no emails.
  const test = url.pathname === '/test' || url.pathname.startsWith('/test/');
  const p = test ? url.pathname.slice(5) || '/' : url.pathname;
  // Whose data this is about (?kid=millie). An unknown kid is refused rather than counted as someone else.
  const forKid = () => { const m = kidMenu(getMenu(), url.searchParams.get('kid'), test); if (!m) send(res, 404, { error: 'No such kid' }); return m; };
  try {
    if (url.pathname === '/test') { res.writeHead(302, { Location: '/test/' }); return res.end(); }
    if (test && p === '/api/reset' && req.method === 'POST') { resetTest(); return send(res, 200, { ok: true }); }
    if (test && (p === '/admin' || p.startsWith('/uploads') || (p.startsWith('/api/') && !['/api/menu', '/api/tts', '/api/order', '/api/learn', '/api/lunchbox'].includes(p)))) return send(res, 404, { error: 'Not in the test copy' });
    if (p === '/healthz') return send(res, 200, 'ok');

    if (p === '/api/menu' && req.method === 'GET') { const m = forKid(); return m && send(res, 200, publicMenu(m)); }

    // TT speaking a phrase. Only allowlisted text is ever sent to ElevenLabs.
    if (p === '/api/tts' && req.method === 'GET') {
      const menu = getMenu();
      const text = (url.searchParams.get('text') || '').trim();
      const mode = url.searchParams.get('mode') === 'wiseguy' ? 'wiseguy' : 'normal';
      if (!allowedPhrases(menu).has(text)) return send(res, 400, { error: 'Not a TT phrase' });
      try {
        const file = await ttsFile(voiceFor(menu, mode), spoken(text, mode));
        // The URL carries the voice id, so a long browser cache is safe.
        res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000, immutable' });
        return fs.createReadStream(file).pipe(res);
      } catch (e) {
        console.warn('TTS failed:', e.message);
        return send(res, 503, { error: e.message });
      }
    }

    if (p === '/api/order' && req.method === 'POST') {
      if (!test && rateLimited()) return send(res, 429, { error: 'Too many orders, try again later' });
      const body = await readBody(req, 64 * 1024);
      const menu = kidMenu(getMenu(), null, test);   // only the first kid orders lunch
      const pub = publicMenu(menu);
      const find = (list, id) => id ? (menu[list] || []).find(i => i.id === id) : null;
      const order = {
        id: crypto.randomUUID(),
        placedAt: new Date().toISOString(),
        forDate: pub.forDate,
        buying: !!body.buying && !!pub.schoolLunch,
        schoolLunch: !(body.buying && pub.schoolLunch) ? null
          : body.togo ? (() => { const t = pub.schoolLunch.onTheGo.find(x => x.id === String(body.togo)); return t ? `On the Go: ${t.name}` : pub.schoolLunch.name; })()
          : pub.schoolLunch.name,
        main: body.buying ? null : find('mains', body.main)?.name || null,
        fruit: body.buying ? null : find('fruits', body.fruit)?.name || null,
        treat: body.buying ? null : find('treats', body.treat)?.name || null,
        snack: find('snacks', body.snack)?.name || null,
      };
      // The kiosk was showing a different day's menu (left open overnight): make it reload.
      if (body.forDate && body.forDate !== pub.forDate) return send(res, 409, { error: 'The menu changed. Reloading.', forDate: pub.forDate });
      if (!order.buying && !order.main && !order.fruit && !order.treat && !order.snack) return send(res, 400, { error: 'Pick a lunch first' });
      // One order per school day. A parent can clear it in admin to let her pick again.
      if (getOrders(test).some(o => o.forDate === order.forDate)) return send(res, 423, { error: 'Lunch is already ordered', locked: true, forDate: order.forDate });
      const orders = getOrders(test);
      orders.push(order);
      writeJson(ordersFile(test), orders.slice(-500));
      const kid = pub.kidName;
      const text = orderText(kid, order);
      // The order is saved, so answer the kiosk now and send the messages in the background.
      send(res, 200, { ok: true, order, text });
      if (test) return;   // a test order tells nobody
      let mail = null;
      try { mail = orderEmail(kid, order, menu); } catch (e) { console.error('Order email build failed:', e.message); }
      notify(`${kid}'s lunch order`, mail ? `${text}\n\n${report.reportText(mail.rep)}` : text, mail && mail.html)
        .then(results => console.log('Order', text, JSON.stringify(results)))
        .catch(e => console.error('Order notify failed:', e.message));
      return;
    }

    // Reading challenge results. Only words on her trick-word list count.
    // Her decorated lunchbox: [{ i: sticker number, x, y: percent across/down the lunchbox, r: tilt in degrees }]
    if (p === '/api/lunchbox' && req.method === 'PUT') {
      const body = await readBody(req, 32 * 1024);
      const km = forKid(); if (!km) return;
      const L = getLearning(km), max = stickersUnlocked(L, trickWords(km), km);
      const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
      L.lunchbox = oneEach((Array.isArray(body.items) ? body.items : []).slice(0, 60)
        .filter(it => it && Number.isInteger(it.i) && it.i >= 0 && it.i < max))
        .map(it => ({ i: it.i, x: Math.round(num(it.x, 0, 100) * 10) / 10, y: Math.round(num(it.y, 0, 100) * 10) / 10, r: Math.round(num(it.r, -180, 180)) }));
      if (LUNCHBOX_COLORS.includes(body.color)) L.lunchboxColor = body.color;
      saveLearning(km, L);
      return send(res, 200, { ok: true, lunchbox: L.lunchbox, color: L.lunchboxColor || 'purple' });
    }
    if (p === '/api/learn' && req.method === 'POST') {
      const body = await readBody(req, 16 * 1024);
      const menu = forKid(); if (!menu) return;
      const words = trickWords(menu), L = getLearning(menu), day = todayISO(), SKILLS = mathSkills(menu);
      const before = starsMap(L, words), mBefore = mathStars(L, menu), logged = [];
      for (const r of Array.isArray(body.results) ? body.results.slice(0, 20) : []) {
        // Every answer goes in the question log for the report card, star or not.
        const entry = report.cleanAttempt(r, day);
        if (entry) logged.push(entry);
        if (r && SKILLS.includes(r.skill)) {
          const m = mathSkill(L, r.skill), cap = mathCap(menu, r.skill), lv = Math.min(m.level, cap);
          if (entry) { entry.s = r.skill; entry.lv = lv; }
          m.seen = (m.seen || 0) + 1; m.last = day;
          if (r.firstTry === true) {
            m.firstTry = (m.firstTry || 0) + 1; m.miss = 0; m.streak = (m.streak || 0) + 1;
            const d = m.days[lv] = m.days[lv] || [];
            if (!d.includes(day)) d.push(day);
            if (m.streak >= 5 && lv < cap) { m.level = lv + 1; m.streak = 0; }
          } else {
            m.streak = 0; m.miss = (m.miss || 0) + 1;
            if (m.miss >= 2 && lv > 0) { m.level = lv - 1; m.miss = 0; }
          }
          continue;
        }
        if (!r || !words.includes(r.word)) continue;
        if (entry) entry.w = r.word;
        const w = L.words[r.word] = L.words[r.word] || { seen: 0, firstTry: 0, days: [] };
        w.seen++; w.last = day;
        if (r.firstTry === true) { w.firstTry++; if (!w.days.includes(day)) w.days.push(day); }
      }
      saveLearning(menu, L);
      if (logged.length) writeJson(kidFile(menu, 'attempts.json'), getAttempts(menu).concat(logged).slice(-report.LOG_MAX));
      const stars = starsMap(L, words), math = mathPublic(L, menu);
      const gained = [...words.filter(w => stars[w] > before[w]),
        ...SKILLS.flatMap(k => [0, 1, 2].filter(lv => math.stars[k][lv] > mBefore[k][lv]).map(lv => `math:${k}:${lv}`))];
      return send(res, 200, { stars, math, gained, stickers: stickersUnlocked(L, words, menu) });
    }
    // Latest order for the next school day. Plain-text summary is ready for an Alexa skill or Shortcut later.
    if (p === '/api/order/next' && req.method === 'GET') {
      if (!ADMIN_PIN || (!isAdmin(req) && url.searchParams.get('pin') !== ADMIN_PIN)) return send(res, 401, { error: 'PIN required' });
      const pub = publicMenu();
      const o = getOrders().find(x => x.forDate === pub.forDate);
      return send(res, 200, { forDate: pub.forDate, order: o || null, text: o ? orderText(pub.kidName, o) : `${pub.kidName} hasn't ordered yet.` });
    }

    if (p.startsWith('/api/admin/')) {
      if (!ADMIN_PIN) return send(res, 503, { error: 'Set the ADMIN_PIN variable to use admin' });
      if (!isAdmin(req)) return send(res, 401, { error: 'Wrong PIN' });
      if (p === '/api/admin/menu' && req.method === 'GET') return send(res, 200, { menu: adminMenu(), nextDay: nextSchoolDay(getMenu()).date, today: todayISO(), voices: VOICES, tts: !!ELEVEN_KEY(), menuSync, defaultNutrislice: DEFAULT_NUTRISLICE, defaultTrickWords: TRICK_WORDS, photoMaker: photoMakerOn(), learning: Object.fromEntries([FIRST_KID, ...moreKids(getMenu()).map(k => k.id)].map(id => {
        const m = kidMenu(getMenu(), id), L = getLearning(m);
        return [id, { ...learningPublic(m), detail: L.words, mathDetail: L.math || {}, gift: giftStickers(L), level: m.level, defaultWords: trickWords({ ...m, trickWords: null }) }];
      })) });
      if (p === '/api/admin/menu-sync' && req.method === 'POST') { const r = await syncSchoolMenu(); warmVoices(); return send(res, 200, { ...r, menu: adminMenu(), nextDay: nextSchoolDay(getMenu()).date }); }
      if (p === '/api/admin/menu' && req.method === 'PUT') {
        const m = await readBody(req);
        const err = validMenu(m);
        if (err) return send(res, 400, { error: err });
        writeJson(MENU_FILE, m);
        warmVoices();   // record any new menu words in TT's voice in the background
        return send(res, 200, { ok: true });
      }
      if (p === '/api/admin/voice-warm' && req.method === 'POST') {
        if (!ELEVEN_KEY()) return send(res, 400, { error: 'Set ELEVENLABS_API_KEY first' });
        return send(res, 200, await warmVoices());
      }
      // Report card: the whole question log plus the star detail, for the admin charts.
      if (p === '/api/admin/report' && req.method === 'GET') {
        const m = forKid(); if (!m) return;
        const L = getLearning(m);
        return send(res, 200, { attempts: getAttempts(m), today: todayISO(), kidId: m.kidId, kidName: m.kidName, level: m.level, skills: mathSkills(m), trickWords: trickWords(m),
          words: L.words, math: L.math || {}, games: report.GAMES, levels: m.level === 'prek' ? report.PREK_LEVELS : report.MATH_LEVELS, mathOn: mathOn(m), challenges: m.challenges || 'all' });
      }
      // What the order email looks like right now (her latest order, or a sample).
      if (p === '/api/admin/email-preview' && req.method === 'GET') {
        const m = kidMenu(getMenu()), last = getOrders().slice(-1)[0] || { forDate: nextSchoolDay(m).date, main: 'Turkey Sandwich', fruit: 'Apple Slices', treat: 'Cookies', snack: 'Goldfish' };
        return send(res, 200, orderEmail(m.kidName, last, m).html, { 'Content-Type': 'text/html; charset=utf-8' });
      }
      if (p === '/api/admin/orders' && req.method === 'GET') return send(res, 200, getOrders().slice().reverse());
      // Clear the order for the next school day so she can pick again (the kiosk unlocks on its next refresh).
      if (p === '/api/admin/order' && req.method === 'DELETE') {
        const day = nextSchoolDay(getMenu()).date, orders = getOrders();
        const left = orders.filter(o => o.forDate !== day);
        writeJson(ORDERS_FILE, left);
        return send(res, 200, { ok: true, forDate: day, cleared: orders.length - left.length });
      }
      if (p === '/api/admin/upload' && req.method === 'POST') {
        const { dataUrl } = await readBody(req);
        const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(dataUrl || '');
        if (!m) return send(res, 400, { error: 'Expected a JPEG, PNG or WebP image' });
        const name = crypto.randomBytes(8).toString('hex') + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
        fs.writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(m[2], 'base64'));
        return send(res, 200, { url: '/uploads/' + name });
      }
      if (p === '/api/admin/gift-stickers' && req.method === 'POST') {
        const { count } = await readBody(req, 1024);
        if (!Number.isInteger(count) || count < 0 || count > 40) return send(res, 400, { error: 'Pick a number from 0 to 40' });
        const m = forKid(); if (!m) return;
        const L = getLearning(m); L.bonusStickers = count; saveLearning(m, L);
        return send(res, 200, { gift: count, stickers: stickersUnlocked(L, trickWords(m), m) });
      }
      if (p === '/api/admin/make-photo' && req.method === 'POST') {
        const { name } = await readBody(req, 4 * 1024);
        try { return send(res, 200, { url: await makeFoodPhoto(name || '') }); }
        catch (e) { console.warn('Photo maker:', e.message); return send(res, 400, { error: e.message }); }
      }
      if (p === '/api/admin/test-notify' && req.method === 'POST') {
        // Uses her latest order (or a sample one) so the test looks like the real email.
        const m = kidMenu(getMenu()), last = getOrders().slice(-1)[0] || { forDate: nextSchoolDay(m).date, main: 'Turkey Sandwich', fruit: 'Apple Slices', treat: 'Cookies', snack: 'Goldfish' };
        let mail = null;
        try { mail = orderEmail(m.kidName, last, m); } catch (e) { console.error('Test email build failed:', e.message); }
        const results = await notify('Lunch Picker test', 'Test message from the lunch picker. If you see this, notifications work.', mail && mail.html);
        return send(res, 200, { results });
      }
      return send(res, 404, { error: 'Unknown admin route' });
    }

    if (p.startsWith('/uploads/')) return serveFile(res, UPLOAD_DIR, p.slice('/uploads/'.length));
    if (p === '/' ) return serveFile(res, PUBLIC_DIR, 'index.html');
    if (p === '/admin') return serveFile(res, PUBLIC_DIR, 'admin.html');
    return serveFile(res, PUBLIC_DIR, p.slice(1));
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: e.message });
  }
});

// Railway stops the old copy with SIGTERM on every deploy. Exit cleanly so it isn't logged as a crash.
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    console.log(`${sig} received, shutting down`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  });
}

server.listen(PORT, () => {
  console.log(`Lunch picker on http://localhost:${PORT}  (data: ${DATA_DIR})`);
  if (!ADMIN_PIN) console.warn('ADMIN_PIN is not set: admin page is locked.');
  if (!ELEVEN_KEY()) console.warn('ELEVENLABS_API_KEY is not set: TT uses the device voice.');
  const syncAndWarm = () => syncSchoolMenu().finally(() => warmVoices());
  syncAndWarm();
  setInterval(syncAndWarm, 6 * 3600e3);
});
