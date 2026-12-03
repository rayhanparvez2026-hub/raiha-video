#!/usr/bin/env python3
"""Replace the flat profile 'side' view of every character with a 3/4 (three-quarter) view.

The 3/4 view is built from the character's own FRONT view with a smooth horizontal warp:
the outline stays where it is, while everything inside (eyes, nose, mouth, beard, buttons,
saree pleats) slides toward the facing direction, the near eye stays big and the far eye
gets narrower, and the far ear disappears. That is how a cartoon head reads as "turned"
(both eyes visible, like the reference cartoon), and the body keeps its full front width.

The rig contract used by src/figures.tsx is kept exactly:
  <name>-side-rig > leg-far, arm-far, leg-near, torso, arm-near, head (data-px/data-py pivots),
  6 data-expr groups, 10 data-mouth groups, first eye group 'translate(x y) scale(s)'.

usage: python3 make_three_quarter.py <characters-dir>
"""
import math, re, sys, glob, os
import xml.etree.ElementTree as ET

NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NS)
T = lambda t: '{%s}%s' % (NS, t)

# ---- warps ------------------------------------------------------------------------------
class Warp:
    """x' = k*x + d*(1-(x/R)^2) inside |x|<R, k*x outside. Outline at +-R stays (scaled by k)."""
    def __init__(self, R, k, d, extra=0.0):
        self.R, self.k, self.d, self.extra = R, k, d, extra
    def __call__(self, x):
        x = float(x)
        if abs(x) < self.R:
            return self.k * x + self.d * (1 - (x / self.R) ** 2) + self.extra
        return self.k * x + self.extra
    def slope(self, x):
        x = float(x)
        if abs(x) < self.R:
            return self.k - 2 * self.d * x / self.R ** 2
        return self.k

HEAD = Warp(R=46, k=0.93, d=19)
HEAD_B = Warp(R=46, k=0.93, d=-12)   # angled back view: details slide away from the facing side
BODY = Warp(R=72, k=0.86, d=14)
BODY_B = Warp(R=72, k=0.86, d=-12)
BACK_HAIR = {'man-kurta': '#151515', 'bearded-man': '#141414', 'girl-purple': '#241e1e', 'petni': '#0c0b10'}
SHOE = 7  # shoes point toward the facing direction

f = lambda v: ('%.1f' % v).rstrip('0').rstrip('.') if abs(v - round(v)) > 1e-6 else str(int(round(v)))

# ---- path warping ---------------------------------------------------------------------
TOK = re.compile(r'[MmLlHhVvCcSsQqTtAaZz]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?')
NARGS = dict(M=2, L=2, H=1, V=1, C=6, S=4, Q=4, T=2, A=7, Z=0)

def warp_path(d, w):
    toks = TOK.findall(d)
    out, i, cmd = [], 0, None
    cx = cy = sx = sy = 0.0
    while i < len(toks):
        t = toks[i]
        if re.match(r'[A-Za-z]', t):
            cmd = t; i += 1
            if cmd in 'Zz':
                out.append('Z'); cx, cy = sx, sy
                continue
        n = NARGS[cmd.upper()]
        args = [float(a) for a in toks[i:i + n]]; i += n
        rel = cmd.islower(); C = cmd.upper()
        if C == 'H':
            x = args[0] + (cx if rel else 0); out.append('L%s %s' % (f(w(x)), f(cy))); cx = x
        elif C == 'V':
            y = args[0] + (cy if rel else 0); out.append('L%s %s' % (f(w(cx)), f(y))); cy = y
        elif C == 'A':
            rx, ry, rot, la, sw, x, y = args
            if rel: x += cx; y += cy
            out.append('A%s %s %s %d %d %s %s' % (f(rx * w.slope(x)), f(ry), f(rot), la, sw, f(w(x)), f(y))); cx, cy = x, y
        else:
            pts = []
            for j in range(0, n, 2):
                x, y = args[j], args[j + 1]
                if rel: x += cx; y += cy
                pts.append((x, y))
            out.append(C + ' '.join('%s %s' % (f(w(x)), f(y)) for x, y in pts))
            cx, cy = pts[-1]
            if C == 'M':
                sx, sy = cx, cy
                cmd = 'l' if rel else 'L'  # implicit lineto after moveto
    return ' '.join(out)

def warp_transform(tf, w):
    def rot(m):
        a, x, y = m.group(1), float(m.group(2)), float(m.group(3))
        return 'rotate(%s %s %s)' % (a, f(w(x)), f(y))
    return re.sub(r'rotate\((-?[\d.]+)[ ,]+(-?[\d.]+)[ ,]+(-?[\d.]+)\)', rot, tf)

def warp_el(el, w, dx=0.0):
    """warp one element (and its children) in place"""
    tag = el.tag.replace('{%s}' % NS, '')
    W = (lambda x: w(x) + dx)
    W.slope = w.slope  # type: ignore
    class _W:  # callable with slope
        def __call__(s, x): return w(x) + dx
        def slope(s, x): return w.slope(x)
    W = _W()
    a = el.attrib
    if tag == 'rect':
        x0 = float(a.get('x', 0)); x1 = x0 + float(a['width'])
        n0, n1 = W(x0), W(x1)
        a['x'] = f(n0); a['width'] = f(max(1.0, n1 - n0))
        if 'rx' in a: a['rx'] = f(min(float(a['rx']), (n1 - n0) / 2))
    elif tag in ('circle', 'ellipse'):
        x = float(a.get('cx', 0)); s = max(0.72, min(1.08, w.slope(x)))
        if tag == 'circle':
            el.tag = T('ellipse'); r = a.pop('r')
            a['rx'] = f(float(r) * s); a['ry'] = r
        else:
            a['rx'] = f(float(a['rx']) * s)
        a['cx'] = f(W(x))
    elif tag in ('polygon', 'polyline'):
        nums = [float(v) for v in re.findall(r'-?[\d.]+', a['points'])]
        a['points'] = ' '.join('%s,%s' % (f(W(nums[j])), f(nums[j + 1])) for j in range(0, len(nums), 2))
    elif tag == 'path':
        a['d'] = warp_path(a['d'], W)
    elif tag == 'line':
        a['x1'] = f(W(float(a['x1']))); a['x2'] = f(W(float(a['x2'])))
    if 'transform' in a and tag != 'g':
        a['transform'] = warp_transform(a['transform'], W)
    if tag in ('g', 'clipPath'):
        m = re.match(r'translate\((-?[\d.]+)[ ,]+(-?[\d.]+)\)(.*)$', a.get('transform', ''))
        if tag == 'g' and m:  # a small grouped motif (flower, button): move it as one piece, keep its shape
            a['transform'] = 'translate(%s %s)%s' % (f(W(float(m.group(1)))), m.group(2), m.group(3))
            return
        if 'transform' in a: a['transform'] = warp_transform(a['transform'], W)
        for ch in el: warp_el(ch, w, dx)

# ---- builders --------------------------------------------------------------------------
def clone(el):
    return ET.fromstring(ET.tostring(el))

def strip_ns_ids(el, old, new):
    for e in el.iter():
        for k in ('id',):
            if k in e.attrib: e.attrib[k] = e.attrib[k].replace(old, new)
        for k in ('clip-path',):
            if k in e.attrib: e.attrib[k] = e.attrib[k].replace(old, new)

def part_group(name, part, px, py, children):
    g = ET.Element(T('g'))
    g.attrib['id'] = '%s-side-%s' % (name, part)
    g.attrib['data-part'] = part
    g.attrib['data-px'] = f(px)
    g.attrib['data-py'] = f(py)
    for c in children: g.append(c)
    return g

def build_limb(name, src, part, w, shoe=False):
    ch = [clone(c) for c in src]
    for c in ch:
        warp_el(c, w)
        if shoe and c.tag == T('ellipse') and float(c.get('cy', 0)) > -30:
            c.attrib['cx'] = f(float(c.attrib['cx']) + SHOE)
            c.attrib['rx'] = f(float(c.attrib['rx']) + 4)
    return part_group(name, part, w(float(src.get('data-px'))), float(src.get('data-py')), ch)

def far_shade(group, amount=0.86):
    """darken every colour of the far limb a little, so it reads as being behind"""
    def dk(h):
        h = h.lstrip('#')
        if len(h) == 3: h = ''.join(c * 2 for c in h)
        r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
        return '#%02x%02x%02x' % tuple(max(0, min(255, round(v * amount))) for v in (r, g, b))
    for e in group.iter():
        for k in ('fill', 'stroke'):
            v = e.attrib.get(k, '')
            if re.fullmatch(r'#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6}', v): e.attrib[k] = dk(v)

def build_head(name, src):
    head = part_group(name, 'head', HEAD(0), float(src.get('data-py')), [])
    for c in src:
        c = clone(c)
        tag = c.tag.replace('{%s}' % NS, '')
        # the far ear (facing side) is hidden in a 3/4 view
        if tag == 'circle' and float(c.get('cx', 0)) > 38 and float(c.get('r', 0)) <= 11 and float(c.get('cy', 0)) > -360:
            continue
        if c.get('data-ear') == 'r':
            continue
        expr, mouth = c.get('data-expr'), c.get('data-mouth')
        if expr:
            for eye in c:
                m = re.match(r'translate\((-?[\d.]+) (-?[\d.]+)\) scale\((-?[\d.]+)\)', eye.get('transform', ''))
                if not m: continue
                x, y, s = float(m.group(1)), float(m.group(2)), float(m.group(3))
                sc = max(0.78, min(1.0, HEAD.slope(x))) * s
                eye.attrib['transform'] = 'translate(%s %s) scale(%s)' % (f(HEAD(x)), f(y), ('%.2f' % sc))
        elif mouth:
            m = re.match(r'translate\((-?[\d.]+) (-?[\d.]+)\)(.*)', c.get('transform', ''))
            if m:
                x, y = float(m.group(1)), float(m.group(2))
                c.attrib['transform'] = 'translate(%s %s) scale(%.2f 1)' % (f(HEAD(x)), f(y), HEAD.slope(x) * 0.95)
        else:
            warp_el(c, HEAD)
        head.append(c)
    # back of the head: in a 3/4 view more hair shows behind the face (fills the gap the warp opens)
    if name in BACK_HAIR:
        bh = ET.Element(T('ellipse'))
        bh.attrib.update({'cx': '-7', 'cy': '-361', 'rx': '42', 'ry': '45', 'fill': BACK_HAIR[name]})
        head.insert(1, bh)
    # rename clip-path ids so they never clash with the front view
    for e in head.iter():
        if e.tag == T('clipPath'):
            old = e.attrib['id']; new = '%s-q-%s' % (name, old)
            e.attrib['id'] = new
            for u in head.iter():
                if u.get('clip-path') == 'url(#%s)' % old: u.attrib['clip-path'] = 'url(#%s)' % new
    # a soft cheek line on the facing side + a small nose tip, so the turn reads clearly
    face = next((e for e in head if e.tag == T('ellipse') and float(e.get('cy', 0)) > -360 and float(e.get('rx', 0)) > 38
                 and e.get('clip-path') is None), None)
    if face is not None and name not in ('bhut',):
        cx, cy, rx, ry = (float(face.get(k, 0)) for k in ('cx', 'cy', 'rx', 'ry'))
        skin = face.get('fill')
        nose = ET.Element(T('path'))
        nx = cx + rx - 3
        nose.attrib.update({'d': 'M%s %s Q%s %s %s %s' % (f(nx - 2), f(cy + 2), f(nx + 6), f(cy + 11), f(nx - 1), f(cy + 15)),
                            'fill': skin, 'stroke': 'none'})
        idx = list(head).index(face)
        head.insert(idx + 1, nose)
    return head

def three_quarter(path):
    name = os.path.splitext(os.path.basename(path))[0]
    tree = ET.parse(path); root = tree.getroot()
    front = next(g for g in root if g.get('id') == name + '-front')
    side = next(g for g in root if g.get('id') == name + '-side')
    frig = front[0]
    parts = {p.get('data-part'): p for p in frig if p.get('data-part')}
    loose = [p for p in frig if not p.get('data-part')]  # hair behind the body etc.

    rig = ET.Element(T('g'))
    rig.attrib.update({'id': name + '-side-rig', 'data-part': 'rig', 'data-px': '0', 'data-py': '0'})
    for lp in loose:
        lp = clone(lp); warp_el(lp, HEAD); rig.append(lp)
    if 'leg-r' in parts:
        g = build_limb(name, parts['leg-r'], 'leg-far', BODY, shoe=True); far_shade(g, 0.88); rig.append(g)
    if 'arm-r' in parts:
        g = build_limb(name, parts['arm-r'], 'arm-far', BODY); far_shade(g, 0.86); rig.append(g)
    if 'leg-l' in parts:
        rig.append(build_limb(name, parts['leg-l'], 'leg-near', BODY, shoe=True))
    if False and name == 'woman-saree':  # (old) braid down the back; she now wears it forward over the shoulder
        for k, y in enumerate(range(-306, -150, 17)):
            b = ET.Element(T('ellipse'))
            b.attrib.update({'cx': f(-47 + k * 0.4), 'cy': str(y), 'rx': '11', 'ry': '11', 'fill': '#1a1818',
                             'stroke': '#2A1A12', 'stroke-width': '2.6'})
            rig.append(b)
        t = ET.Element(T('path'))
        t.attrib.update({'d': 'M-50 -156 L-41 -138 L-50 -146 L-59 -138Z', 'fill': '#E8C25A', 'stroke': '#2A1A12', 'stroke-width': '2'})
        rig.append(t)
    if 'torso' in parts:
        t = parts['torso']; ch = [clone(c) for c in t]
        for c in ch: warp_el(c, BODY)
        rig.append(part_group(name, 'torso', BODY(float(t.get('data-px'))), float(t.get('data-py')), ch))
    if 'arm-l' in parts:
        rig.append(build_limb(name, parts['arm-l'], 'arm-near', BODY))
    rig.append(build_head(name, parts['head']))

    for ch in list(side): side.remove(ch)
    side.append(rig)
    # ids: anything still called -front- inside the new side view becomes -side-
    for e in side.iter():
        if 'id' in e.attrib: e.attrib['id'] = e.attrib['id'].replace(name + '-front-', name + '-side-')
    back_three_quarter(root, name)
    xml = ET.tostring(root, encoding='unicode')
    open(path, 'w', encoding='utf-8').write(xml)
    return name

SKIN = {'man-kurta': '#E3B993', 'bearded-man': '#B07548', 'old-man': '#C98D62', 'boy-cap': '#D79B6B',
        'girl-purple': '#CF8F62', 'petni': '#d5dbe8', 'brahmadaitya': '#b9c3d6'}

def back_three_quarter(root, name):
    """angled back view (walking/looking away to the upper right): built from the back view. The far (right) arm and
    leg go behind the body and get darker, the left ear disappears, and a sliver of cheek plus the right ear show at the
    right edge of the head, like a person seen from behind at an angle."""
    back = next(g for g in root if g.get('id') == name + '-back')
    old = next((g for g in root if g.get('id') == name + '-back3'), None)
    if old is not None: root.remove(old)
    brig = back[0]
    parts = {p.get('data-part'): p for p in brig if p.get('data-part')}
    loose = [p for p in brig if not p.get('data-part')]
    g = ET.Element(T('g'))
    g.attrib['id'] = name + '-back3'
    g.attrib['transform'] = back.get('transform').replace('translate(750 ', 'translate(1050 ')
    rig = ET.SubElement(g, T('g'))
    rig.attrib.update({'id': name + '-back3-rig', 'data-part': 'rig', 'data-px': '0', 'data-py': '0'})
    def limb(src, w, shade=None):
        ch = [clone(c) for c in src]
        for c in ch: warp_el(c, w)
        pg = ET.Element(T('g'))
        pg.attrib.update({'id': '%s-back3-%s' % (name, src.get('data-part')), 'data-part': src.get('data-part'),
                          'data-px': f(w(float(src.get('data-px')))), 'data-py': src.get('data-py')})
        for c in ch: pg.append(c)
        if shade: far_shade(pg, shade)
        return pg
    for lp in loose:
        lp = clone(lp); warp_el(lp, HEAD_B); rig.append(lp)
    if 'leg-r' in parts: rig.append(limb(parts['leg-r'], BODY_B, 0.86))
    if 'arm-r' in parts: rig.append(limb(parts['arm-r'], BODY_B, 0.84))
    if 'leg-l' in parts: rig.append(limb(parts['leg-l'], BODY_B))
    if 'torso' in parts: rig.append(limb(parts['torso'], BODY_B))
    if 'arm-l' in parts: rig.append(limb(parts['arm-l'], BODY_B))
    if 'head' in parts:
        h = parts['head']
        hg = ET.Element(T('g'))
        hg.attrib.update({'id': name + '-back3-head', 'data-part': 'head', 'data-px': f(HEAD_B(0)), 'data-py': h.get('data-py')})
        ears_r = []
        for c in h:
            if c.get('data-ear') == 'l':
                continue
            c = clone(c); warp_el(c, HEAD_B)
            if c.get('data-ear') == 'r':
                ears_r.append(c)
            else:
                hg.append(c)
        if name in SKIN and len(list(h)):
            cheek = ET.SubElement(hg, T('path'))
            cheek.attrib.update({'d': 'M35 -374 Q48 -350 41 -322 Q35 -315 28 -320 Q40 -346 35 -374Z', 'fill': SKIN[name],
                                 'stroke': '#2A1A12', 'stroke-width': '2.6', 'stroke-linejoin': 'round'})
        for e in ears_r:
            if e.tag == T('ellipse') and float(e.get('rx', 0)) >= 6:  # the ear itself: a little further out, next to the cheek
                e.attrib['cx'] = f(float(e.get('cx')) + 3)
            hg.append(e)
        rig.append(hg)
    root.append(g)
    vb = root.get('viewBox', '0 0 900 500').split()
    if float(vb[2]) < 1200:
        root.attrib['viewBox'] = '0 0 1200 500'; root.attrib['width'] = '1200'

if __name__ == '__main__':
    d = sys.argv[1]
    for p in sorted(glob.glob(os.path.join(d, '*.svg'))):
        print('3/4 side view:', three_quarter(p))
