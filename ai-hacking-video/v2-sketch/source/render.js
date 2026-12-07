// node render.js stills <outdir> t1,t2,...    |   node render.js video <out.mp4> [workers] [audio]
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');
const page = require('./page');
const cues = JSON.parse(fs.readFileSync(path.join(__dirname, 'cues.json')));
const html = path.join(__dirname, 'anim.html'); fs.writeFileSync(html, page(cues));
const FPS = 30;
async function open(browser) {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.error('PAGEERR', e.message));
  await p.goto('file://' + html);
  await p.evaluate(async () => { await Promise.all(['400 20px "Permanent Marker"', '400 20px Kalam', '700 20px Kalam', '400 20px "Instrument Serif"'].map(f => document.fonts.load(f))); });
  return p;
}
const grab = (p, t) => p.evaluate(t => { draw(t); return document.getElementById('c').toDataURL('image/png').split(',')[1]; }, t);
(async () => {
  const [mode, out, a3, a4] = process.argv.slice(2);
  const browser = await chromium.launch();
  if (mode === 'events') {
    const p = await open(browser);
    const ev = await p.evaluate(d => { for (let t = 0; t < d; t += 1 / 30) draw(t); return window.__EV; }, cues.dur);
    fs.writeFileSync(out, JSON.stringify({ dur: cues.dur, cards: cues.cards.map(c => c.s), ev }, null, 0)); console.log(Object.keys(ev).length, 'events');
  } else if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    const p = await open(browser);
    for (const t of a3.split(',').map(Number)) { fs.writeFileSync(path.join(out, `t${t.toFixed(2)}.png`), Buffer.from(await grab(p, t), 'base64')); }
  } else {
    const workers = +(a3 || 4), N = Math.ceil(cues.dur * FPS), per = Math.ceil(N / workers);
    const parts = await Promise.all(Array.from({ length: workers }, async (_, w) => {
      const p = await open(browser); const part = path.join(__dirname, `part${w}.mp4`);
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'medium', part]);
      for (let i = w * per; i < Math.min(N, (w + 1) * per); i++) { const buf = Buffer.from(await grab(p, i / FPS), 'base64'); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
      ff.stdin.end(); await new Promise(r => ff.on('close', r)); return part;
    }));
    const list = path.join(__dirname, 'parts.txt'); fs.writeFileSync(list, parts.map(p => `file '${p}'`).join('\n'));
    const args = ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list];
    if (a4) args.push('-i', a4, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-shortest');
    args.push('-c:v', 'copy', '-movflags', '+faststart', out);
    execFileSync('ffmpeg', args); parts.forEach(p => fs.unlinkSync(p));
  }
  await browser.close();
})();
