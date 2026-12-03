#!/usr/bin/env python3
"""v51: (1) every character EXCEPT the two main ones (`man-kurta`, `woman-saree`) gets eyes 15% slimmer
(eye height x0.85 in every expression, front and side; iris/pupil kept round); (2) `girl-purple` front view:
the hair no longer shows under the chin / at the throat (hair ellipse clipped above the chin).
Idempotent (`data-eyeslim` marker on the <svg>). Run `python3 tools/build_chars.py` afterwards."""
import glob, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = 0.85
MAIN = {'man-kurta', 'woman-saree'}
f = lambda v: ('%.4f' % v).rstrip('0').rstrip('.')

def slim(s):
    def inner(m):
        a = m.group(2).split()
        x = float(a[0]); y = float(a[1]) if len(a) > 1 else x
        return '%s<g transform="scale(%s %s)">' % (m.group(1), f(x), f(y * K))
    s = re.sub(r'(<g transform="translate\(-?\d+ -352\) scale\([\d.]+\)">)<g transform="scale\(([\d. ]+)\)">', inner, s)
    # front iris group stays round: counter-scale its height
    def iris(m):
        x, y = float(m.group(1)), float(m.group(2))
        return '<g transform="scale(%s %s)"><circle' % (f(x), f(y / K))
    s = re.sub(r'<g transform="scale\(([\d.]+) ([\d.]+)\)"><circle cy="0\.5"', iris, s)
    # side view: iris circles inside the clipped eye
    s = re.sub(r'(<g clip-path="url\(#hxs\d*\)">)(.*?)(</g>)',
               lambda m: '%s<g transform="scale(1 %s)">%s</g>%s' % (m.group(1), f(1 / K), m.group(2), m.group(3)), s, flags=re.S)
    return s

for p in sorted(glob.glob(os.path.join(ROOT, 'public', 'characters', '*.svg'))):
    n = os.path.basename(p)[:-4]
    s = open(p, encoding='utf-8').read()
    if n == 'girl-purple' and 'id="gp-chin"' not in s:
        old = '<ellipse cy="-352" rx="54" ry="52" fill="#241e1e"/>'
        if old in s:
            s = s.replace(old, '<clipPath id="gp-chin"><rect x="-80" y="-420" width="160" height="104"/></clipPath><ellipse clip-path="url(#gp-chin)" cy="-352" rx="54" ry="52" fill="#241e1e"/>', 1)
    if n not in MAIN and 'data-eyeslim' not in s:
        s = slim(s)
        s = s.replace('<svg ', '<svg data-eyeslim="15" ', 1)
        print('slimmed', n)
    open(p, 'w', encoding='utf-8').write(s)
