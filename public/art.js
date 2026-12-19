// Food assets: realistic illustrated cutouts, with native vector originals as an offline fallback.
// Parents can still replace any default with a real photo from admin.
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
    star: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.1l-5.7 3.2 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>`,
    x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>`,
    speaker: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>`,
    paw: `<svg viewBox="0 0 40 40"><ellipse cx="20" cy="27" rx="10" ry="8.5"/><circle cx="8" cy="16" r="4.6"/><circle cx="15.5" cy="9" r="4.6"/><circle cx="24.5" cy="9" r="4.6"/><circle cx="32" cy="16" r="4.6"/></svg>`,
    none: `<svg viewBox="0 0 200 160"><circle cx="100" cy="82" r="56" fill="#fff" stroke="#dcc8b0" stroke-width="5"/><circle cx="100" cy="82" r="37" fill="#fbf5ec" stroke="#ecdcc8" stroke-width="3"/><g fill="none" stroke="#a3abb4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 30v24M30 30v24M38 30v24M22 54q8 10 16 0M30 60v70"/><path d="M170 60v70"/></g><ellipse cx="170" cy="44" rx="9" ry="16" fill="#c9d0d7" stroke="#a3abb4" stroke-width="4"/></svg>`,
  };

  // TT is drawn as a soft, golden-brown plush tiger, modeled after the real toy.
  // Keep the independent animation groups for waving, blinking, tilting and eating.
  const TT = `<svg viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" role="presentation">
    <defs>
      <radialGradient id="tt-fur" cx=".35" cy=".23" r=".85"><stop stop-color="#f3c078"/><stop offset=".55" stop-color="#d7954c"/><stop offset="1" stop-color="#a35e29"/></radialGradient>
      <linearGradient id="tt-paw" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#eab06a"/><stop offset=".65" stop-color="#c17b37"/><stop offset="1" stop-color="#a96228"/></linearGradient>
      <radialGradient id="tt-cream" cx=".35" cy=".2" r=".88"><stop stop-color="#fffefa"/><stop offset=".75" stop-color="#f8efdf"/><stop offset="1" stop-color="#d8c7b4"/></radialGradient>
      <radialGradient id="tt-nose" cx=".36" cy=".25" r=".85"><stop stop-color="#d5a05a"/><stop offset=".60" stop-color="#b87931"/><stop offset="1" stop-color="#8f4d20"/></radialGradient>
      <radialGradient id="tt-eye" cx=".4" cy=".35" r=".7"><stop stop-color="#fff0a5"/><stop offset=".6" stop-color="#edb74a"/><stop offset="1" stop-color="#a36a18"/></radialGradient>
      <linearGradient id="tt-ear" x2=".85" y2="1"><stop stop-color="#544033"/><stop offset="1" stop-color="#211f20"/></linearGradient>
      <radialGradient id="tt-shadow"><stop stop-color="#55321b" stop-opacity=".24"/><stop offset="1" stop-color="#55321b" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="99" cy="218" rx="89" ry="10" fill="url(#tt-shadow)"/>
    <g class="tt-tail">
      <path d="M146 192 C175 207 194 189 185 161 Q179 146 188 135" fill="none" stroke="#80502c" stroke-width="20" stroke-linecap="round"/>
      <path d="M146 192 C175 207 194 189 185 161 Q179 146 188 135" fill="none" stroke="url(#tt-paw)" stroke-width="16" stroke-linecap="round"/>
      <path d="M146 192 C175 207 194 189 185 161 Q179 146 188 135" fill="none" stroke="#392e28" stroke-width="16" stroke-dasharray="7 13"/>
      <path d="M185 144 Q185 139 188 135" fill="none" stroke="#392e28" stroke-width="15" stroke-linecap="round"/>
    </g>
    <g stroke="#925b30" stroke-width="1.8" stroke-linejoin="round">
      <ellipse cx="44" cy="194" rx="30" ry="24" transform="rotate(-23 44 194)" fill="url(#tt-paw)"/>
      <ellipse cx="156" cy="194" rx="30" ry="24" transform="rotate(23 156 194)" fill="url(#tt-paw)"/>
      <ellipse cx="30" cy="204" rx="15" ry="12" transform="rotate(-20 30 204)" fill="url(#tt-nose)"/>
      <ellipse cx="170" cy="204" rx="15" ry="12" transform="rotate(20 170 204)" fill="url(#tt-nose)"/>
      <path d="M36 174 Q55 179 61 194 M164 174 Q145 179 139 194" stroke="#392e28" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M42 156 Q51 132 75 127 Q100 117 125 127 Q149 132 158 156 Q172 204 132 213 Q100 221 68 213 Q29 204 42 156Z" fill="url(#tt-fur)"/>
      <path d="M67 138 Q100 124 133 138 Q145 178 124 195 Q100 214 76 195 Q55 178 67 138Z" fill="url(#tt-cream)" stroke="#c8aa87" stroke-width="1"/>
      <path d="M48 156 Q56 159 65 169 L50 165Z M44 175 Q54 176 64 188 L46 182Z M152 156 Q144 159 135 169 L150 165Z M156 175 Q146 176 136 188 L154 182Z" fill="#392e28" stroke="none"/>
    </g>
    <g class="tt-leg" transform="rotate(6 71 160)">
      <path d="M58 150 Q73 139 85 160 L85 201 Q84 216 71 218 Q51 219 49 203 L50 169 Q51 157 58 150Z" fill="url(#tt-paw)" stroke="#925b30" stroke-width="1.8"/>
      <path d="M52 169 Q66 175 81 167 Q76 181 53 177Z M51 186 Q65 188 83 180 Q80 195 52 194Z" fill="#392e28"/>
      <ellipse cx="67" cy="207" rx="16" ry="10" fill="url(#tt-nose)" stroke="#a76832" stroke-width="1"/>
      <path d="M61 212v-5 M69 214v-6 M76 211v-5" stroke="#945825" stroke-width="1.2" stroke-linecap="round"/>
    </g>
    <g class="tt-head">
      <!-- Rounded lint-soft ears, cream cheek patches and long top-of-head stripes. -->
      <ellipse cx="44" cy="44" rx="25" ry="27" transform="rotate(-30 44 44)" fill="url(#tt-ear)"/>
      <ellipse cx="156" cy="44" rx="25" ry="27" transform="rotate(30 156 44)" fill="url(#tt-ear)"/>
      <ellipse cx="45" cy="45" rx="18" ry="21" transform="rotate(-30 45 45)" fill="url(#tt-cream)" stroke="#d2c4af" stroke-width="1.4"/>
      <ellipse cx="155" cy="45" rx="18" ry="21" transform="rotate(30 155 45)" fill="url(#tt-cream)" stroke="#d2c4af" stroke-width="1.4"/>
      <path d="M100 15 C59 14 30 38 27 79 Q22 118 56 136 Q100 156 144 136 Q178 118 173 79 C170 38 141 14 100 15Z" fill="url(#tt-fur)" stroke="#986034" stroke-width="1.8"/>
      <path d="M59 29 Q82 29 101 22 Q120 30 141 31 Q119 34 100 27 Q78 37 59 29Z M46 40 Q75 45 100 34 Q125 45 154 40 Q130 53 100 43 Q70 53 46 40Z M37 53 Q64 59 82 52 Q100 49 118 52 Q136 59 163 53 Q145 66 119 59 Q100 56 81 59 Q55 66 37 53Z" fill="#392e28"/>
      <path d="M28 70 Q45 70 56 86 Q39 77 29 81Z M28 93 Q43 93 56 108 Q42 104 29 102Z M37 115 Q52 117 66 130 Q51 126 42 122Z M172 70 Q155 70 144 86 Q161 77 171 81Z M172 93 Q157 93 144 108 Q158 104 171 102Z M163 115 Q148 117 134 130 Q149 126 158 122Z" fill="#392e28"/>
      <path d="M37 87 C43 71 58 66 70 74 Q82 82 84 101 Q77 115 55 112 Q38 104 37 87Z" fill="url(#tt-cream)"/>
      <path d="M163 87 C157 71 142 66 130 74 Q118 82 116 101 Q123 115 145 112 Q162 104 163 87Z" fill="url(#tt-cream)"/>
      <g class="tt-eyes">
        <ellipse cx="67" cy="87" rx="12.5" ry="14.5" fill="#322c25" stroke="#b78442" stroke-width="1"/>
        <ellipse cx="133" cy="87" rx="12.5" ry="14.5" fill="#322c25" stroke="#b78442" stroke-width="1"/>
        <ellipse cx="67" cy="88" rx="10" ry="12" fill="url(#tt-eye)"/>
        <ellipse cx="133" cy="88" rx="10" ry="12" fill="url(#tt-eye)"/>
        <ellipse cx="69" cy="86" rx="6.3" ry="9.5" fill="#201d1b"/>
        <ellipse cx="131" cy="86" rx="6.3" ry="9.5" fill="#201d1b"/>
        <circle cx="65" cy="82" r="3.4" fill="#fff"/><circle cx="127" cy="82" r="3.4" fill="#fff"/>
        <circle cx="72" cy="92" r="1.3" fill="#fff" opacity=".8"/><circle cx="134" cy="92" r="1.3" fill="#fff" opacity=".8"/>
      </g>
      <!-- TT has a large rounded tan fabric nose and white two-part muzzle. -->
      <path d="M59 108 Q61 90 88 83 Q100 79 112 83 Q139 90 141 108 Q141 129 122 136 Q100 151 78 136 Q59 129 59 108Z" fill="url(#tt-cream)" stroke="#c6a98a" stroke-width="1.25"/>
      <path d="M67 110 Q70 83 89 78 Q100 74 111 78 Q130 83 133 110 Q120 109 111 108 Q100 122 89 108 Q80 109 67 110Z" fill="url(#tt-nose)" stroke="#ab713a" stroke-width="1.2"/>
      <path d="M81 87 Q100 75 119 87" stroke="#f0c48b" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".45"/>
      <g class="tt-smile">
        <path d="M100 113v11 M100 124 Q89 135 81 126 M100 124 Q111 135 119 126" fill="none" stroke="#63412e" stroke-width="2.3" stroke-linecap="round"/>
      </g>
      <g class="tt-mouth" opacity="0">
        <ellipse cx="100" cy="127" rx="15" ry="10" fill="#513127"/>
        <path d="M88 131 Q100 121 112 131 Q100 140 88 131" fill="#ed8f8b"/>
      </g>
      <g fill="#b88b6c" opacity=".65">
        <circle cx="75" cy="117" r="1.5"/><circle cx="82" cy="120" r="1.5"/><circle cx="77" cy="124" r="1.2"/>
        <circle cx="125" cy="117" r="1.5"/><circle cx="118" cy="120" r="1.5"/><circle cx="123" cy="124" r="1.2"/>
      </g>
      <g stroke="#ffe9c7" stroke-width="1.2" stroke-linecap="round" opacity=".35" fill="none">
        <path d="M54 46l4 -3 M61 45l4 -3 M69 44l4 -3 M128 44l4 3 M136 45l4 3 M144 46l4 3"/>
        <path d="M42 116l5 3 M47 123l5 3 M153 123l5 -3 M158 116l5 -3"/>
      </g>
    </g>
    <g class="tt-arm">
      <path d="M116 151 Q130 141 142 155 Q149 167 149 201 Q149 216 134 218 Q117 219 115 205 L112 170 Q112 157 116 151Z" fill="url(#tt-paw)" stroke="#925b30" stroke-width="1.8"/>
      <path d="M116 169 Q130 178 146 167 L147 176 Q129 184 117 176Z M116 187 Q130 193 148 184 L149 193 Q130 200 117 195Z" fill="#392e28"/>
      <ellipse cx="134" cy="207" rx="15.5" ry="10" fill="url(#tt-nose)" stroke="#a76832" stroke-width="1"/>
      <path d="M127 212v-5 M134 214v-6 M141 211v-5" stroke="#945825" stroke-width="1.2" stroke-linecap="round"/>
    </g>
  </svg>`;


  // Local WebP cutouts are shared by the kiosk, order ticket, and parent editor.
  // Preserve every existing art key and custom photo priority. A failed image load
  // falls back to the matching original drawing rather than leaving an empty card.
  const fallbackArt = { ...ART };
  for (const key of Object.keys(ART)) {
    ART[key] = `<img class="food-art" src="artwork/${key}.webp" alt="" draggable="false" data-art="${key}">`;
  }
  document.addEventListener('error', event => {
    const img = event.target;
    if (img && img.matches && img.matches('img.food-art[data-art]')) {
      const fallback = fallbackArt[img.dataset.art];
      if (fallback) img.outerHTML = fallback;
    }
  }, true);
  window.TT = TT;
  window.ART = ART;
  window.ICON = ICON;
  window.ART_KEYS = Object.keys(ART);
  window.artFor = item => item && item.image
    ? `<img src="${item.image}"${/\/gen-/.test(item.image) ? ' class="food-art"' : ''} alt="" draggable="false">`
    : (ART[item && item.art] || ART.tray);
})();
