#!/usr/bin/env python3
"""Side view: make every foot / shoe 18% LONGER (heel to toe). Height and the leg are not changed.

The foot group (`<g data-foot="1">`) is stretched only along x, about the heel (the back edge of the leg), so the
heel stays under the leg and the toe reaches 18% further forward; the sole stays on the ground line.
Side view only; front and back views are untouched.

Idempotent: a foot that already has data-len is skipped. To change the factor, restore the original SVG first.
After running:  python3 tools/build_chars.py
Usage:  python3 tools/lengthen_side_feet.py [factor]      (default 1.18)
"""
import glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = float(sys.argv[1]) if len(sys.argv) > 1 else 1.18
f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')


def block(v, start):
    depth = 0
    for m in re.finditer(r'<g\b|</g>', v[start:]):
        depth += 1 if m.group(0) == '<g' else -1
        if depth == 0:
            return start, start + m.end()
    raise ValueError('unbalanced <g>')


def fix(name):
    path = os.path.join(ROOT, 'public', 'characters', name + '.svg')
    s = open(path, encoding='utf-8').read()
    i = s.index('<g id="%s-side"' % name)
    j = s.index('<g id="%s-back"' % name)
    v = s[i:j]
    count, pos = 0, 0
    while True:
        m = re.compile(r'<g id="%s-side-leg-(?:near|far)"' % re.escape(name)).search(v, pos)
        if not m:
            break
        a, b = block(v, m.start())
        g = v[a:b]
        pos = b
        if 'data-foot="1">' not in g:
            continue
        heel = float(re.search(r'<rect x="(-?[\d.]+)" y="-152"', g).group(1))
        tf = 'translate(%s 0) scale(%s 1) translate(%s 0)' % (f(heel), f(K), f(-heel))
        g2 = g.replace('<g data-foot="1">', '<g data-foot="1" data-len="%s" transform="%s">' % (f(K), tf))
        v = v[:a] + g2 + v[b:]
        pos = a + len(g2)
        count += 1
    if count:
        open(path, 'w', encoding='utf-8').write(s[:i] + v + s[j:])
    print('%s: %d feet lengthened x%s' % (name, count, f(K)) if count else 'skip: ' + name)


if __name__ == '__main__':
    for p in sorted(glob.glob(os.path.join(ROOT, 'public', 'characters', '*.svg'))):
        fix(os.path.basename(p)[:-4])
