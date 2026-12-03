#!/usr/bin/env python3
"""Side view: draw the near leg BEHIND the dress/robe, so the leg comes out from under the hem.

In girl-purple and petni the near leg was drawn after the torso, so it sat on top of the dress and the
leg + shoe looked pasted over the dress. woman-saree and man-kurta already had the right order
(far leg, far arm, near leg, torso, near arm, head). This moves the near-leg group in front of the torso group
for the characters in NAMES. Side view only; front and back views are untouched.

Idempotent (does nothing when the near leg already comes before the torso). After running:
    python3 tools/build_chars.py
"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ('girl-purple', 'petni')      # long clothes: dress / saree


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
    t = v.find('<g id="%s-side-torso"' % name)
    l = v.find('<g id="%s-side-leg-near"' % name)
    if t < 0 or l < 0 or l < t:
        print('skip (already right):', name)
        return
    a, b = block(v, l)
    leg = v[a:b]
    v = v[:a] + v[b:]
    v = v[:t] + leg + v[t:]
    open(path, 'w', encoding='utf-8').write(s[:i] + v + s[j:])
    print('near leg moved behind the dress:', name)


if __name__ == '__main__':
    for n in NAMES:
        fix(n)
