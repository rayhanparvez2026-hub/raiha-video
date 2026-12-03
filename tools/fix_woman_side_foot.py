#!/usr/bin/env python3
"""woman-saree side view: smooth bare foot. Removes the stepped bump at the front of the ankle, slims the ankle a lot (ankle x -9..5.6, heel pulled in),
draws a smooth instep -> big toe outline and faint toe lines (toes just readable). Length (x1.18 about the heel) is kept.
Both legs stay on top of each other when standing (one foot visible).
The foot top runs up to y=-32 so no gap shows under the saree hem. Idempotent (data-v="2" marks fixed feet). After running:  python3 tools/build_chars.py
"""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME = 'woman-saree'
SK = {'near': ('#EDC49C', '#EFCBA8', '#AB8D70'), 'far': ('#C39670', '#CAA381', '#8C6C51')}

def block(v, start):
    d = 0
    for m in re.finditer(r'<g\b|</g>', v[start:]):
        d += 1 if m.group(0) == '<g' else -1
        if d == 0:
            return start, start + m.end()
    raise ValueError('unbalanced <g>')

def foot(base, hi, ln):
    return (
        '<path d="M-9 -32 L5.6 -32 L5.8 -16 C5.8 -12 10 -10 17 -7.2 C19.3 -6 21.5 -6 22.8 -3.8 '
        'C23.6 -1.8 23.2 2.5 20.6 2.5 L-4 2.5 C-9.5 2.5 -12.8 1.5 -12.4 -3 C-12 -7.5 -9.2 -12 -9 -17 L-9 -32 Z" fill="%s"/>' % base +
        '<ellipse cx="-3.5" cy="-13" rx="2.6" ry="3.6" fill="%s" opacity=".5"/>' % hi +
        '<ellipse cx="20.6" cy="-4.2" rx="1.7" ry="1.1" fill="%s" opacity=".75"/>' % hi +
        '<path d="M18.6 -5.4 Q19.8 -2.8 19.3 -0.2 M16.4 -6.1 Q17.5 -3.4 17.1 -0.8 M14.2 -6.6 Q15.2 -4.2 14.9 -1.6" '
        'stroke="%s" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".42"/>' % ln)

path = os.path.join(ROOT, 'public', 'characters', NAME + '.svg')
s = open(path, encoding='utf-8').read()
i = s.index('<g id="%s-side"' % NAME); j = s.index('<g id="%s-back"' % NAME)
v = s[i:j]; n = 0; pos = 0
while True:
    m = re.compile(r'<g id="%s-side-leg-(near|far)"' % NAME).search(v, pos)
    if not m: break
    a, b = block(v, m.start()); g = v[a:b]; which = m.group(1)
    if 'data-v="2"' in g or 'data-foot="1"' not in g:
        pos = b; continue
    fa = g.index('<g data-foot="1"'); fb = block(g, fa)[1]
    k = re.search(r'data-len="([\d.]+)"', g[fa:]).group(1)
    heel = -14.0
    tf = 'translate(-14 0) scale(%s 1) translate(14 0)' % k
    g2 = g[:fa] + '<g data-foot="1" data-v="2" data-len="%s" transform="%s">%s</g>' % (k, tf, foot(*SK[which])) + g[fb:]
    g2 = g2.replace('height="140" rx="8"', 'height="122" rx="8"', 1)
    v = v[:a] + g2 + v[b:]; pos = a + len(g2); n += 1
if n: open(path, 'w', encoding='utf-8').write(s[:i] + v + s[j:])
print('%s: %d feet fixed' % (NAME, n))
