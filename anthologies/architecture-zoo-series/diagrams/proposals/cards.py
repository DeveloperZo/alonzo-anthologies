# DIA-502 as two decks of punched cards, seen from above: the top edges of the cards, 2,000 to a deck, to scale.
# Ink was put on when each deck was new. A card replaced later has none, so it breaks the stripe and the names.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from glyphs import strokes
rnd = np.random.default_rng(1972)
W, DH, SS, N = 3000, 1580, 4, 2000           # deck px: 2000 cards * .178 mm = 356 mm long, 187 mm card width
M1 = ['INPUT', 'CIRCULAR SHIFT', 'ALPHABETIZING', 'OUTPUT', 'MASTER CONTROL']
M2 = ['LINE STORAGE', 'INPUT', 'CIRCULAR SHIFTER', 'ALPHABETIZER', 'OUTPUT', 'MASTER CONTROL']
S1, S2 = [1, 1.15, 1.3, .95, .6], [1.05, .85, 1.1, 1.2, .85, .55]   # deck shares, invented; Master Control is small in the paper
MANILA, NEW = np.array([226, 205, 163.]), np.array([206, 62, 50.])

def ink_mask(names, cum):
    im = Image.new('L', (W, DH), 0); d = ImageDraw.Draw(im)
    # the stripe: two passes of a broad marker, corner to corner
    for off, w in ((0, 34), (7, 27)):
        p = [(x, DH - 70 - (DH - 140) * x / W + off + 9 * np.sin(x / 410 + off) + 4 * np.sin(x / 97)) for x in range(-40, W + 60, 20)]
        d.line(p, fill=255, width=w, joint='curve')
    for i, nm in enumerate(names):
        bw = (cum[i + 1] - cum[i]) * W; ws = nm.replace('ALPHA', 'ALPHA- ').split(' '); s = min(13, (bw - 110) / (max(map(len, ws)) * 8.2)); lh = s * 9 * 1.45 + 46; pen = min(22, s * 1.75)
        cx = (cum[i] + cum[i + 1]) / 2 * W; sy = DH - 70 - (DH - 140) * cx / W
        top = sy > DH / 2; y0 = (120 + s * 13) if top else DH - 130 - lh * (len(ws) - 1)
        for j, w in enumerate(ws):
            x = cx - (len(w) * 8.2 - 2.2) * s / 2; y = y0 + j * lh
            for ch in w:
                a = rnd.normal(0, .035); dx, dy, k = rnd.normal(0, s * .12), rnd.normal(0, 5), s * (1 + rnd.normal(0, .035))
                for st in strokes(ch):
                    pts = [(x + dx + (px - py * (.05 + a)) * k, y + dy + (py * 1.45 + px * a) * k) for px, py in st]
                    d.line(pts, fill=255, width=int(pen), joint='curve')
                    for q in (pts[0], pts[-1]): d.ellipse((q[0]-pen/2, q[1]-pen/2, q[0]+pen/2, q[1]+pen/2), fill=255)
                x += 8.2 * s
    return np.asarray(im.filter(ImageFilter.GaussianBlur(1.6)), dtype=np.float32) / 255

def deck(names, share, hit, seed):
    r = np.random.default_rng(seed); cum = np.r_[0, np.cumsum(share)] / sum(share); ink = ink_mask(names, cum); SW = W * SS
    mod = np.searchsorted(cum[1:-1], (np.arange(N) + .5) / N)
    new = np.zeros(N, bool)
    for m in hit:                              # runs of replaced cards, kept off the module's first cards
        idx = np.flatnonzero(mod == m); tgt = int(len(idx) * .16); got = 0
        while got < tgt:
            L = int(np.clip(r.geometric(.2), 1, 13)); a = r.integers(idx[0] + 8, idx[-1] - 24); new[a:a + L] = True; got = new[idx].sum()
    head = np.r_[0, np.flatnonzero(np.diff(mod)) + 1]
    wid = 1 + r.normal(0, .07, N); wid[head] += 1.4
    gap = np.where(r.random(N) < .012, r.random(N) * .7, 0); gap[head[1:] - 1] += 3.0
    edges = np.r_[0, np.cumsum(wid + gap)]; edges *= SW / edges[-1]
    lean = np.convolve(r.normal(0, 1, N + 200), np.hanning(120), 'same')[100:-100]; lean = lean / np.abs(lean).max() * 5
    dy = lean + r.normal(0, 1.5, N) + np.where(r.random(N) < .012, r.normal(0, 9, N), 0); dy[new] += r.normal(0, 4, new.sum())
    run = np.cumsum(np.r_[True, np.diff(new.astype(int)) != 0]); tint = r.normal(0, .07, run.max() + 1)
    age = np.convolve(r.normal(0, 1, N + 100), np.hanning(50), 'same')[50:-50]; age /= np.abs(age).max()
    out = np.zeros((DH + 60, SW, 3), np.float32); al = np.zeros((DH + 60, SW), np.float32); yy = np.arange(DH + 60) - 30
    v = np.clip(np.minimum(yy, DH - yy) / 170, 0, 1); hand = .84 + .16 * v ** .6   # ends are dirtier from handling
    for i in range(N):
        a, b = edges[i], edges[i + 1]; g = gap[i] / (wid[i] + gap[i]) * (b - a); x0, x1 = int(round(a)), max(int(round(b - g)), int(round(a)) + 1)
        base = NEW * (1 + tint[run[i]] + r.normal(0, .04)) * np.array([1, 1 + r.normal(0, .06), 1 + r.normal(0, .06)]) if new[i] else MANILA * (1 + .045 * age[i] + r.normal(0, .05)) * np.array([1, 1 + r.normal(0, .008), 1 + r.normal(0, .025)])
        if i in head: base = np.array([92, 128, 140.])
        o = yy - dy[i]; on = (o >= 0) & (o < DH); grain = np.repeat(r.normal(0, 1, len(yy) // 6 + 1), 6)[:len(yy)]
        L = (hand if not new[i] else .93 + .07 * v) * (1 + .03 * grain) * (1 - .5 * np.clip((o - DH + 62) / 62, 0, 1))  # the cut corner sits lower
        col = base[None] * L[:, None]
        if not new[i] and i not in head:
            k = ink[np.clip(o, 0, DH - 1).astype(int), min(W - 1, int((a + b) / 2 / SS))] * np.clip(.93 + r.normal(0, .07) + .05 * grain, .55, 1)
            col = col * (1 - k[:, None]) + np.array([30, 32, 52.]) * k[:, None]
        w = x1 - x0; sh = np.ones(w); sh[0] = 1.06; sh[-1] = .70 if w > 2 else .85
        out[:, x0:x1] = np.clip(col[:, None] * sh[None, :, None], 0, 255); al[:, x0:x1] = on[:, None]
        if x1 < int(b): out[:, x1:int(b)] = (24, 19, 15); al[:, x1:int(b)] = on[:, None]
    f = lambda z: z.reshape(z.shape[0], W, SS, *z.shape[2:]).mean(2)
    return f(out), f(al), [edges[h] / SS for h in head] + [W], new, mod

# The replaced card itself, at the same scale as the decks, punched in Hollerith code with what it changes.
TEXT = 'CHANGE HOW THE LINES ARE STORED'; MM = DH / 187.3
def punches(ch):
    if ch == ' ': return []
    if ch.isdigit(): return [int(ch)]
    k = ord(ch) - 65; return [12, k + 1] if k < 9 else [11, k - 8] if k < 18 else [0, k - 16]
def card():
    k = 2; w, h = int(187.3 * MM * k), int(82.6 * MM * k); r = np.random.default_rng(11); inch = 25.4 * MM * k
    a = NEW[None, None] * (1 + r.normal(0, .02, (h, w, 1))); a *= (1.04 - .1 * np.linspace(0, 1, h)[:, None, None])
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); d = ImageDraw.Draw(im); al = Image.new('L', (w, h), 255); m = ImageDraw.Draw(al)
    m.polygon([(0, 0), (.25 * inch, 0), (0, .43 * inch)], fill=0); col = lambda c: (.251 + c * .087) * inch
    f1, f2 = ImageFont.truetype('plex400.ttf', int(.085 * inch)), ImageFont.truetype('plex400.ttf', int(.05 * inch)); ink = (74, 16, 12)
    for c in range(80):
        for q in range(10): d.text((col(c), (.75 + .25 * q) * inch), str(q), font=f1, fill=ink, anchor='mm')
        for y in (.875, 3.12): d.text((col(c), y * inch), str(c + 1), font=f2, fill=ink, anchor='mm')
    for c, ch in enumerate(TEXT):
        for st in (strokes(ch) if ch != ' ' else []):
            g = .0105 * inch; d.line([(col(c) + (x - 3) * g, .15 * inch + y * g) for x, y in st], fill=(28, 18, 30), width=5, joint='curve')
        for p in punches(ch):
            y = (.75 + .25 * p if p < 10 else .25 if p == 12 else .5) * inch
            m.rectangle((col(c) - .0275 * inch, y - .0625 * inch, col(c) + .0275 * inch, y + .0625 * inch), fill=0)
    return im, al

PAD, TOP, GAP = 110, 1150, 330; CW = W + 2 * PAD; CH = TOP + 2 * DH + GAP + 120
bg = np.zeros((CH, CW, 3), np.float32); gy, gx = np.mgrid[0:CH, 0:CW]; bg[:] = (158, 166, 160)
bg *= (1.12 - .25 * np.hypot((gx - CW * .35) / CW, (gy - CH * .3) / CH))[..., None]; bg += np.random.default_rng(3).normal(0, 1.6, (CH, CW, 1))
Y = [TOP, TOP + DH + GAP]; info = []
for (names, share, hit, seed), y in zip([(M1, S1, [0, 1, 2, 3, 4], 5), (M2, S2, [0], 8)], Y):
    c, a, ed, new, mod = deck(names, share, hit, seed); h = DH + 60
    s = Image.new('L', (CW, CH), 0); s.paste(Image.fromarray((a * 255).astype('uint8')), (PAD + 22, y - 30 + 30)); s = np.asarray(s.filter(ImageFilter.GaussianBlur(26)), np.float32) / 255
    bg *= (1 - .8 * s)[..., None]; R = bg[y - 30:y - 30 + h, PAD:PAD + W]; R[:] = R * (1 - a[..., None]) + c * a[..., None]
    touched = sorted(set(mod[new])); assert touched == hit; info.append(len(touched)); print(names, 'replaced', int(new.sum()), 'modules', len(touched))
assert info == [5, 1]                          # Parnas 1972: a storage decision reaches five modules, then one
im = Image.fromarray(np.clip(bg, 0, 255).astype('uint8'))
c, a = card(); rot = lambda z: z.rotate(1.3, Image.BICUBIC, expand=True); a2 = rot(a); c2 = rot(c); size = (a2.width // 2, a2.height // 2); a2 = a2.resize(size, Image.LANCZOS); c2 = c2.resize(size, Image.LANCZOS)
at = (PAD - 10, 120); sh = Image.new('L', (CW, CH), 0); sh.paste(a2, (at[0] + 7, at[1] + 9)); sh = sh.filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * .62))
im.paste((22, 24, 22), (0, 0), sh); im.paste(c2, at, a2)
d = ImageDraw.Draw(im); F = lambda w, s: ImageFont.truetype(f'plex{w}.ttf', s); INK, DIM = (24, 24, 22), (40, 42, 40)
head = lambda y, t: d.text((PAD, y), t, font=F(600, 100), fill=INK, anchor='ls')
head(TOP - 76, 'First design: five modules to change'); head(Y[1] - 76, 'Second design: one module to change')
for i, t in enumerate(['One change to a program on punched cards.', 'Both decks are seen from above. The marker went on', 'when they were new, so every card replaced since', 'then (red) leaves a gap in the ink.', '',
    'DIA-502. Which modules must change is from', 'D. L. Parnas, Communications of the ACM,', 'December 1972. He does not mention cards. How many', 'cards each module takes is invented for the picture.']):
    d.text((1830, 200 + i * 66), t, font=F(600 if i == 0 else 400, 52), fill=INK, anchor='ls')
im.save('502e-decks.png'); im.resize((CW // 2, CH // 2), Image.LANCZOS).save('view.png'); print(im.size)
