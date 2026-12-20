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
      <path d="M24 64Q14 49 31 37Q44 28 100 28Q156 28 169 37Q186 49 176 64Q106 70 24 64Z" fill="#f2c98a" ${o()}/>
      <path d="M50 44 Q100 34 150 44" fill="none" stroke="#fff2bf" stroke-width="4" stroke-linecap="round"/>`);
  }

  function bowl(fill) {
    return `<path d="M22 78 C31 155 169 155 178 78Z" fill="#5aa9e6" ${o()}/>
      <path d="M48 112 Q100 140 152 112" fill="none" stroke="#fff" stroke-width="5" opacity=".5" stroke-linecap="round"/>
      ${fill}
      <path d="M18 78 L182 78" ${o(6)} />`;
  }

  const ART = {
    tacos: wrap(`${shadow}
      <path d="M20 115C27 6 158 3 180 115Z" fill="#e79726" ${o()}/>
      <path d="M21 113Q8 99 25 90Q18 70 40 69Q34 48 53 55Q58 26 78 40Q94 19 107 39Q128 23 133 46Q158 34 156 62Q179 55 175 85Q193 90 177 114Z" fill="#78bc39" ${o()}/>
      ${[[40,81],[61,58],[91,49],[119,49],[150,68],[168,95]].map(([x,y])=>`<rect x="${x-8}" y="${y-8}" width="17" height="16" rx="4" transform="rotate(18 ${x} ${y})" fill="#ee4737" ${o(3)}/>`).join('')}
      <path d="M34 102 56 70M78 50l11 17m18-19-9 29m37-21-12 20m28 2 16 25" stroke="#ffe782" stroke-width="7" stroke-linecap="round"/>
      <path d="M17 119C36 34 156 24 184 119Q185 132 171 132H29Q14 132 17 119Z" fill="#ffca52" ${o()}/>
      <path d="M33 109Q45 83 78 73" fill="none" stroke="#ffe9a1" stroke-width="6" stroke-linecap="round"/>
      ${[[50,117],[81,94],[95,109],[130,84],[141,105],[161,118]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="#c9832f"/>`).join('')}`),

    pbj: wrap(`${shadow}<g transform="rotate(-8 100 85)">
      <path d="M22 88 92 55 174 103V122Q99 132 22 110Z" fill="#edb96c" ${o()}/>
      <path d="M22 80 172 94 174 110Q142 105 127 113T95 110Q85 129 71 110L23 100Z" fill="#aa4baf" ${o()}/>
      <path d="M22 74 174 93V101Q130 92 110 102T59 96L22 90Z" fill="#c88638" ${o(3)}/>
      <path d="M22 73 99 21Q107 15 116 28L177 86Q182 98 167 95L26 83Z" fill="#ffdf9d" ${o()}/>
      <path d="M31 74 104 25 169 88Z" fill="#fff0c3"/>
      <path d="M34 96l20 3m63 8 10-1" stroke="#ffaddb" stroke-width="3" stroke-linecap="round"/></g>`),
    turkey: wrap(`${shadow}
      <rect x="22" y="102" width="156" height="28" rx="12" fill="#d8924b" ${o()}/>
      <path d="M18 94H181L140 121 106 105 58 115Z" fill="#ffc331" ${o()}/>
      <path d="M22 72Q39 52 102 70T177 78Q195 112 159 97T114 101Q103 113 83 98T40 102Q9 107 22 72Z" fill="#ffad97" ${o()}/>
      <path d="M36 93Q65 67 88 89M126 89Q140 79 166 89" fill="none" stroke="#ffdfc5" stroke-width="6"/>
      <path d="M22 54H176Q195 88 164 78T129 81Q116 91 96 75Q73 66 62 81T35 78Q4 89 22 54Z" fill="#79c74c" ${o()}/>
      <path d="M23 60Q8 43 37 31Q94 15 161 29Q194 34 176 61Z" fill="#dca358" ${o()}/>
      <path d="M33 45Q58 32 95 33" stroke="#ffe7a8" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M68 49l6-2m33-5 5 2m21 6 6-3m14-10 4 2" stroke="#945328" stroke-width="4" stroke-linecap="round"/>`),
    grilledcheese: sandwich([{ c: '#ffb703', h: 16 }]),

    mac: wrap(`${shadow}${bowl(Array.from({ length: 14 }, (_, i) => {
      const x = 42 + (i % 7) * 19 + (i > 6 ? 9 : 0), y = i > 6 ? 62 : 74;
      return `<path d="M${x} ${y} q8 -14 16 0" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M${x} ${y} q8 -14 16 0" fill="none" stroke="#ffc93c" stroke-width="7" stroke-linecap="round"/>`;
    }).join(''))}`),

    pasta: wrap(`${shadow}${bowl(`
      <path d="M36 76 C50 40 70 90 84 54 C98 22 112 88 126 50 C140 20 156 80 166 76" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
      <path d="M36 76 C50 40 70 90 84 54 C98 22 112 88 126 50 C140 20 156 80 166 76" fill="none" stroke="#f6d78b" stroke-width="6" stroke-linecap="round"/>
      <path d="M41 76Q44 49 74 54Q81 30 106 45Q136 34 139 58Q163 54 160 76Z" fill="#e0412f" ${o(4)}/>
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
        <path d="M0 52 L-23 37 Q-9 32 -4 42 L0 24 L7 41 Q14 33 23 37 L12 51 L16 61 L0 54 L-16 63Z" fill="#4caf50" ${o(4)}/>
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
      <g stroke="#773513" stroke-width="3.4" stroke-linejoin="round">
        <path fill="#db7925" fill-rule="evenodd" d="
          M100 39 C63 -15 5 19 8 65 Q9 89 31 110 Q27 129 51 130 Q72 145 100 145 Q128 145 149 130 Q173 129 169 110 Q191 89 192 65 C195 19 137 -15 100 39Z
          M81 62 C63 34 37 32 36 62 Q35 79 52 95 Q71 81 81 62Z
          M119 62 C137 34 163 32 164 62 Q165 79 148 95 Q129 81 119 62Z
          M100 85 Q89 100 76 110 Q100 122 124 110 Q110 100 100 85Z"/>
        <path fill="none" stroke-linecap="round" d="M31 110 Q70 81 81 62 M51 130 Q77 111 100 85 M100 39 Q129 82 169 110 M149 130 Q104 97 81 62"/>
      </g>
      <g fill="none" stroke-linecap="round">
        <path d="M18 66 C16 23 56 7 81 32 M119 32 C146 9 182 30 182 63 M75 123 Q100 135 125 123 M45 111 L71 85 M99 57 Q123 91 157 113" stroke="#ffbc4e" stroke-width="9"/>
        <path d="M23 42Q33 23 54 23 M139 23Q157 20 172 39 M88 127l11 2 M113 73l9 10" stroke="#ffdf88" stroke-width="3.5"/>
      </g>
      ${[[25,55],[41,29],[65,30],[88,46],[104,69],[131,98],[154,115],[176,71],[163,36],[138,29],[117,45],[76,88],[48,112],[29,87],[81,130],[115,129]].map(([x,y],i) =>
        `<rect x="-3.5" y="-3" width="7" height="6" rx="1.8" transform="translate(${x} ${y}) rotate(${i*47})" fill="#fff" stroke="#96521c" stroke-width=".8"/>`).join('')}`),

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
      <path d="M26 35 Q96 -3 174 35 L169 47 Q100 19 31 47Z" fill="#d98c3a" ${o(5)}/>
      ${[[80, 52], [120, 54], [89, 83], [116, 81], [100, 111]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#d7263d" ${o(3)}/>`).join('')}`),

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

  // One-piece versions of foods drawn as a group, for the counting games:
  // a picture of 2 strawberries must count as 1 picture, so each one shows a single strawberry.
  const ONE = {
    apple: wrap(`<g transform="translate(100 148) rotate(-12) scale(1.3)">
        <path d="M0 0 Q-34 -50 0 -100 Q34 -50 0 0 Z" fill="#fff6dc" ${o(4)}/>
        <path d="M0 0 Q34 -50 0 -100" fill="none" stroke="#e23b3b" stroke-width="9" stroke-linecap="round"/>
        <path d="M0 0 Q34 -50 0 -100" fill="none" ${o(4)}/>
        <ellipse cx="-4" cy="-52" rx="3" ry="6" fill="#5a3a22"/></g>`),
    grapes: wrap(`<path d="M100 42 Q102 26 114 18" fill="none" ${o(6)}/>
      <path d="M104 30 Q130 12 150 28 Q128 40 104 30 Z" fill="#6cc04a" ${o(4)}/>
      <circle cx="100" cy="92" r="50" fill="#8e5cc7" ${o()}/><circle cx="82" cy="74" r="12" fill="#fff" opacity=".6"/>`),
    strawberries: wrap(`<g transform="translate(100 -8) scale(1.05)">
        <path d="M0 50 Q-40 50 -34 88 Q-26 124 0 140 Q26 124 34 88 Q40 50 0 50 Z" fill="#e8343b" ${o()}/>
        <path d="M0 52 L-23 37 Q-9 32 -4 42 L0 24 L7 41 Q14 33 23 37 L12 51 L16 61 L0 54 L-16 63Z" fill="#4caf50" ${o(4)}/>
        ${[[-16, 74], [6, 70], [18, 90], [-10, 98], [4, 116], [-20, 92], [14, 108]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="2.5" ry="4" fill="#ffe066"/>`).join('')}</g>`),
    cookies: wrap(`<circle cx="100" cy="82" r="62" fill="#d9a05b" ${o()}/>
      ${[[-18, -16], [10, -22], [20, 4], [-6, 8], [-22, 18], [6, 26]].map(([a, b]) => `<circle cx="${100 + a * 1.35}" cy="${82 + b * 1.35}" r="8" fill="#5a3320"/>`).join('')}`),
    funyuns: wrap(`<circle cx="100" cy="82" r="48" fill="none" stroke="${INK}" stroke-width="32"/>
      <circle cx="100" cy="82" r="48" fill="none" stroke="#f4c542" stroke-width="21"/>
      <circle cx="100" cy="82" r="48" fill="none" stroke="#fbe38a" stroke-width="5" stroke-dasharray="7 12"/>`),
    sunchips: wrap(`<g transform="translate(100 82) rotate(-8) scale(1.6)">
        <path d="M-40 -30 Q0 -38 40 -30 Q46 0 40 30 Q0 38 -40 30 Q-46 0 -40 -30 Z" fill="#f2a93b" ${o(3.5)}/>
        ${[-24, -8, 8, 24].map(dx => `<path d="M${dx} -30 Q${dx + 6} 0 ${dx} 30" fill="none" stroke="#c97b1c" stroke-width="3" stroke-linecap="round"/>`).join('')}</g>`),
    goldfish: wrap(`<g transform="translate(96 82) scale(1.8)">
        <path d="M22 0 L46 -18 L42 0 L46 18 Z" fill="#ff8c1a" ${o(3)}/>
        <ellipse cx="-4" cy="0" rx="32" ry="20" fill="#ff8c1a" ${o(3)}/>
        <circle cx="-20" cy="-5" r="4" fill="${INK}"/>
        <path d="M-30 6 Q-24 12 -16 8" fill="none" ${o(2.5)}/></g>`),
    nuggets: wrap(`<g transform="translate(100 82) scale(2.2)">
        <path d="M-26 0 Q-24 -22 0 -20 Q26 -24 26 2 Q24 22 0 20 Q-28 22 -26 0 Z" fill="#e3a344" ${o(2.5)}/></g>`),
  };
  window.oneDrawings = ONE;

  const ICON = {
    star: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.1l-5.7 3.2 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>`,
    x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>`,
    speaker: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>`,
    paw: `<svg viewBox="0 0 40 40"><ellipse cx="20" cy="27" rx="10" ry="8.5"/><circle cx="8" cy="16" r="4.6"/><circle cx="15.5" cy="9" r="4.6"/><circle cx="24.5" cy="9" r="4.6"/><circle cx="32" cy="16" r="4.6"/></svg>`,
    // "No treat": a candy with a red no-sign over it.
    none: `<svg viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g transform="translate(100 80) scale(.78) translate(-100 -80)">
      <path d="M58 80 L18 50 L24 80 L18 110 Z" fill="#ff7eb6" ${o(4)}/>
      <path d="M142 80 L182 50 L176 80 L182 110 Z" fill="#ff7eb6" ${o(4)}/>
      <circle cx="100" cy="80" r="44" fill="#ff4f9a" ${o()}/>
      <path d="M70 52 Q100 80 72 112 M100 36 Q130 80 100 124 M130 50 Q104 80 130 110" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".9"/>
      <circle cx="100" cy="80" r="44" fill="none" ${o()}/></g>
      <circle cx="100" cy="80" r="66" fill="none" stroke="#e23b3b" stroke-width="13"/>
      <path d="M53 33 L147 127" stroke="#e23b3b" stroke-width="13" stroke-linecap="round"/></svg>`,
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
      <path d="M100 13 C58 12 24 38 25 83 C18 129 67 148 100 147 C133 148 182 129 175 83 C176 38 142 12 100 13Z" fill="url(#tt-fur)" stroke="#986034" stroke-width="1.8"/>
      <path d="M59 29 Q82 29 101 22 Q120 30 141 31 Q119 34 100 27 Q78 37 59 29Z M46 40 Q75 45 100 34 Q125 45 154 40 Q130 53 100 43 Q70 53 46 40Z M40 50 Q67 58 99 47 Q134 58 160 50 Q139 66 100 54 Q63 66 40 50Z" fill="#392e28"/>
      <path d="M28 70 Q45 70 56 86 Q39 77 29 81Z M28 93 Q43 93 56 108 Q42 104 29 102Z M37 115 Q52 117 66 130 Q51 126 42 122Z M172 70 Q155 70 144 86 Q161 77 171 81Z M172 93 Q157 93 144 108 Q158 104 171 102Z M163 115 Q148 117 134 130 Q149 126 158 122Z" fill="#392e28"/>
      <path d="M37 87 C43 71 58 66 70 74 Q82 82 84 101 Q77 115 55 112 Q38 104 37 87Z" fill="url(#tt-cream)"/>
      <path d="M163 87 C157 71 142 66 130 74 Q118 82 116 101 Q123 115 145 112 Q162 104 163 87Z" fill="url(#tt-cream)"/>
      <g stroke="#75411f" fill="none" stroke-width="3.5" stroke-linecap="round" class="brows"><path d="M54 68q10-9 20-3M126 65q10-6 20 3"/></g>
      <g fill="#fa8878" opacity=".55"><ellipse cx="48" cy="106" rx="10" ry="5"/><ellipse cx="152" cy="106" rx="10" ry="5"/></g>
      <g stroke="#ffedc7" stroke-linecap="round" stroke-width="1.5" opacity=".6">
        ${[0,1].map(i=>`<path transform="translate(${i*200} 0) scale(${i?-1:1} 1)" d="M35 88l-3 2m7-26-4 2m9-20-4 1m16-14-4 1m20-10-4 1m-20 93 5 3m1 5 6 3m5 1 4 2"/>`).join('')}
      </g>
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
      <path class="lick" opacity="0" d="M98 125 Q114 124 114 115 C117 104 128 112 123 121 Q119 133 98 130Z" fill="#ff93a2" stroke="#80432c" stroke-width="1.6"/>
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
      <path class="thumb" opacity="0" d="M118 203Q100 221 110 225Q121 227 132 211" fill="url(#tt-paw)" stroke="#925b30" stroke-width="2"/>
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
  window.foodDrawings = fallbackArt;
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
