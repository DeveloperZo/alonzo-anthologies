import fs from 'node:fs';
export const f = (n) => (Math.round(n * 100) / 100).toString();
export const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Fonts are cut down to the characters used and stored in the file, so the plate looks the same as an <img>.
const embed = async (fonts, text) => {
  const chars = [...new Set(text)].sort().join('');
  let css = await (await fetch(`https://fonts.googleapis.com/css2?${fonts}&text=${encodeURIComponent(chars)}`, { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/124.0 Safari/537.36' } })).text();
  for (const u of new Set(css.match(/https:[^)]+/g))) css = css.replaceAll(u, `data:font/woff2;base64,${Buffer.from(await (await fetch(u)).arrayBuffer()).toString('base64')}`);
  if (!css.includes('data:font')) throw new Error('font not embedded');
  return css;
};
export const write = async (out, { w, h, title, desc, id, style, defs = '', body, fonts }) => {
  const text = (body + defs).replace(/<style>.*?<\/style>/gs, "").replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').replaceAll('&quot;', '"');
  const s = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${id}-title ${id}-desc">
<title id="${id}-title">${title}</title>
<desc id="${id}-desc">${desc}</desc>
<defs><style>
${fonts ? await embed(fonts, text) : ''}
${style}
</style>${defs}</defs>
${body}
</svg>
`.split('\n').filter((l) => l.trim()).join('\n') + '\n';
  if (/[\u2014\u2013\u00a7]/.test(s)) throw new Error('banned character');
  fs.writeFileSync(out, s); console.log('ok', out, s.length);
};
