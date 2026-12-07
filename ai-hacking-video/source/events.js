// Derive sound-design events from the cue sheet (same beat math as the engine).
const fs = require('fs'); const C = JSON.parse(fs.readFileSync(__dirname + '/cues.json'));
const SEG = C.segs;
const at = (i, f) => { const an = C.anchors[i]; const pts = (an[0][0] === 0 ? [] : [[0, SEG[i].s]]).concat(an); if (pts[pts.length - 1][0] < 1) pts.push([1, SEG[i].e]);
  if (f <= pts[0][0]) return pts[0][1] + (f - pts[0][0]) * 2; for (let k = 1; k < pts.length; k++) if (f <= pts[k][0]) { const [f0, t0] = pts[k - 1], [f1, t1] = pts[k]; return t0 + (t1 - t0) * (f - f0) / (f1 - f0); } return pts[pts.length - 1][1]; };
const ev = []; const E = (t, type, g = 1, d = 0) => ev.push({ t: +t.toFixed(3), type, g, d });
E(0.02, 'hit', 1); E(0.05, 'riser_down', .6, 1.2);
C.splits.forEach(s => { E(s - .45, 'whoosh', .8, .6); E(s, 'glitch', .55); });
// 1
E(at(0, .12), 'zap', .8, at(0, .42) - at(0, .12)); E(at(0, .42), 'impact', 1); E(at(0, .66), 'unlock', .8); E(at(0, .72), 'unlock', .8); E(at(0, .78), 'chime', .8);
// 2
E(SEG[1].s, 'blip', .5); E(at(1, .6), 'blip', .5);
for (let i = 0; i < 16; i++) E(at(1, .28) + (at(1, .62) - at(1, .28)) * (i / 16) / 1.3 * 1.0, 'tick', .35);
E(at(1, .86), 'shimmer', .6);
// 3
E(SEG[2].s, 'glitch', .7); E(at(2, .22), 'rise_tone', .6, .8); E(at(2, .38), 'swell', .5, 1.5); E(at(2, .66), 'whoosh', .9, .6); E(at(2, .8), 'shatter', .9); [0, 1, 2].forEach(i => E(at(2, .8) + i * .12, 'impact_s', .6));
// 4
E(SEG[3].s, 'rev', .45, at(3, .12) - SEG[3].s); E(at(3, .12), 'slam', 1.1);
for (let i = 0; i < 7; i++) E(at(3, .36) + i * .07, 'unlock', .5);
E(at(3, .66), 'down', .7, at(3, .86) - at(3, .66));
// 5
for (let i = 0; i < 9; i++) E(at(4, .08) + i * .03, 'clunk', .3);
E(at(4, .2), 'stamp', 1); for (let i = 0; i < 9; i++) E(at(4, .5) + (at(4, .66) - at(4, .5)) * i / 9, 'step', .45);
E(at(4, .6), 'drawer', .7); E(at(4, .7), 'shimmer', .5); E(at(4, .78), 'boom', .9);
// 6
E(at(5, .12), 'whoosh', .6, .5); E(at(5, .5), 'impact', .9); E(at(5, .55), 'buzz', .6, .5);
// 7
for (let i = 0; i < 26; i++) E(at(6, .05) + (at(6, .55) - at(6, .05)) * Math.pow(i / 26, .7), 'tick', .25);
E(at(6, .35), 'riser', .8, at(6, .6) - at(6, .35)); E(at(6, .6), 'boom', 1);
// 8
E(SEG[7].s + .1, 'hit', .7); E(at(7, .2), 'clang', .9); E(at(7, .3), 'clunk', .8);
for (let i = 0; i < 12; i++) E(at(7, .38) + i * .05, 'tick', .3); E(at(7, .62), 'chime', .7); E(SEG[7].e, 'hit', .8);
C.cards.forEach(c => E(c.s, 'pop', .35));
fs.writeFileSync(__dirname + '/events.json', JSON.stringify({ dur: C.dur, segs: SEG, ev }));
console.log(ev.length, 'events');
