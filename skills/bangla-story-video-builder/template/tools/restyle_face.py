#!/usr/bin/env python3
"""Human-style eyebrows and lips for every character SVG in public/characters/ (v13).

* Eyebrows: the old single stroke becomes a filled, tapered, arched brow (thicker at the inner end,
  thin at the outer tail), drawn along the SAME centre line, so every expression keeps its shape.
* Lips: every one of the 10 mouth shapes (rest, smile, sad, A, E, O, U, MBP, FV, shout) is redrawn
  as an upper lip (with cupid's bow) + fuller lower lip + mouth line + soft highlight, in a lip colour
  chosen per character. In the side view the lips sit ON the face profile (upper lip, lower lip, mouth line).
* bhut (ghost) is left alone.

Idempotent: files that already contain data-style="v13" are skipped. After running, run
    python3 tools/build_chars.py
"""
import glob, math, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# lip colours: (upper lip, lower lip, mouth line, inside of the mouth)
LIPS = {
    'woman-saree': ('#d9697f', '#e68aa0', '#8a3347', '#4b1521'),
    'girl-purple': ('#d06a78', '#e0808c', '#7a2f36', '#4b1521'),
    'petni': ('#7d1b2a', '#9a2638', '#3a0b12', '#2a0a10'),
    'man-kurta': ('#c4655c', '#d27a6e', '#7a3a35', '#4b1521'),
    'bearded-man': ('#a85248', '#bb6358', '#5e2a25', '#3e1216'),
    'boy-cap': ('#c8625a', '#d8756b', '#7a3a32', '#4b1521'),
    'old-man': ('#b35c55', '#c56e64', '#6e3430', '#4b1521'),
    'brahmadaitya': ('#86667e', '#9a7b93', '#4a3345', '#3a1f2e'),
}
DEFAULT_LIPS = LIPS['man-kurta']
# brow thickness at the inner end (design units): women finer, men / old men fuller
BROW_W = {'woman-saree': 3.6, 'girl-purple': 3.3, 'petni': 3.0, 'man-kurta': 3.9, 'bearded-man': 4.2,
          'boy-cap': 3.5, 'old-man': 4.4, 'brahmadaitya': 3.8}

f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.') if abs(v) > 1e-9 else '0'


def catmull(pts, closed=True):
    """smooth closed path through points (Catmull-Rom -> cubic Bezier)"""
    n = len(pts)
    d = 'M%s %s' % (f(pts[0][0]), f(pts[0][1]))
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0 = pts[(i - 1) % n] if (closed or i > 0) else pts[i]
        p1, p2 = pts[i], pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if (closed or i + 2 < n) else p2
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += 'C%s %s %s %s %s %s' % (f(c1[0]), f(c1[1]), f(c2[0]), f(c2[1]), f(p2[0]), f(p2[1]))
    return d + ('Z' if closed else '')


# ---------------------------------------------------------------- eyebrows
def parse_brow(d):
    m = re.match(r'M(-?[\d.]+) (-?[\d.]+) Q(-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+)$', d)
    if m:
        x0, y0, cx, cy, x1, y1 = map(float, m.groups())
        return (x0, y0), (cx, cy), (x1, y1)
    m = re.match(r'M(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+)$', d)
    if m:
        x0, y0, x1, y1 = map(float, m.groups())
        return (x0, y0), ((x0 + x1) / 2, (y0 + y1) / 2 - 1.8), (x1, y1)  # straight expression brows get a soft arch
    raise ValueError(d)


def brow_shape(d, color, inner_sign, wmax):
    a, c, b = parse_brow(d)
    inner, outer = (a, b) if a[0] * inner_sign >= b[0] * inner_sign else (b, a)
    # a touch longer than the old stroke (real brows are longer than the eye is wide)
    def ext(p, q, k):  # move p away from q by k
        dx, dy = p[0] - q[0], p[1] - q[1]; L = math.hypot(dx, dy) or 1
        return (p[0] + dx / L * k, p[1] + dy / L * k)
    I, O = ext(inner, c, 0.7), ext(outer, c, 2.2)
    N = 14
    pts = []
    for i in range(N + 1):
        t = i / N
        x = (1 - t) ** 2 * I[0] + 2 * (1 - t) * t * c[0] + t * t * O[0]
        y = (1 - t) ** 2 * I[1] + 2 * (1 - t) * t * c[1] + t * t * O[1]
        dx = 2 * (1 - t) * (c[0] - I[0]) + 2 * t * (O[0] - c[0])
        dy = 2 * (1 - t) * (c[1] - I[1]) + 2 * t * (O[1] - c[1])
        L = math.hypot(dx, dy) or 1
        nx, ny = dy / L, -dx / L          # normal
        if ny > 0: nx, ny = -nx, -ny      # make it point up
        w = wmax * (0.14 + 0.86 * (1 - t ** 1.3)) * (0.78 + 0.22 * min(1, t / 0.1))
        up, dn = w * 0.58, w * 0.42       # a little more weight above the line: the arch reads clearly
        pts.append(((x + nx * up, y + ny * up), (x - nx * dn, y - ny * dn)))
    top = [p[0] for p in pts]; bot = [p[1] for p in pts][::-1]
    poly = top + bot
    d2 = 'M' + ' L'.join('%s %s' % (f(x), f(y)) for x, y in poly) + 'Z'
    return '<path data-brow="1" d="%s" fill="%s" stroke="%s" stroke-width="0.5" stroke-linejoin="round"/>' % (d2, color, color)


def restyle_brows(s, name):
    wmax = BROW_W.get(name, 3.6)
    pat = re.compile(r'<path d="(M[^"]+)" stroke="(#[0-9a-fA-F]{6})" stroke-width="2\.[34]" stroke-linecap="round" fill="none"/>(?=</g>)')
    n = 0
    def sub(m):
        nonlocal n
        idx = m.start()
        eye = re.findall(r'<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\(', s[:idx])[-1]
        gid = re.findall(r'<g id="([^"]+)"', s[:idx])
        view_side = '-side-' in [g for g in gid if '-expr-' in g][-1]
        inner = 1 if view_side else (-1 if float(eye[0]) > 0 else 1)
        n += 1
        return brow_shape(m.group(1), m.group(2), inner, wmax)
    out = pat.sub(sub, s)
    return out, n


# ---------------------------------------------------------------- lips (front)
def lerp_pts(xs, fn):
    return [(x, fn(x)) for x in xs]


def lip_fns(w, c, m, tU, tL):
    line = lambda x: c + (m - c) * (1 - min(1, abs(x) / w) ** 2.2)
    def g(x):
        u = min(1, abs(x) / w)
        return ((1 - u ** 1.8) ** 0.85) * (1 - 0.30 * math.exp(-(x / (0.17 * w)) ** 2))
    def h(x):
        u = abs(x) / (w * 0.92)
        return (1 - u * u) ** 0.75 if u < 1 else 0
    return line, (lambda x: line(x) - tU * g(x)), (lambda x: line(x) + tL * h(x))


def poly(pts):
    return 'M' + ' L'.join('%s %s' % (f(x), f(y)) for x, y in pts) + 'Z'


def closed_lips(col, w, c, m, tU, tL, press=False):
    up, lo, ln, _ = col
    line, yU, yL = lip_fns(w, c, m, tU, tL)
    xs = [-w + 2 * w * i / 20 for i in range(21)]
    upper = lerp_pts(xs, yU) + lerp_pts(xs[::-1], line)
    xl = [x for x in xs if abs(x) <= w * 0.92]
    lower = lerp_pts(xl, lambda x: line(x) + 0.1) + lerp_pts(xl[::-1], yL)
    s = '<path d="%s" fill="%s"/>' % (poly(lower), lo)
    s += '<path d="%s" fill="%s"/>' % (poly(upper), up)
    # soft light on the lower lip
    s += '<ellipse cx="0" cy="%s" rx="%s" ry="0.8" fill="#fff" opacity="%s"/>' % (f(line(0) + tL * 0.58), f(w * 0.2), '.28' if not press else '.15')
    s += '<path d="M%s" stroke="%s" stroke-width="%s" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' % (
        ' L'.join('%s %s' % (f(x), f(line(x))) for x in xs), ln, '1' if press else '0.85')
    return s


def open_lips(col, w, c, m, ho, tU, tL, th=0, tongue=True, lower_up=0.0):
    up, lo, ln, cav = col
    line, yU, yL = lip_fns(w, c, m, tU, tL)
    xs = [-w + 2 * w * i / 20 for i in range(21)]
    yl = lambda x: line(x) + ho * (1 - min(1, abs(x) / w) ** 2) ** 0.75
    s = ''
    # lower lip (behind the cavity so the cavity cuts it)
    xl = [x for x in xs if abs(x) <= w * 0.94]
    lower = lerp_pts(xl, lambda x: yl(x) - lower_up) + lerp_pts(xl[::-1], lambda x: yl(x) + tL * ((1 - (abs(x) / (w * 0.94)) ** 2) ** 0.75))
    s += '<path d="%s" fill="%s"/>' % (poly(lower), lo)
    cavity = lerp_pts(xs, line) + lerp_pts(xs[::-1], lambda x: yl(x) - lower_up)
    s += '<path d="%s" fill="%s"/>' % (poly(cavity), cav)
    if tongue and ho > 5:
        ry = ho * 0.30
        s += '<ellipse cx="0" cy="%s" rx="%s" ry="%s" fill="#d9697a"/>' % (f(yl(0) - lower_up - ry * 0.85), f(w * 0.46), f(ry))
    if th:
        xt = [x for x in xs if abs(x) <= w * 0.86]
        teeth = lerp_pts(xt, line) + lerp_pts(xt[::-1], lambda x: line(x) + th * (1 - (abs(x) / (w * 0.86)) ** 2) ** 0.5)
        s += '<path d="%s" fill="#fffaf4"/>' % poly(teeth)
    # lower lip on top of the cavity edge (thin band) and upper lip
    band = lerp_pts(xl, lambda x: yl(x) - lower_up - 0.5) + lerp_pts(xl[::-1], lambda x: yl(x) + tL * ((1 - (abs(x) / (w * 0.94)) ** 2) ** 0.75))
    s += '<path d="%s" fill="%s"/>' % (poly(band), lo)
    upper = lerp_pts(xs, yU) + lerp_pts(xs[::-1], line)
    s += '<path d="%s" fill="%s"/>' % (poly(upper), up)
    s += '<ellipse cx="0" cy="%s" rx="%s" ry="0.8" fill="#fff" opacity=".25"/>' % (f(yl(0) - lower_up + tL * 0.55), f(w * 0.18))
    s += '<path d="M%s" stroke="%s" stroke-width="0.7" fill="none" stroke-linecap="round" opacity=".8"/>' % (
        ' L'.join('%s %s' % (f(x), f(line(x))) for x in xs), ln)
    return s


def round_lips(col, rx, ry, cy, irx, iry, icy):
    up, lo, ln, cav = col
    s = '<ellipse cx="0" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (f(cy), f(rx), f(ry), lo)
    s += '<path d="M%s %s A%s %s 0 0 1 %s %s Q0 %s %s %s Z" fill="%s"/>' % (f(-rx), f(cy), f(rx), f(ry), f(rx), f(cy), f(cy - ry * 0.55), f(-rx), f(cy), up)
    s += '<ellipse cx="0" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (f(icy), f(irx), f(iry), cav)
    s += '<ellipse cx="0" cy="%s" rx="%s" ry="0.7" fill="#fff" opacity=".25"/>' % (f(cy + ry * 0.62), f(rx * 0.35))
    return s


def front_mouths(col, k=1.0):
    """k = lip fullness (1.0 women / children, ~0.85 men)"""
    return {
        'rest': closed_lips(col, 10.8, 0.0, 0.8, 3.0 * k, 4.6 * k),
        'MBP': closed_lips(col, 10.2, 0.2, 0.5, 2.5 * k, 3.7 * k, press=True),
        'sad': closed_lips(col, 10.2, 3.4, -0.4, 2.6 * k, 4.8 * k),
        'smile': open_lips(col, 12, -1.6, 1.0, 5.0, 2.8 * k, 3.6 * k, th=2.4, tongue=False),
        'A': open_lips(col, 7.8, 0.6, -0.8, 9.0, 2.8 * k, 4.0 * k, th=2.0),
        'E': open_lips(col, 10.5, 0.4, -0.3, 4.4, 2.8 * k, 3.8 * k, th=2.4, tongue=False),
        'O': round_lips(col, 6.8, 8.0, 3.2, 3.6, 5.2, 3.4),
        'U': round_lips(col, 5.4, 5.0, 1.6, 2.6, 2.2, 1.6),
        'FV': open_lips(col, 10, 0.2, -0.4, 2.8, 2.5 * k, 4.0 * k, th=2.6, tongue=False, lower_up=0.8),
        'shout': open_lips(col, 12.2, -0.8, -2.2, 12.0, 2.8 * k, 4.0 * k, th=3.0),
    }

LIP_FULL = {'man-kurta': 0.85, 'bearded-man': 0.85, 'old-man': 0.8, 'boy-cap': 0.9, 'brahmadaitya': 0.85}


# ---------------------------------------------------------------- lips (side, on the face profile)
# profile (base coordinates of the head path, same transform as the skin path):
#   nose underside (38,-330.5) -> upper lip front (39..40,-327) -> mouth notch (34,-322.5) -> lower lip (35,-319..-316)
UPPER_EDGE = 'M38 -330.5 C39.5 -329.5 40 -327.5 39 -325.5 C38 -324 35.5 -323.5 34 -322.5'
LOWER_EDGE = 'C33 -321 35 -319 35 -316'


def contour_x(y):
    """x of the lower-lip contour at height y (cubic (34,-322.5) (33,-321) (35,-319) (35,-316))"""
    P = [(34, -322.5), (33, -321), (35, -319), (35, -316)]
    best = None
    for i in range(201):
        t = i / 200
        yy = sum(c * p[1] for c, p in zip(((1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3), P))
        xx = sum(c * p[0] for c, p in zip(((1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3), P))
        if best is None or abs(yy - y) < best[0]: best = (abs(yy - y), xx)
    return best[1]


def side_mouth(col, kx, ky, h=0.0, teeth=0.0, tongue=False, lower_shift=0.0):
    up, lo, ln, cav = col
    y0 = -322.5
    s = ''
    # lower lip patch on the profile
    s += '<path d="M34 -322.5 %s L34.3 -316.8 C31.6 -317.4 29.4 -318.9 %s %s Q30.8 -322.4 34 -322.5Z" fill="%s"/>' % (LOWER_EDGE.replace('35 -316', '35 -317.2'), f(kx + 1.8), f(y0 + 0.6), lo)
    if h > 0.2:
        xc = contour_x(y0 + h)
        cav_d = 'M34 %s L30 %s Q%s %s %s %s Q29 %s 30.5 %s L%s %s Z' % (f(y0), f(y0 + (ky - y0) * 0.4 - 0.1), f(kx + 1), f(ky - 0.2), f(kx), f(ky), f(y0 + h * 0.95), f(y0 + h * 0.98), f(xc), f(y0 + h))
        s += '<path d="%s" fill="%s"/>' % (cav_d, cav)
        if teeth:
            s += '<path d="M33.4 %s L29 %s L29.4 %s L33.2 %s Z" fill="#fffaf4"/>' % (f(y0 - 0.1), f(y0 - 0.3), f(y0 + teeth), f(y0 + teeth))
        if tongue:
            s += '<ellipse cx="30.2" cy="%s" rx="2.6" ry="%s" fill="#d9697a"/>' % (f(y0 + h * 0.78), f(max(0.7, h * 0.24)))
        # lower lip rim just under the opening
        s += '<path d="M%s %s L%s %s Q30 %s 28.5 %s L%s %s Z" fill="%s"/>' % (f(contour_x(y0 + h + 0.9)), f(y0 + h + 0.9), f(contour_x(y0 + h + 0.9) + 0.3), f(y0 + h + 1.8), f(y0 + h + 2.6), f(y0 + h + 1.2), f(contour_x(y0 + h + 0.9)), f(y0 + h + 0.9), lo)
    # upper lip patch on the profile
    # only the red part of the upper lip (the lip bulge down to the notch), not the whole lip-to-nose strip
    s += '<path d="M39.44 -328.38 C39.63 -327.5 39.5 -326.5 39 -325.5 C38 -324 35.5 -323.5 34 -322.5 L30 %s Q%s %s %s %s C29 -325.6 33.5 -327 36.2 -327.9 C37.6 -328.4 38.6 -328.5 39.44 -328.38Z" fill="%s"/>' % (f(y0 - 0.3), f(kx + 1.2), f(ky - 0.4), f(kx), f(ky - 0.3), up)
    # mouth line
    if h <= 0.2:
        s += '<path d="M34.3 -322.5 Q%s %s %s %s" stroke="%s" stroke-width="0.9" fill="none" stroke-linecap="round"/>' % (f(30), f(y0 - 0.2 + (ky - y0) * 0.35), f(kx), f(ky), ln)
    else:
        s += '<path d="M34 -322.5 Q30 %s %s %s" stroke="%s" stroke-width="0.7" fill="none" stroke-linecap="round" opacity=".8"/>' % (f(y0 + (ky - y0) * 0.4 - 0.1), f(kx), f(ky), ln)
    s += '<ellipse cx="32.6" cy="-318.6" rx="1.3" ry="0.55" fill="#fff" opacity=".3"/>'
    return s


def side_mouths(col):
    return {
        'rest': side_mouth(col, 26.6, -323.3),
        'MBP': side_mouth(col, 27.6, -322.9),
        'sad': side_mouth(col, 26.8, -320.9),
        'smile': side_mouth(col, 25.8, -324.6, h=1.8, teeth=1.1),
        'A': side_mouth(col, 27.6, -323.0, h=3.8, teeth=1.1, tongue=True),
        'E': side_mouth(col, 26.0, -323.0, h=2.1, teeth=1.2),
        'O': side_mouth(col, 29.6, -322.6, h=3.0, tongue=False),
        'U': side_mouth(col, 30.8, -322.6, h=2.2),
        'FV': side_mouth(col, 27.6, -322.8, h=1.4, teeth=1.3),
        'shout': side_mouth(col, 25.8, -323.2, h=4.8, teeth=1.3, tongue=True),
    }


def restyle_mouths(s, name, col):
    fm, sm = front_mouths(col, LIP_FULL.get(name, 1.0)), side_mouths(col)
    side_tf = re.search(r'<path transform="(translate\(4 [^"]*)" d="M4 -398', s[s.index('<g id="%s-side-head"' % name):])
    side_tf = side_tf.group(1) if side_tf else ''
    pat = re.compile(r'(<g id="%s-(front|side)-mouth-(\w+)" data-mouth="\w+" )transform="([^"]*)"( style="[^"]*">)(.*?)</g>' % re.escape(name), re.S)
    cnt = 0
    def sub(m):
        nonlocal cnt
        assert '<g' not in m.group(6), 'unexpected nested group in a mouth'
        view, key, tf = m.group(2), m.group(3), m.group(4)
        cnt += 1
        if view == 'front':
            return '%stransform="%s"%s%s</g>' % (m.group(1), tf, m.group(5), fm[key])
        my = re.search(r'translate\((-?[\d.]+) (-?[\d.]+)\)', tf).group(2)
        return '%sdata-my="%s" transform="%s"%s%s</g>' % (m.group(1), my, side_tf, m.group(5), sm[key])
    return pat.sub(sub, s), cnt


def main():
    for path in sorted(glob.glob(os.path.join(ROOT, 'public', 'characters', '*.svg'))):
        name = os.path.splitext(os.path.basename(path))[0]
        if name == 'bhut':
            print('skip   ', name); continue
        s = open(path, encoding='utf-8').read()
        if 'data-style="v13"' in s:
            print('already', name); continue
        s, nb = restyle_brows(s, name)
        s, nm = restyle_mouths(s, name, LIPS.get(name, DEFAULT_LIPS))
        s = s.replace('<svg ', '<svg data-style="v13" ', 1)
        open(path, 'w', encoding='utf-8').write(s)
        print('done   ', name, 'brows', nb, 'mouths', nm)


if __name__ == '__main__':
    main()
