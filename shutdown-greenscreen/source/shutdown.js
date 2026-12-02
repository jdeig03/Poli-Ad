// "Government shutdown" explainer — TikTok green-screen visuals (1080x1920, no words).
const path = require('path');
const W = 1080, H = 1920;
const f = n => +(+n).toFixed(2);

const C = {
  ink: '#1E2740', inkSoft: '#7A8299', faint: '#D8DDE6', faint2: '#EEF1F6',
  paper: '#FFFFFF', paper2: '#F5F7FA',
  navy: '#26365E', navyDk: '#18233F', navyLt: '#3A4D80',
  blue: '#3D6FE0', blueDk: '#2A52B5', blueLt: '#D9E4FC',
  red: '#E5484D', redDk: '#B8323A', redLt: '#FCD9DA',
  gold: '#F6B93B', goldDk: '#D69516', goldLt: '#FDEDC6',
  green: '#22B573', greenDk: '#168A55', greenLt: '#CFF0E0',
  olive: '#6F7F45', oliveDk: '#56653A',
  slate: '#5D6680', slateDk: '#454D63',
  skin: '#F2C29B', skinDk: '#DDA27A',
  stone: '#FBF8F2', stone1: '#EDE6DB', stone2: '#D9CEBF', stone3: '#BFB2A0',
};

// ---------- helpers ----------
function smooth(p) {
  const n = p.length, g = i => p[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}
function scribble(cx, cy, r, seed = 0.7) {
  const pts = [], n = 44, start = -125 * Math.PI / 180, total = Math.PI * 2 * 1.1;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = start + total * t, rr = r * (1 + 0.035 * Math.sin(t * Math.PI * 3 + seed) + 0.06 * t);
    pts.push([cx + rr * Math.cos(a) * 1.05, cy + rr * Math.sin(a) * 0.95]);
  }
  return smooth(pts);
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const d = s => `style="animation-delay:${s}s"`;
const T = (x, y, n, size, fill = C.ink, weight = 700, extra = '') =>
  `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="central" font-size="${f(size)}" font-weight="${weight}" fill="${fill}" ${extra}>${n}</text>`;
const card = (x, y, w, h, r = 36, fill = C.paper, filt = 'shadow') =>
  `<g filter="url(#${filt})"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${fill}"/></g>`;
const checkBadge = (cx, cy, r) =>
  `<g filter="url(#shadowSm)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.green}"/></g><circle cx="${cx}" cy="${cy}" r="${r - 6}" fill="none" stroke="#FFFFFF" stroke-opacity=".25" stroke-width="3"/>
   <path d="M${f(cx - r * 0.42)} ${f(cy + r * 0.02)} L${f(cx - r * 0.12)} ${f(cy + r * 0.32)} L${f(cx + r * 0.45)} ${f(cy - r * 0.3)}" fill="none" stroke="#FFFFFF" stroke-width="${f(r * 0.2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
function arrowHead(x, y, ang, len, color, sw) {
  const a1 = ang + Math.PI * 0.78, a2 = ang - Math.PI * 0.78;
  return `<path d="M${f(x + len * Math.cos(a1))} ${f(y + len * Math.sin(a1))} L${f(x)} ${f(y)} L${f(x + len * Math.cos(a2))} ${f(y + len * Math.sin(a2))}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function rings(x, w, y, u, dk) { // binder rings for a header at top y
  return [0.27, 0.73].map(fx => {
    const rx = x + w * fx;
    return `<ellipse cx="${f(rx)}" cy="${f(y + u * 2.2)}" rx="${f(u * 1.2)}" ry="${f(u * 0.85)}" fill="${dk}"/>
      <rect x="${f(rx - u * 0.6)}" y="${f(y - u * 2.2)}" width="${f(u * 1.2)}" height="${f(u * 4.4)}" rx="${f(u * 0.6)}" fill="#B9BFCC"/>
      <rect x="${f(rx - u * 0.18)}" y="${f(y - u * 1.8)}" width="${f(u * 0.36)}" height="${f(u * 3.4)}" rx="${f(u * 0.18)}" fill="#E4E8EF"/>`;
  }).join('');
}

// ---------- defs / css ----------
const fontDir = path.join(__dirname, 'node_modules/@fontsource/outfit/files');
const defs = `<defs>
  <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F4EE"/><stop offset="1" stop-color="#E7EDF6"/></linearGradient>
  <filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="90"/></filter>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="20" stdDeviation="22" flood-color="#1E2740" flood-opacity="0.14"/></filter>
  <filter id="shadowSm" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#1E2740" flood-opacity="0.18"/></filter>
  <filter id="glowF" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <pattern id="dots" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="17" cy="17" r="2.2" fill="#1E2740" opacity="0.07"/></pattern>
  <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A2347"/><stop offset="1" stop-color="#36467A"/></linearGradient>
  <linearGradient id="nightSkyDk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0F1530"/><stop offset="1" stop-color="#232E55"/></linearGradient>
  <radialGradient id="warm" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD36B" stop-opacity=".55"/><stop offset="1" stop-color="#FFD36B" stop-opacity="0"/></radialGradient>
  <linearGradient id="gaugeArc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.red}"/><stop offset=".45" stop-color="${C.gold}"/><stop offset="1" stop-color="${C.green}"/></linearGradient>
  <linearGradient id="ropeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9C58A"/><stop offset="1" stop-color="#B98A4C"/></linearGradient>
  <linearGradient id="pipeG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.goldDk}"/><stop offset=".5" stop-color="#FFD978"/><stop offset="1" stop-color="${C.goldDk}"/></linearGradient>
  <linearGradient id="pipeGV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.goldDk}"/><stop offset=".5" stop-color="#FFD978"/><stop offset="1" stop-color="${C.goldDk}"/></linearGradient>
  <linearGradient id="daySky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFD7F6"/><stop offset="1" stop-color="#F7EBDD"/></linearGradient>
  <linearGradient id="roadG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8B93A8"/><stop offset="1" stop-color="#5B6379"/></linearGradient>
</defs>`;

const css = `
@font-face{font-family:Outfit;font-weight:500;src:url('file://${fontDir}/outfit-latin-500-normal.woff2')}
@font-face{font-family:Outfit;font-weight:600;src:url('file://${fontDir}/outfit-latin-600-normal.woff2')}
@font-face{font-family:Outfit;font-weight:700;src:url('file://${fontDir}/outfit-latin-700-normal.woff2')}
@font-face{font-family:Outfit;font-weight:800;src:url('file://${fontDir}/outfit-latin-800-normal.woff2')}
html,body{margin:0;padding:0;background:#F7F4EE}
svg{display:block;font-family:Outfit,sans-serif}
.pop{animation:pop .75s cubic-bezier(.34,1.56,.64,1) both;transform-box:fill-box;transform-origin:center}
@keyframes pop{0%{opacity:0;transform:scale(.5)}60%{opacity:1}100%{opacity:1;transform:scale(1)}}
.popB{animation:pop .75s cubic-bezier(.34,1.56,.64,1) both;transform-box:fill-box;transform-origin:50% 100%}
.rise{animation:rise .9s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(70px)}to{opacity:1;transform:none}}
.fade{animation:fade .7s ease both}
@keyframes fade{from{opacity:0}to{opacity:1}}
.draw{stroke-dasharray:1;stroke-dashoffset:1;animation:draw .9s cubic-bezier(.5,0,.3,1) both}
@keyframes draw{to{stroke-dashoffset:0}}
.float{animation:float 3.2s ease-in-out infinite alternate}
@keyframes float{from{transform:translateY(-8px)}to{transform:translateY(8px)}}
.pulse{animation:pulse 1.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
.twinkle{animation:twinkle 2.4s ease-in-out infinite alternate}
@keyframes twinkle{from{opacity:.25}to{opacity:1}}
.tick{animation:tick 1s steps(1) infinite;transform-box:view-box}
.shake{animation:shake .5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 50%}
@keyframes shake{from{transform:translateX(-5px)}to{transform:translateX(5px)}}
.wobble{animation:wobble 2.4s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 90%}
@keyframes wobble{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
.flow{animation:flow 1.2s linear infinite}
@keyframes flow{to{stroke-dashoffset:-60}}
`;

function background(seed = 1, dotsOn = true) {
  const r = rng(seed);
  return `<rect width="${W}" height="${H}" fill="url(#bgGrad)"/>
  <g filter="url(#blur)" opacity="0.6">
    <circle cx="${140 + r() * 120}" cy="${240 + r() * 140}" r="280" fill="#FFE2C4"/>
    <circle cx="${900 - r() * 100}" cy="${760 + r() * 200}" r="320" fill="#D3E1FA"/>
    <circle cx="540" cy="1680" r="440" fill="#F5DCCF"/>
  </g>${dotsOn ? `<rect width="${W}" height="1300" fill="url(#dots)" opacity=".9"/>
  <rect y="1050" width="${W}" height="260" fill="url(#bgGrad)" opacity="0"/>` : ''}`;
}

// ---------- the Capitol ----------
// local box 640 x 560. lights: 'on' | 'off' | 'flicker' | 'day'
function capitol(x, y, s, mode = 'day') {
  const night = mode !== 'day';
  const P = night ? '#C7CCDD' : C.stone, S1 = night ? '#A9B0C6' : C.stone1, S2 = night ? '#8B93AE' : C.stone2, S3 = night ? '#6E7695' : C.stone3;
  const WIN = night ? '#465079' : '#BCCADB';
  const wins = []; // [x,y,w,h,rx]
  for (const side of [0, 1]) for (let c = 0; c < 4; c++) {
    const wx = side ? 640 - 56 - c * 38 : 34 + c * 38;
    wins.push([wx, 420, 22, 34, 11], [wx, 474, 22, 30, 4]);
  }
  for (let i = 0; i < 8; i++) wins.push([246 + i * 19.5, 254, 9, 40, 4]);
  wins.push([302, 440, 36, 80, 18]);
  [[286, 186], [314, 180], [342, 186]].forEach(([wx, wy]) => wins.push([wx - 4, wy, 12, 20, 6]));
  const winRects = (fill, extra = '') => wins.map(([a, b, c, dd, e]) => `<rect x="${a}" y="${b}" width="${c}" height="${dd}" rx="${e}" fill="${fill}" ${extra}/>`).join('');
  const cols = (x0, x1, y0, h, n, w) => Array.from({ length: n }, (_, i) => {
    const cx = x0 + (x1 - x0) * i / (n - 1);
    return `<rect x="${f(cx - w / 2)}" y="${y0}" width="${w}" height="${h}" rx="3" fill="${P}"/><rect x="${f(cx - w / 2 + w * 0.62)}" y="${y0}" width="${f(w * 0.38)}" height="${h}" fill="${S1}"/>`;
  }).join('');
  let s0 = `<ellipse cx="320" cy="566" rx="330" ry="16" fill="#1E2740" opacity="${night ? 0.25 : 0.1}"/>
    <rect x="0" y="538" width="640" height="22" rx="6" fill="${S2}"/><rect x="24" y="522" width="592" height="20" rx="6" fill="${S1}"/>
    <rect x="0" y="392" width="640" height="134" rx="8" fill="${P}"/>
    <rect x="-8" y="382" width="656" height="18" rx="6" fill="${S1}"/>
    <rect x="0" y="370" width="640" height="14" rx="4" fill="${P}" opacity=".9"/>
    <rect x="200" y="352" width="240" height="176" fill="${P}"/>
    <rect x="212" y="364" width="216" height="160" fill="${S3}"/>
    <rect x="228" y="232" width="184" height="80" fill="${S1}"/>
    <rect x="238" y="246" width="164" height="56" fill="${S3}"/>
    ${winRects(WIN)}
    ${cols(246, 394, 246, 56, 9, 10)}
    <rect x="224" y="228" width="192" height="16" rx="6" fill="${P}"/>
    <rect x="224" y="300" width="192" height="12" rx="4" fill="${P}"/>
    <path d="M246 230 C246 150 286 110 320 110 C354 110 394 150 394 230Z" fill="${P}"/>
    <path d="M320 110 C354 110 394 150 394 230 H320Z" fill="${S1}" opacity=".75"/>
    <path d="M272 228 C272 164 292 124 320 112 M368 228 C368 164 348 124 320 112" stroke="${S2}" stroke-width="4" fill="none"/>
    <rect x="240" y="222" width="160" height="12" rx="5" fill="${S1}"/>
    <rect x="304" y="82" width="32" height="32" rx="4" fill="${P}"/><rect x="322" y="82" width="14" height="32" fill="${S1}"/>
    <path d="M300 84 Q320 62 340 84Z" fill="${S1}"/>
    <rect x="316" y="44" width="8" height="24" rx="3" fill="${S2}"/><circle cx="320" cy="42" r="7" fill="${S2}"/>
    ${cols(220, 420, 366, 156, 8, 14)}
    <path d="M190 356 L320 304 L450 356Z" fill="${P}" stroke="${P}" stroke-width="10" stroke-linejoin="round"/>
    <path d="M236 348 L320 316 L404 348Z" fill="${S1}"/>
    <circle cx="320" cy="336" r="7" fill="${S2}"/>`;
  // cornice details on wings
  s0 += `<rect x="0" y="512" width="640" height="10" fill="${S1}"/>`;
  if (night) {
    const glowFill = '#FFD36B';
    const lit = `<g filter="url(#glowF)">${winRects(glowFill)}</g>`;
    if (mode === 'on') s0 += lit;
    if (mode === 'flicker') s0 += `<g class="flick">${lit}</g>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})">${s0}</g>`;
}

// ---------- calendar ----------
function monthRows(startDow, n) {
  const rows = []; let row = Array(7).fill(null), c = startDow;
  for (let i = 1; i <= n; i++) { row[c] = { n: i, key: i }; if (++c === 7) { rows.push(row); row = Array(7).fill(null); c = 0; } }
  if (row.some(Boolean)) rows.push(row);
  return rows;
}
function calendar({ x, y, w, rows, header = C.navy, headerDk = C.navyDk, dimAfter = Infinity, hide = [], icon = '' }) {
  const pad = w * 0.06, cell = (w - 2 * pad) / 7, headH = cell * 1.1, wkH = cell * 0.62, rowH = cell * 0.88;
  const h = headH + wkH + rows.length * rowH + pad * 0.7, rad = cell * 0.3, gx = x + pad, gy = y + headH + wkH, pos = {};
  let s = card(x, y, w, h, rad);
  s += `<path d="M${x} ${y + headH} V${y + rad} Q${x} ${y} ${x + rad} ${y} H${x + w - rad} Q${x + w} ${y} ${x + w} ${y + rad} V${y + headH}Z" fill="${header}"/>`;
  s += icon;
  s += rings(x, w, y + headH * 0.2, cell * 0.06, headerDk);
  for (let c = 0; c < 7; c++) s += `<circle cx="${f(gx + cell * (c + 0.5))}" cy="${f(y + headH + wkH * 0.55)}" r="${f(cell * 0.055)}" fill="${C.faint}"/>`;
  rows.forEach((row, r) => row.forEach((cel, c) => {
    if (!cel) return;
    const cx = gx + cell * (c + 0.5), cy = gy + rowH * (r + 0.5);
    pos[cel.key] = [cx, cy];
    if (hide.includes(cel.key)) return;
    s += T(cx, cy, cel.n, cell * 0.38, cel.n > dimAfter ? '#C3C9D5' : C.ink, 600);
  }));
  return { svg: s, pos, cell, rowH, h, gx, gy, headH };
}

// ---------- small illustrations ----------
function plane(cx, cy, s = 1) {
  return `<g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M-30 -8 L-78 -66 Q-80 -72 -72 -72 L-52 -72 L18 -10Z" fill="${C.blueDk}"/>
    <path d="M-110 -6 Q-118 -46 -100 -48 L-86 -48 L-70 -8Z" fill="${C.blueDk}"/>
    <path d="M-118 -10 Q-120 -26 -100 -26 H96 Q130 -26 136 -4 Q130 18 96 18 H-96 Q-118 18 -118 -10Z" fill="#FFFFFF"/>
    <path d="M-118 2 H136 Q130 18 96 18 H-96 Q-116 18 -118 2Z" fill="${C.blueLt}"/>
    <path d="M136 -4 Q132 -20 112 -24 L108 -6Z" fill="${C.navy}"/>
    ${Array.from({ length: 8 }, (_, i) => `<circle cx="${-78 + i * 22}" cy="-8" r="5.5" fill="${C.navy}" opacity=".85"/>`).join('')}
    <path d="M-24 6 L-70 64 Q-72 70 -64 70 L-44 70 L26 8Z" fill="${C.blue}"/>
    <ellipse cx="-30" cy="40" rx="16" ry="8" fill="${C.navy}" opacity=".9"/>
  </g>`;
}
function soldier(cx, cy, s = 1) {
  return `<g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M-92 120 Q-92 46 -40 34 H40 Q92 46 92 120Z" fill="${C.olive}"/>
    <path d="M-40 34 L0 78 L40 34Z" fill="${C.oliveDk}"/>
    <path d="M-14 34 L0 60 L14 34Z" fill="#E9E2CF"/>
    <rect x="-18" y="18" width="36" height="24" fill="${C.skinDk}"/>
    <ellipse cx="0" cy="-8" rx="46" ry="50" fill="${C.skin}"/>
    <circle cx="-16" cy="-4" r="5" fill="${C.ink}"/><circle cx="16" cy="-4" r="5" fill="${C.ink}"/>
    <path d="M-12 20 Q0 28 12 20" stroke="${C.ink}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <circle cx="-28" cy="12" r="7" fill="${C.red}" opacity=".18"/><circle cx="28" cy="12" r="7" fill="${C.red}" opacity=".18"/>
    <path d="M-60 -18 Q-60 -78 0 -80 Q60 -78 60 -18 Q60 -10 50 -12 H-50 Q-60 -10 -60 -18Z" fill="${C.olive}"/>
    <path d="M-64 -16 H64 Q66 -6 56 -6 H-56 Q-66 -6 -64 -16Z" fill="${C.oliveDk}"/>
    <path d="M-30 -60 Q-10 -72 16 -70" stroke="#FFFFFF" stroke-opacity=".25" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M30 70 l5 10 11 1.5 -8 7.6 2 11 -10 -5.2 -10 5.2 2 -11 -8 -7.6 11 -1.5z" fill="${C.gold}"/>
  </g>`;
}
function checkpoint(cx, cy, s = 1) {
  return `<g transform="translate(${cx} ${cy}) scale(${s})">
    <rect x="-130" y="70" width="210" height="18" rx="9" fill="${C.slateDk}"/>
    ${[-110, -80, -50, -20, 10, 40, 70].map(x => `<circle cx="${x}" cy="79" r="4" fill="${C.faint}"/>`).join('')}
    <rect x="-40" y="-10" width="92" height="82" rx="14" fill="${C.slate}"/>
    <rect x="-28" y="6" width="68" height="66" rx="8" fill="${C.navyDk}"/>
    <path d="M-28 12 h68" stroke="#FFFFFF" stroke-opacity=".15" stroke-width="3"/>
    <rect x="-118" y="26" width="58" height="44" rx="8" fill="${C.red}"/><rect x="-100" y="18" width="22" height="12" rx="5" fill="none" stroke="${C.redDk}" stroke-width="5"/>
    <rect x="-118" y="40" width="58" height="6" fill="${C.redDk}" opacity=".5"/>
    <path d="M86 88 V-46 Q86 -70 110 -70 H136 Q160 -70 160 -46 V88" fill="none" stroke="${C.slate}" stroke-width="22" stroke-linejoin="round"/>
    <rect x="104" y="-90" width="38" height="14" rx="7" fill="${C.green}" filter="url(#glowF)"/>
  </g>`;
}
function wallet(cx, cy, s = 1) {
  return `<g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M-150 -60 Q-150 -90 -120 -90 H120 Q150 -90 150 -60 V80 Q150 110 120 110 H-120 Q-150 110 -150 80Z" fill="#8A5A3C"/>
    <path d="M-150 -40 H150 V80 Q150 110 120 110 H-120 Q-150 110 -150 80Z" fill="#A46E4A"/>
    <path d="M-128 -86 L-118 -128 L118 -128 L128 -86Z" fill="#7A4D31"/>
    <path d="M-150 -40 H150" stroke="#7A4D31" stroke-width="4"/>
    <path d="M-136 -26 H136" stroke="#E7C9A8" stroke-width="3" stroke-dasharray="10 9" opacity=".7"/>
    <path d="M60 0 H160 Q172 0 172 12 V52 Q172 64 160 64 H60 Q48 64 48 52 V12 Q48 0 60 0Z" fill="#7A4D31"/>
    <circle cx="80" cy="32" r="12" fill="${C.gold}"/><circle cx="80" cy="32" r="5" fill="${C.goldDk}"/>
  </g>`;
}
function clockBadge(cx, cy, r, cls = '') {
  return `<g filter="url(#shadowSm)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.red}"/></g>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.76}" fill="#FFFFFF"/>
    ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${f(cx + Math.cos(a) * r * 0.62)}" cy="${f(cy + Math.sin(a) * r * 0.62)}" r="${i % 3 ? 2 : 3.6}" fill="${C.inkSoft}"/>`; }).join('')}
    <path d="M${cx} ${cy} V${f(cy - r * 0.42)}" stroke="${C.ink}" stroke-width="${f(r * 0.1)}" stroke-linecap="round"/>
    <g class="${cls}" style="transform-origin:${cx}px ${cy}px"><path d="M${cx} ${cy} L${f(cx + r * 0.36)} ${f(cy + r * 0.12)}" stroke="${C.red}" stroke-width="${f(r * 0.08)}" stroke-linecap="round"/></g>
    <circle cx="${cx}" cy="${cy}" r="${f(r * 0.08)}" fill="${C.ink}"/>`;
}
function moth(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-12" cy="0" rx="14" ry="10" fill="#CFC5B8" transform="rotate(-25 -12 0)"/><ellipse cx="12" cy="0" rx="14" ry="10" fill="#CFC5B8" transform="rotate(25 12 0)"/><ellipse cx="0" cy="2" rx="4" ry="11" fill="#8E8274"/></g>`;
}
function bubble(cx, cy, w, h, fill, tailLeft = true) {
  const x = cx - w / 2, y = cy - h / 2, tx = tailLeft ? x + w * 0.28 : x + w * 0.72;
  return `<g filter="url(#shadowSm)"><path d="M${x + 30} ${y} H${x + w - 30} Q${x + w} ${y} ${x + w} ${y + 30} V${y + h - 30} Q${x + w} ${y + h} ${x + w - 30} ${y + h} H${tx + 16} L${tx} ${y + h + 26} L${tx - 4} ${y + h} H${x + 30} Q${x} ${y + h} ${x} ${y + h - 30} V${y + 30} Q${x} ${y} ${x + 30} ${y}Z" fill="${fill}"/></g>`;
}

// =====================================================================
const scenes = [];

// ---- 1: Capitol + countdown (flip tiles "09") ----
scenes.push({
  name: 'clip01-countdown', still: 3.0,
  svg: (() => {
    let s = background(2);
    s += `<g class="fade"><circle cx="540" cy="900" r="380" fill="${C.blueLt}" opacity=".75"/><circle cx="540" cy="900" r="300" fill="#E6EEFB" opacity=".9"/></g>`;
    s += `<g class="rise" ${d(0.1)}>${capitol(540 - 320 * 1.14, 560, 1.14)}</g>`;
    // flip tiles
    const tw = 180, th = 225, gap = 24, ty = 240, x0 = 540 - tw - gap / 2;
    const tile = (x, n, dl) => `<g class="pop" ${d(dl)}>
      ${card(x, ty, tw, th, 34, C.navy)}
      <rect x="${x}" y="${ty}" width="${tw}" height="${th / 2}" rx="34" fill="${C.navyLt}"/><rect x="${x}" y="${ty + th / 2 - 34}" width="${tw}" height="34" fill="${C.navyLt}"/>
      ${T(x + tw / 2, ty + th / 2 + 6, n, 190, '#FFFFFF', 700)}
      <rect x="${x}" y="${ty + th / 2 - 3}" width="${tw}" height="6" fill="${C.navyDk}"/>
      <rect x="${x - 6}" y="${ty + th / 2 - 14}" width="12" height="28" rx="5" fill="#B9BFCC"/><rect x="${x + tw - 6}" y="${ty + th / 2 - 14}" width="12" height="28" rx="5" fill="#B9BFCC"/>
      ${rings(x, tw, ty + 10, 6, C.navyDk)}</g>`;
    s += tile(x0, '0', 0.5) + tile(x0 + tw + gap, '9', 0.65);
    // red alarm pulse badge with a clock
    s += `<g class="pop" ${d(1.1)}><g class="pulse">${clockBadge(x0 + 2 * tw + gap + 10, ty + 8, 54, 'spin')}</g></g>`;
    s += `<style>.spin{animation:spin 2s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}</style>`;
    // three past-shutdown pips (fourth time)
    const py = ty + th + 44;
    [0, 1, 2, 3].forEach(i => {
      const px = 540 + (i - 1.5) * 52;
      s += `<g class="pop" ${d(1.3 + i * 0.12)}><circle cx="${px}" cy="${py}" r="16" fill="${i < 3 ? '#C3C9D5' : C.red}"/>${i === 3 ? `<circle class="pulse" cx="${px}" cy="${py}" r="26" fill="none" stroke="${C.red}" stroke-width="4" opacity=".45"/>` : ''}</g>`;
    });
    return s;
  })(),
});

// ---- 2a / 2b: lights on, lights off ----
function nightPanel(seed, dark) {
  const r = rng(seed);
  let s = `<g filter="url(#shadow)"><rect x="70" y="250" width="940" height="930" rx="56" fill="url(#${dark ? 'nightSkyDk' : 'nightSky'})"/></g>`;
  s += `<clipPath id="panel"><rect x="70" y="250" width="940" height="930" rx="56"/></clipPath><g clip-path="url(#panel)">`;
  for (let i = 0; i < 46; i++) {
    const x = 100 + r() * 880, y = 280 + r() * 430, z = 1.5 + r() * 2.8;
    s += `<circle class="twinkle" style="animation-delay:-${(r() * 2.4).toFixed(2)}s" cx="${f(x)}" cy="${f(y)}" r="${f(z)}" fill="#FFFFFF"/>`;
  }
  s += `<circle cx="850" cy="380" r="56" fill="#F4EBD0"/><circle cx="874" cy="362" r="50" fill="url(#${dark ? 'nightSkyDk' : 'nightSky'})"/>`;
  s += `<path d="M70 1060 Q300 1010 540 1040 T1010 1030 V1180 H70Z" fill="${dark ? '#151C38' : '#1E2850'}"/>`;
  return s;
}
scenes.push({
  name: 'clip02a-lights-on', still: 3.0,
  svg: (() => {
    let s = background(4) + `<g class="fade">${nightPanel(5, false)}`;
    s += `<circle class="pulse" cx="540" cy="820" r="430" fill="url(#warm)"/>`;
    s += capitol(540 - 320 * 1.3, 380, 1.3, 'on') + `</g></g>`;
    return s;
  })(),
});
scenes.push({
  name: 'clip02b-lights-off', still: 4.2,
  svg: (() => {
    let s = background(4) + `<g class="fade">${nightPanel(5, true)}`;
    s += `<circle class="warmOff" cx="540" cy="820" r="430" fill="url(#warm)"/>`;
    s += capitol(540 - 320 * 1.3, 380, 1.3, 'flicker') + `</g></g>`;
    s += `<style>
      .flick{animation:flick 2.6s linear both}
      @keyframes flick{0%,30%{opacity:1}34%{opacity:.15}38%{opacity:.9}44%{opacity:.1}48%{opacity:.7}54%{opacity:0}58%{opacity:.4}64%,100%{opacity:0}}
      .warmOff{animation:flick 2.6s linear both}
    </style>`;
    // power-off icon
    s += `<g class="pop" ${d(1.9)}><g filter="url(#shadowSm)"><circle cx="540" cy="1250" r="0" fill="none"/></g></g>`;
    return s;
  })(),
});

// ---- 3: Dec 11 circled + dropping money gauge ----
scenes.push({
  name: 'clip03-money-runs-out', still: 3.6,
  svg: (() => {
    let s = background(6);
    const snow = (cx, cy, r) => `<g stroke="#FFFFFF" stroke-width="${r * 0.16}" stroke-linecap="round" opacity=".9">${[0, 60, 120].map(a => `<path d="M${cx} ${cy - r} V${cy + r}" transform="rotate(${a} ${cx} ${cy})"/>`).join('')}</g>`;
    const cal = calendar({ x: 140, y: 230, w: 800, rows: monthRows(2, 31), dimAfter: 11, header: C.navy, headerDk: C.navyDk });
    s += `<g class="rise">${cal.svg}${snow(540, 230 + cal.headH * 0.58, 22)}</g>`;
    const [cx, cy] = cal.pos[11];
    s += `<path class="draw" ${d(0.9)} pathLength="1" d="${scribble(cx, cy, cal.cell * 0.47)}" fill="none" stroke="${C.red}" stroke-width="10" stroke-linecap="round"/>`;
    // gauge card
    const gx = 540, gy = 1160, R = 175;
    s += `<g class="rise" ${d(0.6)}>${card(gx - 250, gy - 250, 500, 330, 48)}
      <path d="M${gx - R} ${gy} A${R} ${R} 0 0 1 ${gx + R} ${gy}" fill="none" stroke="${C.faint2}" stroke-width="40" stroke-linecap="round"/>
      <path d="M${gx - R} ${gy} A${R} ${R} 0 0 1 ${gx + R} ${gy}" fill="none" stroke="url(#gaugeArc)" stroke-width="30" stroke-linecap="round"/>
      ${Array.from({ length: 9 }, (_, i) => { const a = Math.PI + i * Math.PI / 8; return `<line x1="${f(gx + Math.cos(a) * (R - 40))}" y1="${f(gy + Math.sin(a) * (R - 40))}" x2="${f(gx + Math.cos(a) * (R - 56))}" y2="${f(gy + Math.sin(a) * (R - 56))}" stroke="${C.faint}" stroke-width="6" stroke-linecap="round"/>`; }).join('')}
      <circle cx="${gx}" cy="${gy - 62}" r="34" fill="${C.goldLt}"/>${T(gx, gy - 61, '$', 44, C.goldDk, 800)}
    </g>`;
    s += `<style>.needle{animation:needle 2.2s cubic-bezier(.5,0,.2,1) both;animation-delay:.9s}@keyframes needle{from{transform:rotate(150deg)}to{transform:rotate(14deg)}}
      .needleShake{animation:nshake .35s ease-in-out infinite alternate;animation-delay:3.1s}@keyframes nshake{from{transform:rotate(-2deg)}to{transform:rotate(3deg)}}</style>`;
    s += `<g class="fade" ${d(0.6)}><g style="transform-origin:${gx}px ${gy}px" class="needleShake"><g class="needle" style="transform-origin:${gx}px ${gy}px">
      <path d="M${gx - 150} ${gy} L${gx} ${gy - 11} L${gx} ${gy + 11}Z" fill="${C.ink}"/></g></g>
      <circle cx="${gx}" cy="${gy}" r="22" fill="${C.ink}"/><circle cx="${gx}" cy="${gy}" r="8" fill="#FFFFFF"/></g>`;
    s += `<g class="pop" ${d(3.1)}><g class="pulse"><circle cx="${gx - R}" cy="${gy}" r="26" fill="${C.red}" opacity=".25"/></g></g>`;
    return s;
  })(),
});

// ---- 4: tug of war over the budget ----
function fist(x, y, dir, sleeve, sleeveDk) {
  // dir = 1 for left hand (arm comes from left), -1 for right
  const g = `<g transform="translate(${x} ${y}) scale(${dir * 1.45} 1.45)">
    <path d="M-330 -58 H-60 Q-44 -58 -44 -42 V42 Q-44 58 -60 58 H-330Z" fill="${sleeve}"/>
    <path d="M-330 30 H-44 V42 Q-44 58 -60 58 H-330Z" fill="${sleeveDk}" opacity=".6"/>
    <rect x="-70" y="-64" width="34" height="128" rx="14" fill="#FFFFFF"/>
    <rect x="-70" y="-64" width="12" height="128" fill="${C.faint}" opacity=".7"/>
    <path d="M-40 -46 H40 Q70 -46 70 -16 V30 Q70 56 44 56 H-40Z" fill="${C.skin}"/>
    ${[0, 1, 2, 3].map(i => `<path d="M${-4 + i * 18} -2 Q${-4 + i * 18} -26 ${4 + i * 18} -26 Q${14 + i * 18} -26 ${14 + i * 18} -2" fill="none" stroke="${C.skinDk}" stroke-width="5" stroke-linecap="round"/>`).join('')}
    <path d="M-20 -46 Q10 -70 46 -44" fill="${C.skin}" stroke="${C.skinDk}" stroke-width="5" stroke-linecap="round"/>
    <path d="M70 8 Q74 26 60 40" stroke="${C.skinDk}" stroke-width="5" fill="none" stroke-linecap="round"/>
  </g>`;
  return g;
}
scenes.push({
  name: 'clip04-tug-of-war', still: 3.4,
  svg: (() => {
    let s = background(8);
    // budget folder with pie chart
    const bx = 540, by = 900;
    s += `<g class="rise" ${d(0.2)}>
      ${card(bx - 300, by - 210, 600, 400, 44)}
      <path d="M${bx - 300} ${by - 170} Q${bx - 300} ${by - 210} ${bx - 260} ${by - 210} H${bx - 120} Q${bx - 96} ${by - 210} ${bx - 86} ${by - 236} H${bx + 260} Q${bx + 300} ${by - 236} ${bx + 300} ${by - 196}" fill="none"/>
      <circle cx="${bx - 90}" cy="${by - 10}" r="130" fill="${C.blueLt}"/>
      <path d="M${bx - 90} ${by - 10} L${bx - 90} ${by - 140} A130 130 0 0 1 ${f(bx - 90 + 130 * Math.sin(2.2))} ${f(by - 10 - 130 * Math.cos(2.2))}Z" fill="${C.blue}"/>
      <path d="M${bx - 90} ${by - 10} L${f(bx - 90 + 130 * Math.sin(2.2))} ${f(by - 10 - 130 * Math.cos(2.2))} A130 130 0 0 1 ${f(bx - 90 + 130 * Math.sin(3.6))} ${f(by - 10 - 130 * Math.cos(3.6))}Z" fill="${C.gold}"/>
      ${[0, 1, 2].map(i => `<rect x="${bx + 90}" y="${by - 90 + i * 56}" width="${[150, 120, 90][i]}" height="22" rx="11" fill="${C.faint2}"/><circle cx="${bx + 68}" cy="${by - 79 + i * 56}" r="11" fill="${[C.red, C.blue, C.gold][i]}"/>`).join('')}
    </g>`;
    // the contested slice (military) popping out
    const a0 = 3.6, a1 = 2 * Math.PI, ox = Math.sin((a0 + a1) / 2) * 34, oy = -Math.cos((a0 + a1) / 2) * 34;
    const pc = [bx - 90 + ox, by - 10 + oy];
    s += `<g class="pop" ${d(0.8)}><g class="pulse" style="animation-duration:1.8s"><path d="M${f(pc[0])} ${f(pc[1])} L${f(pc[0] + 130 * Math.sin(a0))} ${f(pc[1] - 130 * Math.cos(a0))} A130 130 0 0 1 ${f(pc[0])} ${f(pc[1] - 130)}Z" fill="${C.red}" filter="url(#shadowSm)"/>
      <path transform="translate(${f(pc[0] - 52)} ${f(pc[1] - 72)}) scale(1.4)" d="M0 -16 l4.7 9.5 10.5 1.5 -7.6 7.4 1.8 10.4 -9.4 -4.9 -9.4 4.9 1.8 -10.4 -7.6 -7.4 10.5 -1.5z" fill="#FFFFFF"/></g></g>`;
    // rope + hands (shaking in tension)
    const ry = 500;
    s += `<g class="fade" ${d(0.4)}><g class="shake">
      <path d="M-20 ${ry} H1100" stroke="#9C7340" stroke-width="40" stroke-linecap="round"/>
      <path d="M-20 ${ry} H1100" stroke="url(#ropeG)" stroke-width="32"/>
      <path d="M-20 ${ry} H1100" stroke="#9C7340" stroke-width="32" stroke-dasharray="7 22" opacity=".5"/>
      <rect x="526" y="${ry - 20}" width="28" height="40" rx="6" fill="${C.red}"/>
      <path d="M540 ${ry + 18} L540 ${ry + 70}" stroke="${C.red}" stroke-width="4"/>
      <path d="M540 ${ry + 66} l-22 34 h44Z" fill="${C.red}"/>
      ${fist(190, ry, 1, C.navy, C.navyDk)}
      ${fist(890, ry, -1, C.slate, C.slateDk)}
    </g></g>`;
    // tension marks
    s += [[370, -1], [710, 1]].map(([x, sg]) => `<g class="fade" ${d(1)}><path d="M${x} ${ry - 50} l${sg * 18} -18 M${x + sg * 26} ${ry - 44} l${sg * 22} -8 M${x} ${ry + 50} l${sg * 18} 18 M${x + sg * 26} ${ry + 44} l${sg * 22} 8" stroke="${C.inkSoft}" stroke-width="6" stroke-linecap="round"/></g>`).join('');
    return s;
  })(),
});

// ---- 5: calendar flips to January, gavel changes hands over the Capitol ----
scenes.push({
  name: 'clip05-january-handoff', still: 3.8,
  svg: (() => {
    let s = background(10);
    // calendar pad (January: snowflake + 1), with December page flying off
    const px = 540, py = 230, pw = 280, ph = 300;
    const padHead = (x, y, col, dk) => `<path d="M${x} ${y + 64} V${y + 26} Q${x} ${y} ${x + 26} ${y} H${x + pw - 26} Q${x + pw} ${y} ${x + pw} ${y + 26} V${y + 64}Z" fill="${col}"/>${rings(x, pw, y + 14, 7, dk)}`;
    const snow = (cx, cy, r, col) => `<g stroke="${col}" stroke-width="${r * 0.18}" stroke-linecap="round">${[0, 60, 120].map(a => `<path d="M${cx} ${cy - r} V${cy + r} M${cx - r * 0.3} ${cy - r * 0.7} L${cx} ${cy - r * 0.45} L${cx + r * 0.3} ${cy - r * 0.7} M${cx - r * 0.3} ${cy + r * 0.7} L${cx} ${cy + r * 0.45} L${cx + r * 0.3} ${cy + r * 0.7}" transform="rotate(${a} ${cx} ${cy})"/>`).join('')}</g>`;
    s += `<g class="rise">${card(px - pw / 2, py, pw, ph, 30)}${padHead(px - pw / 2, py, C.blue, C.blueDk)}
      ${snow(px, py + 150, 44, C.blue)}${T(px, py + 240, '1', 64, C.ink, 800)}</g>`;
    s += `<style>@keyframes flyOff{0%,35%{transform:none;opacity:1}100%{transform:translate(-330px,-40px) rotate(-28deg);opacity:1}}.fly{animation:flyOff 1.6s cubic-bezier(.5,0,.3,1) both;transform-box:fill-box;transform-origin:50% 0%}</style>`;
    s += `<g class="fly"><g>${card(px - pw / 2, py, pw, ph, 30)}${padHead(px - pw / 2, py, C.red, C.redDk)}
      <g transform="translate(${px} ${py + 160})"><circle cx="-16" cy="10" r="16" fill="${C.red}"/><circle cx="14" cy="14" r="16" fill="${C.red}"/><circle cx="0" cy="-12" r="16" fill="${C.red}"/>
      <path d="M-70 -30 q30 -26 60 -6 q-26 20 -60 6Z M70 -30 q-30 -26 -60 -6 q26 20 60 6Z" fill="#3E8458"/></g>
      ${T(px, py + 245, '12', 58, C.ink, 800)}</g></g>`;
    // Capitol on a split disk
    const cy = 900;
    s += `<g class="fade"><circle cx="540" cy="${cy + 40}" r="330" fill="${C.blueLt}" opacity=".75"/><circle cx="540" cy="${cy + 40}" r="260" fill="#E6EEFB" opacity=".9"/></g>`;
    s += `<g class="rise" ${d(0.3)}>${capitol(540 - 320 * 1.02, 640, 1.02)}</g>`;
    // gavel arc from red hand (left) to blue hand (right)
    const arc = `M200 700 Q540 440 880 700`;
    s += `<path class="draw" ${d(1.4)} pathLength="1" d="${arc}" fill="none" stroke="${C.inkSoft}" stroke-width="7" stroke-linecap="round" stroke-dasharray="0.012 0.03" style="animation-delay:1.4s"/>`;
    s += `<g class="fade" ${d(2.2)}>${arrowHead(880, 700, Math.atan2(260, 340), 22, C.inkSoft, 7)}</g>`;
    const hand = (x, y, dir, col, dk, open) => `<g transform="translate(${x} ${y}) scale(${dir * 1.3} 1.3)">
      <path d="M-260 -40 H-50 Q-36 -40 -36 -26 V26 Q-36 40 -50 40 H-260Z" fill="${col}"/><rect x="-62" y="-46" width="28" height="92" rx="12" fill="#FFFFFF"/>
      <path d="M-32 -30 H22 Q52 -30 52 0 Q52 30 22 30 H-32Z" fill="${C.skin}"/>
      ${open ? `<path d="M40 -26 Q76 -40 82 -20 Q84 -8 50 -6" fill="${C.skin}"/><path d="M40 26 Q76 40 82 20 Q84 8 50 6" fill="${C.skin}"/>` : `${[0, 1, 2].map(i => `<path d="M${2 + i * 16} -2 Q${2 + i * 16} -20 ${10 + i * 16} -20 Q${18 + i * 16} -20 ${18 + i * 16} -2" fill="none" stroke="${C.skinDk}" stroke-width="4.5" stroke-linecap="round"/>`).join('')}`}
    </g>`;
    s += `<g class="rise" ${d(0.6)}>${hand(130, 740, 1, C.red, C.redDk, false)}</g>`;
    s += `<g class="rise" ${d(0.8)}>${hand(950, 740, -1, C.blue, C.blueDk, true)}</g>`;
    // gavel travelling along the arc
    s += `<style>.gavelMove{offset-path:path('${arc}');offset-rotate:0deg;animation:gmove 1.8s cubic-bezier(.5,0,.3,1) both;animation-delay:1.4s}@keyframes gmove{from{offset-distance:0%}to{offset-distance:100%}}</style>`;
    s += `<g class="gavelMove"><g transform="translate(-6 -64) rotate(-30)">
      <rect x="-8" y="-6" width="16" height="120" rx="8" fill="#8A5434"/>
      <rect x="-50" y="-44" width="100" height="48" rx="14" fill="#A46E4A"/><rect x="-56" y="-44" width="14" height="48" rx="5" fill="${C.gold}"/><rect x="42" y="-44" width="14" height="48" rx="5" fill="${C.gold}"/>
    </g></g>`;
    return s;
  })(),
});

// ---- 6: who keeps working — and the empty wallet ----
scenes.push({
  name: 'clip06-working-unpaid', still: 3.8,
  svg: (() => {
    let s = background(12);
    const cw = 290, ch = 300, gap = 25, y0 = 240, xs = [540 - cw * 1.5 - gap, 540 - cw / 2, 540 + cw / 2 + gap];
    const ill = [
      `<circle cx="0" cy="40" r="0"/>` + plane(0, 6, 0.95) + `<g fill="#FFFFFF"><ellipse cx="-80" cy="96" rx="40" ry="14" opacity=".9"/><ellipse cx="74" cy="-84" rx="34" ry="12" opacity=".9"/></g>`,
      soldier(0, 12, 0.95),
      checkpoint(-34, 6, 0.8),
    ];
    const tint = [C.blueLt, C.greenLt, C.goldLt];
    xs.forEach((x, i) => {
      s += `<g class="rise" ${d(0.1 + i * 0.15)}>${card(x, y0, cw, ch, 40)}<circle cx="${x + cw / 2}" cy="${y0 + ch / 2}" r="118" fill="${tint[i]}" opacity=".65"/>
        <clipPath id="cc${i}"><rect x="${x}" y="${y0}" width="${cw}" height="${ch}" rx="40"/></clipPath>
        <g clip-path="url(#cc${i})"><g transform="translate(${x + cw / 2} ${y0 + ch / 2})">${ill[i]}</g></g>
        </g>`;
      s += `<g class="pop" ${d(0.8 + i * 0.12)}>${checkBadge(x + cw - 26, y0 + 26, 36)}</g>`;
    });
    // connectors to the wallet
    const wy = 830;
    xs.forEach((x, i) => {
      const sx = x + cw / 2, sy = y0 + ch + 16;
      s += `<path class="draw" ${d(1.2 + i * 0.1)} pathLength="1" d="M${sx} ${sy} C${sx} ${sy + 90} 540 ${wy - 230} 540 ${wy - 170}" fill="none" stroke="${C.faint}" stroke-width="8" stroke-linecap="round"/>`;
    });
    s += `<g class="rise" ${d(1.4)}>${card(270, wy - 170, 540, 380, 48)}
      <circle cx="540" cy="${wy + 20}" r="150" fill="${C.redLt}" opacity=".55"/>
      ${wallet(530, wy + 40, 1.05)}</g>`;
    s += `<g class="fade" ${d(2.2)}><g class="float" style="animation-duration:1.6s">${moth(470, wy - 100, 1.9)}</g></g>`;
    s += `<g class="pop" ${d(2.0)}>${clockBadge(770, wy - 150, 62, 'spin')}</g><style>.spin{animation:spin 3s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}</style>`;
    return s;
  })(),
});

// ---- 7: Social Security, Medicare, Pell — separate funding pipe, all checked ----
scenes.push({
  name: 'clip07-still-funded', still: 3.8,
  svg: (() => {
    let s = background(14);
    // vault / source at top
    const vx = 540, vy = 330;
    s += `<g class="rise">${card(vx - 120, vy - 100, 240, 200, 40, C.gold)}
      <rect x="${vx - 96}" y="${vy - 76}" width="192" height="152" rx="26" fill="${C.goldDk}" opacity=".35"/>
      <circle cx="${vx}" cy="${vy}" r="52" fill="#FFF3D6"/>${T(vx, vy + 2, '$', 64, C.goldDk, 800)}
      ${[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3; return `<circle cx="${f(vx + Math.cos(a) * 72)}" cy="${f(vy + Math.sin(a) * 72)}" r="6" fill="#FFF3D6"/>`; }).join('')}</g>`;
    // pipes
    const cw = 290, ch = 330, gap = 25, cy0 = 640, xs = [540 - cw * 1.5 - gap, 540 - cw / 2, 540 + cw / 2 + gap];
    const pipes = xs.map(x => `M540 ${vy + 100} V${cy0 - 110} Q540 ${cy0 - 80} ${x + cw / 2 > 540 ? 570 : x + cw / 2 < 540 ? 510 : 540} ${cy0 - 80} H${x + cw / 2 === 540 ? 540 : x + cw / 2 + (x + cw / 2 > 540 ? -30 : 30)} Q${x + cw / 2} ${cy0 - 80} ${x + cw / 2} ${cy0 - 50} V${cy0}`);
    const pipeMid = xs.map(x => x + cw / 2 === 540 ? `M540 ${vy + 100} V${cy0}` : null);
    xs.forEach((x, i) => {
      const p = pipeMid[i] || pipes[i];
      s += `<g class="fade" ${d(0.4)}><path d="${p}" fill="none" stroke="${C.goldDk}" stroke-width="34" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="${C.gold}" stroke-width="24" stroke-linejoin="round"/>
        <path class="flow" d="${p}" fill="none" stroke="#FFF3D6" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 28" stroke-linejoin="round"/></g>`;
    });
    // the three cards
    const ill = [
      // check
      `<g transform="rotate(-6)"><rect x="-110" y="-62" width="220" height="124" rx="16" fill="#E7F6EE" stroke="${C.green}" stroke-width="5"/>
        <rect x="-92" y="-42" width="80" height="12" rx="6" fill="${C.green}" opacity=".5"/><rect x="-92" y="-14" width="130" height="10" rx="5" fill="${C.faint}"/>
        <rect x="40" y="-44" width="54" height="30" rx="8" fill="#FFFFFF" stroke="${C.green}" stroke-width="3"/>${T(67, -29, '$', 22, C.greenDk, 800)}
        <path d="M-90 30 q14 -20 26 0 t26 0 t26 -6" stroke="${C.ink}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M14 36 H92" stroke="${C.faint}" stroke-width="4" stroke-linecap="round"/></g>`,
      // medical
      `<circle r="96" fill="${C.blueLt}"/><path d="M-26 -78 H26 V-26 H78 V26 H26 V78 H-26 V26 H-78 V-26 H-26Z" fill="${C.blue}" stroke="${C.blue}" stroke-width="14" stroke-linejoin="round"/>
        <path d="M-58 4 H-22 L-10 -22 L6 28 L18 4 H58" stroke="#FFFFFF" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
      // grad cap
      `<path d="M-50 10 V58 Q0 86 50 58 V10" fill="${C.navyLt}"/><path d="M0 -62 L118 -12 L0 38 L-118 -12Z" fill="${C.navy}" stroke="${C.navy}" stroke-width="10" stroke-linejoin="round"/>
        <path d="M0 -12 L76 18 V64" stroke="${C.gold}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M68 62 h16 l4 30 h-24Z" fill="${C.gold}"/><circle cx="0" cy="-12" r="9" fill="${C.gold}"/>`,
    ];
    xs.forEach((x, i) => {
      s += `<g class="rise" ${d(0.2 + i * 0.15)}>${card(x, cy0, cw, ch, 40)}<g transform="translate(${x + cw / 2} ${cy0 + ch / 2 + 6})">${ill[i]}</g></g>`;
      s += `<g class="pop" ${d(1.1 + i * 0.25)}>${checkBadge(x + cw / 2, cy0 + ch, 46)}</g>`;
    });
    return s;
  })(),
});

// ---- 8: 43 days crossed off ----
scenes.push({
  name: 'clip08-43-days', still: 4.0,
  svg: (() => {
    let s = background(16);
    const x = 110, y = 250, w = 860, pad = 52, cell = (w - 2 * pad) / 7, headH = 110, rowH = cell * 0.84;
    const h = headH + 34 + 7 * rowH + 36;
    s += `<g class="rise">${card(x, y, w, h, 40)}<path d="M${x} ${y + headH} V${y + 40} Q${x} ${y} ${x + 40} ${y} H${x + w - 40} Q${x + w} ${y} ${x + w} ${y + 40} V${y + headH}Z" fill="${C.navy}"/>${rings(x, w, y + 20, 7, C.navyDk)}</g>`;
    const gy = y + headH + 34;
    for (let i = 0; i < 49; i++) {
      const r = Math.floor(i / 7), c = i % 7, cx = x + pad + cell * (c + 0.5), cy = gy + rowH * (r + 0.5);
      s += `<rect class="fade" ${d(0.3)} x="${f(cx - cell * 0.4)}" y="${f(cy - rowH * 0.42)}" width="${f(cell * 0.8)}" height="${f(rowH * 0.84)}" rx="14" fill="${i < 43 ? C.redLt : C.faint2}" opacity="${i < 43 ? 0.55 : 1}"/>`;
      if (i < 43) {
        const z = cell * 0.2, dl = 0.5 + i * 0.045;
        s += `<path class="draw" ${d(dl)} pathLength="1" d="M${f(cx - z)} ${f(cy - z)} L${f(cx + z)} ${f(cy + z)}" stroke="${C.red}" stroke-width="10" stroke-linecap="round" style="animation-delay:${dl}s;animation-duration:.25s"/>`;
        s += `<path class="draw" pathLength="1" d="M${f(cx + z)} ${f(cy - z)} L${f(cx - z)} ${f(cy + z)}" stroke="${C.red}" stroke-width="10" stroke-linecap="round" style="animation-delay:${dl + 0.1}s;animation-duration:.25s"/>`;
      }
    }
    // 43 badge
    const bx = x + w - 110, by = y + h + 20;
    s += `<g class="pop" ${d(2.7)}><g class="wobble" style="animation-duration:3s"><g filter="url(#shadow)"><circle cx="${bx}" cy="${by}" r="128" fill="${C.gold}"/></g>
      <circle cx="${bx}" cy="${by}" r="108" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="3 12" stroke-linecap="round" opacity=".8"/>
      ${T(bx, by + 4, '43', 118, C.navyDk, 800)}</g></g>`;
    return s;
  })(),
});

// ---- 9: balanced scale, one claim on each side ----
scenes.push({
  name: 'clip09-balanced-scale', still: 3.6,
  svg: (() => {
    let s = background(18);
    const cx = 540, top = 380, beamW = 640;
    s += `<style>.beam{animation:teeter 2.4s cubic-bezier(.4,0,.2,1) both;transform-origin:${cx}px ${top}px}@keyframes teeter{0%{transform:rotate(-9deg)}35%{transform:rotate(6deg)}65%{transform:rotate(-2.5deg)}100%{transform:rotate(0)}}
      .panL{animation:panL 2.4s cubic-bezier(.4,0,.2,1) both}@keyframes panL{0%{transform:translateY(56px)}35%{transform:translateY(-38px)}65%{transform:translateY(16px)}100%{transform:none}}
      .panR{animation:panR 2.4s cubic-bezier(.4,0,.2,1) both}@keyframes panR{0%{transform:translateY(-56px)}35%{transform:translateY(38px)}65%{transform:translateY(-16px)}100%{transform:none}}</style>`;
    // stand
    s += `<g class="rise"><path d="M${cx - 150} 1150 Q${cx} 1100 ${cx + 150} 1150Z" fill="${C.navy}"/><rect x="${cx - 160}" y="1140" width="320" height="30" rx="15" fill="${C.navyDk}"/>
      <rect x="${cx - 16}" y="${top}" width="32" height="740" rx="16" fill="${C.navy}"/><rect x="${cx - 6}" y="${top}" width="8" height="740" rx="4" fill="#FFFFFF" opacity=".15"/></g>`;
    s += `<g class="beam"><rect x="${cx - beamW / 2}" y="${top - 14}" width="${beamW}" height="28" rx="14" fill="${C.navy}"/>
      <circle cx="${cx - beamW / 2}" cy="${top}" r="20" fill="${C.gold}"/><circle cx="${cx + beamW / 2}" cy="${top}" r="20" fill="${C.gold}"/></g>`;
    s += `<g class="pop" ${d(0)}><circle cx="${cx}" cy="${top}" r="44" fill="${C.gold}" filter="url(#shadowSm)"/><circle cx="${cx}" cy="${top}" r="18" fill="${C.goldDk}"/></g>`;
    const pan = (px, col, colLt, iconSvg, cls, tailLeft) => {
      const py = top + 330;
      return `<g class="${cls}">
        <path d="M${px} ${top} L${px - 150} ${py} M${px} ${top} L${px + 150} ${py}" stroke="${C.inkSoft}" stroke-width="5"/>
        <path d="M${px - 170} ${py} H${px + 170} Q${px + 150} ${py + 70} ${px} ${py + 70} Q${px - 150} ${py + 70} ${px - 170} ${py}Z" fill="${col}" filter="url(#shadowSm)"/>
        <rect x="${px - 176}" y="${py - 10}" width="352" height="20" rx="10" fill="${col}"/>
        <g transform="translate(${px} ${py - 128})">${bubble(0, 0, 270, 220, '#FFFFFF', tailLeft)}<circle cx="0" cy="0" r="88" fill="${colLt}"/><g transform="scale(1.25)">${iconSvg}</g></g>
      </g>`;
    };
    // left: a hand saying "stop" to a fighter jet (rein in the war)
    const leftIcon = `<g transform="translate(30 6) scale(.62)" fill="#6E7695"><path d="M-80 0 Q-60 -12 40 -9 L84 -5 V5 L40 9 Q-60 12 -80 0Z"/><path d="M0 -7 L34 -60 H50 L34 -7Z"/><path d="M0 7 L34 60 H50 L34 7Z"/><path d="M62 -6 L80 -30 H90 L82 -5Z"/><path d="M62 6 L80 30 H90 L82 5Z"/><ellipse cx="-38" cy="-2" rx="14" ry="5" fill="#C7CCDD"/></g>
      <g transform="translate(-30 -6) scale(.72)"><path d="M-22 40 V-6 Q-22 -16 -14 -16 Q-6 -16 -6 -6 V-30 Q-6 -40 2 -40 Q10 -40 10 -30 V-34 Q10 -44 18 -44 Q26 -44 26 -34 V-28 Q26 -38 34 -38 Q42 -38 42 -28 V-20 Q42 -30 50 -30 Q58 -30 58 -20 V24 Q58 56 26 56 H4 Q-12 56 -22 40Z" fill="${C.skin}" stroke="${C.skinDk}" stroke-width="3"/></g>`;
    // right: building with a power-off symbol (threatening a shutdown)
    const rightIcon = `<g transform="translate(0 6)"><path d="M-52 40 H52 V44 H-52Z M-46 -6 H46 V40 H-46Z" fill="#8B93AE"/>${[-34, -12, 10, 32].map(x => `<rect x="${x - 4}" y="0" width="8" height="38" fill="#C7CCDD"/>`).join('')}<path d="M-56 -8 L0 -40 L56 -8Z" fill="#8B93AE"/></g>
      <g transform="translate(36 34)"><circle r="30" fill="${C.red}"/><path d="M-11 -10 A15 15 0 1 0 11 -10" stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M0 -20 V-2" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/></g>`;
    s += `<g class="panL">${pan(cx - beamW / 2, C.blue, C.blueLt, leftIcon, 'beamL', true)}</g>`;
    s += `<g class="panR">${pan(cx + beamW / 2, C.red, C.redLt, rightIcon, 'beamR', false)}</g>`;
    return s;
  })(),
});

// ---- 10: fork in the road ----
scenes.push({
  name: 'clip10-fork-in-the-road', still: 3.6,
  svg: (() => {
    let s = background(20, false);
    // sky panel full width
    s += `<rect width="${W}" height="${H}" fill="url(#daySky)"/>`;
    s += `<g filter="url(#blur)" opacity=".5"><circle cx="540" cy="420" r="260" fill="#FFE7B8"/></g>`;
    s += `<circle class="fade" cx="540" cy="470" r="110" fill="#FFE29A"/>`;
    // hills
    s += `<path d="M0 640 Q260 540 540 600 T1080 590 V1920 H0Z" fill="#B9DDB0"/>`;
    s += `<path d="M0 720 Q300 640 600 700 T1080 690 V1920 H0Z" fill="#9FD199"/>`;
    s += `<path d="M0 860 Q260 800 540 840 T1080 820 V1920 H0Z" fill="#86C383"/>`;
    // roads: trunk from bottom, split at the fork
    const fy = 1020;
    const roadL = `M440 ${fy} C400 880 300 780 140 700 L220 688 C350 770 470 860 540 ${fy - 50}Z`;
    const roadR = `M640 ${fy} C680 880 780 780 940 700 L860 688 C730 770 610 860 540 ${fy - 50}Z`;
    const trunk = `M180 1920 C320 1500 410 1200 440 ${fy} H640 C670 1200 760 1500 900 1920Z`;
    s += `<g class="fade"><path d="${roadL}" fill="url(#roadG)"/><path d="${roadR}" fill="url(#roadG)"/><path d="${trunk}" fill="url(#roadG)"/>
      <path d="M540 1920 C540 1600 540 1250 540 ${fy + 10}" stroke="#FFFFFF" stroke-width="12" stroke-dasharray="40 46" fill="none" opacity=".9"/>
      <path d="M490 ${fy - 40} C440 890 340 790 182 696" stroke="#FFFFFF" stroke-width="7" stroke-dasharray="22 26" fill="none" opacity=".85"/>
      <path d="M590 ${fy - 40} C640 890 740 790 898 696" stroke="#FFFFFF" stroke-width="7" stroke-dasharray="22 26" fill="none" opacity=".85"/></g>`;
    // destinations
    // left: storm cloud with lightning (fight it out)
    s += `<g class="pop" ${d(0.8)}><g class="float"><g transform="translate(190 540) scale(1.3)">
      <path d="M-90 30 Q-120 30 -120 0 Q-120 -34 -84 -34 Q-74 -76 -30 -76 Q10 -76 22 -44 Q34 -56 54 -56 Q92 -56 96 -16 Q126 -10 124 16 Q122 30 96 30Z" fill="#7A84A0"/>
      <path d="M-4 30 L-30 92 H0 L-18 150 L40 70 H8 L26 30Z" fill="${C.gold}"/></g></g></g>`;
    // right: calendar page January (snowflake + 1) with a bandage — quick fix
    s += `<g class="pop" ${d(1.0)}><g class="float" style="animation-delay:-1.6s"><g transform="translate(890 520) scale(1.3)">
      ${card(-80, -90, 160, 170, 24)}<path d="M-80 -50 V-70 Q-80 -90 -60 -90 H60 Q80 -90 80 -70 V-50Z" fill="${C.blue}"/>
      <g stroke="${C.blue}" stroke-width="6" stroke-linecap="round">${[0, 60, 120].map(a => `<path d="M0 -26 V26" transform="translate(0 6) rotate(${a})"/>`).join('')}</g>
      ${T(0, 58, '1', 32, C.ink, 800)}</g></g></g>`;
    // signpost at the fork
    const sx = 540, sy = 1000;
    s += `<g class="rise" ${d(0.4)}><rect x="${sx - 12}" y="${sy - 300}" width="24" height="330" rx="10" fill="#8A5434"/><ellipse cx="${sx}" cy="${sy + 30}" rx="40" ry="10" fill="#1E2740" opacity=".15"/>
      <g transform="translate(${sx} ${sy - 240}) rotate(-6)" filter="url(#shadowSm)"><path d="M10 -46 H-150 L-196 0 L-150 46 H10Z" fill="${C.red}"/>
        <g transform="translate(-84 -2) scale(1.05)"><path d="M-22 -30 Q-22 -42 -6 -42 H18 Q38 -42 38 -18 V10 Q38 28 20 28 H-14 Q-26 28 -26 16 V-4" fill="#FFFFFF"/><path d="M-26 -2 Q-44 -2 -44 -16 Q-44 -28 -30 -28 H-14 Q-6 -28 -6 -18 Q-6 -6 -22 -6" fill="#FFFFFF" stroke="${C.red}" stroke-width="4"/><rect x="-22" y="28" width="56" height="16" rx="5" fill="#FFFFFF"/><path d="M-22 34 H34" stroke="${C.red}" stroke-width="3"/></g></g>
      <g transform="translate(${sx} ${sy - 140}) rotate(5)" filter="url(#shadowSm)"><path d="M-10 -46 H150 L196 0 L150 46 H-10Z" fill="${C.blue}"/>
        <g transform="translate(86 0) rotate(-35)"><rect x="-46" y="-17" width="92" height="34" rx="17" fill="#FFFFFF"/><rect x="-16" y="-17" width="32" height="34" fill="#F3D7BF"/>${[[-6, -6], [6, -6], [-6, 6], [6, 6]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2.6" fill="#D0AD8E"/>`).join('')}</g></g></g>`;
    // little clouds
    s += `<g class="fade" opacity=".9"><g class="float" style="animation-duration:5s"><ellipse cx="320" cy="300" rx="80" ry="26" fill="#FFFFFF"/><ellipse cx="360" cy="284" rx="44" ry="30" fill="#FFFFFF"/>
      <ellipse cx="820" cy="250" rx="70" ry="22" fill="#FFFFFF"/><ellipse cx="790" cy="236" rx="38" ry="26" fill="#FFFFFF"/></g></g>`;
    return s;
  })(),
});

function html(scene) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs}${scene.svg}</svg></body></html>`;
}
module.exports = { scenes, html, W, H };
