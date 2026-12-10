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
