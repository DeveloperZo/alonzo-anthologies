// Tiny markdown renderer (no dependencies). Escapes HTML first.
function renderMarkdown(src) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const blocks = [];
  src = String(src).replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => { blocks.push(lang === 'widget' ? `<iframe class="widget" sandbox="allow-scripts" data-src="${esc(code).replace(/"/g, '&quot;')}"></iframe>` : `<pre><code class="lang-${esc(lang)}">${esc(code)}</code></pre>`); return `\u0000${blocks.length - 1}\u0000`; });
  const inline = (t) => esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  const out = []; let list = null; let para = [];
  const flush = () => { if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; } };
  const endList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  const lines = src.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]; let m;
    if ((m = l.match(/^\u0000(\d+)\u0000$/))) { flush(); endList(); out.push(blocks[m[1]]); continue; }
    if ((m = l.match(/^(#{1,6})\s+(.*)/))) { flush(); endList(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); continue; }
    if (/^\s*\|.*\|\s*$/.test(l) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] || '')) {
      flush(); endList();
      const row = (x, t) => '<tr>' + x.trim().replace(/^\||\|$/g, '').split('|').map(c => `<${t}>${inline(c.trim())}</${t}>`).join('') + '</tr>';
      let h = '<table>' + row(l, 'th'); i += 2;
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) h += row(lines[i++], 'td');
      i--; out.push(h + '</table>'); continue;
    }
    if ((m = l.match(/^\s*[-*]\s+(.*)/))) { flush(); if (list !== 'ul') { endList(); out.push('<ul>'); list = 'ul'; } out.push('<li>' + inline(m[1]) + '</li>'); continue; }
    if ((m = l.match(/^\s*\d+\.\s+(.*)/))) { flush(); if (list !== 'ol') { endList(); out.push('<ol>'); list = 'ol'; } out.push('<li>' + inline(m[1]) + '</li>'); continue; }
    if (!l.trim()) { flush(); endList(); continue; }
    endList(); para.push(l);
  }
  flush(); endList();
  return out.join('\n');
}
