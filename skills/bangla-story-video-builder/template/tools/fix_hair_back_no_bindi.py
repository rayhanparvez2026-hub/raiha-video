#!/usr/bin/env python3
"""v50: (1) front view: long hair no longer falls over the chest - the long fall is drawn BEHIND the body
(first element of the front rig), only the hair around the head stays in the head group;
(2) removes the forehead tip (bindi) circle from the ghosts that had one (front and side view).
Idempotent. Run `python3 tools/build_chars.py` afterwards."""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for n in ('petni', 'bhoyonkor-bhut'):
    p = os.path.join(ROOT, 'public', 'characters', n + '.svg')
    s = open(p, encoding='utf-8').read()
    m = re.search(r'<path d="M-54 -358 Q-58 -420 0 -421 Q58 -420 54 -358 L60 -255 Q0 -240 -60 -255Z" fill="(#[0-9a-fA-F]{6})"/>', s)
    if m:
        fall = m.group(0)
        short = fall.replace('L60 -255 Q0 -240 -60 -255Z', 'L57 -322 Q0 -314 -57 -322Z')
        s = s.replace(fall, short, 1)
        rig = '<g id="%s-front-rig" data-part="rig" data-px="0" data-py="0">' % n
        assert rig in s
        s = s.replace(rig, rig + fall, 1)
    s = re.sub(r'<circle cy="-382" r="4" fill="#\w+"/>', '', s)
    s = re.sub(r'<circle cx="38" cy="-376" r="3\.5" fill="#\w+"/>', '', s)
    open(p, 'w', encoding='utf-8').write(s)
    print('fixed', n)
