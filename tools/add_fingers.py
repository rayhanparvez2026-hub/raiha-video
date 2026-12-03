#!/usr/bin/env python3
"""Replaces the round blob hand of every character with a hand that has four separate fingers and a thumb.

Old hand: <circle cx=".." cy="-154" r="12"/> in every arm group. At video size it read as a ball.
New hand (same skin colour as that arm, so the darker far arm keeps a darker hand):
* front / back view: palm + four fingers of different lengths (middle longest, little finger shortest) with
  thin dark gaps between them, plus a thumb on the inner side (front view only; the thumb faces forward)
* side view: palm + three layered fingers that show their rounded tips + a thumb pointing forward

The hand hangs from the same wrist point (y = -152) so arm rotation, `hand=` targets and props keep working;
the fingertips end about 28 units below the wrist (the old blob ended 14 below it).

Idempotent: arms that already hold data-hand="1" are skipped. After running, run
    python3 tools/build_chars.py
"""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _roles import register

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIRCLE = re.compile(r'<circle cx="(-?[\d.]+)" cy="-154" r="12" fill="(#[0-9a-fA-F]{6})"/>')
f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')


def shade(h, k):
    h = h.lstrip('#')
    r = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    r = [max(0, min(255, round(c * k))) for c in r]
    return '#%02X%02X%02X' % tuple(r)


def front_back_hand(cx, skin, s, thumb):
    """s = +1 when the body centre is on the +x side of this hand (left arm), -1 for the right arm"""
    dark = shade(skin, 0.70)
    st = 'stroke="%s" stroke-width=".8" stroke-opacity=".75"' % dark
    lens = [26, 28.5, 26.5, 22]        # index, middle, ring, little finger (inner -> outer)
    o = '<g data-hand="1">'
    for i, ln in enumerate(lens):
        x = cx + s * (7.6 - i * 5.0)
        o += '<rect x="%s" y="-150" width="4.9" height="%s" rx="2.45" fill="%s" %s/>' % (f(x - 2.45), f(ln), skin, st)
    o += '<rect x="%s" y="-163" width="22" height="27" rx="8" fill="%s"/>' % (f(cx - 11), skin)
    if thumb:
        o += ('<rect x="-2.9" y="0" width="5.8" height="16" rx="2.9" fill="%s" %s '
              'transform="translate(%s -158) rotate(%s)"/>' % (skin, st, f(cx + s * 10.5), f(-s * 24)))
        o += '<rect x="%s" y="-163" width="9" height="12" rx="5" fill="%s"/>' % (f(cx + s * 10 - 4.5), skin)
    else:   # back of the hand: faint knuckle arcs
        o += ''.join('<path d="M%s -139.5 q2.4 -2.2 4.8 0" stroke="%s" stroke-width=".9" fill="none" opacity=".45"/>'
                     % (f(cx + s * (7.6 - i * 5.0) - 2.4), dark) for i in range(4))
    return o + '</g>'


def side_hand(cx, skin):
    dark = shade(skin, 0.70)
    st = 'stroke="%s" stroke-width=".8" stroke-opacity=".75"' % dark
    o = '<g data-hand="1">'
    # three layered fingers, the far ones darker and a bit shorter; tips are rounded
    for dx, ln, k in ((-3.6, 23, 0.86), (-1.2, 26, 0.93), (1.2, 28, 1.0)):
        o += '<rect x="%s" y="-150" width="9.4" height="%s" rx="4.7" fill="%s" %s/>' % (f(cx + dx - 4.7), f(ln), shade(skin, k), st)
    o += '<rect x="%s" y="-163" width="15" height="26" rx="7" fill="%s"/>' % (f(cx - 7.5), skin)
    o += ('<rect x="-2.8" y="0" width="5.6" height="15" rx="2.8" fill="%s" %s '
          'transform="translate(%s -157) rotate(-30)"/>' % (skin, st, f(cx + 5.5)))
    o += '<rect x="%s" y="-163" width="10" height="11" rx="5" fill="%s"/>' % (f(cx + 1), skin)
    return o + '</g>'


def main():
    for path in sorted(glob.glob(os.path.join(ROOT, 'public', 'characters', '*.svg'))):
        name = os.path.basename(path)[:-4]
        s = open(path, encoding='utf-8').read()
        if name == 'bhut' or not CIRCLE.search(s):
            print('skip (no hands):', name)
            continue
        if 'data-hand="1"' in s:
            print('skip (already done):', name)
            continue
        out, n = [], 0
        skins = set(m.group(2) for m in CIRCLE.finditer(s))
        for p in re.split(r'(?=<g id="%s-(?:front|side|back)" )' % re.escape(name), s):
            m = re.match(r'<g id="%s-(front|side|back)"' % re.escape(name), p)
            if not m:
                out.append(p)
                continue
            view = m.group(1)

            def sub(mm):
                nonlocal n
                n += 1
                cx, skin = float(mm.group(1)), mm.group(2)
                if view == 'side':
                    return side_hand(cx, skin)
                return front_back_hand(cx, skin, 1 if cx < 0 else -1, thumb=(view == 'front'))
            out.append(CIRCLE.sub(sub, p))
        open(path, 'w', encoding='utf-8').write(''.join(out))
        register(name, 'skin', [shade(k, m) for k in skins for m in (0.70, 0.86, 0.93)])
        print('fingers added: %s (%d hands)' % (name, n))


if __name__ == '__main__':
    main()
