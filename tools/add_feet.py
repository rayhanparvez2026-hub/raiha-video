#!/usr/bin/env python3
"""Replaces the flat oval foot of every character with a real foot, in all three views.

Old foot: <ellipse cy="-8" rx="24|28" ry="10"/> at the bottom of each leg group, which read as a flat blob.

* v17: front feet are 30% narrower, side-view feet are 30% shorter, and the bare side foot is one
  continuous outline (big toe joined to the foot, other toes hinted by lines)
* shoes (man-kurta, bearded-man, boy-cap, old-man, girl-purple): front = rounded toe cap with a toe seam,
  a darker sole and laces (a strap for the girl); side = a shoe profile with heel, rounded toe, sole,
  ankle rim and laces; back = heel counter with a heel tab and the sole
* bare feet (woman-saree, petni, brahmadaitya): front = foot with five separate toes, the big toe on the
  inner side; side = heel, arch and the big toe in front with the second toe peeking out behind it;
  back = rounded heel with an ankle crease

Colours come from the old ellipse (so the darker far leg keeps darker shoes) and the extra shades are
registered in src/roles.json so `skin` / `shoes` recolouring still reaches them.

Idempotent: legs that already hold data-foot="1" are skipped. After running, run
    python3 tools/build_chars.py
"""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _roles import register

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BAREFOOT = {'woman-saree', 'petni', 'brahmadaitya'}
STRAP = {'girl-purple'}
SLIM = 0.7     # front view: feet are 30% narrower
SHORT = 0.7    # side view: feet are 30% shorter (heel to toe)
FOOT = re.compile(r'<ellipse cx="(-?[\d.]+)" cy="-8" rx="(\d+)" ry="10" fill="(#[0-9a-fA-F]{6})"/>')
LEG = re.compile(r'<g id="[^"]*-leg-([a-z]+)"[^>]*>.*?</g>', re.S)
f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.') if abs(v) > 1e-9 else '0'
used = set()


def shade(h, k):
    h = h.lstrip('#')
    r = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    r = [round(c * k) if k <= 1 else round(c + (255 - c) * (k - 1)) for c in r]
    return '#%02X%02X%02X' % tuple(max(0, min(255, c)) for c in r)


def shoe_front(cx, hw, S, strap):
    sole, line, hi = shade(S, .55), shade(S, .70), shade(S, 1.55)
    used.update((sole, line, hi))
    a, b = hw * 0.6, hw * 0.45
    o = '<g data-foot="1" transform="translate(%s 0)">' % f(cx)
    o += ('<path d="M%s -6 C%s -17 %s -21 0 -21 C%s -21 %s -17 %s -6 C%s 2 %s 3.4 0 3.4 C%s 3.4 %s 2 %s -6 Z" fill="%s"/>'
          % (f(-hw), f(-hw - 1), f(-a), f(a), f(hw + 1), f(hw), f(hw - 1), f(b), f(-b), f(-hw + 1), f(-hw), S))
    o += ('<path d="M%s -3 C%s 2.5 %s 3.6 0 3.6 C%s 3.6 %s 2.5 %s -3 C%s -0.6 %s -0.6 %s -3 Z" fill="%s"/>'
          % (f(-hw + .5), f(-hw + 1.5), f(-b), f(b), f(hw - 1.5), f(hw - .5), f(hw * .5), f(-hw * .5), f(-hw + .5), sole))
    o += '<path d="M%s -9 Q0 -17 %s -9" stroke="%s" stroke-width="1.2" fill="none" stroke-linecap="round"/>' % (f(-hw * .62), f(hw * .62), line)
    o += '<path d="M%s -14 Q0 -19 %s -14" stroke="%s" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".55"/>' % (f(-hw * .5), f(hw * .5), hi)
    if strap:
        o += ('<path d="M%s -15 H%s" stroke="%s" stroke-width="2.6" stroke-linecap="round"/><circle cx="%s" cy="-15" r="1.7" fill="%s"/>'
              % (f(-hw * .7), f(hw * .7), line, f(hw * .45), hi))
    else:
        o += '<path d="M-4 -19.4 H4 M-4.6 -16.6 H4.6" stroke="%s" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>' % hi
    return o + '</g>'


def shoe_side(cx, lw, S, strap):
    sole, line, hi = shade(S, .55), shade(S, .70), shade(S, 1.55)
    used.update((sole, line, hi))
    h, t = -lw, lw - 2          # heel x, front of the ankle
    tx = h + SHORT * (40 - h)   # toe tip
    c1 = h + SHORT * (30 - h)   # where the toe starts to round off
    cm = (c1 + t + 3) / 2
    o = '<g data-foot="1">'
    o += ('<path d="M%s -20 L%s -6 Q%s 2 %s 2.5 L%s 2.5 Q%s 2 %s -4 Q%s -10 %s -12 Q%s -13 %s -17 L%s -20 Z" fill="%s"/>'
          % (f(h + 1), f(h), f(h - 1), f(h + 8), f(c1), f(tx), f(tx), f(tx), f(c1), f(cm), f(t + 3), f(t), S))
    o += ('<path d="M%s -1.5 Q%s 4 %s 4 L%s 4 Q%s 3.5 %s -3 Q%s -1 %s -1.5 Z" fill="%s"/>'
          % (f(h - .6), f(h - 1), f(h + 8), f(c1 + 1), f(tx + 1), f(tx + .8), f(tx - 5), f(c1 - 2), sole))
    o += '<path d="M%s -20 Q%s -17 %s -20" stroke="%s" stroke-width="1.2" fill="none"/>' % (f(h + 1), f(h + (t - h) / 2), f(t), line)
    o += '<path d="M%s -9.5 Q%s -9 %s -4.5" stroke="%s" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".55"/>' % (f(c1 - 4), f(tx - 6), f(tx - 2), hi)
    if strap:
        o += '<path d="M%s -15 Q%s -10 %s -6" stroke="%s" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="%s" cy="-10.5" r="1.7" fill="%s"/>' % (f(t - 1), f(t + 5), f(t + 2), line, f(t + 3.6), hi)
    else:
        o += '<path d="M%s -14.5 L%s -11 M%s -17 L%s -13.5" stroke="%s" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>' % (f(t - 2), f(t + 4), f(t - 3), f(t + 3), hi)
    return o + '</g>'


def shoe_back(cx, lw, S, strap):
    sole, line, hi = shade(S, .55), shade(S, .70), shade(S, 1.55)
    used.update((sole, line, hi))
    w = max(lw + 3, 19)
    o = '<g data-foot="1" transform="translate(%s 0)">' % f(cx)
    o += '<path d="M%s -22 Q%s -10 %s -3 Q%s 3 %s 3 L%s 3 Q%s 3 %s -3 Q%s -10 %s -22 Z" fill="%s"/>' % (
        f(-w + 4), f(-w), f(-w), f(-w), f(-w + 9), f(w - 9), f(w), f(w), f(w), f(w - 4), S)
    o += '<path d="M%s -3 Q%s 3.6 %s 3.6 L%s 3.6 Q%s 3.6 %s -3 L%s -0.5 Q0 1.6 %s -0.5 Z" fill="%s"/>' % (
        f(-w), f(-w), f(-w + 9), f(w - 9), f(w), f(w), f(w), f(-w), sole)
    o += '<path d="M-9 -18 Q0 -13.5 9 -18" stroke="%s" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".6"/>' % hi
    o += '<path d="M%s -12 Q0 -8 %s -12" stroke="%s" stroke-width="1" fill="none" opacity=".7"/>' % (f(-w + 5), f(w - 5), line)
    return o + '</g>'


def bare_front(cx, hw, K, s):
    toe, lite = shade(K, .72), shade(K, 1.12)
    used.update((toe, lite))
    xs = [x * SLIM for x in (11.5, 5.4, -0.2, -4.9, -9.0)]
    rs = [r * 0.78 for r in (5.5, 4.2, 3.9, 3.5, 3.1)]
    ys = (-1.0, -0.1, 0.5, 0.9, 1.2)
    o = '<g data-foot="1" transform="translate(%s 0)">' % f(cx)
    for x, r, y in zip(xs, rs, ys):
        o += '<circle cx="%s" cy="%s" r="%s" fill="%s" stroke="%s" stroke-width=".8" stroke-opacity=".8"/>' % (f(s * x), f(y), f(r), K, toe)
    w = 11.5
    o += ('<path d="M-9 -20 C-10 -14 %s -10 %s -4 Q%s -2 %s -2 L%s -2 Q%s -2 %s -4 C%s -10 10 -14 9 -20 Z" fill="%s"/>'
          % (f(-w), f(-w), f(-w), f(-w + 2), f(w - 2), f(w), f(w), f(w), K))
    o += '<path d="M%s -7.5 Q%s -9.5 %s -7" stroke="%s" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".5"/>' % (f(s * 4), f(s * 7), f(s * 10), toe)
    o += '<ellipse cx="%s" cy="-12" rx="2.4" ry="5" fill="%s" opacity=".55"/>' % (f(s * 1.4), lite)
    return o + '</g>'


def bare_side(lw, K):
    """one continuous foot outline: the big toe is the rounded front end, the other toes are only hinted"""
    toe, lite = shade(K, .72), shade(K, 1.12)
    used.update((toe, lite))
    h, t = -lw, lw - 2
    tx = h + SHORT * (37 - h)          # tip of the big toe
    o = '<g data-foot="1">'
    o += ('<path d="M%s -20 L%s -6 Q%s 2.5 %s 2.5 L%s 2.5 Q%s 2.5 %s -2.5 Q%s -7 %s -8 Q%s -9 %s -14 L%s -20 Z" fill="%s"/>'
          % (f(h + 1), f(h), f(h - 1), f(h + 8), f(tx - 5), f(tx + .6), f(tx), f(tx - .4), f(tx - 6), f(t - 2), f(t + 1), f(t), K))
    o += '<ellipse cx="%s" cy="-4.4" rx="2.1" ry="1.3" fill="%s" opacity=".7"/>' % (f(tx - 3.2), lite)
    o += ('<path d="M%s -7.4 Q%s -4 %s 0.8 M%s -9.2 Q%s -5.5 %s -1.5" stroke="%s" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".6"/>'
          % (f(tx - 8), f(tx - 6.4), f(tx - 7.4), f(tx - 12.5), f(tx - 11), f(tx - 11.6), toe))
    o += '<ellipse cx="%s" cy="-14" rx="3" ry="4" fill="%s" opacity=".5"/>' % (f(h + 7), lite)
    return o + '</g>'


def bare_back(cx, K):
    toe, lite = shade(K, .72), shade(K, 1.12)
    used.update((toe, lite))
    o = '<g data-foot="1" transform="translate(%s 0)">' % f(cx)
    o += '<path d="M-12 -22 Q-16 -9 -13.5 -1 Q0 5.5 13.5 -1 Q16 -9 12 -22 Z" fill="%s"/>' % K
    o += '<path d="M-8 -9 Q0 -5.5 8 -9" stroke="%s" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".5"/>' % toe
    o += '<ellipse cx="0" cy="-15" rx="4.5" ry="5" fill="%s" opacity=".5"/>' % lite
    return o + '</g>'


def main():
    for path in sorted(glob.glob(os.path.join(ROOT, 'public', 'characters', '*.svg'))):
        name = os.path.basename(path)[:-4]
        s = open(path, encoding='utf-8').read()
        if not FOOT.search(s):
            print('skip (no feet):', name)
            continue
        if 'data-foot="1"' in s:
            print('skip (already done):', name)
            continue
        used.clear()
        count = 0
        out = []
        for p in re.split(r'(?=<g id="%s-(?:front|side|back)" )' % re.escape(name), s):
            m = re.match(r'<g id="%s-(front|side|back)"' % re.escape(name), p)
            if not m:
                out.append(p)
                continue
            view = m.group(1)

            def leg(mm):
                nonlocal count
                g = mm.group(0)
                fm = FOOT.search(g)
                if not fm:
                    return g
                cx, rx, col = float(fm.group(1)), int(fm.group(2)), fm.group(3)
                lw = float(re.search(r'<rect x="-?[\d.]+" y="-152" width="([\d.]+)"', g).group(1)) / 2
                inner = 1 if cx < 0 else -1
                bare = name in BAREFOOT
                if view == 'front':
                    new = bare_front(cx, rx - 3, col, inner) if bare else shoe_front(cx, max((rx - 3) * SLIM, 13), col, name in STRAP)
                elif view == 'side':
                    new = bare_side(lw, col) if bare else shoe_side(cx, lw, col, name in STRAP)
                else:
                    new = bare_back(cx, col) if bare else shoe_back(cx, lw, col, name in STRAP)
                count += 1
                return g.replace(fm.group(0), new)
            out.append(LEG.sub(leg, p))
        open(path, 'w', encoding='utf-8').write(''.join(out))
        role = 'skin' if name in BAREFOOT else 'shoes'
        register(name, role, used)
        print('feet added: %s (%d feet, %s)' % (name, count, 'bare' if name in BAREFOOT else 'shoes'))


if __name__ == '__main__':
    main()
