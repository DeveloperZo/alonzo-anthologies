"""Stock-and-flow primitives for the systems reference set (DIA-3xx).

Baseline notation, close to Meadows and to common system dynamics practice:
stocks are boxes, flows are thick pipes with a valve, clouds are sources and
sinks outside the boundary, auxiliaries are small open circles, information
links are thin curved arrows with a polarity mark, and loops carry an R or B
badge. Every diagram imports from here so a notation change lands everywhere.
"""
import math
import os
from xml.sax.saxutils import escape as _esc

INK = "#2B2B3A"
MUTED = "#6B6B85"
GRAY = "#9B9BA8"
PIPE = "#8C8C9C"
BG = "#FAFAF8"
RED = "#C94B2E"
GREEN = "#2A7A5F"
BLUE = "#3A5498"
AMBER = "#C9880A"
SERIF = "Georgia, 'Times New Roman', serif"
SANS = "'Helvetica Neue', Arial, sans-serif"

PIPE_W = 12
HEAD_L, HEAD_W = 16, 24
STOCK_W, STOCK_H = 160, 64
AUX_R = 3.5
HANDLE = 24          # valve stem length
LINK_W = 1.25


def esc(s):
    return _esc(str(s))


def _unit(dx, dy):
    d = math.hypot(dx, dy) or 1.0
    return dx / d, dy / d


class Node:
    """Something an information link can start or end on."""

    def __init__(self, x, y, r=0.0):
        self.x, self.y, self.r = x, y, r

    @property
    def p(self):
        return (self.x, self.y)


class Stock:
    def __init__(self, cx, cy, w=STOCK_W, h=STOCK_H):
        self.cx, self.cy, self.w, self.h = cx, cy, w, h

    def l(self, f=0.5):
        return (self.cx - self.w / 2, self.cy - self.h / 2 + f * self.h)

    def r(self, f=0.5):
        return (self.cx + self.w / 2, self.cy - self.h / 2 + f * self.h)

    def t(self, f=0.5):
        return (self.cx - self.w / 2 + f * self.w, self.cy - self.h / 2)

    def b(self, f=0.5):
        return (self.cx - self.w / 2 + f * self.w, self.cy + self.h / 2)


class Diagram:
    def __init__(self, dia, title, desc, caption, w=860, h=420):
        self.dia, self.title, self.desc, self.caption = dia, title, desc, caption
        self.w, self.h = w, h
        self.zones, self.pipes, self.links, self.nodes, self.labels = [], [], [], [], []
        self.colors = set()
        self.pipe_specs, self.cloud_pts = [], []
        # Transplant mode (SD_TRANSPLANT=1): named valves become transplanters in
        # place, so the layout is untouched. Output goes to transplanted/.
        self.transplant, self.subdir = {}, ""
        if os.environ.get("SD_TRANSPLANT"):
            from transplants import PLAN
            plan = PLAN.get(dia, {})
            self.transplant = plan.get("swap", {})
            self.verdict = plan.get("verdict", "")
            self.dia = dia + "T"
            self.title = title + " (with transplanters)"
            self.caption = caption.split(":")[0] + ", with transplanters"
            self.subdir = "transplanted"

    def path(self, folder, name):
        out = os.path.join(folder, self.subdir)
        os.makedirs(out, exist_ok=True)
        return os.path.join(out, f"{self.dia}-{name}.svg")

    # ---------- clouds, stocks, pipes, valves ----------
    def cloud(self, cx, cy):
        """Source or sink: a ring of bumps around an ellipse."""
        n, rx, ry = 7, 20, 13
        pts = [(cx + rx * math.cos(2 * math.pi * i / n - math.pi / 2),
                cy + ry * math.sin(2 * math.pi * i / n - math.pi / 2)) for i in range(n)]
        d = f"M{pts[0][0]:.1f},{pts[0][1]:.1f}"
        for i in range(1, n + 1):
            x, y = pts[i % n]
            d += f" A9,9 0 0 1 {x:.1f},{y:.1f}"
        self.nodes.append(f'<path d="{d} Z" fill="#FFFFFF" stroke="{MUTED}" stroke-width="1.5"/>')
        self.cloud_pts.append((cx, cy))
        return (cx, cy)

    def stock(self, cx, cy, label, sub=None, w=STOCK_W, h=STOCK_H):
        s = Stock(cx, cy, w, h)
        x, y = cx - w / 2, cy - h / 2
        self.nodes.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w}" height="{h}" '
                          f'fill="#FFFFFF" stroke="{INK}" stroke-width="1.75"/>')
        lines = label.split("\n")
        if sub:
            lines_y = [cy - 6 - 8 * (len(lines) - 1) + 16 * i for i in range(len(lines))]
        else:
            lines_y = [cy + 5 - 8 * (len(lines) - 1) + 16 * i for i in range(len(lines))]
        for ln, ly in zip(lines, lines_y):
            self.nodes.append(f'<text x="{cx}" y="{ly:.1f}" text-anchor="middle" font-family="{SERIF}" '
                              f'font-size="14" font-weight="700" fill="{INK}">{esc(ln)}</text>')
        if sub:
            self.nodes.append(f'<text x="{cx}" y="{lines_y[-1] + 17:.1f}" text-anchor="middle" '
                              f'font-family="{SANS}" font-size="10.5" fill="{MUTED}">{esc(sub)}</text>')
        return s

    def pipe(self, pts, arrow=True):
        """Material flow along an orthogonal polyline; arrowhead at the last point.

        Stored as a spec and drawn at the end, so a transplanter can dock at
        either end of it after it is declared.
        """
        spec = {"pts": [tuple(p) for p in pts], "arrow": arrow}
        self.pipe_specs.append(spec)
        return spec

    def _draw_pipe(self, pts, arrow):
        pts = list(pts)
        (x0, y0), (x1, y1) = pts[-2], pts[-1]
        ux, uy = _unit(x1 - x0, y1 - y0)
        if arrow:
            tip = (x1, y1)
            base = (x1 - ux * HEAD_L, y1 - uy * HEAD_L)
            pts[-1] = (base[0] + ux * 1, base[1] + uy * 1)
        d = " ".join(f"{'M' if i == 0 else 'L'}{x:.1f},{y:.1f}" for i, (x, y) in enumerate(pts))
        self.pipes.append(f'<path d="{d}" fill="none" stroke="{PIPE}" stroke-width="{PIPE_W}" '
                          f'stroke-linejoin="miter"/>')
        if arrow:
            px, py = -uy, ux
            a = (base[0] + px * HEAD_W / 2, base[1] + py * HEAD_W / 2)
            b = (base[0] - px * HEAD_W / 2, base[1] - py * HEAD_W / 2)
            self.pipes.append(f'<path d="M{tip[0]:.1f},{tip[1]:.1f} L{a[0]:.1f},{a[1]:.1f} '
                              f'L{b[0]:.1f},{b[1]:.1f} Z" fill="{PIPE}"/>')

    def _pipe_at(self, x, y):
        """The pipe spec with a segment passing through (x, y)."""
        for spec in self.pipe_specs:
            pts = spec["pts"]
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                if (min(ax, bx) - 1 <= x <= max(ax, bx) + 1) and (min(ay, by) - 1 <= y <= max(ay, by) + 1):
                    return spec
        return None

    def dock(self, spec, end, name, label_side="above", kebab=None, L=44):
        """Dock a transplanter where a flow meets a stock: the inserter between belt and chest.

        end: 'end' (inflow: the belt delivers into the stock) or 'start'
        (outflow: the transplanter takes from the stock and puts on the belt).
        The pipe is shortened so it ends at (or starts from) the transplanter.
        """
        pts = spec["pts"]
        if end == "end":
            (x0, y0), (x1, y1) = pts[-2], pts[-1]
            ux, uy = _unit(x1 - x0, y1 - y0)
            cx, cy = x1 - ux * (L / 2 + 1), y1 - uy * (L / 2 + 1)
            pts[-1] = (x1 - ux * (L + 2), y1 - uy * (L + 2))
        else:
            (x0, y0), (x1, y1) = pts[0], pts[1]
            ux, uy = _unit(x1 - x0, y1 - y0)
            cx, cy = x0 + ux * (L / 2 + 1), y0 + uy * (L / 2 + 1)
            pts[0] = (x0 + ux * (L + 2), y0 + uy * (L + 2))
        axis = "h" if abs(ux) > abs(uy) else "v"
        dirn = {(1, 0): "right", (-1, 0): "left", (0, 1): "down", (0, -1): "up"}[(round(ux), round(uy))]
        n_lines = len(name.split("\n"))
        if axis == "h":
            # label sits over the belt side, clear of the stock box
            toward_stock = ux if end == "end" else -ux
            anchor = "end" if toward_stock > 0 else "start"
            lx = cx - toward_stock * (L / 2 - 6)
            lxy = (lx, cy - 20 - 14 * (n_lines - 1)) if label_side == "above" else (lx, cy + 30)
        else:
            right = label_side in ("right", "above")
            lxy = (cx + (24 if right else -24), cy + 4 - 7 * (n_lines - 1))
            anchor = "start" if right else "end"
        return self.transplanter(cx, cy, name, w=L, h=26, axis=axis, dirn=dirn, lxy=lxy, anchor=anchor,
                                 kebab=kebab)

    def _near_cloud(self, p):
        return any(math.hypot(p[0] - c[0], p[1] - c[1]) < 32 for c in self.cloud_pts)

    def valve(self, x, y, label, axis="h", side="down", lpos=None, dirn=None):
        """Bow-tie valve on a pipe, with a stem ending in the rate's handle.

        axis: direction of the pipe ('h' or 'v'). side: where the stem points.
        dirn: direction the material travels, used only when this valve is
        swapped for a transplanter in transplant mode.
        Returns the handle Node, which information links attach to.
        """
        key = label.split("\n")[0]
        docked = None
        if key in self.transplant:
            spec_t = self.transplant[key]
            if isinstance(spec_t, str):
                name, end, lside = spec_t, None, "above"
            else:
                name, end = spec_t[0], spec_t[1]
                lside = spec_t[2] if len(spec_t) > 2 else "above"
            pipe = self._pipe_at(x, y)
            if end is None:
                p0, p1 = pipe["pts"][0], pipe["pts"][-1]
                end = "end" if self._near_cloud(p0) else ("start" if self._near_cloud(p1) else "end")
            docked = self.dock(pipe, end, name, label_side=lside)
        if docked is not None:
            # the flow keeps its name on the belt; no valve: the transplanter sets the transfer
            if lpos is None:
                lpos = {"down": (x, y - 20, "middle"), "up": (x, y + 30, "middle"),
                        "left": (x + 18, y + 4, "start"), "right": (x - 18, y + 4, "end")}[side]
            lx, ly, anchor = lpos
            for i, ln in enumerate(label.split("\n")):
                self.labels.append(f'<text x="{lx}" y="{ly + 14 * i}" text-anchor="{anchor}" font-family="{SERIF}" '
                                   f'font-style="italic" font-size="13" fill="{MUTED}">{esc(ln)}</text>')
            return docked
        s, k = 11, 10
        if axis == "h":
            d = (f"M{x - s},{y - k} L{x + s},{y + k} L{x + s},{y - k} L{x - s},{y + k} Z")
        else:
            d = (f"M{x - k},{y - s} L{x + k},{y + s} L{x - k},{y + s} L{x + k},{y - s} Z")
        dx, dy = {"down": (0, 1), "up": (0, -1), "left": (-1, 0), "right": (1, 0)}[side]
        hx, hy = x + dx * HANDLE, y + dy * HANDLE
        self.nodes.append(f'<line x1="{x}" y1="{y}" x2="{hx}" y2="{hy}" stroke="{INK}" stroke-width="1.5"/>')
        self.nodes.append(f'<path d="{d}" fill="{INK}" stroke="{INK}" stroke-width="1" stroke-linejoin="round"/>')
        self.nodes.append(f'<circle cx="{hx}" cy="{hy}" r="4.5" fill="#FFFFFF" stroke="{INK}" stroke-width="1.5"/>')
        if lpos is None:
            # label on the opposite side of the pipe from the stem
            lpos = {"down": (x, y - 20, "middle"), "up": (x, y + 30, "middle"),
                    "left": (x + 18, y + 4, "start"), "right": (x - 18, y + 4, "end")}[side]
        lx, ly, anchor = lpos
        for i, ln in enumerate(label.split("\n")):
            self.labels.append(f'<text x="{lx}" y="{ly + 14 * i}" text-anchor="{anchor}" font-family="{SERIF}" '
                               f'font-style="italic" font-size="13" fill="{INK}">{esc(ln)}</text>')
        return Node(hx, hy, 4.5)

    def aux(self, x, y, label, pos="below", color=INK, dashed=False):
        dash = ' stroke-dasharray="2,2"' if dashed else ""
        self.nodes.append(f'<circle cx="{x}" cy="{y}" r="{AUX_R}" fill="#FFFFFF" stroke="{color}" '
                          f'stroke-width="1.5"{dash}/>')
        lines = label.split("\n")
        n = len(lines)
        if pos == "below":
            ys, anchor, lx = [y + 20 + 14 * i for i in range(n)], "middle", x
        elif pos == "above":
            ys, anchor, lx = [y - 12 - 14 * (n - 1 - i) for i in range(n)], "middle", x
        elif pos == "left":
            ys, anchor, lx = [y + 4 - 7 * (n - 1) + 14 * i for i in range(n)], "end", x - 9
        else:
            ys, anchor, lx = [y + 4 - 7 * (n - 1) + 14 * i for i in range(n)], "start", x + 9
        for ln, ly in zip(lines, ys):
            self.labels.append(f'<text x="{lx}" y="{ly}" text-anchor="{anchor}" font-family="{SERIF}" '
                               f'font-size="13" fill="{color}">{esc(ln)}</text>')
        return Node(x, y, AUX_R)

    # ---------- information links ----------
    def link(self, a, b, sag=0.0, sign=None, color=INK, pol_t=0.5, pol_side=1, delay=False,
             delay_t=0.5, port=None, dashed=False, label=None, label_off=(0, 0), broken=None):
        """Curved information link from a to b (Node or (x, y)).

        sag: bulge in px, positive bulges to the left of the travel direction.
        sign: '+' or '-' polarity mark near pol_t, on the pol_side of the curve.
        delay: draw the two-bar delay mark at delay_t.
        broken: annotation text; cuts a gap at t=0.5 with hash marks.
        """
        pa = a.p if isinstance(a, Node) else a
        pb = b.p if isinstance(b, Node) else b
        ra = a.r if isinstance(a, Node) else 0
        rb = b.r if isinstance(b, Node) else 0
        mx, my = (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2
        ux, uy = _unit(pb[0] - pa[0], pb[1] - pa[1])
        nx, ny = uy, -ux        # left normal in screen coordinates
        c = (mx + nx * sag, my + ny * sag)
        # trim the ends to the node radius
        if ra:
            tx, ty = _unit(c[0] - pa[0], c[1] - pa[1])
            pa = (pa[0] + tx * (ra + 1.5), pa[1] + ty * (ra + 1.5))
        if rb:
            tx, ty = _unit(pb[0] - c[0], pb[1] - c[1])
            pb = (pb[0] - tx * (rb + 2.5), pb[1] - ty * (rb + 2.5))
        if port is None:
            port = not isinstance(a, Node)
        self.colors.add(color)
        mid = color.strip("#")
        dash = ' stroke-dasharray="5,4"' if dashed else ""

        def bez(t):
            return ((1 - t) ** 2 * pa[0] + 2 * (1 - t) * t * c[0] + t * t * pb[0],
                    (1 - t) ** 2 * pa[1] + 2 * (1 - t) * t * c[1] + t * t * pb[1])

        def tan(t):
            dx = 2 * (1 - t) * (c[0] - pa[0]) + 2 * t * (pb[0] - c[0])
            dy = 2 * (1 - t) * (c[1] - pa[1]) + 2 * t * (pb[1] - c[1])
            return _unit(dx, dy)

        if broken:
            # split at t=0.5 with a gap: de Casteljau halves, trimmed
            g = 0.06
            for t0, t1, head in ((0.0, 0.5 - g, False), (0.5 + g, 1.0, True)):
                q0, q1 = bez(t0), bez(t1)
                tx0, ty0 = tan(t0)
                tx1, ty1 = tan(t1)
                L = math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / 3
                c1 = (q0[0] + tx0 * L, q0[1] + ty0 * L)
                c2 = (q1[0] - tx1 * L, q1[1] - ty1 * L)
                mk = f' marker-end="url(#ah-{mid})"' if head else ""
                self.links.append(f'<path d="M{q0[0]:.1f},{q0[1]:.1f} C{c1[0]:.1f},{c1[1]:.1f} '
                                  f'{c2[0]:.1f},{c2[1]:.1f} {q1[0]:.1f},{q1[1]:.1f}" fill="none" '
                                  f'stroke="{color}" stroke-width="{LINK_W}"{dash}{mk}/>')
            for t in (0.5 - g, 0.5 + g):
                p = bez(t)
                tx, ty = tan(t)
                px, py = -ty, tx
                self.links.append(f'<line x1="{p[0] + px * 7:.1f}" y1="{p[1] + py * 7:.1f}" '
                                  f'x2="{p[0] - px * 7:.1f}" y2="{p[1] - py * 7:.1f}" stroke="{RED}" stroke-width="2"/>')
            p = bez(0.5)
            self.labels.append(f'<text x="{p[0] + 14:.1f}" y="{p[1] + 4:.1f}" font-family="{SERIF}" '
                               f'font-style="italic" font-size="11.5" fill="{RED}">{esc(broken)}</text>')
        else:
            self.links.append(f'<path d="M{pa[0]:.1f},{pa[1]:.1f} Q{c[0]:.1f},{c[1]:.1f} {pb[0]:.1f},{pb[1]:.1f}" '
                              f'fill="none" stroke="{color}" stroke-width="{LINK_W}"{dash} marker-end="url(#ah-{mid})"/>')
        if port:
            self.nodes.append(f'<circle cx="{pa[0]:.1f}" cy="{pa[1]:.1f}" r="2.5" fill="#FFFFFF" '
                              f'stroke="{color}" stroke-width="1.25"/>')
        if delay:
            p = bez(delay_t)
            tx, ty = tan(delay_t)
            px, py = -ty, tx
            for off in (-2.5, 2.5):
                qx, qy = p[0] + tx * off, p[1] + ty * off
                self.links.append(f'<line x1="{qx + px * 7:.1f}" y1="{qy + py * 7:.1f}" '
                                  f'x2="{qx - px * 7:.1f}" y2="{qy - py * 7:.1f}" stroke="{color}" stroke-width="1.6"/>')
        if sign:
            p = bez(pol_t)
            tx, ty = tan(pol_t)
            px, py = ty, -tx   # left normal of the tangent
            ox, oy = p[0] + px * 12 * pol_side, p[1] + py * 12 * pol_side
            self.polarity(ox, oy, sign, color)
        if label:
            p = bez(0.5)
            self.labels.append(f'<text x="{p[0] + label_off[0]:.1f}" y="{p[1] + label_off[1]:.1f}" '
                               f'text-anchor="middle" font-family="{SERIF}" font-style="italic" '
                               f'font-size="11.5" fill="{MUTED}">{esc(label)}</text>')
        return bez

    def polarity(self, x, y, sign, color=INK):
        glyph = "+" if sign == "+" else "−"
        self.labels.append(f'<text x="{x:.1f}" y="{y + 5:.1f}" text-anchor="middle" font-family="{SANS}" '
                           f'font-size="15" font-weight="700" fill="{color}">{glyph}</text>')

    # ---------- loops ----------
    def loop(self, x, y, label, name=None, color=None, name_pos="below"):
        kind = label[0]
        color = color or (RED if kind == "R" else GREEN)
        self.colors.add(color)
        r = 14
        a0 = math.radians(-60)
        sweep = 1 if kind == "R" else 0
        a1 = a0 + (1 if kind == "R" else -1) * math.radians(290)
        p0 = (x + r * math.cos(a0), y + r * math.sin(a0))
        p1 = (x + r * math.cos(a1), y + r * math.sin(a1))
        self.links.append(f'<path d="M{p0[0]:.1f},{p0[1]:.1f} A{r},{r} 0 1 {sweep} {p1[0]:.1f},{p1[1]:.1f}" '
                          f'fill="none" stroke="{color}" stroke-width="1.8"/>')
        # arrowhead at p1, pointing along the direction of travel
        sgn = 1 if kind == "R" else -1          # clockwise on screen for R
        tx, ty = -math.sin(a1) * sgn, math.cos(a1) * sgn
        nx, ny = -ty, tx
        tip = (p1[0] + tx * 5, p1[1] + ty * 5)
        b1 = (p1[0] - tx * 3 + nx * 4.5, p1[1] - ty * 3 + ny * 4.5)
        b2 = (p1[0] - tx * 3 - nx * 4.5, p1[1] - ty * 3 - ny * 4.5)
        self.links.append(f'<path d="M{tip[0]:.1f},{tip[1]:.1f} L{b1[0]:.1f},{b1[1]:.1f} L{b2[0]:.1f},{b2[1]:.1f} Z" fill="{color}"/>')
        self.labels.append(f'<text x="{x}" y="{y + 4.5}" text-anchor="middle" font-family="{SANS}" '
                           f'font-size="12" font-weight="700" fill="{color}">{esc(label)}</text>')
        if name:
            nx, ny, anc = {"below": (x, y + 32, "middle"), "above": (x, y - 22, "middle"),
                           "right": (x + 22, y + 4, "start"), "left": (x - 22, y + 4, "end")}[name_pos]
            for i, ln in enumerate(name.split("\n")):
                self.labels.append(f'<text x="{nx}" y="{ny + 13 * i}" text-anchor="{anc}" font-family="{SERIF}" '
                                   f'font-style="italic" font-size="11.5" fill="{color}">{esc(ln)}</text>')

    # ---------- transplanter (experimental, Zo's notation) ----------
    def transplanter(self, cx, cy, label, w=64, h=30, lpos="above", axis="h", dirn="right",
                     lxy=None, anchor="middle", kebab=None):
        """A component that moves material from a source to a destination.

        Collapsed form of a stock between two flows. It replaces the valve on
        that path, and information links land on it, never on a valve.
        Returns a Node (links trim to roughly its half-height) with .left/.right edge points.
        """
        if axis == "v":
            w, h = h, w
        x, y = cx - w / 2, cy - h / 2
        rx = min(w, h) / 2
        self.nodes.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" '
                          f'fill="#FFFFFF" stroke="{INK}" stroke-width="1.75"/>')
        ux, uy = {"right": (1, 0), "left": (-1, 0), "down": (0, 1), "up": (0, -1)}[dirn]
        px, py = -uy, ux
        if kebab:
            # Zo's delay mark: a kebab of three dots across the flow. The
            # transplanter owns the delay; the colour says which kind of loop
            # the delay sits in (RED reinforcing, GREEN balancing).
            for k in (-7, 0, 7):
                self.nodes.append(f'<circle cx="{cx + px * k}" cy="{cy + py * k}" r="2.6" fill="{kebab}"/>')
        for off in (() if kebab else (-6, 6)):
            bx, by = cx + ux * off, cy + uy * off
            a = (bx - ux * 4 + px * 7, by - uy * 4 + py * 7)
            t = (bx + ux * 4, by + uy * 4)
            b = (bx - ux * 4 - px * 7, by - uy * 4 - py * 7)
            self.nodes.append(f'<path d="M{a[0]},{a[1]} L{t[0]},{t[1]} L{b[0]},{b[1]}" '
                              f'fill="none" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>')
        if lxy is None:
            lxy = (cx, cy - h / 2 - 9 if lpos == "above" else cy + h / 2 + 18)
        for i, ln in enumerate(label.split("\n") if label else []):
            self.labels.append(f'<text x="{lxy[0]}" y="{lxy[1] + 14 * i}" text-anchor="{anchor}" '
                               f'font-family="{SERIF}" font-size="13" font-weight="700" fill="{INK}">{esc(ln)}</text>')
        n = Node(cx, cy, min(w, h) / 2)
        n.left, n.right = (x, cy), (x + w, cy)
        return n

    def auto(self, x, y):
        """Mark an automatic joint: a flow that meets a stock with no transplanter.

        Its rate depends only on the stock (overflow, an open drain, mains
        pressure). The open ring says "nothing to set here", so a missing
        transplanter does not read as forgotten.
        """
        self.nodes.append(f'<circle cx="{x}" cy="{y}" r="6.5" fill="{BG}" stroke="{MUTED}" stroke-width="1.75"/>')

    def delay_on(self, node, label=None, side="below"):
        """Delay mark on a transplanter: two bars across its outline.

        Reads as: what goes in comes out later. It is the collapsed form of a
        stock of material waiting inside; open the transplanter to see it.
        """
        ey = node.y + 13 if side == "below" else node.y - 13
        for off in (-3, 3):
            self.labels.append(f'<line x1="{node.x + off}" y1="{ey - 6}" x2="{node.x + off}" y2="{ey + 6}" '
                               f'stroke="{INK}" stroke-width="1.8"/>')
        if label:
            ly = ey + 20 if side == "below" else ey - 12
            self.labels.append(f'<text x="{node.x}" y="{ly}" text-anchor="middle" font-family="{SERIF}" '
                               f'font-style="italic" font-size="11.5" fill="{MUTED}">{esc(label)}</text>')

    def ask(self, x, y, n):
        """Numbered amber marker: a place where the notation asks for more description.

        It marks a question, not a new element. Nothing is added to the model.
        """
        self.labels.append(f'<circle cx="{x}" cy="{y}" r="9" fill="#FEF8E8" stroke="{AMBER}" stroke-width="1.5"/>')
        self.labels.append(f'<text x="{x}" y="{y + 4}" text-anchor="middle" font-family="{SANS}" font-size="11" '
                           f'font-weight="700" fill="{AMBER}">{n}</text>')

    def ask_list(self, x, y, title, items, gap=20):
        self.labels.append(f'<text x="{x}" y="{y}" font-family="{SANS}" font-size="11.5" font-weight="700" '
                           f'letter-spacing="0.05em" fill="{AMBER}">{esc(title)}</text>')
        for i, (n, where, question) in enumerate(items):
            ly = y + 24 + i * gap
            if n:
                self.ask(x + 9, ly - 4, n)
            self.labels.append(f'<text x="{x + 28}" y="{ly}" font-family="{SERIF}" font-size="12.5" fill="{INK}">'
                               f'<tspan font-weight="700">{esc(where)}</tspan>  {esc(question)}</text>')

    def boundary(self, x, y, w, h, label):
        """Dashed outline marking the inside of an opened-up component."""
        self.zones.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="#E3E8F5" '
                          f'fill-opacity="0.35" stroke="{BLUE}" stroke-width="1.25" stroke-dasharray="6,4"/>')
        self.labels.append(f'<text x="{x + w - 12}" y="{y + h - 10}" text-anchor="end" font-family="{SANS}" font-size="11" '
                           f'font-weight="700" letter-spacing="0.04em" fill="{BLUE}">{esc(label)}</text>')

    def row_label(self, x, y, text):
        self.labels.append(f'<text x="{x}" y="{y}" font-family="{SANS}" font-size="11.5" font-weight="700" '
                           f'letter-spacing="0.05em" fill="{MUTED}">{esc(text)}</text>')

    # ---------- free text ----------
    def note(self, x, y, text, size=12, color=MUTED, anchor="start", italic=False, weight=400):
        st = ' font-style="italic"' if italic else ""
        for i, ln in enumerate(text.split("\n")):
            self.labels.append(f'<text x="{x}" y="{y + i * size * 1.35:.1f}" text-anchor="{anchor}" '
                               f'font-family="{SERIF}" font-size="{size}" font-weight="{weight}" '
                               f'fill="{color}"{st}>{esc(ln)}</text>')

    def zone(self, pts, color, opacity=0.06):
        d = " ".join(f"{'M' if i == 0 else 'L'}{x},{y}" for i, (x, y) in enumerate(pts)) + " Z"
        self.zones.append(f'<path d="{d}" fill="{color}" opacity="{opacity}"/>')

    # ---------- output ----------
    def svg(self):
        tid = self.dia.lower() + "-t"
        did = self.dia.lower() + "-d"
        self.colors.add(INK)
        self.pipes = []
        for spec in self.pipe_specs:
            self._draw_pipe(spec["pts"], spec["arrow"])
        markers = "".join(
            f'<marker id="ah-{c.strip("#")}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" '
            f'markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 Z" fill="{c}"/></marker>'
            for c in sorted(self.colors))
        cap = (f'<text x="24" y="{self.h - 18}" font-family="{SANS}" font-size="12" fill="{MUTED}">'
               f'<tspan font-weight="700">{esc(self.dia)}</tspan> · {esc(self.caption)}</text>')
        rule = f'<line x1="24" y1="{self.h - 40}" x2="{self.w - 24}" y2="{self.h - 40}" stroke="#E4E2DC" stroke-width="1"/>'
        body = "\n  ".join(self.zones + self.pipes + self.links + self.nodes + self.labels)
        return (f'<svg viewBox="0 0 {self.w} {self.h}" xmlns="http://www.w3.org/2000/svg" role="img" '
                f'aria-labelledby="{tid} {did}">\n'
                f'  <title id="{tid}">{esc(self.dia)} · {esc(self.title)}</title>\n'
                f'  <desc id="{did}">{esc(self.desc)}</desc>\n'
                f'  <defs>{markers}</defs>\n'
                f'  <rect width="{self.w}" height="{self.h}" fill="{BG}"/>\n'
                f'  {body}\n  {rule}\n  {cap}\n</svg>\n')
