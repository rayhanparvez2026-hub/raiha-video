#!/usr/bin/env python3
"""Gives the supporting characters the same shaped neck + collar as the main characters (man-kurta).

The supporting characters used to have a plain rectangle for a neck and no collar at all, so the head
looked glued onto the shirt. This replaces that rectangle, in all three views (front / side / back), with:

* a tapered neck with a soft side gradient, a shadow under the chin and a faint Adam's apple / neck lines
* a shirt collar (two flaps in front, a flap line in the side view, a collar band at the back)
* girl-purple (a dress) gets a round neckline trim instead of a shirt collar

Colours are derived from each character's own skin and shirt colours. Ghosts and the main characters
are left alone. Idempotent: groups that already hold data-neck="1" are skipped. After running, run
    python3 tools/build_chars.py
"""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _roles import register

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGETS = ['bearded-man', 'boy-cap', 'old-man', 'girl-purple']
DRESS = {'girl-purple'}
OLD_NECK = re.compile(r'<rect x="-16" y="-326" width="32" height="40" fill="#[0-9a-fA-F]{6}"/>')


def hex2rgb(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def shade(h, k):
    """k < 1 darkens, k > 1 lightens towards white"""
    r = hex2rgb(h)
    if k <= 1:
        r = [round(c * k) for c in r]
    else:
        r = [round(c + (255 - c) * (k - 1)) for c in r]
    return '#%02X%02X%02X' % tuple(max(0, min(255, c)) for c in r)


def build(name, view, skin, cloth):
    edge, sh = shade(skin, 0.90), shade(skin, 0.74)
    flap, line, hi = shade(cloth, 0.90), shade(cloth, 0.68), shade(cloth, 1.45)
    gid = 'nk-%s-%s' % (name, view)
    grad = ('<defs><linearGradient id="%s" x1="0" x2="1"><stop offset="0" stop-color="%s"/>'
            '<stop offset=".28" stop-color="%s"/><stop offset=".72" stop-color="%s"/>'
            '<stop offset="1" stop-color="%s"/></linearGradient></defs>' % (gid, edge, skin, skin, edge))
    dress = name in DRESS
    o = '<g data-neck="1">' + grad
    if view == 'front':
        if dress:   # scooped neckline
            o += '<path d="M-15.5 -332 C-15.5 -318 -17 -308 -20 -302 Q0 -283 20 -302 C17 -308 15.5 -318 15.5 -332 Z" fill="url(#%s)"/>' % gid
        else:       # V of skin between the collar flaps
            o += '<path d="M-15.5 -332 C-15.5 -318 -17 -308 -21 -300 L0 -270 L21 -300 C17 -308 15.5 -318 15.5 -332 Z" fill="url(#%s)"/>' % gid
        o += '<path d="M-15 -332 L15 -332 L15 -318 Q0 -308 -15 -318 Z" fill="%s" opacity=".5"/>' % sh
        o += '<ellipse cx="0" cy="-306" rx="3" ry="4" fill="%s" opacity=".3"/>' % sh
        if dress:
            o += ('<path d="M-20 -302 Q0 -283 20 -302" stroke="%s" stroke-width="3" fill="none" stroke-linecap="round"/>'
                  '<path d="M-18 -300.5 Q0 -282 18 -300.5" stroke="%s" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".7"/>' % (line, hi))
        else:
            o += ('<path d="M-10 -300 Q-5 -292 0 -280 M10 -300 Q5 -292 0 -280" stroke="%s" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".3"/>' % sh)
            o += ('<path d="M-14.5 -306 Q-19 -306 -21 -301 L-26 -291 L-8 -277 L-4 -284 L-12 -296 Q-13.5 -301 -14.5 -306 Z" fill="%s" stroke="%s" stroke-width="1.2" stroke-linejoin="round"/>'
                  '<path d="M14.5 -306 Q19 -306 21 -301 L26 -291 L8 -277 L4 -284 L12 -296 Q13.5 -301 14.5 -306 Z" fill="%s" stroke="%s" stroke-width="1.2" stroke-linejoin="round"/>'
                  '<path d="M-17 -303 L-21 -295 M17 -303 L21 -295" stroke="%s" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>' % (flap, line, flap, line, hi))
    elif view == 'side':
        if dress:
            o += '<path d="M-15 -332 C-16 -316 -18 -306 -20 -301 Q-4 -288 19 -299 C16 -306 15 -316 14 -330 Z" fill="url(#%s)"/>' % gid
        else:
            o += '<path d="M-15 -332 C-16 -316 -18 -306 -20 -300 L-2 -285 L19 -298 C16 -306 15 -316 14 -330 Z" fill="url(#%s)"/>' % gid
        o += '<path d="M-15 -332 L14 -330 L14 -320 Q-2 -310 -15 -320 Z" fill="%s" opacity=".5"/>' % sh
        o += '<ellipse cx="14.5" cy="-308" rx="2.6" ry="3.6" fill="%s" opacity=".35"/>' % sh
        if dress:
            o += '<path d="M-21 -301 Q-4 -288 19 -299" stroke="%s" stroke-width="3" fill="none" stroke-linecap="round"/>' % line
        else:
            o += ('<path d="M-23 -306 Q-23 -314 -17 -314 Q-8 -309 2 -307 Q12 -305.5 19 -304 L21 -293 L-3 -279 L-24 -292 Q-23.5 -299 -23 -306 Z" fill="%s" stroke="%s" stroke-width="1.2" stroke-linejoin="round"/>'
                  '<path d="M-19 -309 Q-8 -305 3 -303 Q12 -302 18 -300" stroke="%s" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/>' % (flap, line, hi))
    else:  # back
        o += '<path d="M-15.5 -332 C-15.5 -318 -17 -310 -20 -304 L20 -304 C17 -310 15.5 -318 15.5 -332 Z" fill="url(#%s)"/>' % gid
        o += '<path d="M-15 -332 L15 -332 L15 -322 Q0 -314 -15 -322 Z" fill="%s" opacity=".45"/>' % sh
        o += ('<path d="M-16 -306 Q0 -299 16 -306 L24 -292 Q0 -282 -24 -292 Z" fill="%s" stroke="%s" stroke-width="1.2" stroke-linejoin="round"/>'
              '<path d="M-14 -302 Q0 -295 14 -302" stroke="%s" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".7"/>' % (flap, line, hi))
    return o + '</g>'


def main():
    for name in TARGETS:
        path = os.path.join(ROOT, 'public', 'characters', name + '.svg')
        s = open(path, encoding='utf-8').read()
        if 'data-neck="1"' in s:
            print('skip (already done):', name)
            continue
        skin = re.search(r'<ellipse cy="-355" rx="44" ry="42" fill="(#[0-9a-fA-F]{6})"', s).group(1)
        cloth = re.search(r'data-part="torso"[^>]*>\s*<(?:rect|polygon)[^>]*fill="(#[0-9a-fA-F]{6})"', s).group(1)
        parts = re.split(r'(?=<g id="%s-(?:front|side|back)" )' % re.escape(name), s)
        out = [parts[0]]
        for p in parts[1:]:
            view = re.match(r'<g id="%s-(front|side|back)"' % re.escape(name), p).group(1)
            p, n = OLD_NECK.subn(lambda m: build(name, view, skin, cloth), p, count=1)
            if n != 1:
                sys.exit('%s %s: plain neck rect not found' % (name, view))
            out.append(p)
        open(path, 'w', encoding='utf-8').write(''.join(out))
        register(name, 'skin', [shade(skin, 0.90), shade(skin, 0.74)])
        register(name, 'shirt', [shade(cloth, 0.90), shade(cloth, 0.68), shade(cloth, 1.45)])
        print('neck + collar added:', name, '(skin %s, cloth %s)' % (skin, cloth))


if __name__ == '__main__':
    main()
