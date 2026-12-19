// KWIC as Parnas specifies it: every circular shift of every line, in alphabetical order.
// Only shifts that begin with a keyword are kept. Drafted by the home model, checked by the self-test.
import assert from 'node:assert';
export function kwic(lines, keywords) {
  const out = [];
  lines.forEach((line, i) => line.forEach((word, j) => {
    if (keywords.includes(word)) out.push({ key: word, line: i, at: j, s: [...line.slice(j), ...line.slice(0, j)].join(' ') });
  }));
  out.sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));
  return out.map(({ key, line, at }) => ({ key, line, at }));
}
if (process.argv[1]?.endsWith('kwic.mjs')) {
  assert.deepStrictEqual(kwic([['B', 'X'], ['A', 'Y']], ['A', 'B']), [{ key: 'A', line: 1, at: 0 }, { key: 'B', line: 0, at: 0 }]);
  console.log('ok');
}
