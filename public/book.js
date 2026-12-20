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

  // Measure the actual edges, including unequal rows and the pressed-card offset.
  function connect(word, picture, n) {
    const match = word.closest('.match');
    const line = document.createElementNS('http://www.w3.org/2000/svg','svg');
    line.setAttribute('aria-hidden','true');
    line.setAttribute('class','thread');
    line.innerHTML = `<path stroke="#fffdf6" stroke-width="9"/><path stroke="${['#389859','#8956ca','#db791e'][n]}" stroke-width="5"/>`;
    match.append(line);
    function draw() {
      const origin = match.getBoundingClientRect();
      const a = word.getBoundingClientRect(), b = picture.getBoundingClientRect();
      const x = a.right - origin.left, y = b.left - origin.left;
      const top = a.top + a.height/2 - origin.top, end = b.top + b.height/2 - origin.top;
      const bend = (y - x) * .47;
      line.style.left = x + 'px';
      line.style.width = (y - x) + 'px';
      for (const path of line.children) {
        path.setAttribute('d', `M0 ${top} C${bend} ${top} ${y-x-bend} ${end} ${y-x} ${end}`);
      }
    }
    draw();
    if (window.ResizeObserver) {
      const observer = new ResizeObserver(() => {
        if (!match.isConnected) return observer.disconnect();
        draw();
      });
      [match, word, picture].forEach(node => observer.observe(node));
    }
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
  // The floor shadow ellipse is dropped: the cutout outline already grounds the food,
  // and a separate shadow looked like it was floating below it.
  const shade = (key, drawing) => {
    const paints = new Set();
    const shape = drawing.replace(/<ellipse cx="100" cy="148"[^>]*\/>/, '').replace(/fill="(#[\da-f]{6})"/gi, (_, color) => {
      paints.add(color);
      return `fill="url(#g${color.slice(1)})"`;
    }).replaceAll('#3d2b1f','#673925').replace(/stroke-width="([45])"/g,'stroke-width="3"');
    const defs = [...paints].map(c => `<radialGradient id="g${c.slice(1)}" cx=".34" cy=".2" r=".84">
      <stop stop-color="${tint(c,.43)}"/><stop offset=".56" stop-color="${c}"/>
      <stop offset="1" stop-color="${tint(c,-.22)}"/></radialGradient>`).join('');
    const svg = shape
      .replace('viewBox="0 0 200 160"', 'viewBox="-4 -4 208 168"')
      .replace('>', `><defs>${defs}</defs>`);
    return `<img class="food-art cutout" src="data:image/svg+xml,${encodeURIComponent(svg)}" alt="" draggable="false" data-art="${key}">`;
  };
  for (const [key, drawing] of Object.entries(foodDrawings)) ART[key] = shade(key, drawing);
  const ONE_ART = {};
  for (const [key, drawing] of Object.entries(window.oneDrawings || {})) ONE_ART[key] = shade(key, drawing);
  // Counting games show one piece per picture. A family photo can't be checked, so a food
  // with a photo uses its drawing when it has one.
  window.countArt = item => (item && ONE_ART[item.art]) || (item && item.image && ART[item.art]) || artFor(item);
})();

// TT's number express. The three car centers align with the HTML drop slots.
(() => {
  const wheel = (x,r=17) => `<g transform="translate(${x} ${158-r})">
    <circle r="${r}" fill="#493640"/><circle r="${r-5}" fill="#e85841" stroke="#ffb861" stroke-width="3"/>
    <circle r="5" fill="#fff2b2" stroke-width="2"/></g>`;
  const cars = [['#ffcf52','#c47222','#fff2ac'],['#78d4f6','#336a9b','#daf6ff'],['#ff91bc','#b34672','#ffe2ee']];
  ICON.train = `<svg viewBox="0 0 600 174" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" stroke="#523437" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <defs><linearGradient id="paint" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".55"/><stop offset=".52" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#82351b" stop-opacity=".24"/></linearGradient></defs>
    <path d="M12 166H590" stroke="#a7724e" stroke-width="12" stroke-dasharray="10 15"/>
    <path d="M5 160H595" stroke="#79565a" stroke-width="7"/>
    <path d="M6 158H594" stroke="#e2b58e" stroke-width="2"/>
    <path d="M30 118H488" stroke-width="12"/>
    ${cars.map(([body,border,panel],i)=>`<g transform="translate(${i*138} 0)">
      <rect x="7" y="43" width="124" height="91" rx="16" fill="${body}" stroke="${border}"/>
      <rect x="9" y="45" width="120" height="87" rx="15" fill="url(#paint)" stroke="none"/>
      <rect x="15" y="52" width="108" height="74" rx="14" fill="${panel}" stroke="${border}" stroke-width="2"/>
      <rect x="4" y="35" width="130" height="13" rx="6" fill="${body}" stroke="${border}"/>
      <path d="M12 40H118" stroke="white" stroke-width="3" opacity=".72"/>
      <rect x="5" y="127" width="128" height="10" rx="5" fill="${border}" stroke-width="3"/>
      ${wheel(32)}${wheel(106)}</g>`).join('')}
    <g class="puff" fill="white" stroke="#92afc1" stroke-width="3">
      <path d="M526 30C512 34 503 22 513 15Q516 3 529 10Q545 7 543 21Q548 33 535 34Z"/>
      <circle cx="551" cy="36" r="6"/></g>
    <path d="M540 85 534 50H565L559 85Z" fill="#57536c"/>
    <rect x="529" y="44" width="41" height="13" rx="5" fill="#ffca4e"/>
    <rect x="427" y="30" width="76" height="101" rx="9" fill="#ed5844"/>
    <rect x="436" y="40" width="57" height="55" rx="10" fill="#bdedf5"/>
    <path d="M419 33Q419 15 462 15T511 33Z" fill="#24b4af"/>
    <path d="M429 26Q445 18 471 21" stroke="#b9fff6" stroke-width="3"/>
    <g transform="translate(465 71)" stroke-width="3">
      <circle cx="-16" cy="-13" r="7" fill="#633b32"/><circle cx="16" cy="-13" r="7" fill="#633b32"/>
      <ellipse rx="23" ry="20" fill="#ffad44"/>
      <path d="M-6-18 0-9 6-18M-22-4l9 5-9 2M22-4l-9 5 9 2" fill="#533233" stroke="none"/>
      <ellipse cy="9" rx="13" ry="9" fill="#fff3d7" stroke="none"/>
      <path d="M-8-2v3m16-3v3M-2 6h4M0 6v4m-5 0q3 3 5 0 2 3 5 0" fill="none"/>
      <path d="M-19-15Q0-42 19-15Z" fill="#2baaaa"/><path d="M-17-15H22"/></g>
    <rect x="504" y="77" width="72" height="51" rx="12" fill="#20b6b6"/>
    <rect x="504" y="77" width="72" height="51" rx="12" fill="url(#paint)"/>
    <path d="M520 79v45M560 79v45" stroke="#ffe181" stroke-width="6"/>
    <circle cx="577" cy="96" r="12" fill="#ffce4e"/><circle cx="580" cy="94" r="5" stroke="none" fill="#fffbd6"/>
    <path d="M426 119H577L596 149H558L545 135H426Z" fill="#ff744e"/>
    <path d="M566 129l8 13m1-13 9 13" stroke="#ffcb59"/>
    ${wheel(452,23)}${wheel(505,20)}${wheel(548,15)}
    <path d="M452 135 505 138" stroke="#ffdfa3" stroke-width="6"/>
  </svg>`;
})();
