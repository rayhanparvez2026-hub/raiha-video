#!/usr/bin/env python3
"""Real-looking FRONT-view bare feet for woman-saree (main female lead, and the female ghost petni, walking towards the camera).

Problems with the v17 front foot: the toes were five little coins in a straight row, stuck on a flat-bottomed block,
under a leg that was a straight tube with rounded corners.

What this draws instead (front view only; side and back views are untouched):
* the leg tapers to a slim ankle (a shaped path instead of the straight rectangle)
* the foot widens from the ankle to the ball of the foot, with an instep highlight, tendon hint and ankle shadow
* five toes in a gentle arc: the big toe is the biggest and sits on the INNER side, the others get smaller and a
  little shorter towards the little toe; every toe has a small toenail and overlaps its neighbour
* both feet are splayed outwards by 6 degrees, the way people really stand and walk

All shades are registered in src/roles.json (`skin`), so recolouring still reaches them.
Idempotent (groups marked data-foot="2" are skipped). After running:  python3 tools/build_chars.py
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _roles import register

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ('woman-saree', 'petni')     # every female barefoot character
SPLAY = 6
f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.') if abs(v) > 1e-9 else '0'


def shade(h, k):
    h = h.lstrip('#')
    r = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    r = [round(c * k) if k <= 1 else round(c + (255 - c) * (k - 1)) for c in r]
    return '#%02X%02X%02X' % tuple(max(0, min(255, c)) for c in r)


def leg_path(c, K):
    return ('<path d="M%s -144 Q%s -152 %s -152 L%s -152 Q%s -152 %s -144 L%s -90 C%s -60 %s -44 %s -14 L%s -14 '
            'C%s -44 %s -60 %s -90 Z" fill="%s"/>'
            % (f(c - 14), f(c - 14), f(c - 6), f(c + 6), f(c + 14), f(c + 14), f(c + 14),
               f(c + 14), f(c + 9.8), f(c + 9.8), f(c - 9.8),
               f(c - 9.8), f(c - 14), f(c - 14), K))


def foot(c, K, inner):
    """inner = +1 when the big toe is on the +x side (the viewer's-left foot), -1 for the right foot"""
    line, lite, shd, nail = shade(K, .72), shade(K, 1.12), shade(K, .86), shade(K, 1.22)
    reg = {shade(K, .72), shade(K, 1.12), shade(K, .86), shade(K, 1.22)}
    outer = -inner
    o = '<g data-foot="2" transform="translate(%s 0)">' % f(c)
    # instep (straight, continues the ankle)
    o += '<path d="M-9.8 -30 L9.8 -30 L9.8 -10 L-9.8 -10 Z" fill="%s"/>' % K
    # ankle shadow on the outer side
    o += '<g transform="rotate(%s 0 -24)">' % f(inner * SPLAY)
    # forefoot: wide at the ball, with a round front edge
    o += ('<path d="M-9.8 -20 C-10.2 -14 -13.6 -10 -14 -4 C-14.2 0 -11 1.4 0 1.4 C11 1.4 14.2 0 14 -4 '
          'C13.6 -10 10.2 -14 9.8 -20 Z" fill="%s"/>' % K)
    # instep highlight + tendon hints
    o += '<ellipse cx="%s" cy="-12" rx="3" ry="6" fill="%s" opacity=".55"/>' % (f(inner * 1.2), lite)
    o += '<path d="M%s -19 L%s -9 M%s -19 L%s -9.5" stroke="%s" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".35"/>' % (
        f(-2.2), f(-2.6), f(2.2), f(2.6), line)
    # toes: big toe (inner) -> little toe (outer). Squarish capsules (not circles) with a flat-ish top, tips only
    # rounded at the bottom, each a little narrower and shorter than the one before; small toenails
    xs = [inner * v for v in (9.0, 3.2, -2.0, -6.7, -10.6)]
    ws = (9.6, 6.6, 6.0, 5.4, 4.8)
    hs = (9.5, 7.6, 7.0, 6.4, 5.6)
    bots = (3.7, 3.3, 2.9, 2.5, 2.1)
    for i in [4, 3, 2, 1, 0]:          # little toe first so the bigger ones overlap it
        o += '<rect x="%s" y="%s" width="%s" height="%s" rx="%s" fill="%s" stroke="%s" stroke-width=".7" stroke-opacity=".7"/>' % (
            f(xs[i] - ws[i] / 2), f(bots[i] - hs[i]), f(ws[i]), f(hs[i]), f(ws[i] * .34), K, line)
    for i in range(5):
        nw, nh = ws[i] * .6, hs[i] * .3
        o += '<rect x="%s" y="%s" width="%s" height="%s" rx="%s" fill="%s" stroke="%s" stroke-width=".4" stroke-opacity=".45"/>' % (
            f(xs[i] - nw / 2), f(bots[i] - hs[i] + 1.2), f(nw), f(nh), f(nw * .3), nail, line)
    # crease where the toes join the foot
    o += '<path d="M%s -5.4 Q0 -3.4 %s -5.4" stroke="%s" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".45"/>' % (f(-11), f(11), line)
    return o + '</g></g>', reg


def fix(NAME):
    path = os.path.join(ROOT, 'public', 'characters', NAME + '.svg')
    s = open(path, encoding='utf-8').read()
    if 'data-foot="2"' in s:
        print('skip (already done):', NAME)
        return
    i = s.index('<g id="%s-front"' % NAME)
    j = s.index('<g id="%s-side"' % NAME)
    front = s[i:j]
    regs = set()
    count = 0

    def leg(m):
        nonlocal count
        g = m.group(0)
        rect = re.search(r'<rect x="(-?[\d.]+)" y="-152" width="([\d.]+)" height="140" rx="8" fill="(#[0-9a-fA-F]{6})"/>', g)
        old = re.search(r'<g data-foot="1" transform="translate\((-?[\d.]+) 0\)">(.*?)</g>', g, re.S)
        if not rect or not old:
            return g
        K = rect.group(3)                                   # leg colour
        KF = re.search(r'<path d="M-9 -20 C[^"]*" fill="(#[0-9a-fA-F]{6})"/>', old.group(2)).group(1)   # foot colour (ghosts: a touch different)
        c = float(rect.group(1)) + float(rect.group(2)) / 2
        inner = 1 if float(old.group(1)) < 0 else -1
        new, reg = foot(c, KF, inner)
        regs.update(reg)
        count += 1
        return g.replace(rect.group(0), leg_path(c, K)).replace(old.group(0), new)

    front = re.sub(r'<g id="%s-front-leg-[lr]"[^>]*>.*?</g></g>' % NAME, leg, front, flags=re.S)
    open(path, 'w', encoding='utf-8').write(s[:i] + front + s[j:])
    register(NAME, 'skin', regs)
    print('%s: %d new front feet' % (NAME, count))


def main():
    for n in NAMES:
        fix(n)


if __name__ == '__main__':
    main()
