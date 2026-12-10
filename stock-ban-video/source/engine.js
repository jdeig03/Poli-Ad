/* Congress stock-ban explainer — hand-drawn paper animation with doodle characters. draw(t) renders frame t.
   Safe area: stage y 330-1010, captions y 1078, source tags y 1185+, keep x < 960 below y 850. */
(function () {
const W = 1080, H = 1920;
const main = document.getElementById('c'); const mainCtx = main.getContext('2d');
let ctx = mainCtx;
const CUES = window.CUES;
const C = { paper: '#F6F1E6', ink: '#1F2433', pencil: '#8C8677', red: '#DE3A3E', blue: '#2A66D4', green: '#2B9656', yellow: '#FFD84A', orange: '#EE8A1E', card: '#FFFDF8', pink: '#E0789A', gold: '#E9B530', skin: '#FBE3CF', shirt: '#FFE8A3' };
const MARK = '"Permanent Marker", cursive', HAND = 'Kalam, cursive', SERIF = '"Instrument Serif", serif';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const P = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, x) => a + (b - a) * x;
const eo = x => 1 - Math.pow(1 - x, 3);
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eb = x => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

// ---------------- words / timeline ----------------
const NW = CUES.words.map(w => ({ ...w, n: w.w.toLowerCase().replace(/[^a-z0-9']/g, '') }));
function wt(tok, after = 0) { for (const w of NW) if (w.n === tok && w.s >= after - 1e-6) return w; throw new Error('word ' + tok + ' after ' + after); }
const ws = (t, a) => wt(t, a).s, we = (t, a) => wt(t, a).e;
const STARTS = [[null, 0], ['quick', 0], ["here's", 20], ['that', 26.9], ['using', 31], ['so', 39], ['the', 53.5], ['why', 62], ['now', 73], ['a', 82], ['so', 96], ['so', 101]];
const SPL = STARTS.slice(1).map(([k, a]) => { const w = wt(k, a), i = NW.indexOf(w); return (NW[i - 1].e + w.s) / 2; });
const sceneStart = i => i === 0 ? 0 : SPL[i - 1];
const DUR = CUES.dur, LAST = NW[NW.length - 1].e;

// ---------------- event log (drives the sound design) ----------------
const EV = window.__EV = window.__EV || {};
let T = 0, boil = 0, TIP = null;
function D(key, t0, dur, kind = 'draw') { if (!EV[key]) EV[key] = { t0, t1: t0 + dur, kind }; return P(T, t0, t0 + dur); }
function mark(key, t0, kind) { if (!EV[key]) EV[key] = { t0, t1: t0 + .1, kind }; }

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

const rot = (pts, cx, cy, a) => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
function circleFill(x, y, r, color, a = 1) { ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = color; ctx.fill(); ctx.restore(); }
function fade(t0, t1, d = .35) { return P(T, t0, t0 + d) * (1 - P(T, t1, t1 + d)); }   // alpha window
function withA(a, fn) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; fn(); ctx.restore(); }
function popS(t0, d = .45) { return eb(P(T, t0, t0 + d)); }

// =====================================================================
// CHARACTERS (drawn in local coords: feet at y=0). Lines keep ~6px on screen.
// =====================================================================
function blinkK(seed) { const ph = (T + seed * 1.7) % 3.9; return ph < .12 ? .15 : 1; }
function face(x, y, s, mood, seed, look = 0) {
  const k = blinkK(seed), ex = 14;
  [-1, 1].forEach(sd => { ctx.save(); ctx.translate(x + sd * ex + look * 5, y - 4); ctx.scale(1, k); ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, 7); ctx.fillStyle = C.ink; ctx.fill(); ctx.restore(); });
  const w = 4 / s;
  if (mood === 'smile') stroke(quad([x - 13, y + 12], [x, y + 22], [x + 13, y + 12], 10), 1, { w, amp: .5, passes: 1 });
  else if (mood === 'o') { ctx.beginPath(); ctx.ellipse(x, y + 16, 6, 8, 0, 0, 7); ctx.fillStyle = C.ink; ctx.fill(); }
  else if (mood === 'worry') stroke(quad([x - 12, y + 19], [x, y + 11], [x + 12, y + 19], 10), 1, { w, amp: .5, passes: 1 });
  else if (mood === 'grin') { const g = quad([x - 16, y + 9], [x, y + 28], [x + 16, y + 9], 12); fillPoly(g, '#fff'); stroke(g, 1, { w, closed: true, amp: .5, passes: 1 }); }
  else stroke([[x - 11, y + 15], [x + 11, y + 15]], 1, { w, amp: .5, passes: 1 });
}
/* person: kind pol | pres | reg | judge | kid ; arms: angle 0 = hanging, + = raised outward ; returns world hand positions */
function person(x, y, s, o = {}) {
  const { p = 1, kind = 'pol', armL = .2, armR = .2, elbL = .2, elbR = .2, walk = null, mood = 'smile', seed = 1, look = 0, tie = C.red, alpha = 1, hair = C.ink } = o;
  if (p <= 0 || alpha <= 0) return { lh: [x, y], rh: [x, y] };
  const bob = walk != null ? -Math.abs(Math.sin(walk)) * 6 : Math.sin(T * 2.3 + seed) * 2.2;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s);
  const w = 5.5 / s, robe = kind === 'judge';
  const torso = robe ? [[-46, -208], [46, -208], [60, -24], [-60, -24]] : [[-44, -208], [44, -208], [38, -92], [-38, -92]];
  const T2 = torso.map(([a, b]) => [a, b + bob]);
  const la = walk != null ? Math.sin(walk) * .45 : 0;
  const leg = (sx, a) => { const hx = sx * 18, hy = robe ? -30 : -92; const fx = hx + Math.sin(a) * (-hy), fy = Math.cos(a) * (-hy) + hy; return [[hx, hy + bob * .5], [fx, fy], [fx + 16 * (sx < 0 ? -1 : 1) * .2 + 14, fy]]; };
  const L1 = leg(-1, la), L2 = leg(1, -la);
  const arm = (sd, a, e) => { const sx = sd * 44, sy = -196 + bob; const d1 = [sd * Math.sin(a), Math.cos(a)], el = [sx + d1[0] * 54, sy + d1[1] * 54]; const a2 = a + e; const d2 = [sd * Math.sin(a2), Math.cos(a2)]; return [[sx, sy], el, [el[0] + d2[0] * 50, el[1] + d2[1] * 50]]; };
  const swing = walk != null ? Math.cos(walk) * .5 : 0;
  const AL = arm(-1, armL + swing, elbL), AR = arm(1, armR - swing, elbR);
  const hy = -252 + bob;
  const head = ellipseP(0, hy, 40, 42, { seed });
  const pp = clamp(p);
  // fills first
  fillPoly(T2, kind === 'reg' || kind === 'kid' ? C.shirt : robe ? '#2B2F3A' : '#FFFFFF', clamp(pp * 3));
  fillPoly(head, C.skin, clamp(pp * 3));
  const list = [{ pts: head }, { pts: T2, closed: true }, { pts: L1 }, { pts: L2 }, { pts: AL }, { pts: AR }];
  parts(list, pp / .85, { w, seed });
  if (pp > .7) {
    const k = clamp((pp - .7) / .3);
    withA(k, () => {
      if (kind === 'pol' || kind === 'pres') { // lapels + tie
        stroke([[-30, -208 + bob], [0, -160 + bob], [30, -208 + bob]], 1, { w: w * .7, passes: 1 });
        fillPoly([[0, -200 + bob], [-8, -186 + bob], [0, -130 + bob], [8, -186 + bob]], kind === 'pres' ? C.blue : tie);
      }
      if (robe) fillPoly([[-22, -208 + bob], [0, -186 + bob], [22, -208 + bob]], '#FFFFFF');
      if (kind === 'pres') { ctx.beginPath(); ctx.arc(-24, -186 + bob, 5, 0, 7); ctx.fillStyle = C.gold; ctx.fill(); }
      // hair
      if (kind !== 'kid') stroke(quad([-40, hy - 6], [-6, hy - 62], [40, hy - 8], 14), 1, { w: w * 1.3, color: hair, passes: 1 });
      else stroke(quad([-36, hy - 16], [0, hy - 54], [36, hy - 16], 12), 1, { w: w * 1.2, color: '#7A4B2A', passes: 1 });
      [AL[2], AR[2]].forEach(h => { ctx.beginPath(); ctx.arc(h[0], h[1], 9, 0, 7); ctx.fillStyle = C.skin; ctx.fill(); ctx.lineWidth = w * .6; ctx.strokeStyle = C.ink; ctx.stroke(); });
      face(0, hy, s, mood, seed, look);
    });
  }
  ctx.restore();
  return { lh: [x + AL[2][0] * s, y + AL[2][1] * s], rh: [x + AR[2][0] * s, y + AR[2][1] * s], head: [x, y + hy * s] };
}
function leg4(xs, top, walk, w, color) { // animal legs
  xs.forEach((lx, i) => { const a = walk != null ? Math.sin(walk + (i % 2 ? Math.PI : 0)) * .32 : 0; const pts = [[lx - 13, top], [lx - 13 + Math.sin(a) * -top, 0], [lx + 13 + Math.sin(a) * -top, 0], [lx + 13, top]]; fillPoly(pts, C.paper); stroke(pts, 1, { w, color, seed: i + 3 }); });
}
function elephant(x, y, s, o = {}) {
  const { p = 1, face: fc = 1, walk = null, trunk = 0, alpha = 1, mood = 'smile', seed = 2 } = o; if (p <= 0 || alpha <= 0) return;
  const bob = walk != null ? -Math.abs(Math.sin(walk)) * 7 : Math.sin(T * 2 + seed) * 2;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s * fc, s); const w = 6 / s, col = C.red;
  const body = ellipseP(0, -138 + bob, 125, 82, { seed }), head = ellipseP(100, -178 + bob, 58, 56, { seed: seed + 1 }), ear = ellipseP(66, -172 + bob, 38, 52, { seed: seed + 2 });
  const tEnd = [lerp(168, 214, trunk), lerp(-58, -262, trunk) + bob], tMid = [lerp(186, 222, trunk), lerp(-120, -175, trunk) + bob];
  const trunkP = quad([140, -176 + bob], tMid, tEnd, 16).concat(quad([tEnd[0] - 22, tEnd[1] + (trunk > .5 ? 10 : -4)], [tMid[0] - 26, tMid[1] + 6], [138, -146 + bob], 16));
  const pp = clamp(p);
  if (pp > 0) { leg4([-82, -40, 34, 76], -80, walk, w, col); }
  fillPoly(body, C.paper, clamp(pp * 3)); fillPoly(body, rgba(col, .1), clamp(pp * 3));
  fillPoly(trunkP, C.paper, clamp(pp * 3)); fillPoly(head, C.paper, clamp(pp * 3)); fillPoly(head, rgba(col, .1), clamp(pp * 3));
  parts([{ pts: body }, { pts: head }, { pts: trunkP }, { pts: quad([-122, -150 + bob], [-150, -150 + bob], [-152, -112 + bob], 8) }], pp / .8, { w, color: col, seed });
  if (pp > .6) { fillPoly(ear, '#FBEDEA', clamp((pp - .6) / .2)); stroke(ear, (pp - .6) / .3, { w, color: col }); }
  if (pp > .85) withA(clamp((pp - .85) / .15), () => { const k = blinkK(seed); ctx.save(); ctx.translate(116, -196 + bob); ctx.scale(1, k); ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fillStyle = C.ink; ctx.fill(); ctx.restore(); if (mood === 'smile') stroke(quad([118, -158 + bob], [128, -150 + bob], [138, -160 + bob], 6), 1, { w: w * .7, passes: 1 }); stroke(quad([142, -146 + bob], [160, -130 + bob], [166, -146 + bob], 8), 1, { w: w * .8, color: C.ink, passes: 1 }); });
  ctx.restore();
}
function donkey(x, y, s, o = {}) {
  const { p = 1, face: fc = 1, walk = null, hoof = 0, alpha = 1, seed = 4 } = o; if (p <= 0 || alpha <= 0) return;
  const bob = walk != null ? -Math.abs(Math.sin(walk)) * 7 : Math.sin(T * 2.1 + seed) * 2;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s * fc, s); const w = 6 / s, col = C.blue;
  const body = ellipseP(0, -148 + bob, 108, 58, { seed }), head = rot(ellipseP(138, -248 + bob, 54, 30, { seed: seed + 1 }), 138, -248 + bob, .35);
  const neck = [[60, -185 + bob], [98, -262 + bob], [140, -238 + bob], [98, -150 + bob]];
  const earA = rot(ellipseP(108, -308 + bob, 12, 42), 108, -308 + bob, -.25), earB = rot(ellipseP(128, -300 + bob, 12, 40), 128, -300 + bob, .15);
  const pp = clamp(p);
  if (pp > 0) {
    // front leg can lift for a high-five
    const xs = [-72, -40, 46, 78]; xs.forEach((lx, i) => { let a = walk != null ? Math.sin(walk + (i % 2 ? Math.PI : 0)) * .32 : 0; if (i === 3) a -= hoof * 1.6; const top = -110 + bob; const L = 110; const fx = lx + Math.sin(-a) * L, fy = top + Math.cos(a) * L; const pts = [[lx - 8, top], [fx - 8, fy], [fx + 8, fy], [lx + 8, top]]; fillPoly(pts, C.paper); stroke(pts, 1, { w, color: col, seed: i + 5 }); fillPoly([[fx - 10, fy - 12], [fx + 10, fy - 12], [fx + 10, fy], [fx - 10, fy]], C.ink); });
  }
  [earA, earB].forEach(e => fillPoly(e, '#EAF0FB', clamp(pp * 3)));
  fillPoly(neck, C.paper, clamp(pp * 3)); fillPoly(body, C.paper, clamp(pp * 3)); fillPoly(body, rgba(col, .1), clamp(pp * 3)); fillPoly(head, C.paper, clamp(pp * 3)); fillPoly(head, rgba(col, .1), clamp(pp * 3));
  parts([{ pts: body }, { pts: neck.slice(0, 2) }, { pts: neck.slice(2) }, { pts: head }, { pts: earA }, { pts: earB }, { pts: [[-106, -160 + bob], [-128, -92 + bob]] }], pp / .85, { w, color: col, seed });
  if (pp > .85) withA(clamp((pp - .85) / .15), () => {
    for (let i = 0; i < 5; i++) stroke([[70 + i * 9, -205 + bob - i * 12], [62 + i * 9, -222 + bob - i * 12]], 1, { w: w * .8, color: C.ink, passes: 1 });
    fillPoly(ellipseP(-130, -86 + bob, 9, 14), C.ink);
    const k = blinkK(seed); ctx.save(); ctx.translate(138, -262 + bob); ctx.scale(1, k); ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fillStyle = C.ink; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(182, -226 + bob, 3.5, 0, 7); ctx.fillStyle = C.ink; ctx.fill();
    stroke(quad([160, -214 + bob], [172, -206 + bob], [184, -212 + bob], 6), 1, { w: w * .7, passes: 1 });
  });
  ctx.restore();
}
function piggy(x, y, s, o = {}) {
  const { p = 1, alpha = 1, seed = 6, hop = 0, mood = 'smile' } = o; if (p <= 0 || alpha <= 0) return;
  const bob = Math.sin(T * 2.6 + seed) * 2 - hop;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s); const w = 6 / s, col = '#C9557A';
  const body = ellipseP(0, -100 + bob, 118, 80, { seed }), snout = ellipseP(116, -104 + bob, 17, 25), ear = [[34, -166 + bob], [58, -206 + bob], [80, -160 + bob]];
  const pp = clamp(p);
  if (pp > 0) leg4([-72, -36, 32, 68], -36 + bob, null, w, col);
  fillPoly(body, '#FBE1E8', clamp(pp * 3)); fillPoly(ear, '#F4C2D0', clamp(pp * 3)); fillPoly(snout, '#F4C2D0', clamp(pp * 3));
  parts([{ pts: body }, { pts: ear }, { pts: snout }, { pts: [[-30, -176 + bob], [26, -176 + bob]], o: { w: w * 1.6, color: C.ink } }, { pts: quad([-118, -112 + bob], [-150, -140 + bob], [-140, -104 + bob], 10) }], pp / .85, { w, color: col, seed });
  if (pp > .85) withA(clamp((pp - .85) / .15), () => { [[110, -108], [122, -100]].forEach(([a, b]) => { ctx.beginPath(); ctx.ellipse(a, b + bob, 3.5, 5, 0, 0, 7); ctx.fillStyle = col; ctx.fill(); }); const k = blinkK(seed); ctx.save(); ctx.translate(76, -132 + bob); ctx.scale(1, k); ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fillStyle = C.ink; ctx.fill(); ctx.restore(); if (mood === 'smile') stroke(quad([70, -84 + bob], [84, -74 + bob], [96, -86 + bob], 6), 1, { w: w * .7, passes: 1 }); });
  ctx.restore();
}
function billGuy(x, y, s, o = {}) {
  const { p = 1, walk = null, alpha = 1, seed = 8, mood = 'smile' } = o; if (p <= 0 || alpha <= 0) return;
  const bob = walk != null ? -Math.abs(Math.sin(walk)) * 6 : Math.sin(T * 2.4 + seed) * 2;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s); const w = 5.5 / s;
  const la = walk != null ? Math.sin(walk) * .45 : 0;
  const pg = [[-62, -250 + bob], [38, -250 + bob], [62, -226 + bob], [62, -70 + bob], [-62, -70 + bob]];
  const pp = clamp(p);
  [[-22, la], [22, -la]].forEach(([lx, a], i) => stroke([[lx, -70 + bob], [lx + Math.sin(a) * 70, -70 + Math.cos(a) * 70 + bob * .3], [lx + Math.sin(a) * 70 + 16, -70 + Math.cos(a) * 70]], pp / .5, { w, seed: i }));
  fillPoly(pg, '#FFFFFF', clamp(pp * 3));
  parts([{ pts: pg, closed: true }, { pts: [[38, -250 + bob], [38, -226 + bob], [62, -226 + bob]] }, { pts: [[-62, -150 + bob], [-96, -120 + bob - (walk != null ? Math.cos(walk) * 14 : 0)]] }, { pts: [[62, -150 + bob], [96, -120 + bob + (walk != null ? Math.cos(walk) * 14 : 0)]] }], pp / .85, { w, seed });
  if (pp > .85) withA(clamp((pp - .85) / .15), () => { for (let i = 0; i < 3; i++) stroke([[-40, -110 + bob + i * 14], [40 - i * 12, -110 + bob + i * 14]], 1, { w: w * .5, color: C.pencil, passes: 1 }); face(0, -188 + bob, s, mood, seed); write('BILL', 0, -226 + bob, 1, { size: 24, color: C.red }); });
  ctx.restore();
}

// =====================================================================
// PROPS
// =====================================================================
function coin(x, y, r = 26, a = 1) { withA(a, () => { circleFill(x, y, r, C.gold); stroke(ellipseP(x, y, r, r, { turn: 1, start: 0 }), 1, { w: 4, color: '#9A7413', passes: 1 }); write('$', x, y + 2, 1, { size: r * 1.2, color: '#8A650F' }); }); }
function stockCard(x, y, sc = 1, a = 1, p = 1) {
  withA(a, () => { ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); const r = rectP(-55, -40, 110, 80); if (p > 0) fillPoly(r.slice(0, 4), '#FFFFFF', clamp(p * 3)); stroke(r, p, { w: 5 / sc }); stroke([[-38, 22], [-14, -2], [6, 10], [36, -24]], (p - .4) / .6, { w: 6 / sc, color: C.green, passes: 1 }); if (p > .9) { fillPoly([[36, -24], [20, -22], [33, -10]], C.green); } ctx.restore(); });
}
function stopSign(bx, by, r, tilt, p, a = 1) {
  withA(a, () => { ctx.save(); ctx.translate(bx, by); ctx.rotate(tilt); const top = -r * 2.6; stroke([[0, 0], [0, top + r]], p / .3, { w: 9, color: '#8A8F99' });
    const oct = Array.from({ length: 8 }, (_, i) => { const ang = Math.PI / 8 + i * Math.PI / 4; return [Math.cos(ang) * r, top + Math.sin(ang) * r]; });
    if (p > .3) { fillPoly(oct, C.red, clamp((p - .3) * 3)); stroke(oct, (p - .3) / .5, { w: 6, closed: true }); write('STOP', 0, top + 4, (p - .7) / .3, { size: r * .55, color: '#FFFFFF' }); }
    ctx.restore(); });
}
function sticky(cx, cy, w, h, txt, p, color = C.yellow, ang = -.03) { if (p <= 0) return; ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); const k = eb(clamp(p)); ctx.scale(k, k); ctx.shadowColor = 'rgba(80,60,20,.2)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; ctx.fillStyle = color; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowColor = 'transparent'; ctx.restore(); ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); write(txt, 0, 4, (p - .3) / .5, { size: h * .45 }); ctx.restore(); }
function bubble(cx, cy, rx, ry, tail, p, fill = '#FFFFFF') {
  const b = ellipseP(cx, cy, rx, ry, { turn: 1, start: 0 });
  if (p > 0) fillPoly(b, fill, clamp(p * 3) * .92);
  stroke(b, p / .8, { w: 5, closed: true });
  if (tail && p > .7) tail.forEach(([x, y, r], i) => { const k = clamp((p - .7) / .3 * 3 - i); if (k > 0) { circleFill(x, y, r * k, fill); stroke(ellipseP(x, y, r * k, r * k, { turn: 1, start: 0 }), 1, { w: 4, closed: true, passes: 1 }); } });
}
function lockIcon(cx, cy, s, p, color = C.ink) {
  const body = rectP(cx - 40 * s, cy - 10 * s, 80 * s, 64 * s);
  if (p > 0) fillPoly(body.slice(0, 4), C.gold, clamp(p * 3));
  parts([{ pts: quad([cx - 26 * s, cy - 10 * s], [cx, cy - 78 * s], [cx + 26 * s, cy - 10 * s], 16) }, { pts: body }], p, { w: 6, color });
  if (p > .9) { circleFill(cx, cy + 16 * s, 7 * s, C.ink); stroke([[cx, cy + 18 * s], [cx, cy + 34 * s]], 1, { w: 5, passes: 1 }); }
}
function folderP(x, y, w, h) { return [[x, y + 26], [x, y], [x + w * .36, y], [x + w * .44, y + 26], [x + w, y + 26], [x + w, y + h], [x, y + h]]; }
function stamp(txt, cx, cy, ang, t0, color = C.red, size = 80, key) {
  if (T < t0) return; mark(key || ('stamp' + txt + t0), t0, 'stamp');
  const k = P(T, t0, t0 + .18), sc = lerp(1.8, 1, eo(k));
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy); ctx.rotate(ang); ctx.scale(sc, sc);
  ctx.font = `400 ${size}px ${MARK}`; const w = ctx.measureText(txt).width + 40, h = size * 1.25;
  ctx.globalCompositeOperation = 'multiply'; ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 14); ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 6); ctx.restore();
}
function domeBuilding(cx, by, sc, p, color = C.ink) {
  ctx.save(); ctx.translate(cx, by); ctx.scale(sc, sc); const w = 5.5 / sc;
  const L = [{ pts: rectP(-150, -26, 300, 26) }, { pts: rectP(-130, -176, 260, 22) }];
  [-100, -60, -20, 20, 60, 100].forEach(dx => L.push({ pts: [[dx - 8, -154], [dx - 8, -26]] }, { pts: [[dx + 8, -154], [dx + 8, -26]] }));
  L.push({ pts: [[-140, -176], [0, -226], [140, -176]] }, { pts: rectP(-70, -262, 140, 36) }, { pts: Array.from({ length: 25 }, (_, i) => { const a = Math.PI + i / 24 * Math.PI; return [Math.cos(a) * 66, -262 + Math.sin(a) * 74]; }) }, { pts: [[0, -336], [0, -372]] });
  const fillA = clamp(p * 3); fillPoly([[-150, 0], [-150, -176], [0, -226], [150, -176], [150, 0]], '#FFFFFF', fillA * .7); fillPoly(Array.from({ length: 25 }, (_, i) => { const a = Math.PI + i / 24 * Math.PI; return [Math.cos(a) * 66, -262 + Math.sin(a) * 74]; }), '#FFFFFF', fillA * .7);
  parts(L, p, { w, color }); ctx.restore();
}
function calendar(cx, cy, w, h, top, big, p, color = C.red) {
  const r = rectP(cx - w / 2, cy - h / 2, w, h);
  if (p > 0) { fillPoly(r.slice(0, 4), '#FFFFFF', clamp(p * 3)); fillPoly([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy - h / 2 + h * .3], [cx - w / 2, cy - h / 2 + h * .3]], color, clamp(p * 3)); }
  stroke(r, p, { w: 5 });
  [-.25, .25].forEach(k => stroke([[cx + k * w, cy - h / 2 - 16], [cx + k * w, cy - h / 2 + 14]], (p - .3) / .3, { w: 6, passes: 1 }));
  write(top, cx, cy - h / 2 + h * .16, (p - .5) / .3, { size: h * .2, color: '#FFFFFF' });
  write(big, cx, cy + h * .17, (p - .6) / .4, { size: Math.min(h * .42, w * 1.25 / big.length) });
}
function clockFace(cx, cy, r, p, spin) {
  const c = ellipseP(cx, cy, r, r, { turn: 1.05 }); if (p > 0) fillPoly(c, '#FFFFFF', clamp(p * 3));
  stroke(c, p, { w: 6 });
  if (p > .6) { const a1 = spin * Math.PI * 2 - Math.PI / 2, a2 = spin * Math.PI * 2 / 12 - Math.PI / 2; stroke([[cx, cy], [cx + Math.cos(a1) * r * .75, cy + Math.sin(a1) * r * .75]], 1, { w: 5, passes: 1 }); stroke([[cx, cy], [cx + Math.cos(a2) * r * .5, cy + Math.sin(a2) * r * .5]], 1, { w: 7, passes: 1 }); circleFill(cx, cy, 7, C.ink); }
}
function bigQ(x, y, size, p, color = C.ink) { write('?', x, y, p, { size, color }); }
function burst(cx, cy, r, p, color = C.orange) { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; stroke([[cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], p * 10 - i * .6, { w: 6, color, passes: 1 }); } }
function bag(cx, cy, s, p, label = '$') {
  const b = quad([cx - 70 * s, cy - 40 * s], [cx - 110 * s, cy + 90 * s], [cx, cy + 90 * s], 12).concat(quad([cx, cy + 90 * s], [cx + 110 * s, cy + 90 * s], [cx + 70 * s, cy - 40 * s], 12));
  if (p > 0) fillPoly(b, '#E8D7B0', clamp(p * 3));
  parts([{ pts: b, closed: true }, { pts: [[cx - 50 * s, cy - 40 * s], [cx - 30 * s, cy - 70 * s], [cx + 30 * s, cy - 70 * s], [cx + 50 * s, cy - 40 * s]] }], p, { w: 5 });
  write(label, cx, cy + 32 * s, (p - .7) / .3, { size: 64 * s, color: C.green });
}
function speedLines(x, y, dir, p) { for (let i = 0; i < 3; i++) stroke([[x, y + i * 26 - 26], [x - dir * (60 + i * 15), y + i * 26 - 26]], p * 3 - i, { w: 5, color: C.pencil, passes: 1 }); }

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


// =====================================================================
// SCENES
// =====================================================================
function scene0() { // the copycat fund
  // hook — on screen from frame 0
  const ho = 1 - P(T, 1.0, 1.3);
  withA(ho, () => {
    write('CONGRESS JUST VOTED', 540, 520, 1, { size: 74 });
    write('TO STOP ITSELF', 540, 640, 1, { size: 112, color: C.red });
    stroke(quad([190, 712], [540, 698], [890, 710]), D('hookU', .3, .4), { color: C.red, w: 8 });
    write('...SORT OF?', 540, 800, D('hookS', .55, .35, 'write'), { size: 64, color: C.blue });
  });
  const f0 = 1.1, money = ws('money'), copies = ws('copies'), stocks = ws('stocks', 3), buys = ws('buys'), why = ws('why'), know = ws('know'), rest = ws('rest'), voted = ws('voted', 11), stop = ws('stop'), sortof = ws('sort', 13);
  // piggy fund (exits when the "rest of us" arrive)
  const pigOut = P(T, rest - .5, rest);
  const pigX = 770 + eio(pigOut) * 520;
  const hop = (T > buys + .1 && T < buys + .6) ? Math.sin(P(T, buys + .1, buys + .6) * Math.PI) * 30 : 0;
  piggy(pigX, 960, 1.05, { p: D('pig', f0, .7), hop });
  write('FUND', pigX - 10, 860 - hop, D('pigT', f0 + .5, .4, 'write'), { size: 40, color: '#B4436A' });
  for (let i = 0; i < 3; i++) { const t0 = money - .25 + i * .22; const k = P(T, t0, t0 + .32); if (k > 0 && k < 1) coin(pigX - 4, lerp(380, 770, k * k), 26); if (k >= 1) mark('coin' + i, t0 + .32, 'coin'); }
  // congressman
  const lift = eo(P(T, stocks - .1, stocks + .35));
  const shrug = eo(P(T, sortof - .1, sortof + .3)), surprise = eo(P(T, stop - .1, stop + .25)) * (1 - shrug);
  const h = person(290, 985, 1.05, { p: D('pol0', copies - .4, .9), armR: lerp(.25, 2.5, lift) * (1 - surprise - shrug) + 2.7 * surprise + 1.3 * shrug, elbR: lerp(.2, -.3, lift), armL: .2 + 2.7 * surprise + 1.3 * shrug, elbL: shrug * -1.2, mood: surprise > .5 ? 'o' : 'smile', seed: 3 });
  write('CONGRESS', 290, 590, D('polT', copies, .4, 'write'), { size: 40, color: C.blue, alpha: 1 - P(T, why - .3, why) });
  // stock card + copy
  const cardA = 1 - P(T, voted - .4, voted);
  if (lift > 0) stockCard(h.rh[0], h.rh[1] - 30, 1, cardA, D('card0', stocks - .1, .4));
  const pc = D('card1', ws('congress', 4) + .25, .4);
  if (pigOut < 1) stockCard(pigX + 10, 720 - hop, 1, cardA * (1 - pigOut), pc);
  arrow(400, 600, pigX - 90, 660, D('copyA', buys - .15, .45), { color: C.green, w: 6, alpha: 1 - P(T, why - .3, why) }, -.15);
  write('COPIES!', 560, 560, D('copyT', buys + .2, .35, 'write'), { size: 42, color: C.green, alpha: 1 - P(T, why - .3, why) });
  // why? -> secrets
  write('?', 560, 470, D('why', why - .05, .3, 'write'), { size: 150, color: C.red, alpha: 1 - P(T, know - .55, know - .3) });
  const bA = fade(know - .3, voted - .5);
  withA(bA, () => { bubble(560, 470, 190, 105, [[400, 600, 16], [370, 640, 10]], D('bub', know - .3, .5)); lockIcon(480, 480, .9, D('lock', know, .5)); write('SECRETS', 620, 470, D('secT', ws('secrets') + .1, .4, 'write'), { size: 44, color: C.red }); });
  // the rest of us: three regular folks walk in
  const pin = P(T, rest - .4, rest + .5), pOut = P(T, voted - .5, voted - .1);
  [[680, 1], [800, 2], [920, 3]].forEach(([fx, k]) => { if (pin <= 0) return; const x = lerp(fx + 520, fx, eio(pin)); person(x, 985, .62, { kind: 'reg', walk: pin > 0 && pin < 1 ? T * 11 + k : null, mood: 'worry', seed: k + 5, alpha: 1 - pOut, armL: .15, armR: .15 }); write('?', x, 740 - Math.sin(T * 4 + k) * 5, D('q' + k, ws("don't", 9) + k * .1, .25, 'write'), { size: 50, color: C.red, alpha: 1 - pOut }); });
  if (pin > 0 && pin < 1) mark('steps0', rest - .4, 'steps');
  // stop... sort of
  const sp = D('stop', voted - .1, .6), tilt = shrug > 0 ? Math.sin(P(T, sortof, sortof + .6) * Math.PI) * .15 + eo(P(T, sortof, sortof + .5)) * .42 : 0;
  stopSign(720, 990, 105, tilt, sp);
  write('SORT OF...', 760, 470, D('sortT', sortof, .5, 'write'), { size: 56, color: C.blue });
  if (T > sortof) mark('boing0', sortof, 'boing');
  bigQ(560, 470, 150, 0);
}
function scene1() { // what a stock is
  const qr = ws('quick'), tiny = ws('tiny'), comp = ws('company', 17), well = ws('well'), your = ws('your', 19), more = ws('more', 19.5);
  sticky(540, 410, 440, 92, 'QUICK REMINDER', D('sticky', qr - .1, .5, 'pop'));
  const cx = 470, cy = 700, R = 190, grow = 1 + .16 * eb(P(T, well - .1, well + .5));
  const a0 = -.5, a1 = .55; // the slice that leaves
  const out = eio(P(T, tiny - .1, tiny + .55)), sg = 1 + .22 * eb(P(T, your, your + .5));
  const pz = D('pizza', ws('a', 16) - .05, .8);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(grow, grow);
  const pie = []; for (let i = 0; i <= 40; i++) { const a = a1 + i / 40 * (Math.PI * 2 - (a1 - a0)); pie.push([Math.cos(a) * R, Math.sin(a) * R]); } pie.push([0, 0]);
  if (pz > 0) { fillPoly(pie, '#F7C873', clamp(pz * 3)); fillPoly(pie.map(([x, y]) => [x * .86, y * .86]), '#E9774B', clamp(pz * 3) * .55); }
  stroke(pie, pz, { w: 6, closed: true });
  for (let i = 1; i < 6; i++) { const a = a1 + i / 6 * (Math.PI * 2 - (a1 - a0)); stroke([[0, 0], [Math.cos(a) * R, Math.sin(a) * R]], pz * 6 - i, { w: 4, passes: 1 }); }
  [[-80, -60], [40, -110], [-30, 90], [70, 80], [-120, 40], [-10, -10]].forEach(([x, y], i) => { if (pz > .5 + i * .07) circleFill(x, y, 17, '#C0392B'); });
  ctx.restore();
  // the slice
  const sx = cx + out * 190, sy = cy + out * 40;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(grow * sg, grow * sg);
  const sl = [[0, 0]]; for (let i = 0; i <= 10; i++) { const a = a0 + i / 10 * (a1 - a0); sl.push([Math.cos(a) * R, Math.sin(a) * R]); }
  if (pz > 0) { fillPoly(sl, '#F7C873', clamp(pz * 3)); fillPoly(sl.map(([x, y]) => [x * .86, y * .86]), '#E9774B', clamp(pz * 3) * .55); if (pz > .9) circleFill(120, 10, 17, '#C0392B'); }
  stroke(sl, pz, { w: 6, closed: true, color: out > .5 ? C.green : C.ink });
  ctx.restore();
  write('COMPANY', cx, 960, D('compT', comp, .45, 'write'), { size: 50 });
  write('1 STOCK', sx + 120, sy + 230, D('stockT', tiny + .35, .4, 'write'), { size: 44, color: C.green });
  // price tag on the slice
  const tag = D('tag', your - .2, .35, 'pop');
  if (tag > 0) { const tx = sx + 110, ty = sy - 175; withA(tag, () => { const r = rectP(tx - 70, ty - 34, 140, 68); fillPoly(r.slice(0, 4), '#FFFFFF'); stroke(r, 1, { w: 5 }); stroke([[sx + 80, sy - 40], [tx - 60, ty + 10]], 1, { w: 3, color: C.pencil, passes: 1 });
    write('$10', tx, ty + 2, 1, { size: 46, alpha: 1 - P(T, more - .05, more + .1) });
    write('$15', tx, ty + 2, D('p15', more, .35, 'write'), { size: 50, color: C.green }); }); }
  if (T > well) burst(cx, cy, 280 * grow, D('burst1', well, .5), C.gold);
  arrow(150, 900, 150, 600, D('upA', well, .5), { color: C.green, w: 9 });
}
function scene2() { // congress makes the rules, finds out first
  const pr = ws('problem'), rules = ws('rules'), find = ws('find'), ev = ws('everyone', 25);
  write('THE PROBLEM', 540, 400, D('probT', pr - .1, .5, 'write'), { size: 70, color: C.red });
  stroke(quad([330, 448], [540, 440], [750, 446]), D('probU', pr + .4, .3), { color: C.red, w: 7 });
  const hold = eo(P(T, rules - .2, rules + .2));
  const h = person(300, 990, 1.05, { p: D('pol2', ws('congress', 22) - .1, .7), armR: lerp(.2, 1.15, hold), elbR: lerp(.2, 1.4, hold), armL: lerp(.2, 1.15, hold), elbL: lerp(.2, 1.4, hold), seed: 4, mood: T > find + .3 ? 'grin' : 'smile' });
  const bk = D('book', rules - .15, .45, 'pop');
  if (bk > 0) { const bx = 300, by = 790; withA(1, () => { const r = rectP(bx - 75, by - 55, 150, 110); fillPoly(r.slice(0, 4), C.blue, clamp(bk * 3)); stroke(r, bk, { w: 6 }); write('RULES', bx, by + 4, (bk - .5) / .5, { size: 36, color: '#FFFFFF' }); }); }
  // big news flies to congress first
  const fl = eio(P(T, find - .25, find + .45));
  if (fl > 0) { const ex = lerp(980, 420, fl), ey = lerp(470, 650, fl) - Math.sin(fl * Math.PI) * 120; withA(1 - P(T, find + .9, find + 1.2), () => { const r = rectP(ex - 60, ey - 40, 120, 80); fillPoly(r.slice(0, 4), '#FFFFFF'); stroke(r, 1, { w: 5 }); stroke([[ex - 60, ey - 40], [ex, ey + 6], [ex + 60, ey - 40]], 1, { w: 4, passes: 1 }); write('BIG NEWS', ex, ey - 64, 1, { size: 28, font: HAND, color: C.red }); }); }
  if (T > find + .45) write('!', 380, 640, D('bang2', find + .45, .2, 'write'), { size: 90, color: C.red });
  write('KNOWS FIRST', 300, 520, D('firstT', ws('before', 25), .45, 'write'), { size: 40, color: C.green });
  // everyone else, later
  const pin = P(T, ev - .5, ev + .3);
  [[690, 1], [810, 2], [930, 3]].forEach(([fx, k]) => { if (pin <= 0) return; const x = lerp(fx + 520, fx, eio(pin)); person(x, 990, .6, { kind: 'reg', walk: pin > 0 && pin < 1 ? T * 11 + k : null, mood: 'flat', seed: k + 9, armL: .15, armR: .15 }); });
  if (pin > 0 && pin < 1) mark('steps2', ev - .5, 'steps');
  clockFace(760, 640, 50, D('clk2', ev + .2, .45), T * .5);
  write('EVERYONE ELSE', 800, 520, D('laterT', ev + .3, .45, 'write'), { size: 36, color: C.red }); write('LATER', 880, 645, D('laterT2', ev + .7, .35, 'write'), { size: 36, color: C.red });
}
function scene3() { // buy early, make money
  const t0 = ws('that', 26.9), buy = ws('buy', 27.5), early = ws('early'), money = ws('money', 29), know = ws('know', 30);
  const x0 = 120, x1 = 950, base = 980, top = 400;
  parts([{ pts: [[x0, top], [x0, base]] }, { pts: [[x0, base], [x1, base]] }], D('ax3', t0 - .1, .5), { w: 6 });
  write('PRICE', x0 + 60, top + 10, D('ax3T', t0 + .2, .3, 'write'), { size: 30, font: HAND, color: C.pencil });
  write('TIME →', x1 - 70, base + 36, D('ax3T2', t0 + .3, .3, 'write'), { size: 28, font: HAND, color: C.pencil });
  const flat = [[x0 + 20, 860], [300, 850], [420, 865], [560, 855]], jump = [[560, 855], [610, 520], [720, 500], [830, 470], [930, 450]];
  stroke(flat, D('flat3', t0 + .2, .8), { w: 8, color: C.ink });
  stroke(jump, D('jump3', money - .2, .6), { w: 8, color: C.green });
  // mini congressman buying early
  const mb = D('mini3', buy - .25, .5);
  const h = person(380, 845, .5, { p: mb, armR: lerp(.2, 2.4, eo(P(T, buy, buy + .3))), elbR: -.2, seed: 6, mood: T > money ? 'grin' : 'smile' });
  if (T > buy) { const k = popS(buy); withA(clamp(k), () => { ctx.save(); ctx.translate(h.rh[0], h.rh[1] - 30); ctx.scale(k * .8, k * .8); const r = rectP(-55, -30, 110, 60); fillPoly(r.slice(0, 4), C.green); stroke(r, 1, { w: 5 }); write('BUY', 0, 3, 1, { size: 36, color: '#FFFFFF' }); ctx.restore(); }); mark('pop3', buy, 'pop'); }
  write('EARLY', 380, 920, D('earlyT', early, .4, 'write'), { size: 40, color: C.blue });
  // news goes public
  stroke([[585, 420], [585, base - 6]], D('pub3', money - .5, .35), { w: 4, color: C.pencil, passes: 1 });
  write('NEWS GOES PUBLIC', 585, 400, D('pubT', money - .4, .5, 'write'), { size: 30, font: HAND, color: C.pencil });
  bag(820, 640, .9, D('bag3', ws('off', 29.5) - .1, .5));
  write('+$$$', 820, 790, D('plus3', know - .1, .4, 'write'), { size: 54, color: C.green });
}
function scene4() { // illegal vs allowed
  const sec = ws('secret', 32), ill = ws('illegal'), but = ws('but', 35), allowed = ws('allowed'), buy = ws('buy', 36.5), sell = ws('sell', 37), every = ws('everybody', 38);
  const mv = eio(P(T, but - .1, but + .5)); // folder shrinks to the corner
  ctx.save(); ctx.translate(lerp(540, 250, mv), lerp(620, 470, mv)); ctx.scale(lerp(1, .55, mv), lerp(1, .55, mv)); ctx.translate(-540, -620);
  const fl = folderP(360, 500, 360, 250), pf = D('fold4', ws('using') - .1, .6);
  if (pf > 0) fillPoly(fl, '#F3E2B8', clamp(pf * 2)); stroke(fl, pf, { closed: true, w: 6 });
  write('TOP SECRET', 540, 640, D('ts4', sec, .45, 'write'), { size: 46, color: C.ink });
  stamp('ILLEGAL', 540, 640, -.18, ill, C.red, 90, 'st4');
  ctx.restore();
  // allowed to trade
  write('BUT ALLOWED:', 640, 450, D('allowT', allowed - .1, .45, 'write'), { size: 50, color: C.green });
  stroke(check(870, 445, 70), D('allowC', allowed + .3, .3), { color: C.green, w: 10 });
  const bx = 540, by = 760, pb = D('box4', ws('still', 35.5), .5);
  const r = rectP(bx - 120, by - 70, 240, 140); if (pb > 0) fillPoly(r.slice(0, 4), '#FFFFFF', clamp(pb * 3)); stroke(r, pb, { w: 6 });
  const press = (t0) => T > t0 && T < t0 + .25 ? 6 : 0;
  if (pb > .5) { const k = clamp((pb - .5) * 2); withA(k, () => { [[bx - 55, C.green, 'BUY', buy], [bx + 55, C.red, 'SELL', sell]].forEach(([x, col, lbl, t0]) => { circleFill(x, by + press(t0) + (press(t0) ? 0 : 0), 40, col); if (T > t0 && T < t0 + .3) circleFill(x, by, 50, col, .25); stroke(ellipseP(x, by + press(t0), 40, 40, { turn: 1 }), 1, { w: 5, passes: 1 }); write(lbl, x, by + 72, 1, { size: 28, font: HAND }); }); }); }
  if (T > buy) mark('click4a', buy, 'click'); if (T > sell) mark('click4b', sell, 'click'); if (T > every + .2) mark('click4c', every + .3, 'click');
  const reach = eo(P(T, buy - .3, buy)) - eo(P(T, sell + .3, sell + .6)) * .6;
  person(240, 990, .95, { p: D('pol4', allowed - .2, .7), armR: lerp(.2, 1.35, clamp(reach)), elbR: .1, seed: 7, mood: 'grin' });
  write('CONGRESS', 240, 650, D('c4T', allowed + .2, .35, 'write'), { size: 34, color: C.blue });
  const pin = P(T, every - .55, every + .2);
  person(lerp(1250, 840, eio(pin)), 990, .95, { kind: 'reg', walk: pin > 0 && pin < 1 ? T * 11 : null, armL: pin >= 1 ? lerp(.2, 1.35, eo(P(T, every + .1, every + .35))) : .2, elbL: .1, seed: 8 });
  if (pin > 0 && pin < 1) mark('steps4', every - .55, 'steps');
  write('EVERYONE', 840, 650, D('e4T', every + .2, .35, 'write'), { size: 34, color: C.orange });
}
function scene5() { // the vote + who it covers
  const house = ws('house', 40), n1 = ws('296'), n2 = ws('126'), ban = ws('ban', 43), notj = ws('not', 44), cong = ws('congress', 45), pres = ws('president', 46.5), vice = ws('vice'), sup = ws('supreme'), hus = ws('husbands'), wiv = ws('wives'), kids = ws('kids');
  const up = eio(P(T, notj - .3, notj + .4)); // scoreboard shrinks to top
  ctx.save(); ctx.translate(540, lerp(640, 405, up)); ctx.scale(lerp(1, .5, up), lerp(1, .5, up)); ctx.translate(-540, -640);
  write('THE HOUSE VOTED', 540, 420, D('hv5', house - .1, .5, 'write'), { size: 60, alpha: 1 - up });
  const cy = 1 + 0;
  [[330, C.green, 'YES', n1, 296], [750, C.red, 'NO', n2, 126]].forEach(([x, col, lbl, t0, n]) => {
    const pb = D('sb' + lbl, t0 - .35, .4); const r = rectP(x - 160, 500, 320, 260);
    if (pb > 0) fillPoly(r.slice(0, 4), '#FFFFFF', clamp(pb * 3)); stroke(r, pb, { w: 6, color: col });
    write(lbl, x, 545, (pb - .4) / .4, { size: 50, color: col });
    if (T > t0) { const v = Math.round(n * eo(P(T, t0, t0 + .9))); write(String(v), x, 670, 1, { size: 130, color: col }); EV['count' + lbl] = EV['count' + lbl] || { t0, t1: t0 + .9, kind: 'count' }; }
  });
  ctx.restore();
  // gavel
  const gv = fade(ban - .5, notj - .2, .25);
  if (gv > 0) withA(gv, () => {
    const px = 770, py = 925, hit = P(T, ban - .18, ban), a = lerp(-.45, -1.5, eio(hit)) + (T > ban ? Math.sin(P(T, ban, ban + .35) * Math.PI) * .14 : 0);
    const blk = rectP(px - 280, py + 20, 190, 40); fillPoly(blk.slice(0, 4), '#8A5A2B'); stroke(blk, 1, { w: 5 });
    ctx.save(); ctx.translate(px, py); ctx.rotate(a);
    const hdl = rectP(-9, -175, 18, 175); fillPoly(hdl.slice(0, 4), '#C08A52'); stroke(hdl, 1, { w: 5 });
    const hd = rectP(-80, -232, 160, 64); fillPoly(hd.slice(0, 4), '#7A4A22'); stroke(hd, 1, { w: 6 }); stroke([[-50, -232], [-50, -168]], 1, { w: 4, passes: 1 }); stroke([[50, -232], [50, -168]], 1, { w: 4, passes: 1 });
    ctx.restore();
    if (T > ban) { burst(px - 190, py + 10, 130, P(T, ban, ban + .25)); mark('gavel5', ban, 'gavel'); } });
  write('BANNED!', 300, 800, D('ban5', ban + .05, .3, 'write'), { size: 66, color: C.red, alpha: 1 - P(T, notj - .2, notj + .1) });
  // lineup
  const row = [[170, 'pol', cong, 'CONGRESS', 21], [390, 'pres', pres, 'PRESIDENT', 22], [610, 'pres', vice, 'VICE PRES.', 23], [830, 'judge', sup, 'JUSTICES', 24]];
  row.forEach(([x, kind, t0, lbl, sd]) => { const p = D('line' + sd, t0 - .15, .55); person(x, 800, .74, { p, kind, seed: sd, mood: 'smile', armL: .15, armR: .15, hair: kind === 'judge' ? '#9AA0AA' : C.ink }); write(lbl, x, 530, D('lineT' + sd, t0 + .1, .35, 'write'), { size: 30, color: C.blue }); });
  [[400, 'reg', hus, .6, 31], [560, 'reg', wiv, .58, 32], [710, 'kid', kids, .44, 33]].forEach(([x, kind, t0, s, sd]) => person(x, 1000, s, { p: D('fam' + sd, t0 - .1, .45), kind, seed: sd, armL: .3, armR: .3, mood: 'grin' }));
  write('+ FAMILIES', 860, 930, D('famT', kids + .2, .4, 'write'), { size: 36, color: C.orange });
}
function scene6() { // both parties agreed
  const sp = ws('surprising'), both = ws('both', 55), agr = ws('agreed'), n1 = ws('171'), n2 = ws('125'), yes = ws('yes', 61);
  write('THE SURPRISING PART?', 540, 400, D('sp6', sp - .05, .6, 'write'), { size: 54 });
  const walkIn = P(T, both - .5, agr - .25), hf = eo(P(T, agr - .2, agr + .1)) * (1 - eo(P(T, agr + .8, agr + 1.2)));
  const ex = lerp(-260, 330, eio(walkIn)), dx = lerp(1340, 760, eio(walkIn)), wk = walkIn > 0 && walkIn < 1 ? T * 9 : null;
  if (walkIn > 0 && walkIn < 1) mark('steps6', both - .5, 'steps');
  elephant(ex, 880, .95, { walk: wk, trunk: hf });
  donkey(dx, 880, .95, { face: -1, walk: wk, hoof: hf });
  if (T > agr) { burst(545, 640, 110, D('hf6', agr, .3)); mark('clap6', agr - .02, 'clap'); }
  write('AGREED!', 545, 520, D('agT', agr + .1, .4, 'write'), { size: 64, color: C.green });
  write('171', 330, 925, D('n171', n1, .4, 'write'), { size: 64, color: C.red }); write('Republicans', 330, 975, D('n171t', n1 + .3, .35, 'write'), { size: 30, font: HAND, color: C.red });
  write('125', 760, 925, D('n125', n2, .4, 'write'), { size: 64, color: C.blue }); write('Democrats', 760, 975, D('n125t', n2 + .3, .35, 'write'), { size: 30, font: HAND, color: C.blue });
  stroke(check(250, 600, 80), D('ck6a', yes - .2, .3), { color: C.green, w: 12 }); stroke(check(840, 600, 80), D('ck6b', yes, .3), { color: C.green, w: 12 });
}
function scene7() { // why now: January, Dems take the House, GOP rushes
  const why = ws('why', 62), jan = ws('january'), dem = ws('democrats', 65), ctrl = ws('control'), goals = ws('goals'), rep = ws('republicans', 70), hur = ws('hurried'), first = ws('first', 72);
  write('WHY NOW?', 540, 400, D('wn7', why - .05, .5, 'write'), { size: 70, color: C.red, alpha: 1 - P(T, goals - .7, goals - .4) });
  const dim = 1 - .55 * P(T, rep - .3, rep);
  withA(dim, () => {
    calendar(210, 610, 210, 200, 'JAN', '2027', D('cal7', jan - .2, .6));
    domeBuilding(700, 860, .95, D('house7', dem - .2, .9));
    write('THE HOUSE', 700, 900, D('house7T', ws('house', 66.5), .4, 'write'), { size: 34, font: HAND });
    // DEMS flag planted on top
    const fp = D('flag7', ctrl - .1, .5); const fx = 700, fy = 860 - 372 * .95; const wave = Math.sin(T * 5) * 6;
    stroke([[fx, fy], [fx, fy - 110]], fp / .4, { w: 6 });
    if (fp > .4) { const fl = [[fx, fy - 110], [fx + 120, fy - 98 + wave], [fx + 118, fy - 48 + wave], [fx, fy - 58]]; fillPoly(fl, C.blue, clamp((fp - .4) * 3)); stroke(fl, (fp - .4) / .6, { w: 5, closed: true }); write('DEMS', fx + 60, fy - 78 + wave * .6, (fp - .7) / .3, { size: 32, color: '#FFFFFF' }); }
    const gp = D('goal7', goals - .45, .5); bubble(330, 820, 150, 70, null, gp); write('STOCK BAN', 330, 812, (gp - .5) / .5, { size: 38, color: C.blue }); if (gp > .9) { stroke(ellipseP(450, 760, 30, 30), 1, { w: 4, color: C.gold }); write('★', 450, 762, 1, { size: 40, color: C.gold }); }
    stroke([[400, 870], [470, 860]], 0);
  });
  // elephant race
  const run = P(T, hur - .5, first - .05), x = lerp(-200, 720, eio(run)), wk = run > 0 && run < 1 ? T * 14 : null;
  if (run > 0 && run < 1) mark('run7', hur - .5, 'steps');
  if (run > 0) { elephant(x, 1005, .55, { walk: wk, trunk: .9 }); const px = x + 120, py = 1005 - 165; withA(1, () => { const r = rectP(px - 52, py - 70, 104, 64); fillPoly(r.slice(0, 4), '#FFFFFF'); stroke(r, 1, { w: 4 }); write('OUR', px, py - 50, 1, { size: 20, font: HAND, color: C.red }); write('VERSION', px, py - 26, 1, { size: 20, font: HAND, color: C.red }); }); if (wk != null) speedLines(x - 90, 900, 1, 1); }
  // finish flag
  const ff = D('fin7', rep, .5); stroke([[900, 1005], [900, 820]], ff / .5, { w: 6 }); if (ff > .5) { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2 === 0) fillPoly(rectP(900 + c * 22, 820 + r * 20, 22, 20).slice(0, 4), C.ink, clamp((ff - .5) * 2)); stroke(rectP(900, 820, 88, 60), (ff - .5) / .5, { w: 4 }); }
  if (T > first) { const k = popS(first); withA(clamp(k), () => { ctx.save(); ctx.translate(905, 735); ctx.scale(k, k); ctx.rotate(-.12); circleFill(0, 0, 58, C.gold); stroke(ellipseP(0, 0, 58, 58, { turn: 1 }), 1, { w: 5 }); write('1ST!', 0, 4, 1, { size: 40, color: C.red }); ctx.restore(); }); mark('pop7', first, 'pop'); }
}
function scene8() { // the catch
  const rem = ws('remember'), sortof = ws('sort', 74), catchW = ws('catch'), nob = ws('nobody', 76), alr = ws('already', 78.5), cant = ws("can't", 80), newW = ws('new', 81);
  const s1 = fade(rem - .2, catchW - .3, .3);
  withA(s1, () => { stopSign(540, 900, 100, eo(P(T, sortof - .1, sortof + .4)) * .42, D('stop8', rem - .2, .5)); write('SORT OF...', 560, 420, D('sort8', sortof, .45, 'write'), { size: 56, color: C.blue }); });
  if (T > sortof) mark('boing8', sortof, 'boing');
  // the catch: fishing hook drops in, then lifts out
  const hd = eo(P(T, catchW - .45, catchW)) * (1 - eio(P(T, nob - .2, nob + .3)));
  if (hd > 0) { const y = lerp(250, 640, hd); stroke([[540, 250], [540, y - 60]], 1, { w: 3, color: C.pencil, passes: 1 }); stroke(quad([540, y - 60], [540, y + 30], [500, y + 30], 10).concat(quad([500, y + 30], [470, y + 30], [474, y - 10], 8)), 1, { w: 9, color: '#6B7280' }); write('THE CATCH', 540, y + 110, D('catchT', catchW, .4, 'write'), { size: 64, color: C.red, alpha: hd }); }
  // keeps old stocks
  const hug = eo(P(T, nob, nob + .4));
  person(300, 990, 1.0, { p: D('pol8', nob - .2, .6), armL: lerp(.2, .9, hug), elbL: lerp(.2, 1.6, hug), armR: lerp(.2, .9, hug) + .35 * eio(P(T, cant - .6, cant - .2)) * (1 - eio(P(T, cant + .1, cant + .4))), elbR: lerp(.2, 1.6, hug), seed: 11, mood: T > cant ? 'worry' : 'grin' });
  const bxp = D('box8', nob + .1, .45);
  if (bxp > 0) { const r = rectP(220, 760, 160, 120); fillPoly(r.slice(0, 4), '#E8D7B0', clamp(bxp * 3)); stroke(r, bxp, { w: 6 }); for (let i = 0; i < 3; i++) if (bxp > .6) stockCard(250 + i * 50, 745 - i * 8, .45, 1, 1); write('MY STOCKS', 300, 830, (bxp - .6) / .4, { size: 26, font: HAND }); }
  write('KEEP', 300, 560, D('keep8', alr - .1, .4, 'write'), { size: 64, color: C.green }); stroke(check(400, 555, 60), D('keepC', alr + .25, .3), { color: C.green, w: 10 });
  // can't buy new
  const np = D('new8', ws('they', 80) - .2, .5);
  if (np > 0) { const r = rectP(640, 700, 260, 190); fillPoly(r.slice(0, 4), '#FFFFFF', clamp(np * 3)); stroke(r, np, { w: 6 }); write('NEW STOCKS', 770, 740, (np - .4) / .4, { size: 34, font: HAND }); for (let i = 0; i < 3; i++) if (np > .6) stockCard(690 + i * 80, 820, .6, 1, 1); }
  const xp = D('x8', cant, .35); stroke([[630, 680], [910, 910]], xp * 2, { w: 14, color: C.red }); stroke([[910, 680], [630, 910]], xp * 2 - 1, { w: 14, color: C.red });
  write('NO NEW BUYS', 745, 560, D('nn8', newW, .45, 'write'), { size: 46, color: C.red });
}
function scene9() { // stricter version lost
  const dem = ws('democrats', 82.5), every = ws('everything'), str = ws('stricter'), n1 = ws('242'), n2 = ws('177'), lost = ws('lost'), need = ws('needed'), two = ws('2');
  const dimD = 1 - .5 * P(T, str - .3, str);
  withA(dimD, () => { donkey(250, 1000, .62, { p: D('dk9', dem - .2, .7), seed: 12 });
    const sp = D('sign9', ws('sell', 83.5) - .2, .5); stroke([[200, 860], [200, 560]], sp / .4, { w: 7, color: '#9A6B3A' }); if (sp > .4) { const r = rectP(80, 440, 300, 130); fillPoly(r.slice(0, 4), '#FFFFFF', clamp((sp - .4) * 3)); stroke(r, (sp - .4) / .6, { w: 6, color: C.blue }); write('SELL IT', 230, 482, (sp - .6) / .3, { size: 40, color: C.blue }); write('ALL!', 230, 530, (sp - .75) / .25, { size: 44, color: C.blue }); } });
  // bar chart
  const x0 = 470, base = 985, scale = 1.3; // px per vote
  parts([{ pts: [[x0, 440], [x0, base]] }, { pts: [[x0, base], [950, base]] }], D('ax9', str - .1, .5), { w: 6 });
  [[540, 242, n1, C.green, 'YES'], [720, 177, n2, C.red, 'NO']].forEach(([x, n, t0, col, lbl]) => {
    const g = eb(P(T, t0 - .1, t0 + .6)); if (g <= 0) return; const h = n * scale * g; const r = [[x, base], [x, base - h], [x + 130, base - h], [x + 130, base]];
    hatch(r, 1, { color: col, gap: 13, alpha: .7, w: 4, seed: x }); stroke(r, 1, { w: 6 }); if (h > 90) { [[base - h + 48, 50, String(Math.round(n * Math.min(1, g)))], [base - 32, 30, lbl]].forEach(([yy, sz, tx]) => { ctx.save(); ctx.font = `400 ${sz}px ${MARK}`; const tw = ctx.measureText(tx).width + 18; ctx.fillStyle = 'rgba(246,241,230,.92)'; ctx.beginPath(); ctx.roundRect(x + 65 - tw / 2, yy - sz * .62, tw, sz * 1.24, 8); ctx.fill(); ctx.restore(); write(tx, x + 65, yy, 1, { size: sz, color: col }); }); }
    if (!EV['grow9' + lbl]) EV['grow9' + lbl] = { t0: t0 - .1, t1: t0 + .6, kind: 'grow' };
  });
  stamp('LOST', 605, 860, -.2, lost, C.red, 64, 'st9');
  const ly = base - 279.3 * scale; // 2/3 of 419 votes
  const lp = D('line9', need - .1, .5); for (let i = 0; i < 12; i++) stroke([[480 + i * 38, ly], [500 + i * 38, ly]], lp * 12 - i, { w: 5, color: C.ink, passes: 1 });
  write('NEEDED: 2 OF EVERY 3', 715, ly - 40, D('need9', two - .2, .5, 'write'), { size: 34, color: C.ink });
  if (T > two + .3) { stroke([[600, base - 242 * scale - 8], [600, ly + 8]], D('gap9', two + .3, .3), { w: 4, color: C.red }); }
}
function scene10() { // up to the Senate
  const sen = ws('senate'), nob = ws('nobody', 97.5), bef = ws('before', 99), ends = ws('ends');
  domeBuilding(700, 930, 1.0, D('sen10', ws('so', 96) - .1, .8));
  write('SENATE', 700, 975, D('senT', sen, .4, 'write'), { size: 40, color: C.blue });
  const wk = P(T, ws('now', 96.5) - .2, sen + .5);
  billGuy(lerp(-120, 420, eio(wk)), 995, .9, { walk: wk > 0 && wk < 1 ? T * 10 : null, mood: T > nob ? 'worry' : 'smile' });
  if (wk > 0 && wk < 1) mark('steps10', ws('now', 96.5) - .2, 'steps');
  bigQ(700, 430, 140, D('q10', nob, .35, 'write'), C.red);
  calendar(200, 470, 190, 180, 'DEC', '31', D('cal10', bef - .3, .5));
  clockFace(420, 470, 60, D('clk10', bef, .4), T * 1.5);
  if (T > bef) mark('tick10', bef, 'tick');
}
function scene11() { // your call
  const think = ws('think', 101.5), sell = ws('sell', 103), or = ws('or', 104.5), stop = ws('stopping'), enough = ws('enough');
  write('WHAT DO YOU THINK?', 540, 400, D('wdyt', ws('so', 101) - .05, .6, 'write'), { size: 58 });
  stroke(rectP(80, 470, 400, 520), D('boxA', ws('should', 102), .5), { w: 6, color: C.red });
  write('SELL IT ALL?', 280, 525, D('aT', sell - .1, .45, 'write'), { size: 46, color: C.red });
  const dump = P(T, sell + .1, sell + 1.4);
  person(250, 970, .7, { p: D('pol11', ws('should', 102) + .1, .6), armR: lerp(.2, 2.0, eo(P(T, sell - .1, sell + .2))), elbR: -.3, armL: lerp(.2, 2.0, eo(P(T, sell - .1, sell + .2))), elbL: -.3, seed: 14, mood: 'o' });
  if (dump > 0) for (let i = 0; i < 4; i++) { const k = clamp(dump * 1.6 - i * .2); if (k > 0 && k < 1) stockCard(lerp(300, 420, k) + i * 8, 700 - Math.sin(k * Math.PI) * 120 + k * 200, .45, 1 - k * .5, 1); }
  write('OR', 540, 720, D('orT', or, .3, 'write'), { size: 54 });
  stroke(rectP(600, 470, 360, 520), D('boxB', or + .1, .5), { w: 6, color: C.blue });
  write('NO NEW ONES?', 780, 525, D('bT', stop - .15, .45, 'write'), { size: 44, color: C.blue });
  stockCard(780, 780, 1.1, 1, D('card11', stop - .1, .4));
  stopSign(870, 960, 60, 0, D('stop11', ws('new', 106) - .1, .45));
}
const SCENES = [scene0, scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8, scene9, scene10, scene11];
function renderPage(i) { paper(); ctx.save(); ctx.translate(540, 700); ctx.scale(1.08, 1.08); ctx.translate(-540, -700); SCENES[i](); ctx.restore(); }

// ---------------- captions ----------------
const KEY = { congress: C.blue, stocks: C.green, stock: C.green, secrets: C.red, secret: C.red, illegal: C.red, stop: C.red, ban: C.red, '296': C.green, '126': C.red, '171': C.red, '125': C.blue, republicans: C.red, democrats: C.blue, agreed: C.green, january: C.orange, catch: C.red, sell: C.red, new: C.green, '242': C.green, '177': C.red, lost: C.red, senate: C.blue, fund: '#B4436A', company: C.orange, problem: C.red, rules: C.blue, president: C.blue, kids: C.orange, wives: C.orange, husbands: C.orange, first: C.orange, everything: C.red, early: C.blue, money: C.green };
let CH = null;
function chunks() {
  if (CH) return CH; CH = []; let cur = [];
  NW.forEach((w, i) => { cur.push(w); const end = /[.,?!:]$|\.\.\.$|"$/.test(w.w) || cur.length >= 3 || (NW[i + 1] && NW[i + 1].s - w.e > .35); if (end) { CH.push(cur); cur = []; } });
  if (cur.length) CH.push(cur); return CH;
}
function captions(t) {
  const cs = chunks(); let c = null;
  for (let i = 0; i < cs.length; i++) { const s = cs[i][0].s, e = cs[i + 1] ? Math.min(cs[i + 1][0].s, cs[i][cs[i].length - 1].e + .6) : cs[i][cs[i].length - 1].e + .8; if (t >= s - .05 && t < e) { c = cs[i]; break; } }
  if (!c) return;
  const k = eb(P(t, c[0].s - .05, c[0].s + .18));
  ctx.save(); ctx.translate(540, 1080); const z = lerp(.88, 1, k); ctx.scale(z, z); ctx.globalAlpha = clamp(k * 1.5);
  ctx.font = `400 62px ${MARK}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const words = c.map(w => w.w.toUpperCase().replace(/["]/g, '')), sp = 20, wsz = words.map(w => ctx.measureText(w).width);
  const total = wsz.reduce((a, b) => a + b, 0) + sp * (words.length - 1); const sc = total > 880 ? 880 / total : 1; ctx.scale(sc, sc);
  let x = -total / 2;
  c.forEach((w, i) => { const kc = KEY[w.n]; ctx.fillStyle = kc && t >= w.s ? kc : C.ink; ctx.fillText(words[i], x, 4); x += wsz[i] + sp; });
  ctx.restore();
}

// ---------------- source tags ----------------
function sourceTag(t, c, idx) {
  if (t < c.s - .01 || t > c.e + .4) return;
  const a = eo(P(t, c.s, c.s + .35)) * (1 - eio(P(t, c.e, c.e + .3))); if (a <= 0) return;
  const tag = 'SOURCE', sub = c.note;
  ctx.save(); ctx.font = `700 20px ${HAND}`; const tw = ctx.measureText(tag).width + 20;
  ctx.font = `400 38px ${SERIF}`; const ow = ctx.measureText(c.outlet).width;
  ctx.font = `400 23px ${HAND}`; const sw = sub ? ctx.measureText(sub).width : 0;
  const pad = 22, w = Math.min(880, Math.max(tw + 14 + ow, sw) + pad * 2), h = sub ? 96 : 64;
  ctx.globalAlpha = a; ctx.translate(84, 1185 + (1 - a) * 12); ctx.rotate((hash(idx * 3.7) - .5) * .02);
  ctx.shadowColor = 'rgba(70,50,20,.16)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5; ctx.fillStyle = C.card; ctx.fillRect(0, 0, w, h); ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(236,222,170,.75)'; ctx.save(); ctx.translate(-10, 8); ctx.rotate(-.6); ctx.fillRect(-26, -12, 64, 24); ctx.restore();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = rgba(C.ink, .08); ctx.beginPath(); ctx.roundRect(pad, 16, tw, 30, 7); ctx.fill();
  ctx.font = `700 20px ${HAND}`; ctx.fillStyle = C.pencil; ctx.fillText(tag, pad + 10, 32);
  ctx.font = `400 38px ${SERIF}`; ctx.fillStyle = C.ink; ctx.fillText(c.outlet, pad + tw + 14, 31);
  if (sub) { ctx.font = `400 23px ${HAND}`; ctx.fillStyle = C.pencil; ctx.fillText(sub, pad, 72); }
  ctx.restore();
}
function cta(t) {
  const t0 = LAST + .35; if (t < t0) return; if (!EV.cta) EV.cta = { t0, t1: t0 + 1.2, kind: 'write' };
  write('COMMENT BELOW:', 540, 1205, P(t, t0, t0 + .45), { size: 56 });
  write('SELL ALL', 300, 1300, P(t, t0 + .45, t0 + .75), { size: 78, color: C.red });
  write('or', 540, 1306, P(t, t0 + .75, t0 + .9), { size: 52, font: HAND, color: C.pencil });
  write('NO NEW', 770, 1300, P(t, t0 + .9, t0 + 1.2), { size: 78, color: C.blue });
}

// ---------------- frame ----------------
let OFF = null;
window.draw = function (t) {
  T = t; boil = Math.floor(t * 8); TIP = null;
  ctx = mainCtx; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  let cur = 0; for (let i = 1; i < SCENES.length; i++) if (t >= SPL[i - 1] - .15) cur = i;
  renderPage(cur);
  if (cur > 0) {
    const tb = SPL[cur - 1], k = P(t, tb - .15, tb + .35);
    if (!EV['flip' + cur]) EV['flip' + cur] = { t0: tb - .15, t1: tb + .35, kind: 'flip' };
    if (k < 1) {
      OFF = OFF || document.createElement('canvas'); OFF.width = W; OFF.height = H; ctx = OFF.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0);
      const Tk = T; T = Math.min(T, tb - .16); renderPage(cur - 1); T = Tk; ctx = mainCtx;
      const dx = -eio(k) * (W + 80), r = eio(k) * -.05;
      ctx.save(); ctx.translate(dx, 0); ctx.rotate(r); ctx.shadowColor = 'rgba(60,40,10,.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetX = 18; ctx.drawImage(OFF, 0, 0); ctx.restore();
    }
  }
  CUES.cards.forEach((c, i) => sourceTag(t, c, i));
  captions(t);
  cta(t);
};
})();
