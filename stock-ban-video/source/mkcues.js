const fs = require('fs'); const words = JSON.parse(fs.readFileSync(process.argv[2]));
const n = w => w.w.toLowerCase().replace(/[^a-z0-9']/g, '');
const ws = (t, a = 0) => words.find(w => n(w) === t && w.s >= a).s;
const last = words[words.length - 1].e, D9 = 'Dec. 9, 2026';
const cards = [
  { s: 1.35, e: ws('and', 10.5), outlet: 'Yahoo News', note: 'A fund copies Congress\'s stock trades · ' + D9 },
  { s: ws('and', 10.5) + .4, e: 15.0, outlet: 'NPR', note: 'House passes bill banning lawmakers from buying stocks · ' + D9 },
  { s: ws('using') + .2, e: ws('so', 39) - .5, outlet: 'The Washington Times', note: 'Insider trading is already illegal · ' + D9 },
  { s: ws('house', 40), e: ws('even', 50) - .1, outlet: 'NPR', note: '296–126 vote; covers Congress, president, VP, justices · ' + D9 },
  { s: ws('even', 50) + .3, e: ws('the', 53.5) - .5, outlet: 'Yahoo News', note: 'Ban also covers spouses and kids · ' + D9 },
  { s: ws('both', 55), e: ws('why', 62) - .5, outlet: 'The Washington Times', note: '171 Republicans and 125 Democrats voted yes · ' + D9 },
  { s: ws('because', 63.5), e: ws('now', 73) - .5, outlet: 'The Washington Times', note: 'Democrats take the House in January; GOP passed its version first · ' + D9 },
  { s: ws('nobody', 76), e: ws('a', 82) - .5, outlet: 'Breitbart', note: 'citing The Washington Post · no one has to sell stocks they own · ' + D9 },
  { s: ws('a', 82) + .1, e: ws('and', 85) - .4, outlet: 'The Washington Post', note: 'Many Democrats wanted officials to sell everything · ' + D9 },
  { s: ws('and', 85), e: ws('so', 96) - .5, outlet: 'Yahoo News', note: 'Stricter bill got 242–177 but needed two-thirds · ' + D9 },
  { s: ws('so', 96) + .2, e: ws('so', 101) - .4, outlet: 'The Washington Post', note: 'Unclear whether the Senate will vote · ' + D9 },
];
fs.writeFileSync(process.argv[3], JSON.stringify({ words, dur: +(last + 3.4).toFixed(2), cards }));
console.log('dur', (last + 3.4).toFixed(2), cards.map(c => c.outlet + ' ' + c.s.toFixed(1) + '-' + c.e.toFixed(1)).join(' | '));
