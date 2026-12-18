// Cartoon food art. Each entry is SVG markup drawn on a 200x160 canvas.
// Admin can swap any item to a real photo instead; photos often read better for a pre-reader.
(function () {
  const INK = '#3d2b1f';
  const o = (w = 5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const wrap = inner => `<svg viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  const shadow = `<ellipse cx="100" cy="148" rx="70" ry="8" fill="#000" opacity=".08"/>`;

  // Side-view sandwich built from layers (top to bottom between the bread).
  function sandwich(layers) {
    let y = 62, parts = '';
    for (const L of layers) {
      parts += `<path d="M28 ${y} Q45 ${y - 6} 60 ${y} T92 ${y} T124 ${y} T156 ${y} T176 ${y} L172 ${y + L.h} L28 ${y + L.h} Z" fill="${L.c}" ${o(4)}/>`;
      y += L.h - 2;
    }
    return wrap(`${shadow}
      <rect x="24" y="${y}" width="152" height="26" rx="10" fill="#f2c98a" ${o()}/>
      ${parts}
      <path d="M24 64 Q24 26 100 26 Q176 26 176 64 Z" fill="#f2c98a" ${o()}/>
      <path d="M50 44 Q100 34 150 44" fill="none" stroke="#d99b55" stroke-width="4" stroke-linecap="round"/>`);
  }

  function bowl(fill) {
    return `<path d="M22 78 Q100 175 178 78 Z" fill="#5aa9e6" ${o()}/>
      <path d="M48 112 Q100 140 152 112" fill="none" stroke="#fff" stroke-width="5" opacity=".5" stroke-linecap="round"/>
      ${fill}
      <path d="M18 78 L182 78" ${o(6)} />`;
  }

  const ART = {
    tacos: wrap(`${shadow}
      <path d="M38 70 Q46 46 62 56 Q70 38 86 50 Q98 34 112 50 Q126 36 138 54 Q154 44 162 70 Z" fill="#6cc04a" ${o(4)}/>
      <circle cx="74" cy="58" r="8" fill="#e8483b" ${o(3)}/>
      <circle cx="124" cy="56" r="8" fill="#e8483b" ${o(3)}/>
      <path d="M50 70 L70 58 M96 70 L104 54 M140 70 L132 58" stroke="#ffd23f" stroke-width="7" stroke-linecap="round"/>
      <path d="M22 72 A78 72 0 0 0 178 72 Z" fill="#f4bf4f" ${o()}/>
      <path d="M50 98 Q100 128 150 98" fill="none" stroke="#d9952b" stroke-width="5" stroke-linecap="round"/>
      <circle cx="70" cy="86" r="3" fill="#d9952b"/><circle cx="130" cy="88" r="3" fill="#d9952b"/><circle cx="100" cy="112" r="3" fill="#d9952b"/>`),

    pbj: sandwich([{ c: '#8e44ad', h: 14 }, { c: '#b07a3e', h: 14 }]),
    turkey: sandwich([{ c: '#6cc04a', h: 12 }, { c: '#f7b8a0', h: 14 }, { c: '#ffd23f', h: 12 }]),
    grilledcheese: sandwich([{ c: '#ffb703', h: 16 }]),

    mac: wrap(`${shadow}${bowl(Array.from({ length: 14 }, (_, i) => {
      const x = 42 + (i % 7) * 19 + (i > 6 ? 9 : 0), y = i > 6 ? 62 : 74;
      return `<path d="M${x} ${y} q8 -14 16 0" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M${x} ${y} q8 -14 16 0" fill="none" stroke="#ffc93c" stroke-width="7" stroke-linecap="round"/>`;
    }).join(''))}`),

    pasta: wrap(`${shadow}${bowl(`
      <path d="M36 76 C50 40 70 90 84 54 C98 22 112 88 126 50 C140 20 156 80 166 76" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
      <path d="M36 76 C50 40 70 90 84 54 C98 22 112 88 126 50 C140 20 156 80 166 76" fill="none" stroke="#f6d78b" stroke-width="6" stroke-linecap="round"/>
      <path d="M70 70 Q100 40 132 70 Z" fill="#e0412f" ${o(4)}/>
      <circle cx="100" cy="58" r="11" fill="#8b4a2b" ${o(4)}/>`)}`),

    apple: wrap(`${shadow}
      ${[-28, 0, 28].map((r, i) => `<g transform="translate(${70 + i * 30} 128) rotate(${r})">
        <path d="M0 0 Q-34 -50 0 -100 Q34 -50 0 0 Z" fill="#fff6dc" ${o(4)}/>
        <path d="M0 0 Q34 -50 0 -100" fill="none" stroke="#e23b3b" stroke-width="9" stroke-linecap="round"/>
        <path d="M0 0 Q34 -50 0 -100" fill="none" ${o(4)}/>
        <ellipse cx="-4" cy="-52" rx="3" ry="6" fill="#5a3a22"/></g>`).join('')}`),

    grapes: wrap(`${shadow}
      <path d="M100 30 Q104 16 116 10" fill="none" ${o(6)}/>
      <path d="M104 24 Q130 6 150 22 Q128 34 104 24 Z" fill="#6cc04a" ${o(4)}/>
      ${[[80, 44], [104, 42], [128, 44], [68, 66], [92, 66], [116, 66], [140, 66], [80, 88], [104, 88], [128, 88], [92, 110], [116, 110], [104, 130]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#8e5cc7" ${o(4)}/><circle cx="${x - 5}" cy="${y - 5}" r="4" fill="#fff" opacity=".6"/>`).join('')}`),

    strawberries: wrap(`${shadow}
      ${[[70, 0], [132, 8]].map(([x, dy]) => `<g transform="translate(${x} ${dy})">
        <path d="M0 50 Q-40 50 -34 88 Q-26 124 0 140 Q26 124 34 88 Q40 50 0 50 Z" fill="#e8343b" ${o()}/>
        <path d="M0 52 L-22 40 L-8 50 L-12 32 L0 48 L12 32 L8 50 L22 40 Z" fill="#4caf50" ${o(4)}/>
        ${[[-16, 74], [6, 70], [18, 90], [-10, 98], [4, 116], [-20, 92], [14, 108]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="2.5" ry="4" fill="#ffe066"/>`).join('')}</g>`).join('')}`),

    candy: wrap(`${shadow}
      <path d="M58 80 L18 50 L24 80 L18 110 Z" fill="#ff7eb6" ${o(4)}/>
      <path d="M142 80 L182 50 L176 80 L182 110 Z" fill="#ff7eb6" ${o(4)}/>
      <circle cx="100" cy="80" r="44" fill="#ff4f9a" ${o()}/>
      <path d="M70 52 Q100 80 72 112 M100 36 Q130 80 100 124 M130 50 Q104 80 130 110" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".9"/>
      <circle cx="100" cy="80" r="44" fill="none" ${o()}/>`),

    cookies: wrap(`${shadow}
      ${[[72, 86, 46], [134, 92, 42]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d9a05b" ${o()}/>
        ${[[-18, -16], [10, -22], [20, 4], [-6, 8], [-22, 18], [6, 26]].map(([a, b]) => `<circle cx="${x + a * r / 46}" cy="${y + b * r / 46}" r="6" fill="#5a3320"/>`).join('')}`).join('')}`),

    funyuns: wrap(`${shadow}
      ${[[66, 92], [130, 96], [98, 58]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="36" fill="none" stroke="${INK}" stroke-width="26"/>
        <circle cx="${x}" cy="${y}" r="36" fill="none" stroke="#f4c542" stroke-width="16"/>
        <circle cx="${x}" cy="${y}" r="36" fill="none" stroke="#fbe38a" stroke-width="4" stroke-dasharray="6 10"/>`).join('')}`),

    pretzels: wrap(`${shadow}
      <path id="pz" d="M62 132 C18 104 28 36 78 40 C118 44 116 98 100 110 C84 98 82 44 122 40 C172 36 182 104 138 132" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M62 132 C18 104 28 36 78 40 C118 44 116 98 100 110 C84 98 82 44 122 40 C172 36 182 104 138 132" fill="none" stroke="#b9682c" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
      ${[[40, 70], [70, 42], [130, 42], [160, 72], [56, 112], [146, 112], [100, 100], [92, 66], [110, 70]].map(([x, y]) => `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" rx="1" fill="#fff" transform="rotate(20 ${x} ${y})"/>`).join('')}`),

    sunchips: wrap(`${shadow}
      ${[[70, 84, -14], [128, 80, 12], [100, 106, 0]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">
        <path d="M-40 -30 Q0 -38 40 -30 Q46 0 40 30 Q0 38 -40 30 Q-46 0 -40 -30 Z" fill="#f2a93b" ${o()}/>
        ${[-24, -8, 8, 24].map(dx => `<path d="M${dx} -30 Q${dx + 6} 0 ${dx} 30" fill="none" stroke="#c97b1c" stroke-width="4" stroke-linecap="round"/>`).join('')}</g>`).join('')}`),

    goldfish: wrap(`${shadow}
      ${[[62, 56, -10], [132, 64, 8], [92, 112, 0]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">
        <path d="M22 0 L46 -18 L42 0 L46 18 Z" fill="#ff8c1a" ${o(4)}/>
        <ellipse cx="-4" cy="0" rx="32" ry="20" fill="#ff8c1a" ${o(4)}/>
        <circle cx="-20" cy="-5" r="4" fill="${INK}"/>
        <path d="M-30 6 Q-24 12 -16 8" fill="none" ${o(3)}/></g>`).join('')}`),

    pizza: wrap(`${shadow}
      <path d="M100 140 L30 36 Q100 6 170 36 Z" fill="#ffd166" ${o()}/>
      <path d="M30 36 Q100 6 170 36 Q100 20 30 36 Z" fill="#d98c3a" ${o(5)}/>
      ${[[80, 52], [120, 54], [100, 84], [86, 108]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#d7263d" ${o(3)}/>`).join('')}`),

    nuggets: wrap(`${shadow}
      ${[[62, 70], [128, 66], [96, 108], [150, 110], [46, 114]].map(([x, y], i) => `<path d="M${x - 26} ${y} Q${x - 24} ${y - 22} ${x} ${y - 20} Q${x + 26} ${y - 24} ${x + 26} ${y + 2} Q${x + 24} ${y + 22} ${x} ${y + 20} Q${x - 28} ${y + 22} ${x - 26} ${y} Z" fill="${i % 2 ? '#e3a344' : '#d99436'}" ${o(4)}/>`).join('')}`),

    burger: wrap(`${shadow}
      <rect x="30" y="112" width="140" height="22" rx="10" fill="#e9a94f" ${o()}/>
      <rect x="26" y="94" width="148" height="20" rx="9" fill="#7a3f1d" ${o()}/>
      <path d="M26 88 L174 88 L160 100 L140 90 L120 100 L100 90 L80 100 L60 90 L40 100 Z" fill="#ffd23f" ${o(4)}/>
      <path d="M24 86 Q24 30 100 30 Q176 30 176 86 Z" fill="#e9a94f" ${o()}/>
      <ellipse cx="74" cy="52" rx="4" ry="2.5" fill="#fff"/><ellipse cx="104" cy="44" rx="4" ry="2.5" fill="#fff"/><ellipse cx="132" cy="56" rx="4" ry="2.5" fill="#fff"/>`),

    hotdog: wrap(`${shadow}
      <path d="M30 96 Q30 132 100 132 Q170 132 170 96 Z" fill="#e9a94f" ${o()}/>
      <rect x="18" y="70" width="164" height="30" rx="15" fill="#c8452c" ${o()}/>
      <path d="M36 82 Q50 72 64 82 T92 82 T120 82 T148 82 T166 82" fill="none" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>
      <path d="M30 96 Q30 60 100 74 Q170 60 170 96" fill="none" ${o()}/>`),

    tray: wrap(`${shadow}
      <rect x="18" y="26" width="164" height="112" rx="14" fill="#9fb8c8" ${o()}/>
      <rect x="30" y="38" width="78" height="56" rx="8" fill="#e3edf3" ${o(4)}/>
      <rect x="116" y="38" width="54" height="56" rx="8" fill="#e3edf3" ${o(4)}/>
      <rect x="30" y="100" width="64" height="28" rx="8" fill="#e3edf3" ${o(4)}/>
      <rect x="102" y="100" width="68" height="28" rx="8" fill="#e3edf3" ${o(4)}/>
      <circle cx="69" cy="66" r="18" fill="#f4a259" ${o(4)}/>
      <circle cx="134" cy="66" r="9" fill="#6cc04a" ${o(3)}/><circle cx="152" cy="74" r="9" fill="#6cc04a" ${o(3)}/>
      <circle cx="62" cy="114" r="9" fill="#e23b3b" ${o(3)}/>
      <rect x="120" y="106" width="32" height="16" rx="4" fill="#fff" ${o(3)}/>`),
  };

  const ICON = {
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>`,
    x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>`,
    speaker: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>`,
    paw: `<svg viewBox="0 0 40 40"><ellipse cx="20" cy="27" rx="10" ry="8.5"/><circle cx="8" cy="16" r="4.6"/><circle cx="15.5" cy="9" r="4.6"/><circle cx="24.5" cy="9" r="4.6"/><circle cx="32" cy="16" r="4.6"/></svg>`,
    none: `<svg viewBox="0 0 200 160"><circle cx="100" cy="80" r="50" fill="#eee" stroke="${INK}" stroke-width="5"/><path d="M66 114 L134 46" stroke="#e23b3b" stroke-width="10" stroke-linecap="round"/></svg>`,
  };

  // TT, Maddie's stuffed tiger. Parts are grouped so CSS can animate them:
  // .tt-tail wags, .tt-eyes blink, .tt-head bobs/nods/tilts, .tt-arm waves.
  const FUR = '#d9762c', DARK = '#b25c1c', WHITE = '#fffaf2';
  const stripe = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  const leg = (x, cls) => `<g class="${cls}">
      <rect x="${x - 14}" y="146" width="28" height="64" rx="14" fill="${FUR}" ${o(4)}/>
      ${stripe(`M${x - 11} 168 q8 3 13 -1`)}${stripe(`M${x - 10} 184 q8 3 13 -1`)}
      <ellipse cx="${x}" cy="210" rx="16" ry="9" fill="${DARK}" ${o(4)}/></g>`;
  const TT = `<svg viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="100" cy="222" rx="78" ry="7" fill="#000" opacity=".1"/>
    <g class="tt-tail">
      <path d="M146 204 C178 210 196 190 186 162 C180 146 188 134 198 132" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/>
      <path d="M146 204 C178 210 196 190 186 162 C180 146 188 134 198 132" fill="none" stroke="${FUR}" stroke-width="14" stroke-linecap="round"/>
      <path d="M150 205 C178 210 196 190 186 162 C180 146 188 134 194 132" fill="none" stroke="${INK}" stroke-width="14" stroke-dasharray="4 15"/>
    </g>
    <ellipse cx="54" cy="200" rx="28" ry="19" fill="${FUR}" ${o(4)}/>
    <ellipse cx="146" cy="200" rx="28" ry="19" fill="${FUR}" ${o(4)}/>
    <ellipse cx="36" cy="208" rx="14" ry="9" fill="${DARK}" ${o(4)}/>
    <ellipse cx="164" cy="208" rx="14" ry="9" fill="${DARK}" ${o(4)}/>
    <ellipse cx="100" cy="168" rx="56" ry="50" fill="${FUR}" ${o(4)}/>
    <path d="M70 136 Q100 124 130 136 Q134 192 100 202 Q66 192 70 136 Z" fill="${WHITE}"/>
    ${stripe('M50 158 q10 4 14 12')}${stripe('M150 158 q-10 4 -14 12')}${stripe('M48 178 q10 2 14 10')}${stripe('M152 178 q-10 2 -14 10')}
    ${leg(74, 'tt-leg')}
    <g class="tt-head">
      <circle cx="48" cy="38" r="23" fill="${INK}"/><circle cx="51" cy="42" r="15" fill="${WHITE}"/>
      <circle cx="152" cy="38" r="23" fill="${INK}"/><circle cx="149" cy="42" r="15" fill="${WHITE}"/>
      <ellipse cx="100" cy="86" rx="66" ry="60" fill="${FUR}" ${o(4)}/>
      ${stripe('M76 36 Q100 48 124 36')}${stripe('M84 50 Q100 57 116 50')}${stripe('M92 29 Q100 33 108 29')}
      ${stripe('M37 72 q10 2 16 8')}${stripe('M35 92 q10 0 16 4')}${stripe('M163 72 q-10 2 -16 8')}${stripe('M165 92 q-10 0 -16 4')}
      <ellipse cx="72" cy="84" rx="21" ry="18" fill="${WHITE}"/>
      <ellipse cx="128" cy="84" rx="21" ry="18" fill="${WHITE}"/>
      <g class="tt-eyes">
        <circle cx="72" cy="85" r="10" fill="#f0a92b" stroke="${INK}" stroke-width="2.5"/>
        <circle cx="74" cy="85" r="5.5" fill="${INK}"/><circle cx="76" cy="82" r="2" fill="#fff"/>
        <circle cx="128" cy="85" r="10" fill="#f0a92b" stroke="${INK}" stroke-width="2.5"/>
        <circle cx="126" cy="85" r="5.5" fill="${INK}"/><circle cx="128" cy="82" r="2" fill="#fff"/>
      </g>
      <path d="M87 64 Q100 56 113 64 L119 102 Q100 112 81 102 Z" fill="${DARK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M72 104 Q100 92 128 104 Q132 126 100 132 Q68 126 72 104 Z" fill="${WHITE}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M89 100 Q100 94 111 100 Q106 111 100 112 Q94 111 89 100 Z" fill="#f5c4a6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M100 112 V120 M91 122 Q100 128 109 122" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="58" cy="108" rx="8" ry="4.5" fill="#ff7b9c" opacity=".35"/>
      <ellipse cx="142" cy="108" rx="8" ry="4.5" fill="#ff7b9c" opacity=".35"/>
    </g>
    ${leg(126, 'tt-arm')}
  </svg>`;

  window.TT = TT;
  window.ART = ART;
  window.ICON = ICON;
  window.ART_KEYS = Object.keys(ART);
  window.artFor = item => item && item.image
    ? `<img src="${item.image}" alt="" draggable="false">`
    : (ART[item && item.art] || ART.tray);
})();
