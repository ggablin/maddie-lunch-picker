// A sheet of die-cut stickers shared by the kiosk pages. All artwork stays local.
(() => {
  const icon = body => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  Object.assign(ICON, {
    back: icon('<path d="M20 6 4 21l16 15v-9q15-2 22 12Q43 15 20 15Z" fill="#56d7cf" stroke="#236469" stroke-width="3"/><path d="m11 20 6-6" stroke="white" stroke-width="3"/>'),
    speaker: icon('<path d="M5 17h8l12-10v34L13 31H5Z" fill="#50d2cd" stroke="#27646a" stroke-width="3"/><path d="M12 20v8" stroke="#fff" stroke-width="3"/><g class="echo" stroke="#8a52b5" stroke-width="4"><path d="M32 17q7 7 0 14"/><path d="M38 10q14 14 0 28"/></g>'),
    star: icon('<path d="m24 3 7 13 14 3-10 11 2 14-13-7-13 7 2-14L3 19l14-3Z" fill="#ffce42" stroke="#b96922" stroke-width="3"/><path d="m24 9-5 11-8 1" stroke="#fffaaf" stroke-width="4"/><path d="m35 4 2 6 6 1-6 2-2 6-2-6-6-2 6-1Z" fill="white"/>'),
    send: icon('<path d="M3 21 44 5 32 43 21 31l-9 8 2-12Z" fill="#fff" stroke="#14583c" stroke-width="3"/><path d="M14 27 41 8 21 31l-9 8Z" fill="#6cded6"/>'),
    reset: icon('<path d="M9 20a16 16 0 1 1 3 15M7 9v13h13" stroke="#7545a9" stroke-width="6"/>'),
    book: icon('<path d="M3 9q11-4 21 3 10-7 21-3v29q-10-4-21 3-11-7-21-3Z" fill="#fff" stroke="#7550b0" stroke-width="4"/><path d="M24 12v27M9 18l9 2m-9 5 9 2m12-7 9-2m-9 9 9-2" stroke="#9d75cb" stroke-width="3"/>'),
    heart: icon('<path d="M24 43C-16 16 13-4 24 13 35-4 64 16 24 43Z" fill="#ff77aa" stroke="#fff" stroke-width="4"/><path d="M10 18q0-5 5-5" stroke="white" stroke-width="3"/>')
  });

  // Join centers of the two cards, even after rotation or font reflow.
  function connect(word, picture, n) {
    const match = word.closest('.match'), columns = match.querySelectorAll('.col');
    const row = el => [...el.parentElement.children].indexOf(el);
    const line = document.createElementNS('http://www.w3.org/2000/svg','svg');
    line.setAttribute('aria-hidden','true');
    line.setAttribute('class','thread');
    line.setAttribute('viewBox','0 0 100 100');
    line.setAttribute('preserveAspectRatio','none');
    const pos = el => {
      const count = columns[0].children.length;
      return (row(el) + .5) * 100 / count;
    };
    const a = pos(word), b = pos(picture);
    line.innerHTML = `<path d="M0 ${a} C48 ${a} 52 ${b} 100 ${b}" stroke="${['#389859','#8956ca','#db791e'][n]}" stroke-width="5" vector-effect="non-scaling-stroke" pathLength="1" fill="none"/>`;
    match.append(line);
  }
  window.bookConnect = connect;
})();

// Shade each ingredient separately. An SVG image keeps paint IDs isolated
// when the same food appears many times in a counting game.
(() => {
  const tint = (hex, amount) => '#' + hex.slice(1).match(/../g).map(pair => {
    const n = parseInt(pair, 16);
    return Math.round(n + ((amount > 0 ? 255 : 0) - n) * Math.abs(amount)).toString(16).padStart(2, '0');
  }).join('');
  for (const [key, drawing] of Object.entries(foodDrawings)) {
    const paints = new Set();
    const shape = drawing.replace(/fill="(#[\da-f]{6})"/gi, (_, color) => {
      paints.add(color);
      return `fill="url(#g${color.slice(1)})"`;
    }).replaceAll('#3d2b1f','#673925').replace(/stroke-width="([45])"/g,'stroke-width="3"');
    const defs = [...paints].map(c => `<radialGradient id="g${c.slice(1)}" cx=".34" cy=".2" r=".84">
      <stop stop-color="${tint(c,.43)}"/><stop offset=".56" stop-color="${c}"/>
      <stop offset="1" stop-color="${tint(c,-.22)}"/></radialGradient>`).join('');
    const svg = shape
      .replace('viewBox="0 0 200 160"', 'viewBox="-4 -4 208 168"')
      .replace('>', `><defs>${defs}</defs>`);
    ART[key] = `<img class="food-art cutout" src="data:image/svg+xml,${encodeURIComponent(svg)}" alt="" draggable="false" data-art="${key}">`;
  }
})();
