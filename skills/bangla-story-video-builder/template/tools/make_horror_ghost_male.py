#!/usr/bin/env python3
"""Make `bhoyonkor-chele-bhut` (a really scary MALE ghost) from `brahmadaitya` (same rig: talk, blink, 6 expressions,
front/side/back, walk, fly, sit). Companion of `bhoyonkor-bhut` (the scary female ghost, tools/make_horror_ghost.py).

  * corpse grey-green skin and body, ribs showing through the bare chest, blood-stained thread across the chest
  * hollow black sockets with glowing red eyes, blood tears, cracked veins, a cracked skull split in the forehead
  * very wide mouth with sharp yellow teeth (rest / smile / sad / shout, front + side view)
  * a full head of messy black hair (no tuft, no bald head) with a few long stringy strands, dirty torn dhoti with ragged hem and blood stains
Run:  python3 tools/make_horror_ghost_male.py [--force]     (it runs build_chars.py itself)
"""
import importlib.util, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('mhg', os.path.join(HERE, 'make_horror_ghost.py'))
H = importlib.util.module_from_spec(spec); spec.loader.exec_module(H)
H.NAME = NAME = 'bhoyonkor-chele-bhut'
CH = H.CH

H.EXACT.update({
    '#9a7b93': '#1a0000', '#86667e': '#2d0000', '#4a3345': '#0a0000', '#3a1f2e': '#0a0000',     # mouth
    '#f7f7f7': '#5e594c', '#e0e0e8': '#4b473c', '#f2f2f2': '#4a4a42',                           # dhoti, tuft, moustache
})

def over_front():
    return H.strands(['M0 -410 Q-8 -380 4 -352 Q10 -330 -2 -296', 'M-6 -412 Q-22 -384 -14 -350 Q-8 -322 -20 -290',
                      'M6 -410 Q24 -380 16 -346 Q10 -318 24 -286', 'M-40 -372 Q-46 -346 -38 -318', 'M40 -372 Q47 -344 38 -316'],
                     [2.6, 3.2, 3, 2.4, 2.4], '#0a090c') + (
        '<path d="M-10 -396 L-3 -388 L-9 -381 L-1 -373 L-6 -366" stroke="#6a0000" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        '<path d="M-10 -396 L-3 -388 L-9 -381 L-1 -373 L-6 -366" stroke="#0a0000" stroke-width=".7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')

def over_side():
    return H.strands(['M2 -412 Q14 -382 10 -350 Q8 -328 16 -296', 'M-4 -410 Q4 -376 -2 -346 Q-6 -322 2 -292', 'M-24 -378 Q-18 -348 -26 -316'],
                     [2.8, 2.6, 2.4], '#0a090c') + \
        '<path d="M8 -398 L13 -390 L7 -383 L14 -375" stroke="#6a0000" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'

def ribs(w):
    o = ''.join('<path d="M%d %d Q0 %d %d %d" stroke="#16231a" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".55"/>'
                % (-w, y, y + 14, w, y) for y, w in ((-262, 44), (-246, 50), (-230, 52), (-214, 50), (-198, 44)))
    return o + '<path d="M0 -270 L0 -192" stroke="#16231a" stroke-width="3" opacity=".5"/>'


HAIR, HAIR2 = '#0a090c', '#1d1c23'

def hair(view):
    """full head of messy black hair (no bald head, no tuft); inserted right after the face shape"""
    if view == 'front':
        return ('<path d="M-49 -346 Q-58 -424 0 -428 Q58 -424 49 -346 Q46 -372 42 -382 L33 -372 L26 -392 L14 -378 L6 -396 L-4 -380 L-14 -394 L-22 -378 L-32 -392 L-40 -374 Q-46 -366 -49 -346Z" fill="%s"/>' % HAIR +
                '<path d="M-30 -412 Q-14 -420 -2 -414 M6 -418 Q22 -420 34 -408 M-40 -396 Q-34 -404 -26 -406" stroke="%s" stroke-width="2.4" fill="none" stroke-linecap="round"/>' % HAIR2)
    if view == 'side':
        return ('<path d="M-40 -330 Q-50 -420 6 -426 Q44 -422 42 -372 Q36 -386 28 -390 L20 -376 L12 -392 L2 -378 L-8 -394 L-18 -378 L-26 -372 Q-34 -362 -34 -340 L-30 -314 Q-38 -312 -40 -330Z" fill="%s"/>' % HAIR +
                '<path d="M-24 -410 Q-6 -420 14 -412 M-34 -392 Q-30 -402 -22 -406" stroke="%s" stroke-width="2.4" fill="none" stroke-linecap="round"/>' % HAIR2)
    return ('<path d="M-47 -340 Q-52 -426 0 -428 Q52 -426 47 -340 Q42 -310 22 -298 Q0 -310 -22 -298 Q-42 -310 -47 -340Z" fill="%s"/>' % HAIR +
            '<path d="M-30 -405 Q-12 -418 8 -410 M10 -392 Q26 -400 34 -386 M-36 -372 Q-24 -380 -12 -372 M-8 -346 Q4 -352 16 -344" stroke="%s" stroke-width="2.6" fill="none" stroke-linecap="round"/>' % HAIR2)

def add_hair(s):
    for view in ('front', 'side', 'back'):
        a, b = H.grp(s, '%s-%s-head' % (NAME, view))
        g = s[a:b]
        g = re.sub(r'<ellipse (?:cx="[-\d.]+" )?cy="-402" rx="9" ry="15" fill="#[0-9a-f]{6}"/>', '', g)      # remove the tuft
        g = re.sub(r'<rect [^>]*fill="#7a0f0f" opacity="\.85"/>', '', g)                                      # remove tilak lines
        g = re.sub(r'<path d="M[^"]*" fill="#7a0f0f" opacity="\.85"/>', '', g)
        # insert after the face shape (front/back: the face ellipse; side: the first path)
        if view == 'side':
            m = re.search(r'<path transform="translate\(4 -355\)[^>]*/>', g)
        else:
            m = re.search(r'<ellipse cy="-355" rx="44" ry="42" fill="#[0-9a-f]{6}"/>', g)
        g = g[:m.end()] + hair(view) + g[m.end():]
        s = s[:a] + g + s[b:]
    return s

MOUTH_K = 1.15          # mouth 15% bigger in all directions (about the lip centre)

def scale_mouths(s, k=MOUTH_K):
    for view, c in (('front', (0, 0)), ('side', (31, -322))):
        for name in ('rest', 'smile', 'sad', 'shout'):
            a, b = H.grp(s, '%s-%s-mouth-%s' % (NAME, view, name))
            g = s[a:b]; h = g.index('>') + 1
            tf = 'translate(%s %s) scale(%s) translate(%s %s)' % (c[0], c[1], k, -c[0], -c[1])
            s = s[:a] + g[:h] + '<g transform="%s">' % tf + g[h:-4] + '</g></g>' + s[b:]
    return s

def leg_behind_clothes(s):
    """side view: near leg drawn BEHIND the torso/dhoti so the leg stays inside the cloth and comes out under the hem"""
    i = s.index('<g id="%s-side"' % NAME); j = s.index('<g id="%s-back"' % NAME)
    v = s[i:j]
    t = v.index('<g id="%s-side-torso"' % NAME); l = v.index('<g id="%s-side-leg-near"' % NAME)
    if l > t:
        a, b = H.block(v, l)
        leg = v[a:b]; v = v[:a] + v[b:]; v = v[:t] + leg + v[t:]
    return s[:i] + v + s[j:]

def build():
    s = open(os.path.join(CH, 'brahmadaitya.svg'), encoding='utf-8').read()
    s = re.sub(r'id="brahmadaitya-(front|side|back)', r'id="%s-\1' % NAME, s)
    s = re.sub(r'<title>.*?</title>', '<title>Bhoyonkor chele bhut (scary male ghost)</title>', s, count=1, flags=re.S)
    s = H.recolor(s)
    # sacred thread (white) -> dried blood
    for v in ('front', 'side', 'back'):
        a, b = H.grp(s, '%s-%s-torso' % (NAME, v))
        s = s[:a] + s[a:b].replace('stroke="#fff"', 'stroke="#6a0000"') + s[b:]
    for view in ('front', 'side'):
        under, _ = (H.face_front if view == 'front' else H.face_side)()
        if view == 'front':
            under = '<ellipse cx="-19" cy="-350" rx="19" ry="17" fill="#000" opacity=".93"/><ellipse cx="19" cy="-350" rx="19" ry="17" fill="#000" opacity=".93"/>' + under
        a, b = H.grp(s, '%s-%s-head' % (NAME, view))
        g = s[a:b]
        k = g.index('<g id="%s-%s-expr-neutral"' % (NAME, view))
        g = g[:k] + under + g[k:]
        g = g.replace('fill="#fff" opacity=".85"', 'fill="#7a0f0f" opacity=".85"')     # tilak lines: dried blood instead of bright white
        g = g[:-4] + (over_front() if view == 'front' else over_side()) + '</g>'
        s = s[:a] + g + s[b:]
    s = H.set_mouths(s)
    s = add_hair(s)
    s = scale_mouths(s)
    for view, hw in (('front', 84), ('back', 84), ('side', 55)):
        extra = H.ragged(hw + 2, -21, 12 if view != 'side' else 7, 24, '#4d0909') + H.ragged(hw - 8, -26, 10 if view != 'side' else 5, 16, '#5e594c')
        extra += H.stains(hw if view != 'side' else 52)
        if view == 'front':
            extra = ribs(1) + extra
        s = H.insert_before_close(s, '%s-%s-torso' % (NAME, view), extra)
    return leg_behind_clothes(s)

if __name__ == '__main__':
    dst = os.path.join(CH, NAME + '.svg')
    if os.path.exists(dst) and '--force' not in sys.argv:
        sys.exit('%s exists (use --force)' % NAME)
    open(dst, 'w', encoding='utf-8').write(build())
    subprocess.check_call([sys.executable, os.path.join(H.ROOT, 'tools', 'build_chars.py')])
    print('created', NAME)
