#!/usr/bin/env python3
"""Real-looking FRONT-view feet for girl-purple (the walking-towards-camera view).

Problems with the v17 front foot: a tiny round bun (29 units wide) that did not look like a foot and sat on a
straight tube of a leg.

What this draws instead (front view only; side and back views are untouched):
* the leg tapers from the calf to a real ankle (the straight rectangle becomes a shaped path)
* the top of the foot (instep) is skin, so the foot reads as a foot standing in a shoe, not a ball on a stick
* a Mary-Jane shoe: rounded toe box, a curved throat line, a toe-cap seam and soft highlight, a strap across
  the instep with a buckle on the OUTER side, and a darker sole with a little thickness
* both feet are splayed outwards by 6 degrees, the way people really stand and walk

All shades are registered in src/roles.json (`skin` / `shoes`), so recolouring still reaches them.
Idempotent (groups marked data-foot="2" are skipped). After running:  python3 tools/build_chars.py
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _roles import register

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME = 'girl-purple'
SPLAY = 6          # degrees, toes point slightly outwards
f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.') if abs(v) > 1e-9 else '0'


def shade(h, k):
    h = h.lstrip('#')
    r = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    r = [round(c * k) if k <= 1 else round(c + (255 - c) * (k - 1)) for c in r]
    return '#%02X%02X%02X' % tuple(max(0, min(255, c)) for c in r)


def leg_path(c, K):
    """calf -> ankle taper, centred on x = c; the bottom (y -20) is hidden inside the foot"""
    return ('<path d="M%s -144 Q%s -152 %s -152 L%s -152 Q%s -152 %s -144 L%s -90 C%s -60 %s -44 %s -14 L%s -14 '
            'C%s -44 %s -60 %s -90 Z" fill="%s"/>'
            % (f(c - 14), f(c - 14), f(c - 6), f(c + 6), f(c + 14), f(c + 14), f(c + 14),
               f(c + 14), f(c + 10.5), f(c + 10.5), f(c - 10.5),
               f(c - 10.5), f(c - 14), f(c - 14), K))


def foot(c, S, K, outer):
    """outer = -1 for the viewer's-left foot, +1 for the right one"""
    sole, line, hi = shade(S, .55), shade(S, .70), shade(S, 1.55)
    sk_sh = shade(K, .84)
    reg = {'shoes': {sole, line, hi}, 'skin': {sk_sh}}
    rot = -outer * SPLAY            # left foot: clockwise (+) swings the toes to the left
    o = '<g data-foot="2" transform="translate(%s 0)">' % f(c)
    # top of the foot (skin), narrower at the ankle, wider over the toes
    o += '<path d="M-10.5 -30 L10.5 -30 L10.5 -20 C10.5 -16 11.8 -12 11.8 -6 L-11.8 -6 C-11.8 -12 -10.5 -16 -10.5 -20 Z" fill="%s"/>' % K
    o += '<path d="M-6 -13.5 Q0 -10.8 6 -13.5" stroke="%s" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/>' % sk_sh
    o += '<g transform="translate(%s 0) rotate(%s 0 -12)">' % (f(outer * 1.5), f(rot))
    # shoe body: rounded toe box, throat line sagging towards the toes
    o += ('<path d="M-15.8 -3 C-17.2 -9 -14.4 -13.4 -8.6 -13.4 Q0 -9.4 8.6 -13.4 C14.4 -13.4 17.2 -9 15.8 -3 '
          'C14.8 1.6 8.2 2.9 0 2.9 C-8.2 2.9 -14.8 1.6 -15.8 -3 Z" fill="%s"/>' % S)
    # sole with a little thickness
    o += ('<path d="M-15.8 -3 C-14.8 1.6 -8.2 2.9 0 2.9 C8.2 2.9 14.8 1.6 15.8 -3 L15.6 -0.9 C14.4 3.2 8.2 4.1 0 4.1 '
          'C-8.2 4.1 -14.4 3.2 -15.6 -0.9 Z" fill="%s"/>' % sole)
    # toe-cap seam and soft highlight
    o += '<path d="M-10 -6.4 Q0 -2.6 10 -6.4" stroke="%s" stroke-width="1.1" fill="none" stroke-linecap="round"/>' % line
    o += '<ellipse cx="0" cy="0.1" rx="5.8" ry="1.2" fill="%s" opacity=".24"/>' % hi
    # strap across the instep, buckle on the outer side
    o += '<path d="M-14.9 -10.4 Q0 -6.2 14.9 -10.4" stroke="%s" stroke-width="3" fill="none"/>' % line
    o += '<path d="M-13 -11 Q0 -7.3 13 -11" stroke="%s" stroke-width=".8" fill="none" opacity=".28"/>' % hi
    o += '<circle cx="%s" cy="-8.9" r="1.6" fill="%s"/>' % (f(outer * 8.4), hi)
    return o + '</g></g>', reg


def main():
    path = os.path.join(ROOT, 'public', 'characters', NAME + '.svg')
    s = open(path, encoding='utf-8').read()
    if 'data-foot="2"' in s:
        print('skip (already done):', NAME)
        return
    i = s.index('<g id="%s-front"' % NAME)
    j = s.index('<g id="%s-side"' % NAME)
    front = s[i:j]
    regs = {'shoes': set(), 'skin': set()}
    count = 0

    def leg(m):
        nonlocal count
        g = m.group(0)
        rect = re.search(r'<rect x="(-?[\d.]+)" y="-152" width="([\d.]+)" height="140" rx="8" fill="(#[0-9a-fA-F]{6})"/>', g)
        old = re.search(r'<g data-foot="1" transform="translate\((-?[\d.]+) 0\)">(.*?)</g>', g, re.S)
        if not rect or not old:
            return g
        K = rect.group(3)
        c = float(rect.group(1)) + float(rect.group(2)) / 2
        cx = float(old.group(1))
        S = re.search(r'<path d="M-?[\d.]+ -6 C[^"]*" fill="(#[0-9a-fA-F]{6})"/>', old.group(2)).group(1)
        new, reg = foot(c, S, K, -1 if cx < 0 else 1)
        for k, v in reg.items():
            regs[k] |= v
        count += 1
        g = g.replace(rect.group(0), leg_path(c, K))
        return g.replace(old.group(0), new)

    front = re.sub(r'<g id="%s-front-leg-[lr]"[^>]*>.*?</g></g>' % NAME, leg, front, flags=re.S)
    open(path, 'w', encoding='utf-8').write(s[:i] + front + s[j:])
    for role, cols in regs.items():
        register(NAME, role, cols)
    print('girl-purple: %d new front feet' % count)


if __name__ == '__main__':
    main()
