// Builds the cue sheet: segment times, word times, hook, source cards.
// With real audio, pass measured word timings; otherwise placeholder pacing is used.
const SCRIPT = [
  "Officials think China just hacked into CIA and FBI systems. And they think AI helped.",
  "Spying isn't new. China's been at it for years. Even Trump says we spy on them too.",
  "What's new is the tool. Officials think the hackers used an AI program that was built to protect computers.",
  "The FBI says it lets almost anyone hack at crazy speed. You barely need any skill.",
  "The good news is they didn't get the classified stuff. The bad news is nobody knows yet what they took.",
  "China says it didn't do it.",
  "Either way, AI is making hackers more powerful than ever.",
  "So should AI hacking tools be banned, or should we just build better defenses?",
];
const C = { red: '#FF3355', cyan: '#36D7FF', green: '#2EF2A0', amber: '#FFC23D', orange: '#FF6B3D', blue: '#4C7DFF' };
function placeholder() {
  let t = 0.35; const words = [], segs = [];
  SCRIPT.forEach((line, i) => {
    const s = t;
    line.split(' ').forEach(w => { const d = 0.31 + w.length * 0.018; words.push({ w, s: t, e: t + d }); t += d + (/[.,?]$/.test(w) ? 0.22 : 0.04); });
    segs.push({ s, e: t }); t += 0.55;
  });
  return { words, segs, dur: t + 2.6 };
}
function build(timing = placeholder()) {
  const { words, segs, dur } = timing;
  const at = (i, f) => segs[i].s + f * (segs[i].e - segs[i].s);
  const cards = [
    { s: at(0, .5), e: segs[1].s + .2, color: C.red, outlet: 'Reuters', date: 'DEC 4, 2026', via: 'reporting The New York Times',
      q: 'Hackers tied to China were likely behind several recent intrusions into US government computer systems, including sensitive [[CIA and FBI networks,]] using an [[advanced AI hacking tool.]]' },
    { s: at(1, .3), e: at(1, .64), color: C.amber, outlet: 'The New York Times', date: 'DEC 4, 2026', via: 'via The Seattle Times',
      q: "For [[at least the past 15 years,]] Beijing's intelligence services have dedicated substantial resources to breaking into sensitive U.S. [systems]." },
    { s: at(1, .66), e: segs[2].s + .3, color: C.amber, outlet: 'President Trump', date: '', via: 'via IBTimes UK',
      q: 'We spy on China, they spy on us. … [[I think we spy better than they do.]]' },
    { s: at(2, .14), e: at(2, .55), color: C.cyan, outlet: 'The Next Web', date: 'reporting the NYT', via: '',
      q: '[People] told the Times they believed the hackers used [[Artex, an AI hacking tool]] released this year by a Chinese engineer.' },
    { s: at(2, .57), e: segs[3].s + .2, color: C.green, outlet: 'Microsoft research', date: '', via: 'via Beinsure, citing Microsoft',
      q: '[ARTEX is] an artificial intelligence-powered penetration testing tool [[originally developed for legitimate cybersecurity assessments.]]' },
    { s: at(3, .3), e: segs[4].s + .2, color: C.orange, tag: 'FBI ALERT', outlet: 'FBI FLASH advisory', date: 'NOV 13, 2026', via: 'FLASH-20261113-001 · via BleepingComputer', para: true,
      q: 'ARTEX lets attackers “[[with minimal technical expertise]]” run complex, multi-target break-ins at [[machine speed.]]' },
    { s: at(4, .02), e: at(4, .48), color: C.green, outlet: 'Associated Press', date: '', via: 'AP source, via Interesting Engineering', para: true,
      q: 'An AP source said the attackers [[did not access classified material.]]' },
    { s: at(4, .52), e: segs[5].s + .1, color: C.red, outlet: 'The Next Web', date: '', via: '',
      q: 'It is [[not clear what information]] the hackers reached.' },
    { s: at(5, .2), e: at(6, .25), color: C.red, outlet: 'Liu Pengyu', date: '', via: "China's embassy spokesperson · via Interesting Engineering",
      q: '[China] opposes using cybersecurity concerns to spread [[politically motivated disinformation.]]' },
    { s: at(6, .3), e: segs[7].s + .3, color: C.cyan, outlet: 'Microsoft Threat Intelligence', date: 'NOV 25, 2026', via: '',
      q: 'Microsoft Threat Intelligence has observed [[both state-sponsored and financially motivated threat actors]] … integrating ARTEX into their tooling.' },
    { s: at(7, .12), e: segs[7].e + .3, color: C.blue, outlet: 'CISA', date: '', via: '“AOFs” = AI hacking tools like ARTEX',
      q: 'CISA has observed and responded to [[numerous incidents involving AOFs]] in the United States across Federal Civilian Executive Branch (FCEB) agencies; state, local, tribal, and territorial (SLTT) governments.' },
  ];
  for (let i = 0; i + 1 < cards.length; i++) cards[i].e = Math.min(cards[i].e, cards[i + 1].s - .5);
  // hook covers roughly the first sentence
  const firstEnd = words.findIndex(w => /\.$/.test(w.w));
  return { dur, segs, words, cards, hook: { s: 0, e: Math.min(words[firstEnd].e, 3.2) } };
}
module.exports = { build, SCRIPT, placeholder };

// ---------- real audio: aligned words -> segments, beat anchors, cards ----------
function fromAligned(words, audioDur) {
  const W = words;
  const find = (tok, from = 0) => { const n = s => s.toLowerCase().replace(/[^a-z']/g, ''); for (let i = from; i < W.length; i++) if (n(W[i].w) === tok) return i; throw new Error('word not found: ' + tok + ' after ' + from); };
  const starts = [find('officials'), find('spying'), find("what's"), find('fbi', find('computers')) - 1, find('good') - 1, find('china', find('took')), find('either'), find('so', find('before'))];
  const segs = starts.map((st, i) => ({ s: W[st].s, e: W[(starts[i + 1] || W.length) - 1].e }));
  const w = (tok, seg, k = 0) => { let i = find(tok, starts[seg]); while (k--) i = find(tok, i + 1); return W[i]; };
  const S = (tok, seg, k) => w(tok, seg, k).s, E = (tok, seg, k) => w(tok, seg, k).e;
  const anchors = [
    [[.12, S('china', 0)], [.42, S('cia', 0)], [.55, S('and', 0)], [.66, S('fbi', 0)], [.72, S('systems', 0)], [.78, S('ai', 0)], [1, segs[0].e]],
    [[.28, S("china's", 1)], [.6, S('even', 1)], [.72, S('spying', 1)], [.86, S('them', 1)], [1, segs[1].e + .3]],
    [[.12, E('tool', 2)], [.22, S('ai', 2)], [.38, S('initially', 2)], [.55, S('protect', 2)], [.66, S('computers', 2)], [.8, E('computers', 2) + .35], [.95, E('computers', 2) + 1.05], [1, E('computers', 2) + 1.2]],
    [[.12, S('crazy', 3)], [.3, E('speeds', 3)], [.56, S('hardly', 3) - .3], [.58, S('hardly', 3)], [.66, S('skill', 3)], [.86, E('it', 3)], [1, segs[3].e + .3]],
    [[.05, S('good', 4)], [.2, E('classified', 4)], [.3, S('but', 4)], [.48, S('bad', 4)], [.6, S("don't", 4)], [.7, S('know', 4)], [.78, S('took', 4)], [.88, E('took', 4) + .3], [1, segs[4].e + .4]],
    [[.12, S('responded', 5)], [.35, S('allegations', 5)], [.45, S('they', 5) - .1], [.5, S("didn't", 5)], [.6, S('it', 5)], [.7, E('it', 5)], [1, segs[5].e + .6]],
    [[.05, S('ai', 6)], [.35, S('hackers', 6)], [.6, S('powerful', 6)], [.85, E('before', 6)], [1, segs[6].e + .5]],
    [[0, S('should', 7) - .1], [.25, E('banned', 7)], [.35, S('or', 7)], [.6, S('defenses', 7)], [.78, E('defenses', 7) + .4], [1, E('defenses', 7) + .6]],
  ];
  // scene boundaries: midpoint by default, but let scene 3 finish its flip
  const splits = segs.slice(1).map((sg, i) => (segs[i].e + sg.s) / 2);
  splits[2] = segs[3].s - .05;
  const dur = Math.max(audioDur, segs[7].e) + 3.0;
  const timing = { words: W, segs, dur };
  const base = build(timing);
  const cardT = [
    [S("nobody's", 0) - .1, segs[1].s + 1.2],
    [S("china's", 1), S('even', 1) - .05],
    [S('even', 1) + .45, segs[2].s + .9],
    [E('tool', 2) + .2, S('initially', 2) - .1],
    [S('initially', 2) + .3, segs[3].s + .3],
    [S('fbi', 3) + .6, segs[4].s + .6],
    [S('classified', 4) - .3, S('but', 4) + .5],
    [S("don't", 4), segs[5].s + .2],
    [S('allegations', 5), segs[6].s + 1.6],
    [S('hackers', 6), segs[7].s + .4],
    [segs[7].s + .3, S('or', 7) + .3],
  ];
  base.cards.forEach((c, i) => { c.s = cardT[i][0]; c.e = cardT[i][1]; });
  for (let i = 0; i + 1 < base.cards.length; i++) base.cards[i].e = Math.min(base.cards[i].e, base.cards[i + 1].s - .5);
  return { ...base, anchors, splits, hook: { s: 0, e: S('cia', 0) - .05 }, audioDur };
}
module.exports.fromAligned = fromAligned;
