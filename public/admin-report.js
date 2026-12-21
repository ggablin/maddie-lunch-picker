// Report card for parents: charts and the question log, built from /api/admin/report.
// Plain SVG, no libraries. Reading is blue, math is orange, everywhere on the page.
window.AdminReport = (function () {
  const COLORS = { reading: '#257de0', math: '#f47230' };
  const KIND_NAME = { reading: 'Reading', math: 'Math' };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-label="Right first try"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.8"/></svg>';
  const RETRY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-label="Needed another try"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>';

  const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d) + n * 864e5).toISOString().slice(0, 10); };
  const fmt = (iso, o) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
  const dayLong = iso => fmt(iso, { weekday: 'long', month: 'short', day: 'numeric' });
  const dayShort = iso => fmt(iso, { month: 'short', day: 'numeric' });
  const pct = (r, t) => (t ? Math.round(100 * r / t) : 0);
  const tally = xs => ({ right: xs.filter(a => a.ok).length, total: xs.length });
  const gameLabel = (data, g) => (data.games[g] || {}).label || g;

  let state = { range: '7', kind: 'all', misses: false, days: 5 }, data = null, root = null;

  // ---------- one question row (also used on the Today tab) ----------
  function qRow(a, showGame = true) {
    return `<div class="q ${a.ok ? 'ok' : 'miss'}">${a.ok ? CHECK : RETRY}<div>
      ${showGame ? `<div class="qg">${esc(gameLabel(data, a.g))}${a.s ? ` &middot; ${esc(((data.levels[a.s] || [])[a.lv]) || '')}` : ''}</div>` : ''}
      <div><b>${esc(a.q)}</b></div>
      <div class="qa">Answer: <b class="r">${esc(a.a)}</b>${a.x && a.x.length ? ` &middot; tried <b class="w">${esc(a.x.join(', '))}</b> first` : ''}</div></div></div>`;
  }

  // ---------- Today tab summary ----------
  function today(el, d) {
    data = d;
    const list = d.attempts.filter(a => a.d === d.today);
    if (!list.length) { el.innerHTML = `<p class="hint" style="margin:6px 0 0">No reading or math games yet today.</p>`; return; }
    const all = tally(list), misses = list.filter(a => !a.ok);
    const kinds = ['reading', 'math'].map(k => [k, tally(list.filter(a => a.k === k))]).filter(([, t]) => t.total);
    el.innerHTML = `<div class="kpis" style="margin:10px 0 6px">
        <div class="kpi"><div class="k-label">Right on the first try</div><div class="k-val">${all.right} of ${all.total}</div><div class="k-sub">${pct(all.right, all.total)}%</div></div>
        ${kinds.map(([k, t]) => `<div class="kpi"><div class="k-label">${KIND_NAME[k]}</div><div class="k-val">${pct(t.right, t.total)}%</div><div class="k-sub">${t.right} of ${t.total}</div></div>`).join('')}
      </div>
      ${misses.length ? `<p class="hint" style="margin:10px 0 0;font-weight:600;color:var(--ink)">Needed another try</p>${misses.map(a => qRow(a)).join('')}` : '<p class="hint" style="margin:8px 0 0;color:var(--go);font-weight:600">Every question right on the first try today.</p>'}
      <p style="margin:12px 0 0"><a href="#report">Open the full report card</a></p>`;
  }

  // ---------- filters and slicing ----------
  function slice() {
    const all = data.attempts.filter(a => state.kind === 'all' || a.k === state.kind);
    const first = data.attempts.length ? data.attempts[0].d : data.today;
    const n = state.range === 'all' ? null : +state.range;
    const start = n ? addDays(data.today, -(n - 1)) : first;
    const cur = all.filter(a => a.d >= start && a.d <= data.today);
    const prev = n ? all.filter(a => a.d >= addDays(start, -n) && a.d < start) : [];
    return { start, cur, prev, n };
  }

  function filtersHTML() {
    const seg = (key, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-${key}="${v}" class="${state[key] === v ? 'on' : ''}" aria-pressed="${state[key] === v}">${l}</button>`).join('')}</div>`;
    return `<div class="filters">${seg('range', [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['all', 'All time']])}
      ${seg('kind', [['all', 'Everything'], ['reading', 'Reading'], ['math', 'Math']])}</div>`;
  }

  // ---------- stat tiles ----------
  function kpis(s) {
    const cur = tally(s.cur), prev = tally(s.prev), days = new Set(s.cur.map(a => a.d)).size;
    let delta = '';
    if (s.n && prev.total >= 5 && cur.total) {
      const dpts = pct(cur.right, cur.total) - pct(prev.right, prev.total);
      delta = dpts === 0 ? `Same as the ${s.n} days before` : `<span class="${dpts > 0 ? 'delta-up' : 'delta-down'}">${dpts > 0 ? 'Up' : 'Down'} ${Math.abs(dpts)} points</span> vs the ${s.n} days before`;
    }
    const tiles = [`<div class="kpi"><div class="k-label">Right on the first try</div><div class="k-val">${cur.total ? pct(cur.right, cur.total) + '%' : '-'}</div><div class="k-sub">${delta || `${cur.right} of ${cur.total} questions`}</div></div>`,
      `<div class="kpi"><div class="k-label">Questions answered</div><div class="k-val">${cur.total}</div><div class="k-sub">on ${days} day${days === 1 ? '' : 's'}</div></div>`];
    if (state.kind === 'all') for (const k of ['reading', 'math']) {
      const t = tally(s.cur.filter(a => a.k === k));
      tiles.push(`<div class="kpi"><div class="k-label"><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${COLORS[k]};margin-right:6px"></span>${KIND_NAME[k]}</div><div class="k-val">${t.total ? pct(t.right, t.total) + '%' : '-'}</div><div class="k-sub">${t.right} of ${t.total} first try</div></div>`);
    }
    const words = data.trickWords || [], starOf = w => Math.min(3, (((data.words || {})[w] || {}).days || []).length);
    const learned = words.filter(w => starOf(w) >= 3).length, stars = words.reduce((n, w) => n + starOf(w), 0);
    if (state.kind !== 'math') tiles.push(`<div class="kpi"><div class="k-label">${data.level === 'prek' ? 'Letters learned' : 'Trick words learned'}</div><div class="k-val">${learned} <span style="font-size:18px;color:var(--muted)">of ${words.length}</span></div><div class="k-sub">${stars} of ${words.length * 3} stars</div></div>`);
    return `<div class="kpis">${tiles.join('')}</div>`;
  }

  // ---------- by-day charts ----------
  function byDay(s) {
    const days = [];
    for (let d = s.start; d <= data.today; d = addDays(d, 1)) days.push(d);
    const kinds = state.kind === 'all' ? ['reading', 'math'] : [state.kind];
    const rows = days.map(d => {
      const xs = s.cur.filter(a => a.d === d), r = { d };
      for (const k of kinds) r[k] = tally(xs.filter(a => a.k === k));
      return r;
    });
    return { days, rows, kinds };
  }

  // Tooltip: built with textContent so menu and word text is never parsed as HTML.
  function tipShow(tip, wrap, x, y, head, lines) {
    tip.textContent = '';
    const h = document.createElement('div'); h.className = 't-head'; h.textContent = head; tip.appendChild(h);
    for (const [color, val, label] of lines) {
      const row = document.createElement('div'); row.className = 't-row';
      const key = document.createElement('i'); key.style.background = color;
      const b = document.createElement('b'); b.textContent = val;
      const sp = document.createElement('span'); sp.textContent = label;
      row.append(key, b, sp); tip.appendChild(row);
    }
    tip.classList.add('show');
    const w = wrap.clientWidth, tw = tip.offsetWidth;
    tip.style.left = Math.max(0, Math.min(w - tw, x - tw / 2)) + 'px';
    tip.style.top = Math.max(0, y - tip.offsetHeight - 12) + 'px';
  }

  function lineChart(el, bd) {
    const W = Math.max(300, el.clientWidth), H = 220, m = { l: 38, r: 92, t: 14, b: 26 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b, n = bd.days.length;
    const X = i => m.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw), Y = v => m.t + ih - (v / 100) * ih;
    const ticks = xTicks(bd.days, iw);
    let svg = `<g class="grid">${[0, 25, 50, 75, 100].map(v => `<line x1="${m.l}" x2="${m.l + iw}" y1="${Y(v)}" y2="${Y(v)}"/>`).join('')}</g>
      <g class="axis">${[0, 50, 100].map(v => `<text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${v}%</text>`).join('')}
      ${ticks.map(i => `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(dayShort(bd.days[i]))}</text>`).join('')}</g>`;
    const ends = [];
    for (const k of bd.kinds) {
      const pts = bd.rows.map((r, i) => (r[k].total ? [X(i), Y(pct(r[k].right, r[k].total)), r[k]] : null)).filter(Boolean);
      if (!pts.length) continue;
      if (pts.length > 1) svg += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('')}" fill="none" stroke="${COLORS[k]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
      svg += pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${COLORS[k]}" stroke="#fff" stroke-width="2"/>`).join('');
      const last = pts[pts.length - 1];
      ends.push({ k, x: last[0], y: last[1], v: pct(last[2].right, last[2].total) });
    }
    // Direct labels at the line ends, nudged apart if they would overlap.
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
    svg += ends.map(e => `<text class="end-label" x="${e.x + 10}" y="${e.y + 4}">${KIND_NAME[e.k]} ${e.v}%</text>`).join('');
    svg += `<line class="xhair" y1="${m.t}" y2="${m.t + ih}" x1="0" x2="0" visibility="hidden"/><rect class="hit" x="${m.l - 10}" y="0" width="${iw + 20}" height="${H}"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Percent right on the first try, by day">${svg}</svg><div class="tip"></div>`;
    const sv = el.querySelector('svg'), tip = el.querySelector('.tip'), xh = sv.querySelector('.xhair');
    const played = bd.rows.map((r, i) => (bd.kinds.some(k => r[k].total) ? i : -1)).filter(i => i >= 0);
    const hover = ev => {
      if (!played.length) return;
      const bx = sv.getBoundingClientRect(), px = (ev.clientX - bx.left) * (W / bx.width);
      const i = played.reduce((best, j) => (Math.abs(X(j) - px) < Math.abs(X(best) - px) ? j : best), played[0]);
      xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i)); xh.setAttribute('visibility', 'visible');
      const r = bd.rows[i];
      tipShow(tip, el, X(i) * (bx.width / W), m.t + 10, dayLong(r.d), bd.kinds.filter(k => r[k].total).map(k => [COLORS[k], pct(r[k].right, r[k].total) + '%', `${KIND_NAME[k]}, ${r[k].right} of ${r[k].total}`]));
    };
    sv.querySelector('.hit').addEventListener('pointermove', hover);
    sv.querySelector('.hit').addEventListener('pointerleave', () => { tip.classList.remove('show'); xh.setAttribute('visibility', 'hidden'); });
  }

  // Up to ~7 evenly spaced date labels, always including the last day.
  function xTicks(days, iw) {
    const n = days.length, max = Math.max(2, Math.floor(iw / 70));
    if (n <= max) return days.map((_, i) => i);
    const step = Math.ceil((n - 1) / (max - 1)), out = [];
    for (let i = n - 1; i >= 0; i -= step) out.unshift(i);
    return out;
  }

  // Bar with only its top corners rounded, sitting on the baseline.
  const barPath = (x, y, w, h, r) => { r = Math.min(r, h, w / 2); return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`; };

  function barChart(el, bd) {
    const W = Math.max(300, el.clientWidth), H = 170, m = { l: 38, r: 92, t: 10, b: 26 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b, n = bd.days.length;
    const totals = bd.rows.map(r => bd.kinds.reduce((s, k) => s + r[k].total, 0));
    const top = Math.max(4, Math.ceil(Math.max(...totals) / 4) * 4);
    const slot = iw / n, bw = Math.max(3, Math.min(26, slot - 4));
    const X = i => m.l + slot * i + (slot - bw) / 2, Y = v => m.t + ih - (v / top) * ih;
    const ticks = xTicks(bd.days, iw);
    let svg = `<g class="grid">${[0, top / 2, top].map(v => `<line x1="${m.l}" x2="${m.l + iw}" y1="${Y(v)}" y2="${Y(v)}"/>`).join('')}</g>
      <g class="axis">${[0, top / 2, top].map(v => `<text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
      ${ticks.map(i => `<text x="${X(i) + bw / 2}" y="${H - 6}" text-anchor="middle">${esc(dayShort(bd.days[i]))}</text>`).join('')}</g>`;
    bd.rows.forEach((r, i) => {
      let base = 0;
      const segs = bd.kinds.filter(k => r[k].total);
      segs.forEach((k, j) => {
        const v = r[k].total, y = Y(base + v), h = Y(base) - y - (j ? 2 : 0);   // 2px gap between stacked segments
        svg += j === segs.length - 1 ? `<path class="bar" data-i="${i}" d="${barPath(X(i), y, bw, h, 4)}" fill="${COLORS[k]}"/>` : `<rect class="bar" data-i="${i}" x="${X(i)}" y="${y}" width="${bw}" height="${h}" fill="${COLORS[k]}"/>`;
        base += v;
      });
      if (totals[i]) svg += `<rect class="hit" data-i="${i}" x="${m.l + slot * i}" y="${m.t}" width="${slot}" height="${ih}"/>`;
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Questions answered per day">${svg}</svg><div class="tip"></div>`;
    const sv = el.querySelector('svg'), tip = el.querySelector('.tip');
    sv.querySelectorAll('.hit').forEach(h => {
      const i = +h.dataset.i, r = bd.rows[i];
      h.addEventListener('pointermove', () => {
        sv.querySelectorAll('.bar').forEach(b => b.classList.toggle('hot', +b.dataset.i === i));
        const bx = sv.getBoundingClientRect();
        tipShow(tip, el, (X(i) + bw / 2) * (bx.width / W), Y(totals[i]) * (bx.height / H), dayLong(r.d),
          bd.kinds.filter(k => r[k].total).map(k => [COLORS[k], String(r[k].total), `${KIND_NAME[k]} question${r[k].total === 1 ? '' : 's'}`]));
      });
      h.addEventListener('pointerleave', () => { tip.classList.remove('show'); sv.querySelectorAll('.bar').forEach(b => b.classList.remove('hot')); });
    });
  }

  // ---------- by game ----------
  function byGame(s) {
    const games = Object.keys(data.games).filter(g => state.kind === 'all' || data.games[g].k === state.kind);
    const rows = games.map(g => ({ g, k: data.games[g].k, t: tally(s.cur.filter(a => a.g === g)) })).filter(r => r.t.total);
    if (!rows.length) return '';
    return `<section><h3>By game</h3><p class="hint">Right on the first try, in each kind of question.</p><div class="gbars">${rows.map(r => `<div class="gbar">
      <div>${esc(gameLabel(data, r.g))}<span class="kind">${KIND_NAME[r.k]}</span></div>
      <div class="track" title="${esc(gameLabel(data, r.g))}: ${r.t.right} of ${r.t.total}"><div class="fill" style="width:${Math.max(1.5, pct(r.t.right, r.t.total))}%;background:${COLORS[r.k]}"></div></div>
      <div class="val"><b>${pct(r.t.right, r.t.total)}%</b> &middot; ${r.t.right} of ${r.t.total}</div></div>`).join('')}</div></section>`;
  }

  // ---------- trick words ----------
  function wordsCard(s) {
    if (state.kind === 'math') return '';
    const words = data.trickWords || [];
    const stats = words.map(w => ({ w, t: tally(s.cur.filter(a => a.w === w)), stars: Math.min(3, (((data.words || {})[w] || {}).days || []).length) }));
    const practice = stats.filter(x => x.t.total && x.t.right < x.t.total).sort((a, b) => a.t.right / a.t.total - b.t.right / b.t.total || b.t.total - a.t.total);
    const unseen = stats.filter(x => !(((data.words || {})[x.w] || {}).seen));
    const chip = x => `<div class="wchip"><b>${esc(x.w)}</b> <span class="stars" style="font-size:12px">${'&#9733;'.repeat(x.stars)}${'&#9734;'.repeat(3 - x.stars)}</span>
      <div class="wmeta">${x.t.right} of ${x.t.total} first try</div><div class="wtrack"><i style="width:${pct(x.t.right, x.t.total)}%"></i></div></div>`;
    return `<section><h3>${data.level === 'prek' ? 'Letters' : 'Trick words'} to practice</h3>
      ${practice.length ? `<p class="hint">${data.level === 'prek' ? 'Letters' : 'Words'} she missed at least once in this range, hardest first.</p><div class="words">${practice.slice(0, 15).map(chip).join('')}</div>`
        : `<p class="hint">No missed ${data.level === 'prek' ? 'letters' : 'trick words'} in this range.</p>`}
      ${unseen.length ? `<p class="hint" style="margin:12px 0 0">Not asked yet (${unseen.length}): ${esc(unseen.map(x => x.w).join(', '))}</p>` : ''}</section>`;
  }

  // ---------- math levels ----------
  function levelsCard() {
    if (state.kind === 'reading' || (!data.mathOn && !Object.keys(data.math || {}).length)) return '';
    const NAMES = Object.fromEntries(data.skills.map(s => [s, gameLabel(data, s)]));
    return `<section><h3>Math levels</h3><p class="hint">Five right in a row moves her up a level; two misses in a row move her down.</p><div class="levels">${Object.keys(NAMES).map(sk => {
      const m = (data.math || {})[sk] || {}, lv = m.level || 0, labs = data.levels[sk] || [];
      // When she reached this level: the start of her latest run of answers at it.
      const mine = data.attempts.filter(a => a.s === sk);
      let k = mine.length - 1; while (k > 0 && mine[k - 1].lv === lv) k--;
      const since = mine[k] && mine[k].lv === lv ? mine[k] : null;
      return `<div class="lvl"><div><b>${NAMES[sk]}</b></div><div><div class="steps">${labs.map((_, i) => `<i class="${i < lv ? 'done' : i === lv && m.seen ? 'now' : ''}"></i>`).join('')}</div>
        <small>${m.seen ? `Level ${lv + 1}: ${esc(labs[lv] || '')}${since ? `, since ${esc(dayShort(since.d))}` : ''} &middot; ${m.firstTry || 0} of ${m.seen} right first try overall` : 'Not played yet'}</small></div></div>`;
    }).join('')}</div></section>`;
  }

  // ---------- question log ----------
  function logCard(s) {
    const xs = s.cur.filter(a => !state.misses || !a.ok);
    const days = [...new Set(xs.map(a => a.d))].sort().reverse();
    const body = days.slice(0, state.days).map(d => {
      const list = xs.filter(a => a.d === d).slice().reverse(), all = tally(s.cur.filter(a => a.d === d));
      return `<div class="qday"><h4>${esc(dayLong(d))}<span>${all.right} of ${all.total} first try</span></h4>${list.map(a => qRow(a)).join('')}</div>`;
    }).join('');
    return `<section><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px"><h3 style="margin:0">Every question</h3>
      <label class="chk"><span class="switch"><input type="checkbox" id="rc-misses" ${state.misses ? 'checked' : ''}><span></span></span> Only the ones she missed</label></div>
      ${body || `<p class="empty">${state.misses ? 'No misses in this range.' : 'No questions in this range.'}</p>`}
      ${days.length > state.days ? `<button class="ghost" id="rc-more">Show more days (${days.length - state.days} more)</button>` : ''}</section>`;
  }

  function render() {
    const s = slice();
    if (!data.attempts.length) {
      root.innerHTML = `<section><p class="empty">No questions yet. Every reading and math question she answers on the kiosk from now on shows up here.</p></section>`;
      return;
    }
    const bd = byDay(s), legend = bd.kinds.length > 1 ? `<div class="legend">${bd.kinds.map(k => `<span><i style="background:${COLORS[k]}"></i>${KIND_NAME[k]}</span>`).join('')}</div>` : '';
    root.innerHTML = filtersHTML() + kpis(s) + (s.cur.length ? `
      <section><h3>Right on the first try, by day</h3>${legend}<div class="chart" id="rc-line"></div>
        <details style="margin-top:8px"><summary class="hint" style="cursor:pointer;margin:0">Daily numbers</summary><div class="table-wrap"><table><thead><tr><th>Day</th>${bd.kinds.map(k => `<th class="num">${KIND_NAME[k]}</th>`).join('')}</tr></thead><tbody>
          ${bd.rows.filter(r => bd.kinds.some(k => r[k].total)).reverse().map(r => `<tr><td>${esc(dayLong(r.d))}</td>${bd.kinds.map(k => `<td class="num">${r[k].total ? `${pct(r[k].right, r[k].total)}% (${r[k].right} of ${r[k].total})` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></section>
      <section><h3>Questions per day</h3>${bd.kinds.length > 1 ? legend.replace(/<i /g, '<i class="box" ') : ''}<div class="chart" id="rc-bars"></div></section>
      <div class="cols" style="margin-bottom:16px">${byGame(s) || ''}${levelsCard()}</div>
      ${wordsCard(s)}${logCard(s)}` : `<section><p class="empty">No questions in this range. Try a longer range.</p></section>`);
    // An empty half of the two-column row would leave a gap; let the other card fill it.
    const cols = root.querySelector('.cols'); if (cols && cols.children.length < 2) cols.style.gridTemplateColumns = '1fr';
    if (s.cur.length) { lineChart(root.querySelector('#rc-line'), bd); barChart(root.querySelector('#rc-bars'), bd); }
    root.querySelectorAll('[data-range]').forEach(b => b.onclick = () => { state.range = b.dataset.range; state.days = 5; render(); });
    root.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { state.kind = b.dataset.kind; render(); });
    const mi = root.querySelector('#rc-misses'); if (mi) mi.onchange = () => { state.misses = mi.checked; render(); };
    const more = root.querySelector('#rc-more'); if (more) more.onclick = () => { state.days += 7; render(); };
  }

  let resizeT;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (root && data && root.offsetParent) render(); }, 150); });

  return { render(el, d) { root = el; data = d; render(); }, today };
})();
