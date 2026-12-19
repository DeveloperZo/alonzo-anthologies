// DIA-502C. Tradition: the Bauhaus weaving workshop (Gunta Stoelzl, Anni Albers, 1920s), shown as a mounted sample.
// Warp bands are modules, weft bands are decisions. Where a module must change, the decision's weft lies on top.
// Elsewhere a dark ground weft binds the warp and the decision's weft is carried behind.
import { write, f, rng } from './lib.mjs';
import { R1, R2 } from './parnas.mjs';
const rnd = rng(1926), P = 6;
// a shared module keeps its warp color, its width and its place in both cloths; Line Storage is the new one
const MOD = { I: ['Input', 72, '#7E8B7E'], C: ['Circular|Shift', 102, '#9C957F'], A: ['Alphabetizing', 120, '#66767D'], O: ['Output', 66, '#9A8767'], M: ['Master|Control', 84, '#7A7066'], L: ['Line|Storage', 102, '#A39D8D'] };
const K1 = ['I', 'C', 'A', 'O', 'M'], K2 = ['L', 'I', 'C', 'A', 'O', 'M'];
const C1 = { k: K1, r: R1.map((ms) => ms.map((m) => K1[m])), x: 296, n: {} };
const C2 = { k: [...K1, 'L'], r: R2.map((ms) => ms.map((m) => K2[m])), x: 788, n: { C: 'Circular|Shifter', A: 'Alphabetizer' } };
const BAND = [['#E3A21A', 96], ['#B3261E', 222], ['#D6402B', 150], ['#1F5F8B', 174]], GAPS = [42, 30, 12, 36], Y0 = 204;
const wd = (c) => c.k.reduce((s, k) => s + MOD[k][1], 0);
const H = Y0 + GAPS.reduce((a, b) => a + b) + BAND.reduce((a, b) => a + b[1], 0) + 132, W = C2.x + wd(C2) + 40;
// weave structures on a repeat: 1 = warp on top. Each decision has its own, as a sample would.
const WEAVE = [['1000', '0010'], ['100000', '000100'], ['10000', '00100', '00001', '01000', '00010'], ['1000', '0100', '0010', '0001']];
const GROUND = ['1100', '0110', '0011', '1001'];
const ups = (rep, x0, x1, y0, y1) => {
  let d = '';
  for (let y = y0, r = 0; y < y1 - 0.1; y += P, r++) { const s = rep[r % rep.length]; for (let x = x0, i = Math.round(x0 / P); x < x1 - 0.1; x += P, i++) if (s[i % s.length] === '1') d += `M${x + P / 2} ${f(y - 0.6)}v${P + 1.2}`; }
  return d;
};
const total = [], marks = [];
const cloth = (c) => {
  const w = wd(c), x1 = c.x + w, pos = {}; let weft = '', light = '', up = '', turns = '', edge = '', cnt = 0, x = c.x, y = Y0;
  for (const k of c.k) { pos[k] = [x, x + MOD[k][1]]; x = pos[k][1]; }
  const warp = (rep, k, y0, y1) => { up += `<path d="${ups(rep, ...pos[k], y0, y1)}" stroke="${MOD[k][2]}"/>`; };
  const picks = (a, b, y0, y1, col, thick) => {
    for (let p = y0; p < y1 - 0.1; p += P) {
      weft += `<path d="M${a} ${p + P / 2}H${b}" stroke="${col}" stroke-width="${f(thick + rnd() * 0.5)}"/>`;
      if (rnd() < 0.55) { const u = a + rnd() * (b - a) * 0.6; light += `M${f(u)} ${f(p + P / 2 - 1)}H${f(u + rnd() * (b - u))}`; } // handspun yarn catches light unevenly
    }
  };
  const ground = (ks, y0, y1) => { picks(pos[ks[0]][0], pos[ks.at(-1)][1], y0, y1, '#25282B', 5.3); ks.forEach((k) => warp(GROUND, k, y0, y1)); };
  BAND.forEach(([col, h], d) => {
    ground(c.k, y, y + GAPS[d]); y += GAPS[d];
    if (c === C1) marks.push(y);
    // neighbouring modules that must change share one unbroken yarn
    for (let i = 0; i < c.k.length;) {
      const on = c.r[d].includes(c.k[i]); let e = i + 1;
      while (e < c.k.length && c.r[d].includes(c.k[e]) === on) e++;
      const run = c.k.slice(i, e);
      if (on) { picks(pos[run[0]][0], pos[run.at(-1)][1], y, y + h, col, 5.5); run.forEach((k) => { cnt++; warp(WEAVE[d], k, y, y + h); if (k !== run[0]) edge += ups(['1', '0', '0', '0'], pos[k][0] - P / 2, pos[k][0] + P / 2, y, y + h); }); } else ground(run, y, y + h);
      i = e;
    }
    for (const [ex, s] of [[c.x, -1], [x1, 1]]) for (let t = y + 2 + rnd() * 3; t < y + h - 8;) { const l = 5 + rnd() * 3; turns += `<path d="M${ex - s * 5} ${f(t)}L${ex} ${f(t)}Q${f(ex + s * (4 + rnd() * 5))} ${f(t + l / 2 + rnd() * 2)} ${ex} ${f(t + l)}L${ex - s * 4} ${f(t + l)}" stroke="${col}"/>`; t += l + 4 + rnd() * 5; }
    y += h;
  });
  ground(c.k, y, H + P); total.push(cnt);
  const names = c.k.map((k) => (c.n[k] || MOD[k][0]).split('|').map((t, i, all) => `<text x="${pos[k][0] + 3}" y="${Y0 - 16 - (all.length - 1 - i) * 18}" class="m">${t}</text>`).join('')).join('');
  return `<rect x="${c.x}" y="${Y0}" width="${w}" height="${H - Y0}" fill="#17191B"/><g class="wf">${weft}</g><path d="${light}" class="lt"/><g class="up">${up}</g><path d="${edge}" class="ed"/><g class="tn">${turns}</g>${names}`;
};
const A = cloth(C1), B = cloth(C2);
if (total.join() !== '14,4') throw new Error('count ' + total);
const t = (x, y, a, c, lh = 19) => a.map((q, i) => `<text x="${x}" y="${f(y + i * lh)}" class="${c}">${q}</text>`).join('');
const [m1, m2, m3, m4] = marks, XL = 34;
const body = `<rect width="${W}" height="${H}" class="bg"/>
${t(XL, 60, ['Who has to know'], 'k')}${t(XL, 86, ['DIA-502'], 'n')}
${t(C1.x, 60, ['First design: 14 module changes'], 'k')}${t(C1.x, 86, ['One module for each step of the work'], 'n')}
${t(C2.x, 60, ['Second design: 4 module changes'], 'k')}${t(C2.x, 86, ['Each module hides a decision'], 'n')}
${A}${B}
${t(XL, 128, ['Each band is a design decision.', 'Color on top: if that decision', 'changes, this module must too.', 'Elsewhere it runs behind.', 'Band height has no meaning.'], 'n')}
${t(XL, m1 + 34, ['Input format'], 'd')}
${t(XL, m2 + 22, ['All lines held in memory'], 'd')}${t(XL, m2 + 50, ['This decision and the next are', 'about how lines are stored. In', 'the first design they reach all', 'five modules. In the second,', 'only Line Storage changes.'], 'n')}
${t(XL, m3 + 22, ['Four characters', 'per machine word'], 'd', 21)}
${t(XL, m4 + 22, ['Circular shifts', 'kept as an index'], 'd', 21)}${t(XL, m4 + 70, ['The program lists every rotation', '(circular shift) of every line', 'of a text, in alphabetical order.'], 'n')}
${t(XL, m4 + 158, ['Left out: sorting the list once', '(no count given for the first design,', 'the Alphabetizer alone in the second)', 'and the order of the shifts, which', 'the second design fails to hide.', 'Counted from D. L. Parnas,', 'Communications of the ACM, 1972.'], 's', 16.5)}`;
await write(process.argv[2], {
  w: W, h: H, id: 'p502c', title: 'DIA-502 · Who Has to Know, as two woven cloths', fonts: 'family=Schibsted+Grotesk:wght@400;600',
  desc: 'Two woven cloths, counted from Parnas 1972. Warp bands are program modules and weft bands are four design decisions. Colored yarn lies on top wherever a module must change when that decision changes. In the first cloth, five modules wide, there are fourteen such places: one for input format, all five for lines held in memory, all five for packed characters and three for shifts kept as an index. In the second cloth, six modules wide, there are four: one for each decision, with both storage decisions in the added module, Line Storage.',
  style: `.bg { fill: #fff; } .wf path { fill: none; } .lt { fill: none; stroke: #fff; stroke-width: 1.1; opacity: .2; } .up path { fill: none; stroke-width: 4.3; } .ed { fill: none; stroke: #17191B; stroke-width: 3.4; } .tn path { fill: none; stroke-width: 4; } text { font-family: "Schibsted Grotesk", "Helvetica Neue", Arial, sans-serif; fill: #16181A; } .k { font-size: 23px; font-weight: 600; } .d { font-size: 18px; font-weight: 600; } .m { font-size: 15px; font-weight: 600; } .n { font-size: 15.5px; } .s { font-size: 13.8px; }`,
  body,
});
