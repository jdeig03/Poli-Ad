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
