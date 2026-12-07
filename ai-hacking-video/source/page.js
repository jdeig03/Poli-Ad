const path = require('path'), fs = require('fs');
const nm = path.join(__dirname, '..', 'node_modules', '@fontsource');
module.exports = function page(cues) {
  const ff = (fam, dir, file, w, style = 'normal') => `@font-face{font-family:"${fam}";font-weight:${w};font-style:${style};src:url('file://${nm}/${dir}/files/${file}')}`;
  const css = [ff('Inter', 'inter', 'inter-latin-500-normal.woff2', 500), ff('Inter', 'inter', 'inter-latin-800-normal.woff2', 800), ff('Inter', 'inter', 'inter-latin-800-normal.woff2', 900),
    ff('Inter', 'inter', 'inter-latin-500-normal.woff2', 400), ff('Inter', 'inter', 'inter-latin-500-normal.woff2', 'italic 500'),
    ff('JetBrains Mono', 'jetbrains-mono', 'jetbrains-mono-latin-500-normal.woff2', 500), ff('JetBrains Mono', 'jetbrains-mono', 'jetbrains-mono-latin-700-normal.woff2', 700),
    ff('Instrument Serif', 'instrument-serif', 'instrument-serif-latin-400-normal.woff2', 400)].join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}html,body{margin:0;background:#000}canvas{display:block}</style></head><body>
<canvas id="c" width="1080" height="1920"></canvas>
<script>window.CUES=${JSON.stringify(cues)};window.DOTS=${fs.readFileSync(path.join(__dirname, '..', 'dots.json'))};</script>
<script>${fs.readFileSync(path.join(__dirname, 'engine.js'))}</script></body></html>`;
};
