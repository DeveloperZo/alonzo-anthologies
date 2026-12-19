import re
src = open('glyphs.mjs', encoding='utf-8').read()
G = {}
for m in re.finditer(r"(?:(\w)|'(.)'): '([^']*)'", src): G[m[1] or m[2]] = m[3]
def strokes(ch):
    out, cur, x, y, cmd, sx, sy = [], [], 0, 0, None, 0, 0
    tok = re.findall(r'[A-Za-z]|-?\d*\.?\d+', G[ch]); i = 0
    while i < len(tok):
        if tok[i].isalpha(): cmd = tok[i]; i += 1
        if cmd == 'Z': cur.append((sx, sy)); x, y = sx, sy; continue
        n = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'Q': 4}[cmd]; a = [float(t) for t in tok[i:i + n]]; i += n
        if cmd == 'M':
            if cur: out.append(cur)
            x, y = a; sx, sy = x, y; cur = [(x, y)]; cmd = 'L'
        elif cmd == 'Q':
            for k in range(1, 13):
                t = k / 12; cur.append(((1-t)**2*x + 2*t*(1-t)*a[0] + t*t*a[2], (1-t)**2*y + 2*t*(1-t)*a[1] + t*t*a[3]))
            x, y = a[2], a[3]
        else:
            x = a[0] if cmd in 'LH' else x; y = a[1] if cmd == 'L' else a[0] if cmd == 'V' else y; cur.append((x, y))
    out.append(cur); return out
