/* AI-hacking explainer — full-screen 1080x1920 canvas animation, driven by window.CUES.
   draw(t) renders one frame for time t (seconds). */
(function () {
const W = 1080, H = 1920;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const CUES = window.CUES, DOTS = window.DOTS;
const COL = { red: '#FF3355', red2: '#FF6B3D', cyan: '#36D7FF', blue: '#4C7DFF', green: '#2EF2A0', amber: '#FFC23D', white: '#F4F7FF', muted: '#8E9AC0', dim: '#26345F', ink: '#0A1128', purple: '#9B6BFF' };
const SERIF = '"Instrument Serif", serif', SANS = 'Inter, sans-serif', MONO = '"JetBrains Mono", monospace';

// ---------------- math ----------------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const P = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, x) => a + (b - a) * x;
const eo = x => 1 - Math.pow(1 - x, 3);
const eo5 = x => 1 - Math.pow(1 - x, 5);
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eb = x => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function mix(h1, h2, x) { const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16); const c = s => Math.round(lerp((a >> s) & 255, (b >> s) & 255, x)); return `rgb(${c(16)},${c(8)},${c(0)})`; }

// ---------------- timeline ----------------
const SEG = CUES.segs; // [{s,e}] x8
const DUR = CUES.dur;
const sg = i => ({ s: SEG[i].s, e: SEG[i].e, d: SEG[i].e - SEG[i].s });
const at = (i, f) => { // beat time inside segment i, warped through word anchors when available
  const an = CUES.anchors && CUES.anchors[i];
  if (!an) return SEG[i].s + f * (SEG[i].e - SEG[i].s);
  const pts = (an[0][0] === 0 ? [] : [[0, SEG[i].s]]).concat(an); if (pts[pts.length - 1][0] < 1) pts.push([1, SEG[i].e]);
  if (f <= pts[0][0]) return pts[0][1] + (f - pts[0][0]) * 2;
  for (let k = 1; k < pts.length; k++) if (f <= pts[k][0]) { const [f0, t0] = pts[k - 1], [f1, t1] = pts[k]; return t0 + (t1 - t0) * (f - f0) / (f1 - f0); }
  return pts[pts.length - 1][1] + (f - 1) * 2;
};
const sceneStart = i => i === 0 ? 0 : (CUES.splits ? CUES.splits[i - 1] : (SEG[i - 1].e + SEG[i].s) / 2);
const sceneEnd = i => i === 7 ? DUR + 1 : sceneStart(i + 1);

// ---------------- drawing helpers ----------------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function glow(color, blur) { ctx.shadowColor = color; ctx.shadowBlur = blur; }
function noGlow() { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }
function txt(s, x, y, { font = SANS, size = 40, weight = 700, color = COL.white, align = 'center', base = 'middle', alpha = 1, spacing = 0, italic = false } = {}) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
  if (spacing) ctx.letterSpacing = spacing + 'px';
  ctx.fillText(s, x, y); ctx.restore();
}
function neonStroke(color, w, blur = 18) { ctx.strokeStyle = color; ctx.lineWidth = w; glow(color, blur); ctx.stroke(); ctx.lineWidth = Math.max(1.2, w * 0.38); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.shadowBlur = 0; ctx.stroke(); }
function radial(x, y, r, color, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function shake(t, t0, dur, amp) { const k = P(t, t0, t0 + dur); if (k <= 0 || k >= 1) return [0, 0]; const a = amp * (1 - k); return [Math.sin(t * 91) * a, Math.cos(t * 77) * a]; }
function check(x, y, s, color, w = 10) { ctx.beginPath(); ctx.moveTo(x - s * .45, y); ctx.lineTo(x - s * .12, y + s * .32); ctx.lineTo(x + s * .48, y - s * .32); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); }
function cross(x, y, s, color, w = 10) { ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); }
function corners(x, y, w, h, len, color, lw = 4, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; glow(color, 12); ctx.beginPath();
  [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([a1, b1, sx, sy]) => { ctx.moveTo(a1 + sx * len, b1); ctx.lineTo(a1, b1); ctx.lineTo(a1, b1 + sy * len); });
  ctx.stroke(); ctx.restore();
}

// ---------------- icons ----------------
function padlock(x, y, s, open, color, a = 1) { // open: 0..1
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); const lift = open * 22;
  ctx.moveTo(-22, -10); ctx.lineTo(-22, -34 - lift); ctx.arc(0, -34 - lift, 22, Math.PI, 0); ctx.lineTo(22, -34 - lift + (open > 0 ? 18 : 24));
  ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = 9; glow(color, 16); ctx.stroke();
  rr(-36, -12, 72, 58, 12); ctx.fillStyle = rgba(color, .18); ctx.fill(); ctx.lineWidth = 6; ctx.stroke(); noGlow();
  ctx.beginPath(); ctx.arc(0, 12, 7, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); ctx.fillRect(-3, 12, 6, 16);
  ctx.restore();
}
function govBuilding(x, y, s, color, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-150, -70); ctx.lineTo(0, -140); ctx.lineTo(150, -70); ctx.closePath();
  ctx.fillStyle = rgba(color, .12); ctx.fill(); neonStroke(color, 6, 16);
  ctx.beginPath(); ctx.arc(0, -96, 12, 0, Math.PI * 2); ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); for (let i = 0; i < 6; i++) { const cx = -110 + i * 44; ctx.moveTo(cx, -52); ctx.lineTo(cx, 60); } neonStroke(color, 7, 14);
  ctx.beginPath(); ctx.moveTo(-160, -60); ctx.lineTo(160, -60); ctx.moveTo(-170, 76); ctx.lineTo(170, 76); ctx.moveTo(-182, 96); ctx.lineTo(182, 96); neonStroke(color, 7, 14);
  ctx.restore();
}
function chip(x, y, s, color, t, a = 1, label = 'AI') {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  radial(0, 0, 170, color, .35);
  ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round'; glow(color, 14);
  ctx.beginPath(); for (let i = -2; i <= 2; i++) { const o = i * 24; ctx.moveTo(o, -62); ctx.lineTo(o, -90); ctx.moveTo(o, 62); ctx.lineTo(o, 90); ctx.moveTo(-62, o); ctx.lineTo(-90, o); ctx.moveTo(62, o); ctx.lineTo(90, o); } ctx.stroke();
  rr(-64, -64, 128, 128, 22); ctx.fillStyle = '#0B1030'; ctx.fill(); ctx.lineWidth = 7; ctx.stroke(); noGlow();
  rr(-46, -46, 92, 92, 14); const g = ctx.createLinearGradient(-46, -46, 46, 46); g.addColorStop(0, rgba(color, .55)); g.addColorStop(1, rgba(color, .12)); ctx.fillStyle = g; ctx.fill();
  txt(label, 0, 3, { font: MONO, size: 50, weight: 700, color: '#FFFFFF' });
  // travelling pulses on pins
  for (let k = 0; k < 4; k++) { const ph = (t * 1.6 + k * .25) % 1; const ang = k * Math.PI / 2; const d = 64 + ph * 30; ctx.beginPath(); ctx.arc(Math.cos(ang) * d + (k % 2 ? 0 : 24 * Math.sin(k)), Math.sin(ang) * d, 4.5, 0, 7); ctx.fillStyle = '#fff'; ctx.globalAlpha *= (1 - ph); ctx.fill(); ctx.globalAlpha /= Math.max(.001, (1 - ph)); }
  ctx.restore();
}
function satellite(x, y, s, rot, color, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  // panels
  for (const sx of [-1, 1]) {
    ctx.save(); ctx.translate(sx * 100, 0); rr(-56, -30, 112, 60, 6); ctx.fillStyle = rgba(color, .18); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 4; glow(color, 12); ctx.stroke(); noGlow();
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo(i * 22, -30); ctx.lineTo(i * 22, 30); } ctx.moveTo(-56, 0); ctx.lineTo(56, 0); ctx.strokeStyle = rgba(color, .55); ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(44, 0); ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.stroke();
  rr(-34, -40, 68, 80, 14); ctx.fillStyle = '#0D1433'; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 5; glow(color, 16); ctx.stroke(); noGlow();
  // camera lens pointing +y (down in local)
  rr(-18, 36, 36, 22, 6); ctx.fillStyle = color; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 62, 12, 0, 7); ctx.fillStyle = '#fff'; glow(color, 20); ctx.fill(); noGlow();
  ctx.restore();
}
function scanCone(x, y, ang, len, spread, color, a) { // apex at x,y pointing ang
  ctx.save(); ctx.globalAlpha *= a; const g = ctx.createRadialGradient(x, y, 0, x, y, len); g.addColorStop(0, rgba(color, .55)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, len, ang - spread, ang + spread); ctx.closePath(); ctx.globalCompositeOperation = 'lighter'; ctx.fill(); ctx.restore();
}
function eye(x, y, s, color, open = 1, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(0, -36 * open, 40, 0); ctx.quadraticCurveTo(0, 36 * open, -40, 0); ctx.closePath();
  ctx.fillStyle = rgba(color, .15); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 5; glow(color, 12); ctx.stroke(); noGlow();
  if (open > .3) { ctx.beginPath(); ctx.arc(0, 0, 13 * open, 0, 7); ctx.fillStyle = color; ctx.fill(); ctx.beginPath(); ctx.arc(-4, -4, 4, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); }
  ctx.restore();
}
function shieldPath(r) { ctx.beginPath(); ctx.moveTo(0, -r); ctx.bezierCurveTo(r * .55, -r * .78, r * .82, -r * .8, r * .86, -r * .74); ctx.bezierCurveTo(r * .9, -r * .1, r * .7, r * .62, 0, r); ctx.bezierCurveTo(-r * .7, r * .62, -r * .9, -r * .1, -r * .86, -r * .74); ctx.bezierCurveTo(-r * .82, -r * .8, -r * .55, -r * .78, 0, -r); ctx.closePath(); }
function monitor(x, y, s, color, a = 1, content = null) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  rr(-90, -66, 180, 120, 12); ctx.fillStyle = rgba(color, .12); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 6; glow(color, 14); ctx.stroke(); noGlow();
  ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(0, 78); ctx.moveTo(-36, 80); ctx.lineTo(36, 80); ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
  if (content) content(); else { ctx.fillStyle = rgba(color, .6); for (let i = 0; i < 4; i++) ctx.fillRect(-66, -44 + i * 22, 60 + ((i * 37) % 70), 8); }
  ctx.restore();
}
function laptop(x, y, s, color, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  rr(-40, -50, 80, 52, 5); ctx.fillStyle = rgba(color, .3); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-52, 6); ctx.lineTo(52, 6); ctx.lineTo(46, 14); ctx.lineTo(-46, 14); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}
function hoodie(x, y, s, color, a = 1, fill = '#060914') { // hooded figure, origin at bottom-center
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-120, 0); ctx.bezierCurveTo(-118, -90, -90, -130, -56, -150); ctx.bezierCurveTo(-84, -200, -70, -290, 0, -300); ctx.bezierCurveTo(70, -290, 84, -200, 56, -150); ctx.bezierCurveTo(90, -130, 118, -90, 120, 0); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 5; glow(color, 22); ctx.stroke(); noGlow();
  ctx.beginPath(); ctx.ellipse(0, -205, 40, 52, 0, 0, 7); ctx.fillStyle = '#000'; ctx.fill();
  ctx.restore();
}
function magnifier(x, y, s, color, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(0, 0, 60, 0, 7); ctx.fillStyle = rgba(color, .12); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 10; glow(color, 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44, 44); ctx.lineTo(110, 110); ctx.lineWidth = 20; ctx.lineCap = 'round'; ctx.stroke(); noGlow();
  ctx.beginPath(); ctx.arc(-16, -18, 22, Math.PI * 1.1, Math.PI * 1.6); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 6; ctx.stroke();
  ctx.restore();
}

// ---------------- background & HUD ----------------
const TINTS = [COL.red, COL.purple, COL.cyan, COL.red2, COL.green, COL.red, COL.red, COL.blue];
function sceneIndex(t) { for (let i = 0; i < 8; i++) if (t < sceneEnd(i)) return i; return 7; }
function background(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#02040B'); g.addColorStop(.42, '#081028'); g.addColorStop(1, '#03050D');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const i = sceneIndex(t), k = P(t, sceneStart(i) - .2, sceneStart(i) + .9);
  const c = i === 0 ? TINTS[0] : mix(TINTS[i - 1], TINTS[i], k);
  const m = c.match(/\d+/g); const hex = m ? '#' + m.map(v => (+v).toString(16).padStart(2, '0')).join('') : c;
  radial(540, 640, 900, hex, .2); radial(540, 1250, 700, hex, .08);
  // moving grid
  ctx.save(); ctx.strokeStyle = 'rgba(110,150,255,.055)'; ctx.lineWidth = 1.5; ctx.beginPath();
  const off = (t * 14) % 60;
  for (let x = 0; x <= W; x += 60) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = -60 + off; y <= H; y += 60) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke(); ctx.restore();
  // dust particles
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let n = 0; n < 90; n++) {
    const x = hash(n) * W, sp = 12 + hash(n + 9) * 30, y = (hash(n + 3) * H - t * sp) % H, yy = y < 0 ? y + H : y, r = .8 + hash(n + 5) * 2.2;
    ctx.fillStyle = `rgba(170,200,255,${.12 + .25 * hash(n + 7) * (0.6 + 0.4 * Math.sin(t * 2 + n))})`; ctx.beginPath(); ctx.arc(x, yy, r, 0, 7); ctx.fill();
  }
  ctx.restore();
  // vignette
  const v = ctx.createRadialGradient(540, 860, 300, 540, 860, 1250); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
function hud(t) {
  const x0 = 70, w = 940, gap = 10, sw = (w - gap * 7) / 8, y = 178;
  const a = P(t, .2, .8);
  ctx.save(); ctx.globalAlpha = a;
  for (let i = 0; i < 8; i++) {
    const x = x0 + i * (sw + gap), k = P(t, sceneStart(i), sceneEnd(i) - (i === 7 ? 1 : 0));
    rr(x, y, sw, 6, 3); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
    if (k > 0) { rr(x, y, sw * k, 6, 3); ctx.fillStyle = k < 1 ? COL.red : 'rgba(255,255,255,.7)'; if (k < 1) glow(COL.red, 12); ctx.fill(); noGlow(); }
  }
  // REC dot + time
  const blink = (Math.sin(t * 6) > 0) ? 1 : .35;
  ctx.beginPath(); ctx.arc(x0 + 8, y + 34, 7, 0, 7); ctx.fillStyle = rgba(COL.red, blink); glow(COL.red, 10); ctx.fill(); noGlow();
  txt('LIVE INTEL', x0 + 24, y + 35, { font: MONO, size: 20, weight: 700, color: 'rgba(255,255,255,.6)', align: 'left', spacing: 3 });
  const ci = sceneIndex(t);
  txt(String(ci + 1).padStart(2, '0') + ' / 08', x0 + w, y + 35, { font: MONO, size: 20, weight: 700, color: 'rgba(255,255,255,.6)', align: 'right', spacing: 2 });
  ctx.restore();
}

// ---------------- captions ----------------
const KEY = { cia: COL.red, fbi: COL.red, ai: COL.cyan, china: COL.red, "china's": COL.red, spying: COL.amber, years: COL.amber, trump: COL.amber, spy: COL.amber, tool: COL.cyan, protect: COL.green, anyone: COL.red2, speed: COL.red2, skill: COL.red2, classified: COL.green, nobody: COL.red, took: COL.red, "didn't": COL.red, powerful: COL.red, banned: COL.red, defenses: COL.cyan, hacked: COL.red, "nobody's": COL.red, talking: COL.amber, speeds: COL.red2, hardly: COL.red2, allegations: COL.amber, world: COL.red, build: COL.cyan, better: COL.cyan, think: COL.amber, initially: COL.green, hack: COL.red, hackers: COL.red };
function chunks() {
  if (chunks.c) return chunks.c;
  const out = []; let cur = [];
  CUES.words.forEach((w, i) => {
    cur.push(w);
    const end = /[.,?!]$/.test(w.w) || cur.length >= 3 || (CUES.words[i + 1] && CUES.words[i + 1].s - w.e > .35);
    if (end) { out.push(cur); cur = []; }
  });
  if (cur.length) out.push(cur);
  return (chunks.c = out);
}
function captions(t) {
  const cs = chunks(); let c = null, ci = -1;
  for (let i = 0; i < cs.length; i++) { const s = cs[i][0].s, e = (cs[i + 1] ? Math.min(cs[i + 1][0].s, cs[i][cs[i].length - 1].e + .6) : cs[i][cs[i].length - 1].e + .8); if (t >= s - .05 && t < e) { c = cs[i]; ci = i; break; } }
  if (!c) return;
  const y = 1200, k = eb(P(t, c[0].s - .05, c[0].s + .2));
  ctx.save(); ctx.translate(540, y); ctx.scale(lerp(.82, 1, k), lerp(.82, 1, k)); ctx.globalAlpha = clamp(k * 1.4);
  ctx.font = `900 74px ${SANS}`; ctx.textBaseline = 'middle';
  const words = c.map(w => w.w.toUpperCase()); const sp = 22;
  const ws = words.map(w => ctx.measureText(w).width); let total = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const sc = total > 960 ? 960 / total : 1; ctx.scale(sc, sc);
  let x = -total / 2;
  c.forEach((w, i) => {
    const active = t >= w.s - .03 && t < (c[i + 1] ? c[i + 1].s : w.e + .5);
    const clean = w.w.toLowerCase().replace(/[^a-z']/g, '');
    const kc = KEY[clean];
    const color = active ? (kc || COL.amber) : (kc && t >= w.s ? kc : '#FFFFFF');
    if (active) { ctx.save(); rr(x - 12, -46, ws[i] + 24, 92, 16); ctx.fillStyle = rgba(kc || COL.amber, .2); ctx.fill(); ctx.restore(); }
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineJoin = 'round'; ctx.strokeText(words[i], x, 3);
    ctx.fillStyle = color; if (active) glow(color, 24); ctx.textAlign = 'left'; ctx.fillText(words[i], x, 3); noGlow();
    x += ws[i] + sp;
  });
  ctx.restore();
}

// ---------------- source cards ----------------
function wrapWords(words, maxW, font) {
  ctx.font = font; const lines = []; let line = [], lw = 0; const space = ctx.measureText(' ').width;
  words.forEach(w => { const ww = ctx.measureText(w.t).width; if (line.length && lw + space + ww > maxW) { lines.push(line); line = []; lw = 0; } line.push({ ...w, w: ww }); lw += (line.length > 1 ? space : 0) + ww; });
  if (line.length) lines.push(line); return { lines, space };
}
function parseQuote(q) { // [[highlight]] markup
  const out = []; let hl = false;
  q.split(/(\[\[|\]\])/).forEach(part => { if (part === '[[') hl = true; else if (part === ']]') hl = false; else part.split(/\s+/).filter(Boolean).forEach(t => out.push({ t, hl })); });
  return out;
}
function sourceCard(t, c) {
  const { s, e } = c; if (t < s - .01 || t > e + .5) return;
  const kin = eo5(P(t, s, s + .55)), kout = P(t, e, e + .45);
  const a = kin * (1 - kout); if (a <= 0) return;
  const x = 60, w = 900, pad = 40, y0 = 1310;
  let fs = c.para ? 37 : 52, qfont, lh, lines, space;
  for (;;) { qfont = c.para ? `500 ${fs}px ${SANS}` : `400 ${fs}px ${SERIF}`; lh = Math.round(fs * 1.08 + (c.para ? 10 : 0)); ({ lines, space } = wrapWords(parseQuote(c.q), w - pad * 2 - (c.para ? 0 : 20), qfont)); if (lines.length <= 4 || fs <= 36) break; fs -= 2; }
  const headH = 72, viaH = c.via ? 34 : 0, h = headH + viaH + 18 + lines.length * lh + pad;
  const y = y0 + (1 - kin) * 70;
  ctx.save(); ctx.globalAlpha = a;
  // panel
  glow('rgba(0,0,0,.6)', 40); rr(x, y, w, h, 30); ctx.fillStyle = 'rgba(12,18,42,.9)'; ctx.fill(); noGlow();
  const bg = ctx.createLinearGradient(x, y, x + w, y + h); bg.addColorStop(0, rgba(c.color, .16)); bg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.stroke();
  rr(x, y + 26, 7, h - 52, 4); ctx.fillStyle = c.color; glow(c.color, 14); ctx.fill(); noGlow();
  // header
  rr(x + pad, y + 28, 128, 34, 17); ctx.fillStyle = rgba(c.color, .22); ctx.fill();
  txt(c.tag || 'SOURCE', x + pad + 64, y + 46, { font: MONO, size: 17, weight: 700, color: c.color, spacing: 2 });
  txt(c.outlet, x + pad + 146, y + 46, { font: SANS, size: 31, weight: 800, color: '#fff', align: 'left' });
  txt(c.date, x + w - pad, y + 46, { font: MONO, size: 20, weight: 500, color: COL.muted, align: 'right' });
  if (c.via) txt(c.via, x + pad, y + headH + 12, { font: SANS, size: 22, weight: 500, color: COL.muted, align: 'left', italic: true });
  // quote
  const qy = y + headH + viaH + 18;
  const total = lines.reduce((n, l) => n + l.length, 0);
  const reveal = P(t, s + .25, s + .25 + Math.min(1.6, total * .045)) * total;
  let idx = 0;
  ctx.font = qfont; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  if (!c.para) txt('“', x + pad - 6, qy + 4, { font: SERIF, size: 110, weight: 400, color: c.color, align: 'left', base: 'top', alpha: .9 });
  lines.forEach((line, li) => {
    let lx = x + pad + (c.para ? 0 : 34); const ly = qy + li * lh;
    line.forEach(wd => {
      const wa = clamp(reveal - idx);
      if (wd.hl) { const hk = eo(P(t, s + 1.9 + idx * .012, s + 2.4 + idx * .012)); if (hk > 0) { ctx.fillStyle = rgba(c.color, .32); ctx.fillRect(lx - 4, ly + lh * .12, (wd.w + space + 2) * hk, lh * .78); } }
      ctx.globalAlpha = a * wa; ctx.font = qfont; ctx.fillStyle = wd.hl ? '#FFFFFF' : 'rgba(235,240,255,.88)'; ctx.fillText(wd.t, lx, ly + (c.para ? 6 : 2) + (1 - wa) * 10); ctx.globalAlpha = a;
      lx += wd.w + space; idx++;
    });
  });
  ctx.restore();
}

// =====================================================================
// SCENES — each gets (t, alpha). Beats are fractions of the spoken segment.
// =====================================================================
const MAP = { k: 5.2, ky: 6.24, lon0: 199.7, cy: 720 }; // lat 40 -> y 470
const mx = lon => 540 + (lon - MAP.lon0) * MAP.k, my = lat => MAP.cy - lat * MAP.ky;
const BEI = [mx(116.4), my(39.9)], DC = [mx(282.96), my(38.9)];
function arcPt(u) { const c = [540, 175]; const x = (1 - u) * (1 - u) * BEI[0] + 2 * (1 - u) * u * c[0] + u * u * DC[0]; const y = (1 - u) * (1 - u) * BEI[1] + 2 * (1 - u) * u * c[1] + u * u * DC[1]; return [x, y]; }

function scene1(t, A) {
  const S = sg(0), b = f => at(0, f);
  ctx.save(); ctx.globalAlpha = A;
  // map dots
  const reveal = P(t, 0, 1.4), comet = eio(P(t, b(.12), b(.42)));
  const cp = arcPt(comet);
  for (let i = 0; i < DOTS.map.length; i++) {
    const [lon, lat] = DOTS.map[i]; const x = mx(lon), y = my(lat);
    if (x < -5 || x > W + 5) continue;
    const appear = clamp(reveal * 1.6 - (x / W) * .6); if (appear <= 0) continue;
    const dd = Math.hypot(x - cp[0], y - cp[1]);
    const hot = comet > 0 && comet < 1 ? clamp(1 - dd / 140) : 0;
    ctx.fillStyle = hot > 0 ? mix('#4E6BC4', '#FF8FA2', hot) : (lon < 150 ? '#5A4F9A' : '#4C6FC8');
    ctx.globalAlpha = A * appear * (0.75 + hot * .25);
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }
  ctx.globalAlpha = A;
  // markers
  const pulse = (x, y, color, t0) => { for (let k = 0; k < 3; k++) { const ph = ((t - t0) * .9 + k / 3) % 1; if (t < t0) return; ctx.beginPath(); ctx.arc(x, y, 8 + ph * 46, 0, 7); ctx.strokeStyle = rgba(color, (1 - ph) * .8); ctx.lineWidth = 3; ctx.stroke(); } ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fillStyle = color; glow(color, 22); ctx.fill(); noGlow(); };
  const ma = P(t, .4, 1.1);
  ctx.globalAlpha = A * ma; pulse(BEI[0], BEI[1], COL.red, .4); pulse(DC[0], DC[1], COL.cyan, .6);
  txt('BEIJING', BEI[0] + 6, BEI[1] + 44, { font: MONO, size: 22, weight: 700, color: COL.red, spacing: 2 });
  txt('WASHINGTON', DC[0] - 40, DC[1] + 44, { font: MONO, size: 22, weight: 700, color: COL.cyan, spacing: 2 });
  ctx.globalAlpha = A;
  // the attack arc
  if (comet > 0) {
    ctx.save(); ctx.beginPath(); const N = 80; for (let i = 0; i <= N * comet; i++) { const p = arcPt(i / N); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
    ctx.lineCap = 'round'; ctx.setLineDash([]); neonStroke(COL.red, 7, 26); ctx.restore();
    // packets flowing after arrival
    if (comet >= 1) for (let k = 0; k < 6; k++) { const u = ((t * .5) + k / 6) % 1; const p = arcPt(u); ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 7); ctx.fillStyle = '#fff'; glow(COL.red, 16); ctx.fill(); noGlow(); }
    if (comet < 1) { radial(cp[0], cp[1], 90, COL.red, .9); ctx.beginPath(); ctx.arc(cp[0], cp[1], 9, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); }
  }
  // impact flash
  const imp = P(t, b(.42), b(.42) + .7); if (imp > 0 && imp < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; radial(DC[0], DC[1], 60 + imp * 260, COL.red, (1 - imp) * .8); ctx.restore(); }
  // trace down to two buildings
  const tr = eio(P(t, b(.44), b(.56)));
  const L = [300, 930], R = [780, 930], J = [540, 700];
  const route = [[DC[0], DC[1] + 10], [DC[0], 640], [J[0], 640], [J[0], 700]];
  if (tr > 0) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(route[0][0], route[0][1]);
    const segs = [[route[0], route[1]], [route[1], route[2]], [route[2], route[3]]]; const lens = segs.map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1])); const tot = lens.reduce((a, b2) => a + b2, 0); let rem = tr * tot;
    for (let i = 0; i < 3; i++) { const [p, q] = segs[i]; const f2 = clamp(rem / lens[i]); ctx.lineTo(lerp(p[0], q[0], f2), lerp(p[1], q[1], f2)); rem -= lens[i]; if (rem <= 0) break; }
    neonStroke(COL.red, 6, 20);
    const sp = eio(P(t, b(.55), b(.63)));
    if (sp > 0) { ctx.beginPath(); ctx.moveTo(J[0], 700); ctx.lineTo(lerp(J[0], L[0], sp), 700); ctx.moveTo(J[0], 700); ctx.lineTo(lerp(J[0], R[0], sp), 700); neonStroke(COL.red, 6, 20);
      const dn = eio(P(t, b(.62), b(.68))); if (dn > 0) { ctx.beginPath(); ctx.moveTo(L[0], 700); ctx.lineTo(L[0], lerp(700, 772, dn)); ctx.moveTo(R[0], 700); ctx.lineTo(R[0], lerp(700, 772, dn)); neonStroke(COL.red, 6, 20); } }
    ctx.restore();
  }
  // buildings + locks
  const ba = eo(P(t, b(.4), b(.55)));
  [[L, 'CIA', b(.66)], [R, 'FBI', b(.72)]].forEach(([p, name, tu]) => {
    const op = eb(P(t, tu, tu + .45)), hit = P(t, tu, tu + .5);
    const col = op > .5 ? COL.green : COL.cyan;
    ctx.save(); const [sx, sy] = shake(t, tu, .4, 10); ctx.translate(sx, sy);
    govBuilding(p[0], p[1], .72, hit > 0 ? mix('#36D7FF', '#2EF2A0', hit) : COL.cyan, ba);
    rr(p[0] - 70, p[1] + 98, 140, 48, 24); ctx.fillStyle = 'rgba(8,14,36,.9)'; ctx.globalAlpha = A * ba; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    txt(name, p[0], p[1] + 123, { font: SANS, size: 32, weight: 800, color: '#fff', spacing: 3 });
    // lock badge
    const lx = p[0] + 120, ly = p[1] - 90;
    ctx.globalAlpha = A * ba;
    ctx.beginPath(); ctx.arc(lx, ly, 52, 0, 7); ctx.fillStyle = 'rgba(8,14,36,.95)'; ctx.fill(); ctx.strokeStyle = op > .5 ? COL.green : COL.red; ctx.lineWidth = 4; glow(ctx.strokeStyle, 16); ctx.stroke(); noGlow();
    padlock(lx, ly + 6, .72, clamp(op), op > .5 ? COL.green : COL.red);
    if (hit > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.arc(lx, ly, 52 + hit * 70, 0, 7); ctx.strokeStyle = rgba(COL.green, 1 - hit); ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
    ctx.restore();
  });
  // AI chip at the apex
  const ai = P(t, b(.78), b(.78) + .6);
  if (ai > 0) {
    const s = eb(ai); const ap = arcPt(.5);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 10; k++) { const ang = hash(k) * 6.28 + t; const r = 110 + hash(k + 2) * 60; const ph = (t * 1.3 + hash(k + 4)) % 1; ctx.fillStyle = rgba(COL.cyan, (1 - ph) * .9); ctx.beginPath(); ctx.arc(ap[0] + Math.cos(ang) * r * ph, ap[1] + 30 + Math.sin(ang) * r * ph, 3, 0, 7); ctx.fill(); }
    ctx.restore();
    chip(ap[0], ap[1] + 40, .78 * s, COL.cyan, t, clamp(ai * 2));
  }
  // hook headline
  hook(t);
  ctx.restore();
}
function hook(t) {
  const h = CUES.hook; if (t > h.e + .5) return;
  const k = eb(P(t, h.s, h.s + .45)), out = P(t, h.e, h.e + .4);
  ctx.save(); ctx.globalAlpha = (1 - out) * clamp(k * 1.5);
  ctx.translate(540, 560); ctx.scale(lerp(1.25, 1, k) * (1 + out * .15), lerp(1.25, 1, k) * (1 + out * .15));
  rr(-470, -170, 940, 340, 36); ctx.fillStyle = 'rgba(4,7,18,.82)'; ctx.fill(); ctx.strokeStyle = rgba(COL.red, .6); ctx.lineWidth = 3; ctx.stroke();
  corners(-470, -170, 940, 340, 46, COL.red, 6);
  const gl = Math.sin(t * 40) > .7 ? 6 : 0;
  txt('DID AI JUST HELP', -gl, -82, { font: SANS, size: 72, weight: 900, color: '#fff' });
  txt('CHINA HACK', 0, 4, { font: SANS, size: 96, weight: 900, color: COL.red });
  txt('THE CIA & FBI?', gl, 98, { font: SANS, size: 82, weight: 900, color: '#fff' });
  if (gl) { ctx.globalCompositeOperation = 'lighter'; txt('CHINA HACK', 6, 4, { font: SANS, size: 96, weight: 900, color: 'rgba(54,215,255,.5)' }); }
  ctx.restore();
}

// ---- 2: spying isn't new — globe, satellites, 15 years, mirror ----
function scene2(t, A) {
  const b = f => at(1, f);
  ctx.save(); ctx.globalAlpha = A;
  // globe
  const R = 600, gx = 540, gy = 1380, rot = -160 + t * 4, tilt = 0.42;
  ctx.save(); ctx.beginPath(); ctx.arc(gx, gy, R, 0, 7); const gg = ctx.createRadialGradient(gx - 200, gy - 400, 50, gx, gy, R); gg.addColorStop(0, '#13265E'); gg.addColorStop(1, '#050A1C'); ctx.fillStyle = gg; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = rgba(COL.cyan, .5); glow(COL.cyan, 40); ctx.stroke(); noGlow(); ctx.clip();
  const cl = Math.cos(tilt), sl = Math.sin(tilt);
  for (const [lon, lat] of DOTS.globe) {
    const la = lat * Math.PI / 180, lo = (lon - rot) * Math.PI / 180;
    const x = Math.cos(la) * Math.sin(lo), y0 = Math.sin(la), z0 = Math.cos(la) * Math.cos(lo);
    const y = y0 * cl - z0 * sl, z = y0 * sl + z0 * cl; if (z <= 0) continue;
    const px = gx + x * R, py = gy - y * R; if (py > 1150) continue;
    ctx.fillStyle = `rgba(110,170,255,${.35 + z * .6})`; ctx.fillRect(px - 2.6, py - 2.6, 5.2, 5.2);
  }
  ctx.restore();
  // satellites
  const ra = eo(P(t, b(0), b(.15))), ca = eo(P(t, b(.6), b(.72)));
  const face = eio(P(t, b(.72), b(.86)));
  const rx = lerp(-100, 250, ra) + Math.sin(t * .8) * 8, ry = 420 + Math.cos(t * .9) * 8;
  const cx2 = lerp(1180, 830, ca) + Math.sin(t * .7 + 1) * 8, cy2 = 420 + Math.cos(t * .8 + 1) * 8;
  const angR = lerp(Math.PI / 2 + .35, Math.atan2(cy2 - ry, cx2 - rx), face), angC = lerp(Math.PI / 2 - .35, Math.atan2(ry - cy2, rx - cx2), face);
  // cones
  scanCone(rx, ry, angR + Math.sin(t * 2) * .08 * (1 - face), lerp(560, Math.hypot(cx2 - rx, cy2 - ry) * .62, face), .26, COL.red, ra);
  if (ca > 0) scanCone(cx2, cy2, angC + Math.sin(t * 2 + 1) * .08 * (1 - face), lerp(560, Math.hypot(cx2 - rx, cy2 - ry) * .62, face), .26, COL.cyan, ca);
  satellite(rx, ry, .62, angR - Math.PI / 2, COL.red, ra);
  if (ca > 0) satellite(cx2, cy2, .62, angC - Math.PI / 2, COL.cyan, ca);
  // mirror tunnel between them
  if (face > .6) {
    const mk = P(t, b(.84), b(1)); const mxp = (rx + cx2) / 2, myp = (ry + cy2) / 2;
    for (let k = 0; k < 7; k++) { const ph = ((t * .7) + k / 7) % 1; const s = 1 - ph; ctx.save(); ctx.globalAlpha = A * mk * ph * .9; rr(mxp - 120 * s, myp - 80 * s, 240 * s, 160 * s, 16 * s); ctx.strokeStyle = k % 2 ? COL.cyan : COL.red; ctx.lineWidth = 3; glow(ctx.strokeStyle, 10); ctx.stroke(); ctx.restore(); }
    eye(mxp, myp, .9 * eb(mk), '#fff', .9, mk);
  }
  // 15 years of eyes
  const yr = P(t, b(.28), b(.62));
  if (yr > 0) {
    const yA = clamp(yr * 4) * (1 - P(t, b(.7), b(.8)) * .65);
    ctx.save(); ctx.globalAlpha = A * yA;
    rr(80, 570, 920, 260, 30); ctx.fillStyle = 'rgba(5,8,22,.86)'; ctx.fill(); ctx.strokeStyle = rgba(COL.amber, .35); ctx.lineWidth = 2; ctx.stroke();
    txt('15+ YEARS', 540, 640, { font: SANS, size: 96, weight: 900, color: COL.amber });
    const n = 16, cw = 54, x0 = 540 - (n * cw) / 2;
    const lit = Math.floor(yr * 1.3 * n);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * cw + cw / 2, on = i < lit;
      rr(x - 24, 700, 48, 70, 9); ctx.fillStyle = on ? 'rgba(255,51,85,.16)' : 'rgba(255,255,255,.05)'; ctx.fill(); ctx.strokeStyle = on ? COL.red : 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.stroke();
      eye(x, 735, .42, on ? COL.red : '#4A5785', on ? 1 : .4);
      if (i % 3 === 0 || i === 15) txt(String(2011 + i), x, 798, { font: MONO, size: 17, weight: 700, color: on ? COL.white : COL.muted });
    }
    ctx.restore();
  }
  ctx.restore();
}

// ---- 3: the tool — built to protect, flipped to attack ----
function scene3(t, A) {
  const b = f => at(2, f);
  ctx.save(); ctx.globalAlpha = A;
  // title ARTEX glitch
  const ti = P(t, b(0), b(.12));
  if (ti > 0) {
    const scr = 'ARTEX', chars = '#$%&@!<>/\\01';
    let s = ''; for (let i = 0; i < 5; i++) s += (ti * 7 > i + 1.5 || t > b(.2)) ? scr[i] : chars[Math.floor(hash(i + Math.floor(t * 20)) * chars.length)];
    const flip = P(t, b(.66), b(.8));
    const col = flip > .5 ? COL.red : COL.cyan;
    rr(310, 250, 460, 110, 18); ctx.fillStyle = 'rgba(6,10,26,.85)'; ctx.fill(); corners(310, 250, 460, 110, 28, col, 5);
    txt(s, 540, 308, { font: MONO, size: 84, weight: 700, color: '#fff', spacing: 14 });
    txt(flip > .5 ? 'AI HACKING TOOL' : 'AI SECURITY TOOL', 540, 390, { font: MONO, size: 24, weight: 700, color: col, spacing: 4, alpha: P(t, b(.12), b(.22)) });
  }
  // computers behind
  const pa = eo(P(t, b(.22), b(.4)));
  const flip = P(t, b(.66), b(.8)), turned = flip > .5;
  const atk = P(t, b(.8), b(.95));
  [[260, 1000], [540, 1030], [820, 1000]].forEach(([x, y], i) => {
    const hit = P(t, b(.8) + i * .12, b(.8) + i * .12 + .3);
    const col = hit > 0 ? mix('#2EF2A0', '#FF3355', hit) : COL.green;
    const [sx, sy] = shake(t, b(.8) + i * .12, .35, 9);
    monitor(x + sx, y + sy, .95, col, pa, () => {
      if (hit > .5) { cross(0, -6, 22, COL.red, 9); } else { ctx.save(); ctx.translate(0, -4); ctx.scale(.55, .55); shieldPath(56); ctx.fillStyle = rgba(COL.green, .35); ctx.fill(); ctx.restore(); check(0, -6, 34, COL.green, 7); }
    });
  });
  // protective dome
  const dome = P(t, b(.38), b(.55)) * (1 - P(t, b(.78), b(.86)));
  if (dome > 0) {
    ctx.save(); ctx.globalAlpha = A * dome; ctx.beginPath(); ctx.ellipse(540, 1080, 470, 330 * eo(dome), 0, Math.PI, 0); ctx.strokeStyle = rgba(COL.green, .9); ctx.lineWidth = 5; glow(COL.green, 30); ctx.stroke(); noGlow();
    const gd = ctx.createLinearGradient(0, 760, 0, 1080); gd.addColorStop(0, rgba(COL.green, .18)); gd.addColorStop(1, rgba(COL.green, 0)); ctx.fillStyle = gd; ctx.fill();
    for (let k = 0; k < 9; k++) { const ang = Math.PI + (k + .5) / 9 * Math.PI; ctx.beginPath(); ctx.moveTo(540, 1080); ctx.lineTo(540 + Math.cos(ang) * 470, 1080 + Math.sin(ang) * 330 * eo(dome)); ctx.strokeStyle = rgba(COL.green, .1); ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  }
  // dome shards
  const sh = P(t, b(.78), b(.95));
  if (sh > 0 && sh < 1) { ctx.save(); for (let k = 0; k < 26; k++) { const ang = Math.PI + hash(k) * Math.PI; const r0 = 330 + hash(k + 1) * 140; const d = sh * (160 + hash(k + 2) * 260); const x = 540 + Math.cos(ang) * (r0 * 1.3 + d), y = 1080 + Math.sin(ang) * (r0 * .75 + d * .5) + sh * sh * 300; ctx.globalAlpha = A * (1 - sh); ctx.translate(x, y); ctx.rotate(sh * 6 * hash(k + 3)); ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(16, -10); ctx.lineTo(4, 14); ctx.closePath(); ctx.strokeStyle = COL.green; ctx.lineWidth = 3; ctx.stroke(); ctx.setTransform(1, 0, 0, 1, 0, 0); } ctx.restore(); }
  // the shield (flips)
  const sa = eb(P(t, b(.22), b(.4)));
  if (sa > 0) {
    const sx = Math.cos(flip * Math.PI); const pos = [540, 650 + Math.sin(t * 1.5) * 8];
    ctx.save(); ctx.translate(pos[0], pos[1]); ctx.scale(Math.abs(sx) * sa + .001, sa);
    const col = turned ? COL.red : COL.cyan;
    radial(0, 0, 330, col, .35);
    shieldPath(190); const sg2 = ctx.createLinearGradient(0, -190, 0, 190); sg2.addColorStop(0, rgba(col, .45)); sg2.addColorStop(1, rgba(col, .1)); ctx.fillStyle = sg2; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 9; glow(col, 30); ctx.stroke(); noGlow();
    ctx.save(); ctx.scale(.84, .84); shieldPath(190); ctx.strokeStyle = rgba('#FFFFFF', .35); ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    if (!turned) { check(0, 4, 160, '#fff', 20); }
    else { // lockpick / crowbar
      ctx.save(); ctx.rotate(-.7); ctx.beginPath(); ctx.moveTo(0, 120); ctx.lineTo(0, -80); ctx.quadraticCurveTo(0, -118, 34, -118); ctx.lineTo(48, -104); ctx.strokeStyle = '#fff'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; glow(COL.red, 20); ctx.stroke(); noGlow();
      ctx.beginPath(); ctx.moveTo(-12, 120); ctx.lineTo(12, 120); ctx.lineWidth = 28; ctx.stroke(); ctx.restore();
    }
    ctx.restore();
    // flip sparkle
    if (flip > 0 && flip < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; radial(pos[0], pos[1], 300, '#FFFFFF', (1 - Math.abs(sx)) * .5); ctx.restore(); }
    // attack beams to monitors
    if (atk > 0) [[260, 960], [540, 990], [820, 960]].forEach(([x, y], i) => { const k = eio(P(t, b(.8) + i * .12 - .2, b(.8) + i * .12)); if (k <= 0) return; ctx.save(); ctx.beginPath(); ctx.moveTo(pos[0], pos[1] + 150); ctx.lineTo(lerp(pos[0], x, k), lerp(pos[1] + 150, y, k)); neonStroke(COL.red, 5, 20); ctx.restore(); });
  }
  ctx.restore();
}

// ---- 4: speed & skill ----
function scene4(t, A) {
  const b = f => at(3, f);
  ctx.save(); ctx.globalAlpha = A;
  const gx = 540, gy = 700, R = 300;
  const [sx, sy] = shake(t, b(.16), .6, 14); ctx.translate(sx, sy);
  const ga = eo(P(t, b(0), b(.12)));
  const a0 = Math.PI * .8, a1 = Math.PI * 2.2;
  ctx.save(); ctx.globalAlpha = A * ga;
  ctx.beginPath(); ctx.arc(gx, gy, R, a0, a1); ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 40; ctx.lineCap = 'round'; ctx.stroke();
  const idle = (1 - P(t, b(.1), b(.12))) * (.06 + .03 * Math.sin(t * 7) + .015 * Math.sin(t * 23)) * ga;
  const ndl = Math.max(idle, eb(P(t, b(.12), b(.22))) * .98 + Math.sin(t * 40) * .004 * (t > b(.22)));
  const na = lerp(a0, a1, clamp(ndl, 0, 1.02));
  const grad = ctx.createConicGradient(a0 - .2, gx, gy); grad.addColorStop(0, COL.cyan); grad.addColorStop(.45, COL.amber); grad.addColorStop(.75, COL.red); grad.addColorStop(1, COL.red);
  ctx.beginPath(); ctx.arc(gx, gy, R, a0, Math.max(a0 + .001, na)); ctx.strokeStyle = grad; ctx.lineWidth = 34; glow(COL.red2, 30); ctx.stroke(); noGlow();
  for (let i = 0; i <= 20; i++) { const a = lerp(a0, a1, i / 20); const on = a <= na; ctx.beginPath(); ctx.moveTo(gx + Math.cos(a) * (R - 46), gy + Math.sin(a) * (R - 46)); ctx.lineTo(gx + Math.cos(a) * (R - (i % 5 ? 62 : 80)), gy + Math.sin(a) * (R - (i % 5 ? 62 : 80))); ctx.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.25)'; ctx.lineWidth = i % 5 ? 3 : 6; ctx.stroke(); }
  // needle
  ctx.save(); ctx.translate(gx, gy); ctx.rotate(na); ctx.beginPath(); ctx.moveTo(-30, -10); ctx.lineTo(R - 70, 0); ctx.lineTo(-30, 10); ctx.closePath(); ctx.fillStyle = '#fff'; glow(COL.red, 30); ctx.fill(); noGlow(); ctx.restore();
  ctx.beginPath(); ctx.arc(gx, gy, 30, 0, 7); ctx.fillStyle = '#0C1230'; ctx.fill(); ctx.strokeStyle = COL.red; ctx.lineWidth = 6; ctx.stroke();
  // readout
  const val = Math.round(clamp(ndl) * 9999);
  txt(String(val).padStart(4, '0'), gx, gy + 110, { font: MONO, size: 86, weight: 700, color: '#fff' });
  txt('ATTACKS / HOUR', gx, gy + 170, { font: MONO, size: 22, weight: 700, color: COL.red2, spacing: 4, alpha: .9 });
  txt('MACHINE SPEED', gx, gy - 120, { font: SANS, size: 44, weight: 900, color: COL.red2, alpha: P(t, b(.2), b(.3)) });
  ctx.restore();
  // sparks at needle tip
  if (t > b(.18)) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const tip = [gx + Math.cos(na) * (R - 10), gy + Math.sin(na) * (R - 10)]; for (let k = 0; k < 18; k++) { const ph = (t * 2.2 + hash(k)) % 1; const ang = -1.2 + hash(k + 1) * 2.4; ctx.fillStyle = rgba(k % 2 ? COL.amber : COL.red2, 1 - ph); ctx.beginPath(); ctx.arc(tip[0] + Math.cos(ang) * ph * 90, tip[1] + Math.sin(ang) * ph * 90 + ph * ph * 60, 3.5 * (1 - ph) + 1, 0, 7); ctx.fill(); } ctx.restore(); }
  // domino locks
  const la = P(t, b(.3), b(.36)) * (1 - P(t, b(.56), b(.62)));
  if (la > 0) for (let i = 0; i < 7; i++) {
    const x = 540 + (i - 3) * 130, y = 330; const op = eb(P(t, b(.36) + i * .07, b(.36) + i * .07 + .25));
    padlock(x, y, .9, clamp(op), op > .5 ? COL.green : COL.red, la);
    if (op > 0 && op < 1) { ctx.save(); ctx.globalAlpha = A * la * (1 - op); ctx.globalCompositeOperation = 'lighter'; radial(x, y - 10, 90, COL.green, .8); ctx.restore(); }
  }
  // skill meter
  const sk = P(t, b(.58), b(.64));
  if (sk > 0) {
    ctx.save(); ctx.globalAlpha = A * sk;
    const y = 300, x0 = 150, w = 780;
    txt('SKILL NEEDED', x0, y - 32, { font: MONO, size: 26, weight: 700, color: COL.muted, align: 'left', spacing: 4 });
    const lvl = lerp(1, .04, eio(P(t, b(.66), b(.86))));
    txt(Math.round(lvl * 100) + '%', x0 + w, y - 32, { font: MONO, size: 30, weight: 700, color: lvl < .2 ? COL.red : '#fff', align: 'right' });
    rr(x0, y, w, 34, 17); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
    rr(x0, y, Math.max(34, w * lvl), 34, 17); const gk = ctx.createLinearGradient(x0, 0, x0 + w, 0); gk.addColorStop(0, COL.red); gk.addColorStop(1, COL.green); ctx.fillStyle = gk; glow(COL.red, 16); ctx.fill(); noGlow();
    for (let i = 1; i < 10; i++) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x0 + w * i / 10 - 1.5, y + 4, 3, 26); }
    ctx.restore();
  }
  ctx.restore();
}

// ---- 5: classified safe vs. unknown loss ----
function scene5(t, A) {
  const b = f => at(4, f);
  ctx.save(); ctx.globalAlpha = A;
  const good = P(t, b(.05), b(.2)), focusR = eio(P(t, b(.48), b(.6)));
  // safes 3x3
  const sx0 = 95, sy0 = 330, cs = 150;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const i = r * 3 + c, a = eb(P(t, b(0) + i * .04, b(0) + i * .04 + .4)); if (a <= 0) continue;
    const x = sx0 + c * (cs + 14), y = sy0 + r * (cs + 14);
    ctx.save(); ctx.globalAlpha = A * clamp(a) * lerp(1, .45, focusR); ctx.translate(x + cs / 2, y + cs / 2); ctx.scale(a, a);
    rr(-cs / 2, -cs / 2, cs, cs, 18); const g = ctx.createLinearGradient(0, -cs / 2, 0, cs / 2); g.addColorStop(0, '#3A4670'); g.addColorStop(1, '#1A2242'); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 3; ctx.stroke();
    rr(-cs / 2 + 12, -cs / 2 + 12, cs - 24, cs - 24, 12); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 4; ctx.stroke();
    const spin = t * 1.5 + i; ctx.beginPath(); ctx.arc(0, 0, 32, 0, 7); ctx.fillStyle = '#B9C3DE'; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fillStyle = '#6C7899'; ctx.fill();
    for (let k = 0; k < 4; k++) { const an = spin * .2 + k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 22, Math.sin(an) * 22); ctx.lineTo(Math.cos(an) * 44, Math.sin(an) * 44); ctx.strokeStyle = '#B9C3DE'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke(); }
    const lk = P(t, b(.08) + i * .03, b(.12) + i * .03);
    ctx.beginPath(); ctx.arc(cs / 2 - 22, -cs / 2 + 22, 9, 0, 7); ctx.fillStyle = lk > 0 ? COL.green : COL.red; glow(ctx.fillStyle, 14); ctx.fill(); noGlow();
    ctx.restore();
  }
  // CLASSIFIED stamp
  if (good > 0) {
    const k = eb(good); ctx.save(); ctx.globalAlpha = A * clamp(good * 2) * lerp(1, .5, focusR); ctx.translate(sx0 + 237, sy0 + 246); ctx.rotate(-.14); ctx.scale(lerp(1.8, 1, k), lerp(1.8, 1, k));
    rr(-230, -62, 460, 124, 16); ctx.fillStyle = 'rgba(6,30,24,.85)'; ctx.fill(); ctx.strokeStyle = COL.green; ctx.lineWidth = 7; glow(COL.green, 24); ctx.stroke(); noGlow();
    txt('CLASSIFIED', 28, -14, { font: MONO, size: 48, weight: 700, color: COL.green, spacing: 6 });
    txt('NOT ACCESSED', 28, 32, { font: MONO, size: 24, weight: 700, color: '#fff', spacing: 6 });
    ctx.save(); ctx.translate(-176, 0); ctx.scale(.3, .3); shieldPath(130); ctx.fillStyle = rgba(COL.green, .4); ctx.fill(); ctx.strokeStyle = COL.green; ctx.lineWidth = 12; ctx.stroke(); check(0, 0, 120, '#fff', 22); ctx.restore();
    ctx.restore();
  }
  // right: open cabinet
  const ca = eo(P(t, b(.3), b(.5)));
  const cx = 805, cy = 600, open = eio(P(t, b(.6), b(.72)));
  ctx.save(); ctx.globalAlpha = A * ca * lerp(.55, 1, focusR);
  if (focusR > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; radial(cx, cy + 80, 380, COL.red, .25 * focusR); ctx.restore(); }
  rr(cx - 130, cy - 230, 260, 470, 18); ctx.fillStyle = '#222B4D'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 3; ctx.stroke();
  for (let k = 0; k < 3; k++) {
    const dy = cy - 205 + k * 150;
    if (k === 1 && open > 0) {
      rr(cx - 112, dy, 224, 130, 10); ctx.fillStyle = '#04060F'; ctx.fill();
      const ox = open * 110;
      // pulled-out tray (empty)
      ctx.save(); ctx.translate(ox, 0);
      ctx.beginPath(); ctx.moveTo(cx - 112, dy + 20); ctx.lineTo(cx + 112, dy + 20); ctx.lineTo(cx + 112, dy + 130); ctx.lineTo(cx - 112, dy + 130); ctx.closePath(); ctx.fillStyle = '#161D3C'; ctx.fill();
      ctx.strokeStyle = COL.red; ctx.lineWidth = 4; glow(COL.red, 16); ctx.stroke(); noGlow();
      rr(cx - 96, dy + 34, 192, 80, 6); ctx.fillStyle = '#070A18'; ctx.fill();
      rr(cx + 100, dy + 40, 24, 70, 8); ctx.fillStyle = '#2E3962'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    } else { rr(cx - 112, dy, 224, 130, 10); ctx.fillStyle = '#2E3962'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 3; ctx.stroke(); rr(cx - 36, dy + 54, 72, 18, 9); ctx.fillStyle = '#8D98BF'; ctx.fill(); }
  }
  ctx.restore();
  // footprints
  const fp = P(t, b(.5), b(.66));
  for (let i = 0; i < 9; i++) { const k = P(fp, i / 9, (i + 1) / 9); if (k <= 0) continue; const u = i / 8; const x = lerp(420, 700, u) + (i % 2 ? 22 : -22), y = lerp(1100, 860, u); ctx.save(); ctx.globalAlpha = A * k * (1 - P(t, b(.95), b(1)) * .5); ctx.translate(x, y); ctx.rotate(-.9); ctx.beginPath(); ctx.ellipse(0, 0, 12, 24, 0, 0, 7); ctx.fillStyle = COL.red; glow(COL.red, 12); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, 30, 9, 12, 0, 0, 7); ctx.fill(); noGlow(); ctx.restore(); }
  // magnifier sweep + question mark
  const mg = P(t, b(.7), b(.78));
  if (mg > 0) {
    const sw = Math.sin((t - b(.7)) * 2.2); magnifier(cx + 110 + sw * 70, cy + 20, .85, COL.amber, mg);
    const q = eb(P(t, b(.78), b(.88)));
    if (q > 0) { ctx.save(); ctx.translate(cx, cy - 330); ctx.scale(q * (1 + Math.sin(t * 4) * .04), q * (1 + Math.sin(t * 4) * .04)); radial(0, 0, 160, COL.red, .5); txt('?', 0, 8, { font: SANS, size: 210, weight: 900, color: '#fff' }); ctx.restore(); }
  }
  // labels
  txt('GOOD NEWS', 332, 850, { font: MONO, size: 26, weight: 700, color: COL.green, spacing: 4, alpha: A * P(t, b(.05), b(.15)) * lerp(1, .5, focusR) });
  txt('BAD NEWS', 805, 1110, { font: MONO, size: 26, weight: 700, color: COL.red, spacing: 4, alpha: A * P(t, b(.5), b(.6)) });
  ctx.restore();
}

// ---- 6: China denies ----
function scene6(t, A) {
  const b = f => at(5, f);
  ctx.save(); ctx.globalAlpha = A;
  // spotlight
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const sp = ctx.createLinearGradient(0, 220, 0, 1100); sp.addColorStop(0, 'rgba(255,240,220,.16)'); sp.addColorStop(1, 'rgba(255,240,220,0)'); ctx.fillStyle = sp; ctx.beginPath(); ctx.moveTo(470, 220); ctx.lineTo(610, 220); ctx.lineTo(820, 1100); ctx.lineTo(260, 1100); ctx.fill(); ctx.restore();
  // podium
  const pa = eo(P(t, b(0), b(.2)));
  ctx.save(); ctx.translate(0, (1 - pa) * 80); ctx.globalAlpha = A * pa;
  ctx.beginPath(); ctx.moveTo(380, 760); ctx.lineTo(700, 760); ctx.lineTo(660, 1090); ctx.lineTo(420, 1090); ctx.closePath(); const pg = ctx.createLinearGradient(0, 760, 0, 1090); pg.addColorStop(0, '#2A3561'); pg.addColorStop(1, '#141A36'); ctx.fillStyle = pg; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 3; ctx.stroke();
  rr(360, 736, 360, 34, 10); ctx.fillStyle = '#39457A'; ctx.fill();
  ctx.beginPath(); ctx.arc(540, 900, 46, 0, 7); ctx.strokeStyle = rgba(COL.red, .8); ctx.lineWidth = 5; ctx.stroke(); ctx.beginPath(); ctx.arc(540, 900, 30, 0, 7); ctx.fillStyle = rgba(COL.red, .25); ctx.fill();
  // mics
  [[-1, 1], [1, 1]].forEach(([s]) => { ctx.beginPath(); ctx.moveTo(540 + s * 24, 740); ctx.quadraticCurveTo(540 + s * 30, 680, 540 + s * 60, 640); ctx.strokeStyle = '#9AA6CC'; ctx.lineWidth = 6; ctx.stroke(); ctx.save(); ctx.translate(540 + s * 66, 630); ctx.rotate(s * .5); rr(-14, -30, 28, 50, 14); ctx.fillStyle = '#1B2140'; ctx.fill(); ctx.strokeStyle = '#9AA6CC'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); });
  ctx.restore();
  // accusation pointer (left, cyan)
  const ac = eo(P(t, b(.12), b(.35))), push = eo(P(t, b(.5), b(.7)));
  if (ac > 0) {
    const x = lerp(-120, 230, ac) - push * 90;
    ctx.save(); ctx.globalAlpha = A * ac * (1 - push * .4); ctx.translate(x, 430);
    rr(-150, -95, 300, 190, 40); ctx.fillStyle = 'rgba(10,30,50,.9)'; ctx.fill(); ctx.strokeStyle = COL.cyan; ctx.lineWidth = 5; glow(COL.cyan, 20); ctx.stroke(); noGlow();
    ctx.beginPath(); ctx.moveTo(80, 95); ctx.lineTo(130, 150); ctx.lineTo(30, 95); ctx.fillStyle = 'rgba(10,30,50,.9)'; ctx.fill();
    // pointing hand
    ctx.fillStyle = COL.cyan; glow(COL.cyan, 14);
    rr(-80, -26, 92, 80, 26); ctx.fill();
    rr(-10, -26, 120, 30, 15); ctx.fill();
    rr(-46, -52, 26, 40, 13); ctx.fill(); noGlow();
    ctx.strokeStyle = 'rgba(10,30,50,.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-70, 14); ctx.lineTo(-6, 14); ctx.moveTo(-70, 34); ctx.lineTo(-6, 34); ctx.stroke();
    ctx.restore();
  }
  // denial bubble (right, red X / stop hand)
  const dn = eb(P(t, b(.45), b(.65)));
  if (dn > 0) {
    ctx.save(); ctx.globalAlpha = A * clamp(dn); ctx.translate(780, 440); ctx.scale(dn, dn);
    const [shx] = shake(t, b(.6), .4, 10); ctx.translate(shx, 0);
    radial(0, 0, 260, COL.red, .35);
    rr(-170, -130, 340, 260, 50); ctx.fillStyle = 'rgba(40,6,16,.92)'; ctx.fill(); ctx.strokeStyle = COL.red; ctx.lineWidth = 6; glow(COL.red, 26); ctx.stroke(); noGlow();
    ctx.beginPath(); ctx.moveTo(-100, 128); ctx.lineTo(-170, 210); ctx.lineTo(-30, 128); ctx.fillStyle = 'rgba(40,6,16,.92)'; ctx.fill();
    cross(0, -8, 62, COL.red, 26); cross(0, -8, 62, '#fff', 9);
    ctx.restore();
  }
  ctx.restore();
}

// ---- 7: AI makes hackers more powerful ----
function scene7(t, A) {
  const b = f => at(6, f);
  ctx.save(); ctx.globalAlpha = A;
  // giant rises
  const gr = eio(P(t, b(.35), b(.85)));
  if (gr > 0) {
    ctx.save(); ctx.globalAlpha = A * clamp(gr * 2);
    hoodie(540, 1160 + (1 - gr) * 500, 2.45, COL.red, 1, '#07091A');
    const core = [540, 1160 + (1 - gr) * 500 - 2.45 * 95];
    chip(core[0], core[1], .9, COL.red, t, clamp(gr * 1.5));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; [[-34, -205], [34, -205]].forEach(([ex, ey]) => radial(540 + ex * 2.45 * .45, 1160 + (1 - gr) * 500 + ey * 2.45, 22, COL.red, .9)); ctx.restore();
    ctx.restore();
  }
  // laptops multiplying
  const mu = P(t, b(.05), b(.55));
  if (mu > 0) {
    const N = 150;
    for (let i = 0; i < N; i++) {
      const delay = Math.pow(i / N, .7) * .9; const k = eb(P(mu, delay, delay + .12)); if (k <= 0) continue;
      const ang = i * 2.399, rad = 40 + Math.sqrt(i / N) * 470;
      const x = 540 + Math.cos(ang) * rad, y = 640 + Math.sin(ang) * rad * .78;
      const fade = 1 - P(t, b(.6), b(.9)) * .75;
      laptop(x, y, (i === 0 ? 1.4 : .55) * k, i % 7 === 0 ? COL.amber : COL.red, clamp(k) * fade);
    }
  }
  // skyline
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, 1150);
  const bl = [[0, 960], [70, 960], [70, 900], [150, 900], [150, 1000], [210, 1000], [210, 860], [300, 860], [300, 930], [360, 930], [360, 820], [430, 820], [430, 980], [500, 980], [500, 900], [590, 900], [590, 840], [660, 840], [660, 950], [720, 950], [720, 880], [800, 880], [800, 990], [860, 990], [860, 900], [950, 900], [950, 960], [1080, 960]];
  bl.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(1080, 1150); ctx.closePath(); ctx.fillStyle = '#060918'; ctx.fill(); ctx.strokeStyle = rgba(COL.red, .5); ctx.lineWidth = 3; glow(COL.red, 10); ctx.stroke(); noGlow();
  for (let i = 0; i < 70; i++) { const x = 20 + hash(i) * 1040, y = 1000 + hash(i + 3) * 130; const on = Math.sin(t * 3 + i * 1.7) > -.3; ctx.fillStyle = on ? (gr > .3 && hash(i + 9) > .5 ? rgba(COL.red, .9) : 'rgba(255,210,120,.7)') : 'rgba(255,255,255,.06)'; ctx.fillRect(x, y, 7, 10); }
  ctx.restore();
  // power arrows
  const pw = P(t, b(.6), b(.75));
  if (pw > 0) { txt('MORE POWERFUL', 540, 268, { font: SANS, size: 70, weight: 900, color: '#fff', alpha: pw }); txt('THAN EVER', 540, 336, { font: SANS, size: 52, weight: 900, color: COL.red, alpha: pw, spacing: 6 }); }
  ctx.restore();
}

// ---- 8: ban or defend? ----
function scene8(t, A) {
  const b = f => at(7, f);
  ctx.save(); ctx.globalAlpha = A;
  const L = eo(P(t, b(0), b(.25))), R = eo(P(t, b(.35), b(.6)));
  const end = P(t, SEG[7].e, SEG[7].e + .6);
  const pulseL = end > 0 ? .5 + .5 * Math.sin(t * 4) : 1, pulseR = end > 0 ? .5 - .5 * Math.sin(t * 4) : 1;
  // halves
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; radial(270, 640, 460, COL.red, .22 * L * (0.6 + .4 * pulseL)); radial(810, 640, 460, COL.cyan, .22 * R * (0.6 + .4 * pulseR)); ctx.restore();
  // LEFT: ban — AI chip behind locked gate
  if (L > 0) {
    ctx.save(); ctx.globalAlpha = A * L;
    txt('BAN THEM?', 270, 290, { font: SANS, size: 60, weight: 900, color: COL.red });
    chip(270, 650, .95, COL.red, t, 1);
    // gate bars
    const gate = eo(P(t, b(.08), b(.24)));
    for (let i = 0; i < 6; i++) { const x = 270 - 200 + i * 80; ctx.beginPath(); ctx.moveTo(x, 400); ctx.lineTo(x, lerp(400, 900, gate)); ctx.strokeStyle = '#B7C0DE'; ctx.lineWidth = 14; ctx.lineCap = 'round'; glow(COL.red, 10); ctx.stroke(); noGlow(); }
    ctx.beginPath(); ctx.moveTo(60, 420); ctx.lineTo(480, 420); ctx.moveTo(60, lerp(420, 880, gate)); ctx.lineTo(480, lerp(420, 880, gate)); ctx.strokeStyle = '#B7C0DE'; ctx.lineWidth = 12; ctx.stroke();
    // chain + padlock
    if (gate > .9) { const pk = eb(P(t, b(.22), b(.34))); ctx.save(); ctx.translate(270, 700); ctx.rotate(-.5); for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.ellipse(i * 34, 0, 20, 11, 0, 0, 7); ctx.strokeStyle = '#E2E7F7'; ctx.lineWidth = 7; ctx.stroke(); } ctx.restore(); padlock(270, 760, 1.1 * pk, 0, COL.red, clamp(pk)); }
    // prohibition ring
    const nr = P(t, b(.3), b(.4)); if (nr > 0) { ctx.beginPath(); ctx.arc(270, 650, 230, -Math.PI / 2, -Math.PI / 2 + nr * Math.PI * 2); ctx.strokeStyle = COL.red; ctx.lineWidth = 22; glow(COL.red, 26); ctx.stroke(); if (nr >= 1) { ctx.beginPath(); ctx.moveTo(270 - 163, 650 - 163); ctx.lineTo(270 + 163, 650 + 163); ctx.stroke(); } noGlow(); }
    ctx.restore();
  }
  // RIGHT: defend — walls rising
  if (R > 0) {
    ctx.save(); ctx.globalAlpha = A * R;
    txt('DEFEND?', 810, 290, { font: SANS, size: 60, weight: 900, color: COL.cyan });
    const rows = 7, bw = 76, bh = 54, wx0 = 810 - 2.5 * bw, wx1 = 810 + 2.5 * bw;
    ctx.save(); ctx.beginPath(); ctx.rect(wx0 - 4, 200, wx1 - wx0 + 8, 900); ctx.clip();
    for (let r = 0; r < rows; r++) for (let c = -1; c < 6; c++) {
      const order = r * 7 + c + 1, k = eb(P(t, b(.38) + order * .014, b(.38) + order * .014 + .25)); if (k <= 0) continue;
      const x = wx0 + c * bw + (r % 2 ? bw / 2 : 0), y = 980 - r * bh - (1 - k) * 120;
      ctx.save(); ctx.globalAlpha = A * R * clamp(k); rr(x + 3, y + 3, bw - 6, bh - 6, 8); ctx.fillStyle = rgba(COL.cyan, .16); ctx.fill(); ctx.strokeStyle = COL.cyan; ctx.lineWidth = 3; glow(COL.cyan, 10); ctx.stroke(); noGlow(); ctx.restore();
    }
    ctx.restore();
    // battlements + shield
    const sh = eb(P(t, b(.62), b(.78))); if (sh > 0) { ctx.save(); ctx.translate(810, 520); ctx.scale(sh * .62, sh * .62); radial(0, 0, 260, COL.cyan, .4); shieldPath(190); ctx.fillStyle = rgba(COL.cyan, .35); ctx.fill(); ctx.strokeStyle = COL.cyan; ctx.lineWidth = 12; glow(COL.cyan, 30); ctx.stroke(); noGlow(); check(0, 0, 150, '#fff', 24); ctx.restore(); }
    ctx.restore();
  }
  // divider + VS orb
  const dv = P(t, SEG[7].s, SEG[7].s + .5);
  if (dv > 0) {
    ctx.save(); ctx.globalAlpha = A * dv; ctx.beginPath(); for (let y = 240; y <= 1100; y += 20) { const x = 540 + Math.sin(y * .05 + t * 9) * 6 * (hash(Math.floor(y / 20) + Math.floor(t * 12)) > .5 ? 1 : -1); y === 240 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; glow('#fff', 18); ctx.stroke(); noGlow();
    const q = eb(P(t, SEG[7].s + .1, SEG[7].s + .6)); ctx.save(); ctx.translate(540, 650); ctx.scale(q * (1 + .05 * Math.sin(t * 5)), q * (1 + .05 * Math.sin(t * 5)));
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, 7); ctx.fillStyle = '#0A0F26'; ctx.fill(); const og = ctx.createLinearGradient(-74, 0, 74, 0); og.addColorStop(0, COL.red); og.addColorStop(1, COL.cyan); ctx.strokeStyle = og; ctx.lineWidth = 8; glow('#fff', 24); ctx.stroke(); noGlow();
    txt('?', 0, 6, { font: SANS, size: 104, weight: 900, color: '#fff' }); ctx.restore();
    ctx.restore();
  }
  // final CTA
  if (end > 0) { const k = eb(end); ctx.save(); ctx.globalAlpha = A * clamp(end * 1.5); ctx.translate(540, 1420); ctx.scale(k, k); rr(-420, -60, 840, 120, 60); ctx.fillStyle = 'rgba(8,12,30,.92)'; ctx.fill(); const cg = ctx.createLinearGradient(-420, 0, 420, 0); cg.addColorStop(0, COL.red); cg.addColorStop(1, COL.cyan); ctx.strokeStyle = cg; ctx.lineWidth = 5; ctx.stroke(); txt('COMMENT:  BAN  or  DEFEND', 0, 2, { font: SANS, size: 50, weight: 900, color: '#fff' }); ctx.restore(); }
  ctx.restore();
}

const SCENES = [scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8];

function glitch(t) {
  for (let i = 1; i < 8; i++) {
    const tb = sceneStart(i), k = 1 - Math.abs(t - tb) / .14; if (k <= 0) continue;
    const tmp = glitch.c || (glitch.c = document.createElement('canvas')); tmp.width = W; tmp.height = H; const tc = tmp.getContext('2d'); tc.drawImage(cv, 0, 0);
    for (let s = 0; s < 14; s++) { const y = hash(s + Math.floor(t * 60)) * H, h = 10 + hash(s + 7) * 70, dx = (hash(s + 3 + Math.floor(t * 60)) - .5) * 120 * k; ctx.drawImage(tmp, 0, y, W, h, dx, y, W, h); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .35 * k; ctx.drawImage(tmp, 8 * k, 0); ctx.restore();
    ctx.fillStyle = `rgba(255,255,255,${.12 * k})`; ctx.fillRect(0, 0, W, H);
  }
}

window.draw = function (t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; noGlow();
  background(t);
  for (let i = 0; i < 8; i++) {
    const s = sceneStart(i), e = sceneEnd(i);
    const A = P(t, s - .05, s + .35) * (1 - P(t, e - .3, e + .05));
    if (A > 0) { ctx.save(); const z = 1 + (1 - P(t, s - .05, s + .5)) * .04; ctx.translate(540, 700); ctx.scale(z, z); ctx.translate(-540, -700); SCENES[i](t, A); ctx.restore(); noGlow(); }
  }
  glitch(t);
  hud(t);
  CUES.cards.forEach(c => sourceCard(t, c));
  captions(t);
};
})();
