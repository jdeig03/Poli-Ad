/* AI-hacking explainer — "drawn on paper" edition. 1080x1920 canvas; draw(t) renders the frame at t seconds.
   TikTok safe area: stage y 330-1010, captions y 1075, clippings y 1160-1480, nothing important at x > 950. */
(function () {
const W = 1080, H = 1920;
const main = document.getElementById('c'); const mainCtx = main.getContext('2d');
let ctx = mainCtx;
const CUES = window.CUES;
const C = { paper: '#F6F1E6', ink: '#1F2433', pencil: '#8C8677', red: '#DE3A3E', blue: '#2A66D4', green: '#2B9656', yellow: '#FFD84A', orange: '#EE8A1E', card: '#FFFDF8' };
const MARK = '"Permanent Marker", cursive', HAND = 'Kalam, cursive', SERIF = '"Instrument Serif", serif';

// ---------------- math ----------------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const P = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, x) => a + (b - a) * x;
const eo = x => 1 - Math.pow(1 - x, 3);
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eb = x => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

// ---------------- words / timeline ----------------
const NW = CUES.words.map(w => ({ ...w, n: w.w.toLowerCase().replace(/[^a-z']/g, '') }));
const SEG = CUES.segs, DUR = CUES.dur;
const segIdx = SEG.map(sg => NW.findIndex(w => Math.abs(w.s - sg.s) < 1e-3));
function wd(tok, seg, k = 0) { for (let i = segIdx[seg]; i < NW.length; i++) if (NW[i].n === tok && k-- === 0) return NW[i]; throw new Error('word ' + tok + ' seg ' + seg); }
const S = (tok, seg, k) => wd(tok, seg, k).s, E = (tok, seg, k) => wd(tok, seg, k).e;
const SPL = CUES.splits; // 7 page turns
const sceneStart = i => i === 0 ? 0 : SPL[i - 1];
const HOOK_END = S('cia', 0) - .05;

// ---------------- event log (drives the sound design) ----------------
const EV = window.__EV = window.__EV || {};
let T = 0, boil = 0, TIP = null;
function D(key, t0, dur, kind = 'draw') { if (!EV[key]) EV[key] = { t0, t1: t0 + dur, kind }; return P(T, t0, t0 + dur); }

// ---------------- sketch primitives ----------------
function noise1(s, sd) { return Math.sin(s * .021 + sd * 1.7) * .55 + Math.sin(s * .057 + sd * 4.1) * .3 + Math.sin(s * .13 + sd * 9.3) * .15; }
function resample(pts, closed) {
  const Q = closed ? pts.concat([pts[0]]) : pts, out = []; let cum = 0;
  for (let i = 0; i < Q.length - 1; i++) { const [x1, y1] = Q[i], [x2, y2] = Q[i + 1]; const L = Math.hypot(x2 - x1, y2 - y1); const n = Math.max(1, Math.ceil(L / 6)); for (let j = 0; j < n; j++) { const u = j / n; out.push([x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, cum + L * u]); } cum += L; }
  const l = Q[Q.length - 1]; out.push([l[0], l[1], cum]); return out;
}
const plen = (pts, closed) => { const r = resample(pts, closed); return r[r.length - 1][2]; };
function stroke(pts, p, o = {}) {
  if (p <= 0) return; p = Math.min(1, p);
  const { color = C.ink, w = 6, amp = 1.8, closed = false, alpha = 1, seed = 1, passes = 2 } = o;
  const r = resample(pts, closed), lim = r[r.length - 1][2] * p;
  ctx.save(); const base = ctx.globalAlpha * alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color;
  let tip = null;
  for (let pass = 0; pass < passes; pass++) {
    const sd = seed * 13.7 + pass * 5.3 + (boil % 3) * .35;
    ctx.lineWidth = pass ? w * .5 : w; ctx.globalAlpha = base * (pass ? .5 : 1);
    ctx.beginPath(); let started = false;
    for (let i = 0; i < r.length; i++) {
      let [x, y, c] = r[i];
      if (c > lim) { const [px, py, pc] = r[i - 1]; const u = (lim - pc) / (c - pc || 1); x = px + (x - px) * u; y = py + (y - py) * u; c = lim; }
      const j = Math.min(r.length - 1, i + 1), k = Math.max(0, i - 1); let nx = -(r[j][1] - r[k][1]), ny = r[j][0] - r[k][0]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const off = noise1(c, sd) * amp + (pass ? 1.4 : 0); const X = x + nx * off, Y = y + ny * off;
      if (!started) { ctx.moveTo(X, Y); started = true; } else ctx.lineTo(X, Y); tip = [X, Y];
      if (c >= lim) break;
    }
    ctx.stroke();
  }
  ctx.restore();
  if (p < 1 && tip) TIP = { x: tip[0], y: tip[1] };
}
const quad = (a, c, b, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]]; });
function ellipseP(cx, cy, rx, ry, { turn = 1.07, start = -2.3, wob = .025, seed = 1 } = {}) { const N = 72, out = []; for (let i = 0; i <= N * turn; i++) { const a = start + i / N * Math.PI * 2, k = 1 + wob * Math.sin(a * 2 + seed * 3); out.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return out; }
const rectP = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y - 3]];
// draw several parts one after another across progress p
function parts(list, p, o = {}) {
  const lens = list.map(q => plen(q.pts, q.closed)); const tot = lens.reduce((a, b) => a + b, 0); let acc = 0;
  list.forEach((q, i) => { const a = acc / tot, b = (acc + lens[i]) / tot; acc += lens[i]; stroke(q.pts, (p - a) / (b - a), { ...o, ...q.o, closed: q.closed, seed: (o.seed || 1) + i * 3.1 }); });
}
function fillPoly(pts, color, a = 1) { ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore(); }
function hatch(poly, p, { color = C.ink, gap = 15, ang = -.8, w = 3, alpha = .55, seed = 3 } = {}) {
  if (p <= 0) return;
  const xs = poly.map(q => q[0]), ys = poly.map(q => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 10; const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
  ctx.save(); ctx.beginPath(); poly.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.clip();
  const n = Math.ceil(2 * R / gap), k = clamp(p) * n;
  for (let i = 0; i < n; i++) { const lp = clamp(k - i); if (lp <= 0) break; const off = -R + i * gap; const ax = cx + nx * off, ay = cy + ny * off; stroke([[ax - dx * R, ay - dy * R], [ax + dx * R, ay + dy * R]], lp, { color, w, amp: 1.2, seed: seed + i, passes: 1, alpha }); }
  ctx.restore();
}
function arrow(x1, y1, x2, y2, p, o = {}, bend = 0) {
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend;
  stroke(quad([x1, y1], [mx, my], [x2, y2]), p / .8, o);
  if (p > .8) { const q = (p - .8) / .2, ang = Math.atan2(y2 - my, x2 - mx), L = o.head || 34; [-1, 1].forEach(s => { const a = ang + Math.PI + s * .5; stroke([[x2, y2], [x2 + Math.cos(a) * L, y2 + Math.sin(a) * L]], q, { ...o, seed: (o.seed || 1) + s * 7 }); }); }
}
function write(str, x, y, p, { font = MARK, size = 48, color = C.ink, align = 'center', alpha = 1 } = {}) {
  if (p <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.font = `${font === HAND ? 700 : 400} ${size}px ${font}`; const w = ctx.measureText(str).width;
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.beginPath(); ctx.rect(x0 - 12, y - size, (w + 24) * Math.min(1, p), size * 2); ctx.clip();
  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(str, x0 + ((boil % 2) ? .6 : 0), y); ctx.restore();
  if (p < 1) TIP = { x: x0 + w * p, y: y + size * .2 };
  return w;
}
function highlighter(x, y, w, h, p, color = C.yellow, a = .75) {
  if (p <= 0) return; const ww = w * eo(clamp(p));
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha *= a; ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x + ww, y); ctx.lineTo(x + ww + 3, y + h - 3); ctx.lineTo(x - 2, y + h); ctx.closePath(); ctx.fill(); ctx.restore();
}
const check = (cx, cy, s) => [[cx - s * .5, cy], [cx - s * .12, cy + s * .38], [cx + s * .55, cy - s * .42]];

// ---------------- icons (each draws progressively with p) ----------------
function building(cx, by, p, color = C.ink) {
  const L = [{ pts: [[cx - 105, by - 150], [cx, by - 215], [cx + 105, by - 150]], closed: true }, { pts: rectP(cx - 95, by - 150, 190, 22) }]
    .concat([-62, -21, 21, 62].map(dx => ({ pts: [[cx + dx - 9, by - 128], [cx + dx - 9, by - 24], [cx + dx + 9, by - 24], [cx + dx + 9, by - 128]] })))
    .concat([{ pts: rectP(cx - 108, by - 24, 216, 24) }]);
  parts(L, p, { color, w: 5 });
}
function computer(cx, cy, p, color = C.ink) {
  parts([{ pts: rectP(cx - 120, cy - 85, 240, 160) }, { pts: rectP(cx - 102, cy - 68, 204, 126), o: { w: 3, alpha: .6 } }, { pts: [[cx, cy + 75], [cx, cy + 108]] }, { pts: [[cx - 60, cy + 110], [cx + 60, cy + 110]] }], p, { color, w: 6 });
}
function shieldP(cx, cy, s) { return [[cx, cy - s]].concat(quad([cx, cy - s], [cx + s * .5, cy - s * .7], [cx + s * .82, cy - s * .78], 8)).concat(quad([cx + s * .82, cy - s * .78], [cx + s * .9, cy + s * .35], [cx, cy + s], 14)).concat(quad([cx, cy + s], [cx - s * .9, cy + s * .35], [cx - s * .82, cy - s * .78], 14)).concat(quad([cx - s * .82, cy - s * .78], [cx - s * .5, cy - s * .7], [cx, cy - s], 8)); }
function shield(cx, cy, s, p, color, pc = 0) {
  const sh = shieldP(cx, cy, s);
  if (p > 0) fillPoly(sh, C.paper, clamp(p * 3));
  hatch(sh, p * .9, { color, gap: 18, alpha: .3, w: 3 });
  stroke(sh, p, { color, w: 7 });
  if (pc > 0) stroke(check(cx, cy, s * .9), pc, { color, w: 12 });
}
function hacker(cx, cy, p, color = C.ink) {
  const hood = [[cx - 135, cy + 140], [cx - 118, cy + 52]].concat(quad([cx - 118, cy + 52], [cx - 120, cy - 110], [cx, cy - 125], 16)).concat(quad([cx, cy - 125], [cx + 120, cy - 110], [cx + 118, cy + 52], 16)).concat([[cx + 135, cy + 140]]);
  const face = ellipseP(cx, cy - 8, 52, 66, { turn: 1, start: 0 });
  stroke(hood, p / .55, { color, w: 6 });
  stroke(face, (p - .5) / .2, { color, w: 5 });
  if (p > .65) { fillPoly(face, color, clamp((p - .65) / .2) * .88); }
  if (p > .85) { const a = clamp((p - .85) / .15); [-1, 1].forEach(s => { ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.ellipse(cx + s * 20, cy - 14, 9, 6, 0, 0, 7); ctx.fillStyle = C.red; ctx.fill(); ctx.restore(); }); }
}
function eye(cx, cy, s, p, color) {
  const up = quad([cx - s, cy], [cx, cy - s * .95], [cx + s, cy], 20), lo = quad([cx + s, cy], [cx, cy + s * .95], [cx - s, cy], 20);
  if (p > 0) fillPoly(up.concat(lo), C.paper, clamp(p * 4));
  parts([{ pts: up.concat(lo) }, { pts: ellipseP(cx, cy, s * .34, s * .34, { turn: 1.05 }) }], p, { color, w: 5 });
  if (p > .8) { ctx.save(); ctx.globalAlpha *= clamp((p - .8) / .2); ctx.beginPath(); ctx.arc(cx, cy, s * .16, 0, 7); ctx.fillStyle = color; ctx.fill(); ctx.restore(); }
}
function folderP(x, y, w, h) { return [[x, y + 26], [x, y], [x + w * .36, y], [x + w * .44, y + 26], [x + w, y + 26], [x + w, y + h], [x, y + h]]; }
function globe(cx, cy, r, p, color = C.ink) {
  parts([{ pts: ellipseP(cx, cy, r, r) }, { pts: ellipseP(cx, cy, r, r * .34, { turn: 1, start: 0 }), o: { w: 3 } }, { pts: ellipseP(cx, cy, r * .45, r, { turn: 1, start: 0 }), o: { w: 3 } }, { pts: [[cx, cy - r], [cx, cy + r]], o: { w: 3 } }], p, { color, w: 5 });
}
function chip(cx, cy, s, p, color = C.ink) {
  const sq = rectP(cx - s, cy - s, 2 * s, 2 * s);
  if (p > 0) fillPoly(sq.slice(0, 4), C.paper, clamp(p * 4));
  const pins = []; [-.5, 0, .5].forEach(k => { pins.push({ pts: [[cx + k * s, cy - s], [cx + k * s, cy - s - 18]] }, { pts: [[cx + k * s, cy + s], [cx + k * s, cy + s + 18]] }, { pts: [[cx - s, cy + k * s], [cx - s - 18, cy + k * s]] }, { pts: [[cx + s, cy + k * s], [cx + s + 18, cy + k * s]] }); });
  parts([{ pts: sq }].concat(pins), p / .75, { color, w: 5 });
  write('AI', cx, cy + 4, (p - .7) / .3, { size: s * 1.05, color });
}
function noSign(cx, cy, r, p) { parts([{ pts: ellipseP(cx, cy, r, r, { turn: 1.04 }) }, { pts: [[cx - r * .7, cy - r * .7], [cx + r * .7, cy + r * .7]] }], p, { color: C.red, w: 11 }); }
function bricks(x, y, w, h, p, color) {
  const rows = 5, rh = h / rows, L = [{ pts: rectP(x, y, w, h) }];
  for (let r = 1; r < rows; r++) L.push({ pts: [[x, y + r * rh], [x + w, y + r * rh]], o: { w: 3 } });
  for (let r = 0; r < rows; r++) for (let c = (r % 2 ? .5 : 1); c < 3; c++) L.push({ pts: [[x + c * w / 3, y + r * rh], [x + c * w / 3, y + (r + 1) * rh]], o: { w: 3 } });
  parts(L, p, { color, w: 5 });
}
function pencil(tip) {
  if (!tip) return; const { x, y } = tip; ctx.save(); ctx.translate(x, y); ctx.rotate(-.95);
  ctx.shadowColor = 'rgba(60,40,10,.25)'; ctx.shadowBlur = 16; ctx.shadowOffsetX = 8; ctx.shadowOffsetY = 10;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(42, -15); ctx.lineTo(240, -15); ctx.lineTo(240, 15); ctx.lineTo(42, 15); ctx.closePath(); ctx.fillStyle = '#F7C948'; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(42, -15); ctx.lineTo(42, 15); ctx.closePath(); ctx.fillStyle = '#EBC9A0'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(13, -4.6); ctx.lineTo(13, 4.6); ctx.closePath(); ctx.fillStyle = '#2B2B2B'; ctx.fill();
  ctx.fillStyle = '#E2B53A'; ctx.fillRect(42, -5, 198, 10);
  ctx.fillStyle = '#B9BCC2'; ctx.fillRect(240, -16, 24, 32); ctx.fillStyle = '#F28B8B'; ctx.beginPath(); ctx.roundRect(264, -16, 30, 32, [0, 10, 10, 0]); ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,10,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(42, -15); ctx.lineTo(240, -15); ctx.lineTo(240, 15); ctx.lineTo(42, 15); ctx.closePath(); ctx.stroke();
  ctx.restore();
}

// ---------------- paper ----------------
let PAPER = null;
function paper() {
  if (!PAPER) {
    PAPER = document.createElement('canvas'); PAPER.width = W; PAPER.height = H; const c = PAPER.getContext('2d');
    c.fillStyle = C.paper; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { const x = hash(i) * W, y = hash(i + 99) * H, r = 150 + hash(i + 7) * 350; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${hash(i + 3) > .5 ? '255,255,250' : '226,214,190'},.06)`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 60000; i++) { c.fillStyle = `rgba(90,70,40,${.02 + hash(i * 3.3) * .05})`; c.fillRect(hash(i * 1.1) * W, hash(i * 2.7) * H, 1.4, 1.4); }
    for (let i = 0; i < 260; i++) { const x = hash(i * 5.1) * W, y = hash(i * 6.3) * H, a = hash(i) * 6, l = 6 + hash(i * 9) * 16; c.strokeStyle = 'rgba(120,100,70,.08)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    const v = c.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .5, H * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(110,80,40,.07)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  }
  ctx.drawImage(PAPER, 0, 0);
}

// ---------------- chapter header ----------------
const TITLES = ['THE CLAIM', 'NOT NEW', 'THE TOOL', 'WHY IT\'S SCARY', 'WHAT THEY GOT', 'CHINA\'S ANSWER', 'THE BIG PICTURE', 'YOUR CALL'];
function header(i) {
  const t0 = i === 0 ? HOOK_END + .05 : sceneStart(i) + .15;
  const p1 = D('hdr' + i, t0, .35), p2 = D('hdrT' + i, t0 + .2, .45, 'write');
  stroke(ellipseP(122, 262, 36, 34, { seed: i }), p1, { color: C.red, w: 5 });
  write(String(i + 1), 122, 266, p1 * 1.5 - .3, { size: 40, color: C.red });
  const w = write(TITLES[i], 180, 266, p2, { size: 44, align: 'left' }) || 0;
  stroke([[180, 302], [180 + w * 1.02, 298]], D('hdrU' + i, t0 + .55, .3), { color: C.red, w: 5 });
}

// =====================================================================
// SCENES
// =====================================================================
function scene0() { // THE CLAIM
  const t = T;
  // hook (visible from frame 0 — it is the thumbnail)
  const ho = 1 - P(t, HOOK_END - .25, HOOK_END + .05);
  if (ho > 0) {
    ctx.save(); ctx.globalAlpha *= ho; ctx.translate(540, 640); const z = 1 + (1 - ho) * .06; ctx.scale(z, z); ctx.translate(-540, -640);
    ctx.save(); ctx.font = `400 86px ${MARK}`; const wa = ctx.measureText('DID ').width, wb = ctx.measureText('AI').width, wc = ctx.measureText(' JUST HELP').width; ctx.restore();
    const hx = 540 - (wa + wb + wc) / 2;
    highlighter(hx + wa - 12, 432, wb + 24, 80, D('hookHl', .25, .35, 'marker'), C.yellow, .85);
    write('DID ', hx, 470, 1, { size: 86, align: 'left' }); write('AI', hx + wa, 470, 1, { size: 86, align: 'left', color: C.blue }); write(' JUST HELP', hx + wa + wb, 470, 1, { size: 86, align: 'left' });
    write('CHINA HACK', 540, 625, 1, { size: 132, color: C.red });
    stroke(quad([170, 712], [540, 695], [915, 709]), D('hookU', .5, .4), { color: C.red, w: 8 });
    stroke(quad([200, 735], [540, 721], [880, 733]), D('hookU2', .75, .35), { color: C.red, w: 5 });
    write('THE CIA & FBI?', 540, 810, 1, { size: 96 });
    ctx.restore();
  }
  // diagram
  const g0 = HOOK_END;
  const cx = 250, cy = 540;
  const pc = D('s0china', g0, .4);
  stroke(ellipseP(cx, cy, 128, 118, { seed: 2 }), pc, { color: C.red, w: 7 });
  write('CHINA', cx, cy + 6, D('s0chinaT', g0 + .2, .35, 'write'), { size: 58, color: C.red });
  building(590, 920, D('s0cia', S('cia', 0) + .1, .6));
  write('CIA', 590, 965, D('s0ciaT', S('cia', 0) + .55, .3, 'write'), { size: 46 });
  arrow(360, 600, 560, 690, D('s0arr1', S('cia', 0) + .35, .5), { color: C.red, w: 8 }, -.12);
  building(860, 920, D('s0fbi', S('fbi', 0), .55));
  write('FBI', 860, 965, D('s0fbiT', S('fbi', 0) + .45, .3, 'write'), { size: 46 });
  arrow(370, 545, 800, 690, D('s0arr2', S('fbi', 0) + .25, .55), { color: C.red, w: 8 }, -.2);
  // "systems" -> little hit marks on both roofs
  const ps = D('s0hit', S('systems', 0), .35);
  [[590, 690], [860, 690]].forEach(([x, y], k) => { for (let j = 0; j < 3; j++) { const a = -2.1 + j * .6; stroke([[x + Math.cos(a) * 18, y - 18 + Math.sin(a) * 18], [x + Math.cos(a) * 44, y - 18 + Math.sin(a) * 44]], ps * 3 - j - k * .5, { color: C.red, w: 5, passes: 1 }); } });
  // "using AI" -> AI chip rides the attack line
  chip(500, 560, 48, D('s0ai', S('ai', 0) - .15, .7), C.blue);
  stroke(ellipseP(500, 560, 92, 92, { seed: 5 }), D('s0aiC', S('ai', 0) + .5, .45), { color: C.blue, w: 5 });
}
function scene1() { // NOT NEW
  const sp = S('spying', 1);
  stroke(ellipseP(220, 640, 118, 112, { seed: 3 }), D('s1c', sp - .2, .45), { color: C.red, w: 7 });
  write('CHINA', 220, 646, D('s1cT', sp + .15, .35, 'write'), { size: 52, color: C.red });
  stroke(ellipseP(860, 640, 118, 112, { seed: 6 }), D('s1u', sp + .3, .45), { color: C.blue, w: 7 });
  write('USA', 860, 646, D('s1uT', sp + .6, .3, 'write'), { size: 58, color: C.blue });
  // China spies on the US — for years
  const c1 = S("china's", 1);
  arrow(300, 545, 785, 555, D('s1a1', c1, .55), { color: C.red, w: 8 }, -.28);
  eye(540, 425, 62, D('s1e1', c1 + .4, .5), C.red);
  // tally marks: 15+ years
  const ty = S('for', 1) - .1, tp = D('s1tally', ty, 1.0);
  for (let g = 0; g < 3; g++) { for (let k = 0; k < 4; k++) { const x = 440 + g * 82 + k * 15; stroke([[x, 610], [x + 2, 672]], tp * 15 - (g * 5 + k), { w: 5, passes: 1, seed: g * 9 + k }); } stroke([[430 + g * 82, 662], [498 + g * 82, 618]], tp * 15 - (g * 5 + 4), { w: 5, color: C.red, passes: 1 }); }
  write('15+ YEARS', 540, 718, D('s1tallyT', ty + .9, .4, 'write'), { size: 34, font: HAND, color: C.pencil });
  // ...and the US spies on China too
  const v = S("we've", 1);
  arrow(785, 740, 300, 735, D('s1a2', v, .6), { color: C.blue, w: 8 }, -.28);
  eye(540, 860, 62, D('s1e2', v + .45, .5), C.blue);
  write('TOO!', 680, 905, D('s1too', S('too', 1), .3, 'write'), { size: 44, color: C.blue });
}
function scene2() { // THE TOOL
  const t0 = S('tool', 2);
  const bp = D('s2box', t0 - .1, .55);
  const box = rectP(330, 360, 420, 150);
  if (bp > 0) fillPoly(box.slice(0, 4), '#FFFFFF', clamp(bp * 3) * .6);
  stroke(box, bp, { w: 7 });
  write('ARTEX', 540, 432, D('s2boxT', t0 + .3, .45, 'write'), { size: 82 });
  write('an AI program', 540, 548, D('s2ai', S('ai', 2), .5, 'write'), { size: 36, font: HAND, color: C.blue });
  // hackers used it
  const hu = S('hackers', 2);
  arrow(670, 580, 800, 650, D('s2ar', hu - .1, .35), { color: C.red, w: 7, head: 26 }, .15);
  hacker(800, 790, D('s2hack', hu + .15, .9), C.ink);
  write('USED TO HACK', 800, 975, D('s2hackT', S('used', 2) + .4, .5, 'write'), { size: 42, color: C.red });
  // built to protect computers
  const ini = S('initially', 2);
  arrow(410, 580, 280, 650, D('s2al', ini - .1, .35), { color: C.green, w: 7, head: 26 }, -.15);
  computer(280, 800, D('s2comp', S('built', 2) - .3, .8));
  shield(280, 785, 62, D('s2sh', S('protect', 2), .55), C.green, D('s2chk', S('computers', 2), .3));
  write('BUILT TO PROTECT', 280, 975, D('s2protT', S('computers', 2) + .1, .55, 'write'), { size: 42, color: C.green });
}
function scene3() { // WHY IT'S SCARY
  const t0 = SPL[2] + .2, cx = 540, cy = 690, r = 250;
  const arcP = Array.from({ length: 49 }, (_, i) => { const a = Math.PI + i / 48 * Math.PI; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const gp = D('s3gauge', t0, .7);
  // red zone
  const z = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * 1.72 + i / 12 * Math.PI * .28; z.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } for (let i = 12; i >= 0; i--) { const a = Math.PI * 1.72 + i / 12 * Math.PI * .28; z.push([cx + Math.cos(a) * (r - 46), cy + Math.sin(a) * (r - 46)]); }
  hatch(z, D('s3zone', t0 + .55, .5), { color: C.red, gap: 11, alpha: .8, w: 4 });
  stroke(arcP, gp, { w: 7 });
  for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; stroke([[cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8)], [cx + Math.cos(a) * (r - 34), cy + Math.sin(a) * (r - 34)]], gp * 11 - i, { w: 5, passes: 1 }); }
  write('HACKING SPEED', cx, cy + 58, D('s3lbl', t0 + .4, .5, 'write'), { size: 40 });
  // needle: creeps on "anyone", slams on "crazy"
  const cr = S('crazy', 3);
  const creep = eio(P(T, S('anyone', 3), cr - .05)) * .25, slam = P(T, cr, cr + .35);
  let f = .05 + creep + (eb(slam) * (.93 - .3)) * (slam > 0 ? 1 : 0);
  if (slam >= 1) f += Math.sin((T - cr) * 30) * .012 * Math.exp(-(T - cr - .35) * 4);
  const na = Math.PI + f * Math.PI; const np = D('s3needle', t0 + .5, .3);
  stroke([[cx, cy], [cx + Math.cos(na) * (r - 50) * np, cy + Math.sin(na) * (r - 50) * np]], 1, { color: C.red, w: 9, passes: 1 });
  if (np > 0) { ctx.beginPath(); ctx.arc(cx, cy, 15, 0, 7); ctx.fillStyle = C.ink; ctx.fill(); }
  // speed lines after slam
  const sl = D('s3lines', cr + .25, .35);
  [[0, -60], [30, -10], [10, 45]].forEach(([dx, dy], k) => stroke([[cx + 290 + dx, cy - 170 + dy], [cx + 360 + dx, cy - 185 + dy]], sl * 3 - k, { color: C.red, w: 5, passes: 1 }));
  // skill needed bar
  const hd = S('hardly', 3), sk = S('skill', 3);
  write('SKILL NEEDED', 210, 848, D('s3skT', hd - .25, .45, 'write'), { size: 36, font: HAND, align: 'left' });
  const bx = 210, by = 880, bw = 660, bh = 70;
  const fill = 1 - eio(P(T, sk - .1, sk + .6)) * .9; const pb = D('s3bar', hd - .15, .45);
  if (pb > 0) { const fp = rectP(bx + 6, by + 6, (bw - 12) * fill * clamp(pb * 1.5 - .3), bh - 12).slice(0, 4); hatch(fp, 1, { color: C.green, gap: 12, alpha: .85, w: 4, seed: 9 }); }
  stroke(rectP(bx, by, bw, bh), pb, { w: 6 });
  const lp = D('s3low', sk + .55, .45);
  stroke(ellipseP(bx + 66, by + 35, 70, 52, { seed: 4 }), lp, { color: C.red, w: 6 });
  write('LOW!', bx + 66 + 150, by + 38, D('s3lowT', sk + .75, .3, 'write'), { size: 46, color: C.red });
}
function scene4() { // WHAT THEY GOT
  const g = S('good', 4), b = S('bad', 4);
  stroke([[540, 380], [541, 990]], D('s4div', g - .1, .5), { color: C.pencil, w: 4 });
  write('GOOD NEWS', 290, 410, D('s4gT', g, .45, 'write'), { size: 50, color: C.green });
  const fl = folderP(160, 520, 260, 200);
  const pf = D('s4f1', S('taken', 4) - .2, .6);
  if (pf > 0) fillPoly(fl, '#F3E2B8', clamp(pf * 2));
  stroke(fl, pf, { closed: true, w: 6 });
  write('CLASSIFIED', 290, 640, D('s4cls', S('classified', 4), .45, 'write'), { size: 28, color: C.red });
  stroke(check(290, 620, 210), D('s4chk', E('items', 4) - .15, .35), { color: C.green, w: 14 });
  write('NOT TAKEN', 290, 790, D('s4nt', E('items', 4) + .15, .45, 'write'), { size: 40, font: HAND, color: C.green });
  write('BAD NEWS', 790, 410, D('s4bT', b, .45, 'write'), { size: 50, color: C.red });
  const fr = folderP(660, 520, 260, 200);
  const pf2 = D('s4f2', S("don't", 4) - .1, .6);
  if (pf2 > 0) fillPoly(fr, '#F3E2B8', clamp(pf2 * 2));
  stroke(fr, pf2, { closed: true, w: 6 });
  write('?', 790, 630, D('s4q', S('know', 4), .4, 'write'), { size: 150, color: C.red });
  write('TOOK: ???', 790, 790, D('s4took', S('took', 4), .45, 'write'), { size: 40, font: HAND, color: C.red });
}
function scene5() { // CHINA'S ANSWER
  const t0 = S('china', 5);
  stroke(ellipseP(240, 840, 118, 110, { seed: 8 }), D('s5c', t0 - .1, .45), { color: C.red, w: 7 });
  write('CHINA', 240, 846, D('s5cT', t0 + .2, .35, 'write'), { size: 52, color: C.red });
  const r0 = S('responded', 5);
  const bub = ellipseP(600, 560, 330, 170, { turn: 1, start: 2.35 });
  const tail = [[600 + Math.cos(2.35) * 330, 560 + Math.sin(2.35) * 170], [330, 760], [600 + Math.cos(2.0) * 330 + 30, 560 + Math.sin(2.0) * 170]];
  const pb = D('s5bub', r0, .6);
  if (pb > 0) fillPoly(bub, '#FFFFFF', clamp(pb * 2) * .55);
  stroke(bub.slice(0, Math.round(bub.length * .96)).concat(tail), pb, { w: 7 });
  write('DENIED', 600, 560, D('s5den', S("didn't", 5) - .05, .5, 'write'), { size: 116, color: C.red });
  stroke(quad([380, 640], [600, 628], [820, 640]), D('s5u', E('it', 5) - .1, .3), { color: C.red, w: 7 });
}
function scene6() { // THE BIG PICTURE
  const t0 = S('either', 6), x0 = 200, base = 930;
  write('HACKER POWER', 210, 390, D('s6t', t0, .5, 'write'), { size: 40, align: 'left' });
  parts([{ pts: [[x0, 420], [x0, base]] }, { pts: [[x0, base], [880, base]] }], D('s6ax', t0 + .1, .5), { w: 6 });
  const ai = S('ai', 6);
  const b1 = [[280, base], [280, base - 150], [450, base - 150], [450, base]];
  const p1 = D('s6b1', ai - .1, .5);
  hatch(b1, p1, { color: C.pencil, gap: 14, alpha: .7, w: 3 }); stroke(b1, p1, { w: 6 });
  write('BEFORE AI', 365, 975, D('s6b1T', ai + .2, .4, 'write'), { size: 34, font: HAND });
  const mp = S('more', 6), gr = eb(P(T, mp, mp + .7)); const h2 = 470 * gr;
  const b2 = [[600, base], [600, base - h2], [770, base - h2], [770, base]];
  if (gr > 0) { hatch(b2, 1, { color: C.red, gap: 13, alpha: .75, w: 4, seed: 5 }); stroke(b2, 1, { w: 6 }); EV.s6b2 = EV.s6b2 || { t0: mp, t1: mp + .7, kind: 'grow' }; }
  write('WITH AI', 685, 975, D('s6b2T', mp + .2, .4, 'write'), { size: 34, font: HAND, color: C.red });
  arrow(685, base - 500, 685, 395, D('s6up', S('ever', 6) - .1, .4), { color: C.red, w: 8 });
  write('!!', 800, 440, D('s6ex', S('before', 6), .3, 'write'), { size: 72, color: C.red });
}
function scene7() { // YOUR CALL
  const so = S('so', 7), sh = S('should', 7), or = S('or', 7);
  // big question mark morphs into the divider
  const qm = eio(P(T, sh - .45, sh + .1));
  ctx.save(); const qx = 540, qy = lerp(640, 660, qm), qs = lerp(300, 110, qm);
  write('?', qx, qy, D('s7q', so, .55, 'write'), { size: qs, color: C.ink });
  ctx.restore();
  // option A — ban
  const pa = D('s7boxA', sh, .5);
  stroke(rectP(110, 400, 360, 520), pa, { w: 6, color: C.red });
  write('BAN THEM?', 290, 460, D('s7aT', sh + .25, .45, 'write'), { size: 50, color: C.red });
  chip(290, 650, 64, D('s7chip', S('hacking', 7) - .1, .6), C.ink);
  noSign(290, 650, 125, D('s7no', S('banned', 7), .45));
  globe(205, 850, 42, D('s7globe', S('world', 7) - .25, .5), C.ink);
  write('WORLDWIDE', 262, 852, D('s7ww', S('world', 7), .4, 'write'), { size: 30, font: HAND, align: 'left' });
  // option B — defend
  const pbx = D('s7boxB', or, .5);
  stroke(rectP(610, 400, 360, 520), pbx, { w: 6, color: C.blue });
  write('DEFEND?', 790, 460, D('s7bT', or + .25, .45, 'write'), { size: 50, color: C.blue });
  bricks(670, 700, 240, 170, D('s7wall', S('build', 7) - .1, .7), C.blue);
  shield(790, 620, 78, D('s7sh', S('better', 7), .5), C.blue, D('s7shc', S('defenses', 7) + .2, .3));
}
const SCENES = [scene0, scene1, scene2, scene3, scene4, scene5, scene6, scene7];
function renderPage(i) { paper(); header(i); SCENES[i](); }

// ---------------- captions ----------------
const KEY = { china: C.red, "china's": C.red, hacked: C.red, hack: C.red, hackers: C.red, cia: C.red, fbi: C.red, took: C.red, "didn't": C.red, banned: C.red, powerful: C.red, crazy: C.red, speeds: C.red, skill: C.red, ai: C.blue, tool: C.blue, defenses: C.blue, build: C.blue, better: C.blue, protect: C.green, good: C.green, classified: C.green, bad: C.red, years: C.orange, spying: C.orange, new: C.orange, trump: C.orange, "nobody's": C.red, world: C.red, think: C.orange };
let CH = null;
function chunks() {
  if (CH) return CH; CH = []; let cur = [];
  NW.forEach((w, i) => { cur.push(w); const end = /[.,?!]$/.test(w.w) || cur.length >= 3 || (NW[i + 1] && NW[i + 1].s - w.e > .35); if (end) { CH.push(cur); cur = []; } });
  if (cur.length) CH.push(cur); return CH;
}
function captions(t) {
  const cs = chunks(); let c = null;
  for (let i = 0; i < cs.length; i++) { const s = cs[i][0].s, e = cs[i + 1] ? Math.min(cs[i + 1][0].s, cs[i][cs[i].length - 1].e + .6) : cs[i][cs[i].length - 1].e + .8; if (t >= s - .05 && t < e) { c = cs[i]; break; } }
  if (!c) return;
  const y = 1078, k = eb(P(t, c[0].s - .05, c[0].s + .18));
  ctx.save(); ctx.translate(540, y); const z = lerp(.86, 1, k); ctx.scale(z, z); ctx.globalAlpha = clamp(k * 1.5);
  ctx.font = `400 70px ${MARK}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const words = c.map(w => w.w.toUpperCase()), sp = 22, ws = words.map(w => ctx.measureText(w).width);
  const total = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1); const sc = total > 880 ? 880 / total : 1; ctx.scale(sc, sc);
  let x = -total / 2;
  c.forEach((w, i) => {
    const active = t >= w.s - .03 && t < (c[i + 1] ? c[i + 1].s : w.e + .5);
    const kc = KEY[w.n];
    if (active) highlighter(x - 10, -34, ws[i] + 20, 70, P(t, w.s - .03, w.s + .12), C.yellow, .85);
    ctx.fillStyle = kc && t >= w.s ? kc : C.ink; ctx.fillText(words[i], x, 4);
    x += ws[i] + sp;
  });
  ctx.restore();
}

// ---------------- newspaper clippings (sources) ----------------
const ACC = { '#FF3355': C.red, '#FFC23D': C.orange, '#36D7FF': C.blue, '#2EF2A0': C.green, '#FF6B3D': C.red, '#4C7DFF': C.blue };
function parseQuote(q) { const out = []; let hl = false; q.split(/(\[\[|\]\])/).forEach(part => { if (part === '[[') hl = true; else if (part === ']]') hl = false; else part.split(/\s+/).filter(Boolean).forEach(t => out.push({ t, hl })); }); return out; }
function wrap(words, maxW, font) { ctx.font = font; const lines = []; let line = [], lw = 0; const space = ctx.measureText(' ').width; words.forEach(w => { const ww = ctx.measureText(w.t).width; if (line.length && lw + space + ww > maxW) { lines.push(line); line = []; lw = 0; } line.push({ ...w, w: ww }); lw += (line.length > 1 ? space : 0) + ww; }); if (line.length) lines.push(line); return { lines, space }; }
function clipping(t, c, idx) {
  if (t < c.s - .01 || t > c.e + .4) return;
  const kin = eo(P(t, c.s, c.s + .4)), kout = eio(P(t, c.e, c.e + .35)); const a = kin * (1 - kout); if (a <= 0) return;
  const acc = ACC[c.color] || C.ink, x = 84, w = 820, pad = 34, y0 = 1168;
  let fs = 38, qf, lh, L;
  for (;;) { qf = `400 ${fs}px ${SERIF}`; lh = Math.round(fs * 1.12); L = wrap(parseQuote(c.q), w - pad * 2, qf); if (L.lines.length <= 4 || fs <= 30) break; fs -= 2; }
  const headH = 58, viaH = c.via ? 30 : 0, h = headH + viaH + 14 + L.lines.length * lh + pad - 6;
  const rot = (hash(idx * 3.7) - .5) * .035;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x + w / 2, y0 + h / 2 + (1 - kin) * -26 + kout * 30); ctx.rotate(rot + (1 - kin) * .03); ctx.scale(lerp(1.05, 1, kin), lerp(1.05, 1, kin)); ctx.translate(-w / 2, -h / 2);
  // paper with torn bottom edge
  const edge = [[0, 0], [w, 0]]; for (let i = 0; i <= 40; i++) edge.push([w - i * w / 40, h + (hash(i + idx * 50) - .5) * 9]);
  ctx.shadowColor = 'rgba(70,50,20,.22)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
  ctx.beginPath(); edge.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fillStyle = C.card; ctx.fill(); ctx.shadowColor = 'transparent';
  // tape
  ctx.save(); ctx.translate(w / 2, -4); ctx.rotate(-.04 + rot); ctx.fillStyle = 'rgba(236,222,170,.78)'; ctx.fillRect(-80, -18, 160, 36); ctx.restore();
  // header
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  let hx = pad;
  if (c.tag) { ctx.font = `700 22px ${HAND}`; const tw = ctx.measureText(c.tag).width + 22; ctx.fillStyle = rgba(acc, .14); ctx.beginPath(); ctx.roundRect(hx, 22, tw, 34, 8); ctx.fill(); ctx.fillStyle = acc; ctx.fillText(c.tag, hx + 11, 40); hx += tw + 14; }
  ctx.font = `400 42px ${SERIF}`; ctx.fillStyle = C.ink; ctx.fillText(c.outlet, hx, 40);
  if (c.date) { ctx.font = `400 24px ${HAND}`; ctx.fillStyle = C.pencil; ctx.textAlign = 'right'; ctx.fillText(c.date, w - pad, 40); ctx.textAlign = 'left'; }
  if (c.via) { ctx.font = `400 23px ${HAND}`; ctx.fillStyle = C.pencil; ctx.fillText(c.via, pad, headH + 12); }
  ctx.fillStyle = rgba(C.ink, .18); ctx.fillRect(pad, headH + viaH + 4, w - pad * 2, 2);
  // quote
  const qy = headH + viaH + 16; let n = 0;
  L.lines.forEach((line, li) => {
    let lx = pad; const ly = qy + li * lh;
    line.forEach(wd => {
      if (wd.hl) { const hk = P(t, c.s + .55 + n * .015, c.s + .85 + n * .015); highlighter(lx - 3, ly + lh * .1, wd.w + L.space + 3, lh * .8, hk, C.yellow, .7); }
      ctx.font = qf; ctx.fillStyle = C.ink; ctx.textBaseline = 'top'; ctx.fillText(wd.t, lx, ly + 2); lx += wd.w + L.space; n++;
    });
  });
  ctx.restore();
}

// ---------------- final call to action ----------------
function cta(t) {
  const t0 = CUES.segs[7].e + .35; if (t < t0) return;
  write('COMMENT BELOW:', 540, 1205, P(t, t0, t0 + .45), { size: 58 });
  write('BAN', 330, 1300, P(t, t0 + .45, t0 + .7), { size: 92, color: C.red });
  write('or', 540, 1306, P(t, t0 + .7, t0 + .85), { size: 56, font: HAND, color: C.pencil });
  write('DEFEND', 750, 1300, P(t, t0 + .85, t0 + 1.2), { size: 92, color: C.blue });
  if (!EV.cta) EV.cta = { t0, t1: t0 + 1.15, kind: 'write' };
}

// ---------------- frame ----------------
let OFF = null;
window.draw = function (t) {
  T = t; boil = Math.floor(t * 8); TIP = null;
  ctx = mainCtx; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  let cur = 0; for (let i = 1; i < 8; i++) if (t >= SPL[i - 1] - .15) cur = i;
  renderPage(cur);
  // page turn: previous page slides away to the left
  if (cur > 0) {
    const tb = SPL[cur - 1], k = P(t, tb - .15, tb + .35);
    if (!EV['flip' + cur]) EV['flip' + cur] = { t0: tb - .15, t1: tb + .35, kind: 'flip' };
    if (k < 1) {
      const tip0 = TIP; OFF = OFF || document.createElement('canvas'); OFF.width = W; OFF.height = H; ctx = OFF.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0);
      renderPage(cur - 1); ctx = mainCtx; TIP = tip0;
      const dx = -eio(k) * (W + 80), rot = eio(k) * -.05;
      ctx.save(); ctx.translate(dx, 0); ctx.rotate(rot); ctx.shadowColor = 'rgba(60,40,10,.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetX = 18; ctx.drawImage(OFF, 0, 0); ctx.restore();
    }
  }
  CUES.cards.forEach((c, i) => clipping(t, c, i));
  captions(t);
  cta(t);
  pencil(TIP);
};
})();
