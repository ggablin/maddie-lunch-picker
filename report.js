// Question log and report card: what she answered in the reading and math games, and the order email.
// attempts.json is a list, oldest first:
//   { t: ISO time, d: YYYY-MM-DD, k: 'reading'|'math', g: game, q: question, a: right answer,
//     x: [wrong taps in order], ok: right on the first try, w?: trick word, s?: math skill, lv?: math level }
const fs = require('fs');
const path = require('path');

const GAMES = {
  word: { k: 'reading', label: 'Find the word' },
  find: { k: 'reading', label: 'Read the food name' },
  match: { k: 'reading', label: 'Match word to picture' },
  sentence: { k: 'reading', label: 'Fill in the sentence' },
  count: { k: 'math', label: 'Counting' },
  next: { k: 'math', label: 'Number train' },
  add: { k: 'math', label: 'Adding' },
  sub: { k: 'math', label: 'Take away' },
  // Preschool games
  letter: { k: 'reading', label: 'Find the letter' },
  pic: { k: 'reading', label: 'Find the picture' },
  shape: { k: 'math', label: 'Colors and shapes' },
  more: { k: 'math', label: 'Which has more?' },
};
const PREK_LEVELS = { count: ['1 to 3', '1 to 5', '1 to 10'], shape: ['colors', 'shapes', 'colored shapes'], more: ['easy to see', 'up to 6', 'close together'] };
const MATH_LEVELS = { count: ['1-10 in rows', '1-10 mixed up', '11-20'], next: ['to 20', 'to 50', 'to 99'],
  add: ['sums to 5', 'sums to 10', 'counting on'], sub: ['from 5', 'from 10', 'written out'] };
const LOG_MAX = 5000;

const str = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
// Turn one result from the kiosk into a log entry, or null if it isn't a game answer.
function cleanAttempt(r, day) {
  if (!r || !GAMES[r.game] || !r.q) return null;
  return {
    t: new Date().toISOString(), d: day, k: GAMES[r.game].k, g: r.game,
    q: str(r.q, 160), a: str(r.answer, 60),
    x: (Array.isArray(r.wrong) ? r.wrong : []).slice(0, 6).map(v => str(v, 60)).filter(Boolean),
    ok: r.firstTry === true,
  };
}

// Totals for one day: first-try score overall and by kind, the misses, and stars earned that day.
function dayReport(attempts, day, L) {
  const list = attempts.filter(a => a.d === day);
  const tally = k => { const xs = list.filter(a => !k || a.k === k); return { right: xs.filter(a => a.ok).length, total: xs.length }; };
  const wordStars = Object.entries((L && L.words) || {}).filter(([, w]) => (w.days || []).includes(day)).map(([w]) => w);
  const mathStars = Object.entries((L && L.math) || {}).flatMap(([s, m]) =>
    Object.entries(m.days || {}).filter(([, ds]) => (ds || []).includes(day)).map(([lv]) => `${GAMES[s] ? GAMES[s].label : s} (${(MATH_LEVELS[s] || [])[lv] || 'level ' + (+lv + 1)})`));
  return { day, all: tally(), reading: tally('reading'), math: tally('math'), misses: list.filter(a => !a.ok), wordStars, mathStars };
}

const pct = t => (t.total ? Math.round(100 * t.right / t.total) : 0);
function reportText(rep) {
  if (!rep.all.total) return 'No reading or math games today.';
  const parts = [`Games today: ${rep.all.right} of ${rep.all.total} right on the first try`];
  if (rep.reading.total && rep.math.total) parts[0] += ` (reading ${rep.reading.right}/${rep.reading.total}, math ${rep.math.right}/${rep.math.total})`;
  if (rep.misses.length) parts.push('Needed another try: ' + rep.misses.map(m => `${m.q} (answer ${m.a}${m.x.length ? `, tried ${m.x.join(', ')}` : ''})`).join('; '));
  return parts.join('. ') + '.';
}

// ---------- the order email, in the sticker book style ----------
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FUN = "'Fredoka','Arial Rounded MT Bold','Trebuchet MS',Arial,sans-serif";
const WORD = "'Andika','Avenir Next','Segoe UI',Arial,sans-serif";
const INK = '#483127', BROWN = '#88421e', MUTED = '#8a6f5f';
// Washi tape strip above a card. Gmail drops the tilt; Apple Mail keeps it.
const tape = (c1, c2, rot) => `<div style="height:22px;width:120px;margin:0 auto -12px;position:relative;z-index:2;background:${c1};background-image:repeating-linear-gradient(115deg,${c1} 0 9px,${c2} 9px 18px);transform:rotate(${rot}deg);opacity:.92"></div>`;
const card = inner => `<div style="background:#ffffff;border:2px dashed #e0b28e;border-radius:22px;padding:22px 20px 18px;margin:0 0 22px;box-shadow:0 3px 0 #f1d9c6">${inner}</div>`;
const chip = (text, bg, fg) => `<span style="display:inline-block;background:${bg};color:${fg};font:700 12px/1 ${FUN};letter-spacing:.06em;text-transform:uppercase;padding:6px 10px;border-radius:99px">${e(text)}</span>`;

function picUrl(base, item) {
  if (!item) return null;
  if (item.image) return /^https?:/.test(item.image) ? item.image : base + '/' + item.image.replace(/^\//, '');
  if (item.art && fs.existsSync(path.join(__dirname, 'public', 'artwork', item.art + '.webp'))) return `${base}/artwork/${item.art}.webp`;
  return null;
}

function orderEmailHTML({ kid, order, when, pics, rep, base }) {
  const labels = order.buying ? ['School lunch'] : ['Lunch', 'Fruit', 'Treat'];
  const names = order.buying ? [order.schoolLunch] : [order.main, order.fruit, order.treat];
  const rows = [...labels.map((l, i) => [l, names[i]]).filter(([, n]) => n), ['Snack', order.snack]].filter(([, n]) => n);
  const COLORS = { Lunch: ['#ffe0eb', '#b2386a'], 'School lunch': ['#ffe0eb', '#b2386a'], Fruit: ['#dcf5e6', '#22683d'], Treat: ['#ece0ff', '#6243a6'], Snack: ['#fff0c7', '#8a5a00'] };
  const pic = name => (pics || []).find(p => p && p.name && (p.name === name || name.endsWith(p.name)));
  const lunch = rows.map(([label, name]) => {
    const u = picUrl(base, pic(name));
    const [bg, fg] = COLORS[label] || ['#eee', INK];
    return `<tr><td style="width:72px;padding:8px 0;vertical-align:middle">${u
      ? `<img src="${e(u)}" width="64" height="64" alt="" style="display:block;width:64px;height:64px;object-fit:contain;border-radius:16px;background:${bg}">`
      : `<div style="width:64px;height:64px;border-radius:16px;background:${bg}"></div>`}</td>
      <td style="padding:8px 0 8px 12px;vertical-align:middle">${chip(label, bg, fg)}<div style="font:700 22px/1.2 ${WORD};color:${INK};margin-top:6px">${e(name)}</div></td></tr>`;
  }).join('');

  let reportCard;
  if (!rep.all.total) {
    reportCard = `<p style="font:16px/1.5 ${WORD};color:${MUTED};margin:6px 0 0;text-align:center">No reading or math games today.</p>`;
  } else {
    const kinds = [['Reading', rep.reading, '#257de0'], ['Math', rep.math, '#e8702a']].filter(([, t]) => t.total);
    const bar = (t, c) => `<div style="height:10px;background:#f3e7dc;border-radius:99px;overflow:hidden"><div style="height:10px;width:${pct(t)}%;background:${c};border-radius:99px"></div></div>`;
    const stars = rep.wordStars.length + rep.mathStars.length;
    reportCard = `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td style="vertical-align:middle;width:150px;text-align:center">
          <div style="display:inline-block;border:4px solid #ffd15b;border-radius:50%;width:118px;height:118px;background:#fffaf0;text-align:center">
            <div style="font:700 40px/1 ${FUN};color:${BROWN};padding-top:26px">${rep.all.right}<span style="font-size:22px;color:${MUTED}">/${rep.all.total}</span></div>
            <div style="font:700 11px/1.2 ${FUN};color:${MUTED};text-transform:uppercase;letter-spacing:.05em;margin-top:6px">first try</div>
          </div></td>
        <td style="vertical-align:middle;padding-left:14px">
          ${kinds.map(([name, t, c]) => `<div style="margin:0 0 12px"><div style="font:700 15px/1.3 ${FUN};color:${INK};margin-bottom:5px">${name} <span style="color:${MUTED};font-weight:500">${t.right} of ${t.total} &middot; ${pct(t)}%</span></div>${bar(t, c)}</div>`).join('')}
          ${stars ? `<div style="font:700 15px/1.4 ${FUN};color:${BROWN}">&#9733; ${stars} new star${stars === 1 ? '' : 's'} today</div>
            <div style="font:14px/1.4 ${WORD};color:${MUTED}">${e([...rep.wordStars.map(w => `"${w}"`), ...rep.mathStars].join(', '))}</div>` : ''}
        </td></tr></table>
      ${rep.misses.length ? `<div style="border-top:2px dashed #f0dccb;margin:16px 0 0;padding-top:12px">
        <div style="font:700 16px/1.3 ${FUN};color:${BROWN};margin-bottom:6px">Needed another try</div>
        ${rep.misses.map(m => `<div style="padding:9px 0;border-top:1px solid #f6ebe1">
          <div style="font:700 11px/1.2 ${FUN};color:${MUTED};text-transform:uppercase;letter-spacing:.06em">${e(GAMES[m.g] ? GAMES[m.g].label : m.g)}</div>
          <div style="font:700 16px/1.35 ${WORD};color:${INK};margin-top:2px">${e(m.q)}</div>
          <div style="font:14px/1.4 ${WORD};color:${MUTED}">Answer: <b style="color:#22683d">${e(m.a)}</b>${m.x.length ? ` &middot; She tried: <b style="color:#a93837">${e(m.x.join(', '))}</b>` : ''}</div></div>`).join('')}
      </div>` : `<p style="font:700 16px/1.4 ${FUN};color:#22683d;margin:14px 0 0;text-align:center">Every question right on the first try today!</p>`}`;
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light">
<link href="https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Fredoka:wght@500;700&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:#fff4e7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#fff4e7" style="background:#fff4e7;background-image:repeating-linear-gradient(0deg,#f89aab2e 0 10px,transparent 10px 20px),repeating-linear-gradient(90deg,#f89aab2e 0 10px,transparent 10px 20px)"><tr><td align="center" style="padding:26px 12px 34px">
<div style="max-width:540px;margin:0 auto;text-align:left">
  <div style="text-align:center;margin-bottom:20px">
    <img src="${e(base)}/tt-photo.jpg" width="84" height="84" alt="TT" style="width:84px;height:84px;border-radius:50%;border:5px solid #ffffff;object-fit:cover;box-shadow:0 3px 8px rgba(120,64,37,.25)">
    <div style="font:700 28px/1.15 ${FUN};color:${BROWN};margin-top:10px">${e(kid)}'s lunch is packed!</div>
    <div style="display:inline-block;margin-top:8px;background:#ffffff;border-radius:99px;padding:6px 16px;font:700 15px/1.2 ${FUN};color:${MUTED}">for ${e(when)}</div>
  </div>
  ${tape('#ff81a5', '#ffbbcf', -4)}
  ${card(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${lunch}</table>`)}
  ${tape('#69d7cb', '#a4eee5', 3)}
  ${card(`<div style="font:700 22px/1.2 ${FUN};color:${BROWN};margin:0 0 14px;text-align:center">Today's report card</div>${reportCard}`)}
  <p style="font:14px/1.5 ${WORD};color:${MUTED};text-align:center;margin:0">
    <a href="${e(base)}/admin#report" style="color:${BROWN};font-weight:700">See every question and her progress</a><br>Sent by TT from the lunch picker</p>
</div></td></tr></table></body></html>`;
}

module.exports = { GAMES, MATH_LEVELS, PREK_LEVELS, LOG_MAX, cleanAttempt, dayReport, reportText, orderEmailHTML };
