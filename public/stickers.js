// Maddie's lunchbox and the stickers she unlocks for it (one to start, one per word with 3 stars).
// Each sticker is drawn on a 100 x 100 grid. stickerSVG() adds the white die-cut border and shadow.
(function () {
  const INK = '#3d2b1f';
  const S = [
    // 0: TT, her tiger (the starter sticker)
    ['tt', `<circle cx="26" cy="26" r="13" fill="#2b2220"/><circle cx="74" cy="26" r="13" fill="#2b2220"/><circle cx="26" cy="27" r="6" fill="#f6c27c"/><circle cx="74" cy="27" r="6" fill="#f6c27c"/>
      <circle cx="50" cy="54" r="38" fill="#e39a45"/><path d="M50 16v12M36 19l4 10M64 19l-4 10" stroke="#2b2220" stroke-width="5" stroke-linecap="round"/>
      <path d="M12 52h10M14 64l9-3M88 52H78M86 64l-9-3" stroke="#2b2220" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="50" cy="68" rx="22" ry="17" fill="#fff6ea"/><circle cx="37" cy="47" r="6" fill="#2b2220"/><circle cx="63" cy="47" r="6" fill="#2b2220"/>
      <circle cx="39" cy="45" r="2" fill="#fff"/><circle cx="65" cy="45" r="2" fill="#fff"/><path d="M43 60h14l-7 7z" fill="#8f4d20"/>
      <path d="M50 67v4M42 73q8 6 16 0" stroke="#2b2220" stroke-width="3" fill="none" stroke-linecap="round"/>`],
    ['star', `<path d="M50 6l13 27 30 4-22 21 5 30-26-14-26 14 5-30L7 37l30-4z" fill="#ffd23f" stroke="#e8a317" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="40" cy="50" r="4" fill="${INK}"/><circle cx="60" cy="50" r="4" fill="${INK}"/><path d="M42 60q8 7 16 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`],
    ['heart', `<path d="M50 88C20 66 6 50 6 32 6 18 17 8 30 8c9 0 16 5 20 12 4-7 11-12 20-12 13 0 24 10 24 24 0 18-14 34-44 56z" fill="#ff5c8d" stroke="#d93a6c" stroke-width="4"/>
      <ellipse cx="28" cy="28" rx="8" ry="5" fill="#fff" opacity=".5" transform="rotate(-30 28 28)"/>`],
    ['rainbow', `<path d="M8 78a42 42 0 0 1 84 0" fill="none" stroke="#ff5a5a" stroke-width="10"/><path d="M18 78a32 32 0 0 1 64 0" fill="none" stroke="#ffb13d" stroke-width="10"/>
      <path d="M28 78a22 22 0 0 1 44 0" fill="none" stroke="#5ac46a" stroke-width="10"/><path d="M38 78a12 12 0 0 1 24 0" fill="none" stroke="#4a8ff0" stroke-width="10"/>
      <ellipse cx="12" cy="80" rx="12" ry="8" fill="#fff" stroke="#cfd8e3" stroke-width="3"/><ellipse cx="88" cy="80" rx="12" ry="8" fill="#fff" stroke="#cfd8e3" stroke-width="3"/>`],
    ['sun', `<g stroke="#ffb020" stroke-width="7" stroke-linecap="round"><path d="M50 4v14M50 82v14M4 50h14M82 50h14M17 17l10 10M73 73l10 10M83 17L73 27M27 73L17 83"/></g>
      <circle cx="50" cy="50" r="26" fill="#ffd23f" stroke="#f0a91c" stroke-width="4"/><circle cx="42" cy="47" r="3.5" fill="${INK}"/><circle cx="58" cy="47" r="3.5" fill="${INK}"/>
      <path d="M41 57q9 8 18 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`],
    ['flower', `<g fill="#ff8cc6" stroke="#e35fa3" stroke-width="3"><circle cx="50" cy="22" r="17"/><circle cx="77" cy="42" r="17"/><circle cx="67" cy="74" r="17"/><circle cx="33" cy="74" r="17"/><circle cx="23" cy="42" r="17"/></g>
      <circle cx="50" cy="50" r="15" fill="#ffd23f" stroke="#e8a317" stroke-width="3"/>`],
    ['butterfly', `<g stroke="#5a3fb0" stroke-width="3"><path d="M48 46C38 16 8 14 10 34c1 12 18 18 38 16z" fill="#9b7bff"/><path d="M52 46c10-30 40-32 38-12-1 12-18 18-38 16z" fill="#9b7bff"/>
      <path d="M48 54C30 56 16 70 26 82c8 9 20-4 22-26z" fill="#ff8cc6"/><path d="M52 54c18 2 32 16 22 28-8 9-20-4-22-26z" fill="#ff8cc6"/></g>
      <rect x="46" y="30" width="8" height="50" rx="4" fill="${INK}"/><path d="M48 31q-6-14-14-16M52 31q6-14 14-16" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`],
    ['rocket', `<path d="M50 6c18 14 22 36 18 58H32C28 42 32 20 50 6z" fill="#eef2f7" stroke="#8a98ab" stroke-width="4"/><circle cx="50" cy="36" r="9" fill="#4a8ff0" stroke="#2f6db3" stroke-width="4"/>
      <path d="M32 50L16 70l18-2zM68 50l16 20-18-2z" fill="#ff5a5a" stroke="#d63c3c" stroke-width="3" stroke-linejoin="round"/>
      <path d="M38 66q12 30 24 0z" fill="#ffb13d" stroke="#f07a1a" stroke-width="3" stroke-linejoin="round"/>`],
    ['cupcake', `<path d="M24 52h52l-8 40H32z" fill="#4fc3e8" stroke="#2b93b8" stroke-width="4" stroke-linejoin="round"/><path d="M40 54l3 36M56 54l-2 36" stroke="#2b93b8" stroke-width="3"/>
      <path d="M18 54c-4-14 8-22 16-20 2-14 28-18 32-2 10-2 20 8 16 22z" fill="#ffb3d1" stroke="#e57ba8" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="16" r="8" fill="#ff4d4d"/>
      <path d="M32 42l4-2M46 38l3 3M62 42l3-3M54 46l-3 2" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`],
    ['icecream', `<path d="M30 50h40L50 96z" fill="#f2b35e" stroke="#c98634" stroke-width="4" stroke-linejoin="round"/><path d="M38 58l20 20M50 54l12 12M44 70l10-10" stroke="#c98634" stroke-width="2.5"/>
      <circle cx="50" cy="32" r="22" fill="#ff9ec4" stroke="#e57ba8" stroke-width="4"/><path d="M28 44q8 10 22 4 14 6 22-4" fill="#ff9ec4" stroke="#e57ba8" stroke-width="4"/><circle cx="58" cy="12" r="7" fill="#ff4d4d"/>`],
    ['balloon', `<path d="M50 70q-4 12 2 26" stroke="#8a98ab" stroke-width="3" fill="none"/><ellipse cx="50" cy="38" rx="28" ry="33" fill="#ff5a5a" stroke="#d63c3c" stroke-width="4"/>
      <path d="M45 70h10l-5 7z" fill="#d63c3c"/><ellipse cx="38" cy="26" rx="7" ry="11" fill="#fff" opacity=".45" transform="rotate(20 38 26)"/>`],
    ['crown', `<path d="M12 74L8 26l22 20 20-30 20 30 22-20-4 48z" fill="#ffd23f" stroke="#e8a317" stroke-width="4" stroke-linejoin="round"/><rect x="12" y="72" width="76" height="14" rx="5" fill="#ffc21a" stroke="#e8a317" stroke-width="4"/>
      <circle cx="30" cy="60" r="6" fill="#ff5c8d"/><circle cx="50" cy="56" r="7" fill="#4a8ff0"/><circle cx="70" cy="60" r="6" fill="#5ac46a"/>`],
    ['gem', `<path d="M24 14h52l18 24-44 54L6 38z" fill="#7fe0ff" stroke="#2fa8d4" stroke-width="4" stroke-linejoin="round"/><path d="M6 38h88M24 14l14 24 12 54M76 14L62 38 50 92M38 38l12-24 12 24" fill="none" stroke="#2fa8d4" stroke-width="3" stroke-linejoin="round"/>`],
    ['music', `<path d="M36 76V26l46-12v50" fill="none" stroke="#8e5cc7" stroke-width="8" stroke-linejoin="round"/><path d="M36 26l46-12v14L36 40z" fill="#8e5cc7"/>
      <ellipse cx="26" cy="78" rx="14" ry="11" fill="#8e5cc7"/><ellipse cx="72" cy="66" rx="14" ry="11" fill="#8e5cc7"/>`],
    ['bolt', `<path d="M58 4L18 56h26l-8 40 46-56H54z" fill="#ffd23f" stroke="#e8a317" stroke-width="5" stroke-linejoin="round"/>`],
    ['planet', `<circle cx="50" cy="50" r="28" fill="#ff9a5a" stroke="#e0703a" stroke-width="4"/><path d="M30 40q20 8 40 0M28 56q22 8 44 0" stroke="#f07a3a" stroke-width="4" fill="none"/>
      <ellipse cx="50" cy="52" rx="46" ry="12" fill="none" stroke="#8e5cc7" stroke-width="6" transform="rotate(-18 50 52)"/>`],
    ['fish', `<path d="M14 50c14-24 48-28 64 0-16 28-50 24-64 0z" fill="#ff9a3d" stroke="#e0701a" stroke-width="4"/><path d="M76 50l18-16v32z" fill="#ff9a3d" stroke="#e0701a" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="32" cy="46" r="5" fill="${INK}"/><path d="M50 36q6 14 0 28M60 38q5 12 0 24" stroke="#e0701a" stroke-width="3" fill="none"/>`],
    ['cat', `<path d="M16 40L20 8l22 18M84 40L80 8 58 26" fill="#b0b8c4" stroke="#7c8696" stroke-width="4" stroke-linejoin="round"/><ellipse cx="50" cy="56" rx="38" ry="34" fill="#b0b8c4" stroke="#7c8696" stroke-width="4"/>
      <ellipse cx="36" cy="50" rx="5" ry="7" fill="${INK}"/><ellipse cx="64" cy="50" rx="5" ry="7" fill="${INK}"/><path d="M45 62h10l-5 6z" fill="#ff8cb0"/>
      <path d="M50 68q-6 8-12 4M50 68q6 8 12 4M8 60h18M8 70l18-4M92 60H74M92 70l-18-4" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`],
    ['dog', `<ellipse cx="18" cy="44" rx="12" ry="24" fill="#8a5a36" stroke="#5e3a1f" stroke-width="4"/><ellipse cx="82" cy="44" rx="12" ry="24" fill="#8a5a36" stroke="#5e3a1f" stroke-width="4"/>
      <ellipse cx="50" cy="52" rx="32" ry="34" fill="#d9a66b" stroke="#a7763f" stroke-width="4"/><circle cx="38" cy="46" r="5" fill="${INK}"/><circle cx="62" cy="46" r="5" fill="${INK}"/>
      <ellipse cx="50" cy="64" rx="12" ry="9" fill="#fff4e4"/><ellipse cx="50" cy="60" rx="6" ry="4.5" fill="${INK}"/><path d="M46 72q4 8 8 0" fill="#ff6f8f"/>`],
    ['smile', `<circle cx="50" cy="50" r="42" fill="#ffd23f" stroke="#e8a317" stroke-width="4"/><circle cx="36" cy="40" r="6" fill="${INK}"/><circle cx="64" cy="40" r="6" fill="${INK}"/>
      <path d="M28 58q22 26 44 0" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="26" cy="58" r="6" fill="#ff8cb0" opacity=".6"/><circle cx="74" cy="58" r="6" fill="#ff8cb0" opacity=".6"/>`],
    ['moon', `<path d="M62 10a40 40 0 1 0 30 58A32 32 0 0 1 62 10z" fill="#ffe27a" stroke="#e8b51c" stroke-width="4"/><circle cx="40" cy="58" r="4" fill="${INK}"/><path d="M34 70q8 5 14 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M80 18l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffd23f"/>`],
    ['cloud', `<path d="M24 78a18 18 0 0 1-2-36 24 24 0 0 1 46-8 20 20 0 0 1 12 44z" fill="#fff" stroke="#9cc3ea" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="40" cy="56" r="4" fill="${INK}"/><circle cx="60" cy="56" r="4" fill="${INK}"/><path d="M44 64q6 5 12 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`],
    ['strawberry', `<path d="M50 94C22 80 12 56 18 40c6-14 22-14 32-8 10-6 26-6 32 8 6 16-4 40-32 54z" fill="#ff4d5e" stroke="#d62f42" stroke-width="4"/>
      <path d="M30 30l20 8 20-8-8-12-12 8-12-8z" fill="#45b05a" stroke="#2e8a43" stroke-width="3" stroke-linejoin="round"/>
      <g fill="#ffe7a8"><circle cx="36" cy="52" r="2.5"/><circle cx="52" cy="50" r="2.5"/><circle cx="66" cy="54" r="2.5"/><circle cx="44" cy="66" r="2.5"/><circle cx="60" cy="68" r="2.5"/><circle cx="50" cy="80" r="2.5"/></g>`],
    ['donut', `<circle cx="50" cy="50" r="40" fill="#e9b26b" stroke="#c58a44" stroke-width="4"/><path d="M14 46c4-26 34-36 54-28 16 6 22 20 18 34-6 10-14 4-20 10-8 8-20 2-26-4-8-6-24 6-26-12z" fill="#ff8cc6"/>
      <circle cx="50" cy="50" r="12" fill="#fff" stroke="#c58a44" stroke-width="4"/>
      <path d="M30 30l5 3M62 26l4-4M72 44l5 2M24 52l2 5M40 70l5-1" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M50 22l4 3M68 60l3 4" stroke="#4a8ff0" stroke-width="4" stroke-linecap="round"/>`],
    ['pizza', `<path d="M50 94L10 18q40-20 80 0z" fill="#ffd36b" stroke="#e0a32c" stroke-width="4" stroke-linejoin="round"/><path d="M10 18q40-20 80 0l-4 8q-36-18-72 0z" fill="#d98a3a"/>
      <circle cx="40" cy="40" r="7" fill="#e5483f"/><circle cx="60" cy="36" r="7" fill="#e5483f"/><circle cx="50" cy="62" r="7" fill="#e5483f"/>`],
    ['paw', `<ellipse cx="50" cy="66" rx="24" ry="20" fill="#e39a45" stroke="#b8702a" stroke-width="4"/><g fill="#e39a45" stroke="#b8702a" stroke-width="4">
      <ellipse cx="20" cy="42" rx="10" ry="12"/><ellipse cx="38" cy="24" rx="10" ry="12"/><ellipse cx="62" cy="24" rx="10" ry="12"/><ellipse cx="80" cy="42" rx="10" ry="12"/></g>`],
    ['apple', `<path d="M50 30c-10-8-36-8-38 20-2 24 16 46 30 42 4-1 6-3 8-3s4 2 8 3c14 4 32-18 30-42-2-28-28-28-38-20z" fill="#ff4d4d" stroke="#d62f2f" stroke-width="4"/>
      <path d="M50 30q0-14 8-22" stroke="#6b4423" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M54 18q16-8 24 4-14 6-24-4z" fill="#45b05a" stroke="#2e8a43" stroke-width="3"/>
      <ellipse cx="30" cy="48" rx="6" ry="10" fill="#fff" opacity=".4"/>`],
    ['sparkle', `<path d="M50 4q6 38 44 46-38 8-44 46-6-38-44-46 38-8 44-46z" fill="#c69cff" stroke="#8e5cc7" stroke-width="4" stroke-linejoin="round"/>
      <path d="M80 10q2 10 10 12-8 2-10 12-2-10-10-12 8-2 10-12z" fill="#ffd23f"/>`],
  ];
  // Unlock order. Every fifth sticker (5th, 10th, 15th...) is a special sparkly one, so the
  // best designs sit in those spots. TT stays first (she starts with him).
  const ORDER = ['tt', 'sun', 'flower', 'butterfly', 'star', 'rocket', 'cupcake', 'icecream', 'balloon', 'heart',
    'music', 'bolt', 'planet', 'fish', 'gem', 'cat', 'dog', 'smile', 'moon', 'crown',
    'cloud', 'strawberry', 'donut', 'pizza', 'rainbow', 'paw', 'apple', 'sparkle'];
  const byId = Object.fromEntries(S);
  const STICKERS = ORDER.map(id => ({ id, art: byId[id] }));
  const isSparkly = i => i % 5 === 4;

  // Sparkly extras: a rainbow shine that sweeps across the drawing, and little stars that twinkle around it.
  // Holographic glitter, like a real prism sticker: a rainbow that drifts across (as if she tilted it),
  // a silvery rainbow border, two layers of multicolor glitter flecks, and a white glint sweeping over.
  const SHINE = `<defs>
    <linearGradient id="stk-rainbow" x1="0" y1="0" x2=".6" y2=".6" spreadMethod="reflect">
      <stop offset="0" stop-color="#ff5f8f"/><stop offset=".17" stop-color="#ffb347"/><stop offset=".33" stop-color="#fff05a"/>
      <stop offset=".5" stop-color="#6cf08a"/><stop offset=".67" stop-color="#4fd6ff"/><stop offset=".83" stop-color="#7a7bff"/><stop offset="1" stop-color="#d77bff"/>
      <animateTransform attributeName="gradientTransform" type="translate" values="0 0; 1.2 1.2" dur="5s" repeatCount="indefinite"/>
    </linearGradient>
    <linearGradient id="stk-silver" x1="0" y1="0" x2=".5" y2=".5" spreadMethod="reflect">
      <stop offset="0" stop-color="#f4f6fb"/><stop offset=".2" stop-color="#ffd9ef"/><stop offset=".4" stop-color="#e9f7ff"/>
      <stop offset=".6" stop-color="#d6f5df"/><stop offset=".8" stop-color="#fff3c9"/><stop offset="1" stop-color="#e7dcff"/>
      <animateTransform attributeName="gradientTransform" type="translate" values="0 0; 1 1" dur="5s" repeatCount="indefinite"/>
    </linearGradient>
    <linearGradient id="stk-holo" x1="0" y1="0" x2="1" y2="1">
      <stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/>
      <animateTransform attributeName="gradientTransform" type="translate" values="-1 -1; 1 1" dur="2.4s" repeatCount="indefinite"/>
    </linearGradient>
    <pattern id="stk-glitter" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(23)">
      <circle cx="1.5" cy="2" r="1.1" fill="#fff"/><rect x="6" y="1" width="1.8" height="1.8" fill="#bff3ff" transform="rotate(30 7 2)"/>
      <circle cx="9.3" cy="6.2" r=".9" fill="#fff6b0"/><rect x="3" y="6" width="1.5" height="1.5" fill="#ffc2e6" transform="rotate(15 3.7 6.7)"/>
      <circle cx="7" cy="9.5" r=".7" fill="#fff"/><circle cx="1" cy="9" r=".6" fill="#d9c9ff"/>
    </pattern>
    <pattern id="stk-glitter2" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-17)">
      <circle cx="2.2" cy="1.4" r=".55" fill="#fff"/><circle cx="5.5" cy="4.6" r=".45" fill="#fff"/><circle cx="1.3" cy="5.8" r=".4" fill="#c6f1ff"/>
    </pattern></defs>`;
  // Each star sits in its own group so the twinkle animation doesn't undo its position.
  const TWINKLE = d => `<g transform="translate(${d})"><path d="M0-13C1.5-3 3-1.5 13 0 3 1.5 1.5 3 0 13-1.5 3-3 1.5-13 0-3-1.5-1.5-3 0-13z"/></g>`;
  const twinkles = `<g class="twk">${TWINKLE('6 8')}${TWINKLE('94 22')}${TWINKLE('86 92')}${TWINKLE('14 70')}</g>`;
  // Just the twinkling stars, for the locked sparkly spots in the tray.
  const twinkleSVG = `<svg class="stk tease" viewBox="-10 -10 120 120" aria-hidden="true">${twinkles}</svg>`;

  // The die-cut look: the same drawing again underneath, fattened into a white outline.
  const stickerSVG = i => {
    const s = STICKERS[i];
    if (!s) return '';
    const sparkle = isSparkly(i);
    if (!sparkle) return `<svg class="stk" viewBox="-10 -10 120 120" aria-hidden="true"><g class="stk-o">${s.art}</g>${s.art}</svg>`;
    // Layers, bottom to top: silvery border, glitter on the border, the drawing, rainbow sheen,
    // two layers of glitter flecks, the sweeping glint, and the twinkling stars.
    return `<svg class="stk sparkly" viewBox="-10 -10 120 120" aria-hidden="true">${SHINE}<g class="stk-o">${s.art}</g><g class="stk-ob">${s.art}</g>`
      + `${s.art}<g class="stk-r">${s.art}</g><g class="stk-d">${s.art}</g><g class="stk-d2">${s.art}</g><g class="stk-g">${s.art}</g>${twinkles}</svg>`;
  };

  // Her lunchbox, in the color she picks. Stickers sit on top as HTML, positioned in percent so it works at any size.
  // [body, lid, outline, latch, latch outline]
  const LUNCHBOX_COLORS = {
    purple: ['#a27be8', '#bb9cf1', '#6a45b8', '#ffd34d', '#c99a12'],
    pink: ['#f58ac0', '#f8a8d0', '#c4508a', '#ffd34d', '#c99a12'],
    blue: ['#58a6ee', '#7cbaf3', '#2f6db3', '#ffd34d', '#c99a12'],
    green: ['#5cc27a', '#80d49a', '#2f8a4c', '#ffd34d', '#c99a12'],
    orange: ['#f79f4a', '#f9b875', '#c2681c', '#fff3c4', '#c99a12'],
    yellow: ['#f6cf47', '#f9de7c', '#b88f12', '#ff8c5a', '#c2581c'],
  };
  const lunchboxSVG = (color = 'purple') => {
    const [body, lid, line, latch, latchLine] = LUNCHBOX_COLORS[color] || LUNCHBOX_COLORS.purple;
    return `<svg class="lbox-art" viewBox="0 0 320 260" aria-hidden="true">
    <path d="M112 66V44a24 24 0 0 1 24-24h48a24 24 0 0 1 24 24v22" fill="none" stroke="${line}" stroke-width="16" stroke-linecap="round"/>
    <rect x="18" y="58" width="284" height="190" rx="32" fill="${body}"/>
    <path d="M50 58h220a32 32 0 0 1 32 32v26H18V90a32 32 0 0 1 32-32z" fill="${lid}"/>
    <path d="M18 116h284" stroke="${line}" stroke-width="6"/>
    <rect x="18" y="58" width="284" height="190" rx="32" fill="none" stroke="${line}" stroke-width="7"/>
    <rect x="140" y="100" width="40" height="34" rx="9" fill="${latch}" stroke="${latchLine}" stroke-width="5"/>
    <path d="M44 140q-6 40 4 84" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".3" fill="none"/>
  </svg>`;
  };
  const lunchboxHTML = (items = [], cls = '', color) => `<div class="lbox ${cls}">${lunchboxSVG(color)}${items.map((it, k) =>
    `<div class="lb-stk" data-k="${k}" style="left:${it.x}%;top:${it.y}%;--r:${it.r}deg">${stickerSVG(it.i)}</div>`).join('')}</div>`;

  Object.assign(window, { STICKERS, isSparkly, stickerSVG, twinkleSVG, lunchboxHTML, lunchboxSVG, LUNCHBOX_COLORS });
})();
