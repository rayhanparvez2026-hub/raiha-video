#!/usr/bin/env python3
"""Make `bhoyonkor-bhut` (a really scary ghost) from `petni` (same rig: talk, blink, 6 expressions, front/side/back,
walk, fly, sit all work). Nothing is hand-placed in a scene; it is a library character you use as {...CAST['bhoyonkor-bhut']}.

What changes compared with petni:
  * sickly grey-green skin, dirty grey-brown shroud, dried-blood border
  * hollow black eye sockets with glowing red eyes, blood tears, cracked dark veins, hollow cheeks
  * very wide mouth full of sharp yellow teeth (all 4 mouth shapes: rest / smile / sad / shout, front + side view)
  * wild stringy black hair falling across the face; torn, ragged hem; blood stains and smears on the shroud
Run:  python3 tools/make_horror_ghost.py [--force]     (then it already ran build_chars.py)
"""
import os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CH = os.path.join(ROOT, 'public', 'characters')
NAME = 'bhoyonkor-bhut'

def hx(h):
    h = h.lower()
    return '#' + ''.join(c * 2 for c in h[1:]) if len(h) == 4 else h

def rgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
def tohex(c): return '#%02x%02x%02x' % tuple(max(0, min(255, round(v))) for v in c)

def block(s, start):
    d = 0
    for m in re.finditer(r'<g\b|</g>', s[start:]):
        d += 1 if m.group(0) == '<g' else -1
        if d == 0:
            return start, start + m.end()
    raise ValueError('unbalanced')

def grp(s, gid):
    a = s.index('<g id="%s"' % gid)
    return block(s, a)

# ---------- colours ----------
EXACT = {  # eyes, mouth, dress, blood
    '#fffaf5': '#070000', '#2a130c': '#8a0000', '#5a2c1c': '#ff2a12', '#0b0605': '#1a0000',
    '#3a2214': '#ff2a12', '#0f0a09': '#1a0000', '#4a3f63': '#000000',
    '#9a2638': '#1a0000', '#7d1b2a': '#2d0000', '#2a0a10': '#0a0000', '#fffaf4': '#cdbf86', '#d9697a': '#5a0505',
    '#f4f1ea': '#5e594c', '#e6e1d6': '#4b473c', '#c3c0bb': '#4f4b42', '#c0392b': '#4d0909', '#d02a3a': '#6a0000',
}
def recolor(svg):
    def col(m):
        k = hx(m.group(2))
        if k in EXACT:
            return '%s="%s"' % (m.group(1), EXACT[k])
        r, g, b = rgb(k) if len(k) == 7 else (0, 0, 0)
        if len(k) == 7 and b >= r + 6 and b >= g and r > 60:      # cool pale-blue grey = petni skin and its shades
            return '%s="%s"' % (m.group(1), tohex((r * .70, g * .80, b * .62)))   # -> sickly grey-green
        return m.group(0)
    return re.sub(r'(fill|stroke)="(#[0-9a-fA-F]{3,6})"', col, svg)

# ---------- mouths ----------
TEETH, GUM = '#cdbf86', '#1a0000'
def qy(t, y0, yc):                      # y on a quadratic from (y0) with control yc and end (y0)
    return (1 - t) ** 2 * y0 + 2 * t * (1 - t) * yc + t * t * y0

def front_mouth(y0, up, low, w=20, teeth_up=4.2, teeth_low=3.2, tongue=False):
    """wide lens: corners at (+-w, y0), upper edge control `up`, lower edge control `low`, with jagged teeth"""
    o = ['<path d="M%s %s Q0 %s %s %s Q0 %s %s %sZ" fill="%s" stroke="#0a0000" stroke-width="1"/>'
         % (-w, y0, low, w, y0, up, -w, y0, GUM)]
    if tongue:
        o.append('<ellipse cx="0" cy="%.1f" rx="%.1f" ry="%.1f" fill="#5a0505"/>' % ((up + low) / 2 * .55 + y0 * .45 + 2, w * .4, (low - up) * .12))
    n = 11
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        x0, x1, xm = -w + 2 * w * t0, -w + 2 * w * t1, -w + w * (t0 + t1)
        tm = (t0 + t1) / 2
        ya0, ya1, yam = qy(t0, y0, up), qy(t1, y0, up), qy(tm, y0, up)
        h = teeth_up * (1.25 if i % 3 == 1 else 1)
        o.append('<path d="M%.1f %.1f L%.1f %.1f L%.1f %.1f Z" fill="%s" stroke="#7a6d3a" stroke-width=".35"/>' % (x0, ya0 - .3, xm, yam + h, x1, ya1 - .3, TEETH))
        yb0, yb1, ybm = qy(t0, y0, low), qy(t1, y0, low), qy(tm, y0, low)
        h2 = teeth_low * (1.3 if i % 4 == 2 else .8)
        o.append('<path d="M%.1f %.1f L%.1f %.1f L%.1f %.1f Z" fill="%s" stroke="#7a6d3a" stroke-width=".35"/>' % (x0 + .8, yb0 + .3, xm, ybm - h2, x1 - .8, yb1 + .3, TEETH))
    return ''.join(o)

FRONT = {
    'rest':  lambda: front_mouth(-2, -1, 14),
    'smile': lambda: front_mouth(-8, 4, 20),                 # creepy grin, corners pulled up
    'sad':   lambda: front_mouth(4, -4, 8, w=18),
    'shout': lambda: front_mouth(-3, -6, 36, w=21, teeth_up=5.5, teeth_low=4.5, tongue=True),
}

def side_mouth(depth):
    """profile mouth: lip line from (36,-326) back to (25,-323.5); wedge opens downwards by `depth`"""
    o = ['<path d="M37 -326.4 L25 -323.6 Q27 %.1f 37.4 %.1f Z" fill="%s" stroke="#0a0000" stroke-width=".8"/>' % (-323.6 + depth * 1.3, -318.5 + depth * .25, GUM)]
    for i in range(5):
        x = 35.6 - i * 2.35
        yt = -326.2 + (36 - x) * .24
        o.append('<path d="M%.1f %.1f L%.1f %.1f L%.1f %.1f Z" fill="%s" stroke="#7a6d3a" stroke-width=".25"/>' % (x, yt, x - 1.1, yt + 2.8 + (i % 2) * 1.0, x - 2.2, yt + .5, TEETH))
        yl = -318.8 + depth * .25 - i * .1
        o.append('<path d="M%.1f %.1f L%.1f %.1f L%.1f %.1f Z" fill="%s" stroke="#7a6d3a" stroke-width=".25"/>' % (x + .2, yl + depth * .8, x - 1.0, yl + depth * .8 - 2.4, x - 2.0, yl + depth * .8 + .2, TEETH))
    return ''.join(o)
SIDE = {'rest': 1.5, 'smile': 2.5, 'sad': 1.2, 'shout': 6}

def set_mouths(s):
    for view in ('front', 'side'):
        for name in ('rest', 'smile', 'sad', 'shout'):
            gid = '%s-%s-mouth-%s' % (NAME, view, name)
            a, b = grp(s, gid)
            g = s[a:b]
            head = g[:g.index('>') + 1]
            body = FRONT[name]() if view == 'front' else side_mouth(SIDE[name])
            s = s[:a] + head + body + '</g>' + s[b:]
    return s

# ---------- face / hair / body extras ----------
def strands(pts, w, col='#07060a'):
    return ''.join('<path d="%s" stroke="%s" stroke-width="%s" fill="none" stroke-linecap="round" opacity=".96"/>' % (d, col, ww) for d, ww in zip(pts, w))

def face_front():
    under = (  # drawn under the eyes
        '<ellipse cx="-31" cy="-330" rx="9" ry="16" fill="#0a1208" opacity=".38"/>'
        '<ellipse cx="31" cy="-330" rx="9" ry="16" fill="#0a1208" opacity=".38"/>'
        '<ellipse cx="0" cy="-377" rx="26" ry="7" fill="#0a1208" opacity=".25"/>'
        '<path d="M-6 -396 L-9 -384 L-3 -378 L-8 -368 M9 -392 L12 -381 L7 -374 M-36 -352 L-30 -346 L-34 -338 M36 -352 L31 -345 L35 -338 M-14 -342 L-20 -333 L-17 -325 M18 -344 L24 -334 L20 -328" '
        'stroke="#1a0606" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".75"/>'
        '<path d="M-19 -341 Q-22 -330 -20 -318 Q-19 -308 -22 -298 M19 -341 Q24 -328 21 -316 Q20 -304 24 -292" stroke="#7a0000" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".92"/>'
        '<circle cx="-22" cy="-297" r="2.1" fill="#7a0000"/><circle cx="24" cy="-291" r="2.4" fill="#7a0000"/>')
    over = strands(['M-34 -398 Q-40 -368 -30 -338 Q-22 -316 -32 -286', 'M-22 -406 Q-26 -372 -14 -346 Q-6 -326 -16 -296',
                    'M24 -404 Q32 -372 22 -344 Q14 -322 26 -292', 'M38 -392 Q44 -362 36 -334 Q30 -312 40 -284',
                    'M-4 -414 Q-10 -384 4 -362 Q10 -346 0 -330', 'M-42 -378 Q-46 -352 -40 -322'],
                   [4.2, 3.2, 3.4, 4.6, 2.4, 2.6])
    return under, over

def face_side():
    under = ('<ellipse cx="22" cy="-352" rx="11.5" ry="9" fill="#000" opacity=".9"/>'
             '<ellipse cx="14" cy="-330" rx="8" ry="13" fill="#0a1208" opacity=".35"/>'
             '<path d="M22 -343 Q24 -332 22 -320 Q21 -312 23 -304" stroke="#7a0000" stroke-width="2" fill="none" stroke-linecap="round" opacity=".92"/>'
             '<path d="M8 -382 L12 -372 L6 -366 M26 -378 L30 -369 M-4 -350 L2 -342 L-2 -334" stroke="#1a0606" stroke-width="1" fill="none" stroke-linecap="round" opacity=".7"/>')
    over = strands(['M2 -410 Q16 -380 12 -350 Q10 -330 20 -296', 'M-8 -404 Q8 -372 0 -344 Q-4 -322 6 -290',
                    'M20 -400 Q32 -372 28 -346 Q26 -326 34 -300', 'M-20 -380 Q-14 -350 -22 -318'],
                   [4, 3.4, 2.8, 3])
    return under, over

def ragged(hw, y, n, depth, col):
    """hanging torn strips below a hem that spans x -hw..hw at y"""
    pts = ['%.1f,%.1f' % (-hw, y)]
    step = 2 * hw / n
    for i in range(n):
        x = -hw + i * step
        pts += ['%.1f,%.1f' % (x + step * .5, y + depth * (0.45 + .55 * ((i * 7) % 5) / 4)), '%.1f,%.1f' % (x + step, y - 1)]
    pts += ['%.1f,%.1f' % (hw, y - 8), '%.1f,%.1f' % (-hw, y - 8)]
    return '<polygon points="%s" fill="%s"/>' % (' '.join(pts), col)

def stains(w):
    return ('<path d="M%d -200 Q%d -170 %d -120 Q%d -90 %d -70 L%d -76 Q%d -120 %d -176Z" fill="#4a0000" opacity=".8"/>' % (-w * .38, -w * .5, -w * .3, -w * .35, -w * .32, -w * .26, -w * .3, -w * .28) +
            '<ellipse cx="%d" cy="-150" rx="%d" ry="22" fill="#5c0000" opacity=".7" transform="rotate(-18 %d -150)"/>' % (w * .25, w * .22, w * .25) +
            '<path d="M%d -240 Q%d -228 %d -214 M%d -236 L%d -190 M%d -232 L%d -176" stroke="#6a0000" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".85"/>' % (-w * .2, -w * .1, w * .02, w * .08, w * .1, w * .2, w * .22) +
            '<path d="M%d -110 Q%d -100 %d -88 M%d -104 Q%d -92 %d -80 M%d -106 Q%d -94 %d -84" stroke="#3d0000" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>' % (-w * .55, -w * .5, -w * .44, -w * .4, -w * .35, -w * .3, w * .45, w * .5, w * .55))

def insert_before_close(s, gid, extra):
    a, b = grp(s, gid)
    return s[:b - 4] + extra + s[b - 4:]

def build():
    src = os.path.join(CH, 'petni.svg')
    s = open(src, encoding='utf-8').read()
    s = re.sub(r'id="petni-(front|side|back)', r'id="%s-\1' % NAME, s)
    s = re.sub(r'<title>.*?</title>', '<title>Bhoyonkor bhut (scary ghost)</title>', s, count=1, flags=re.S)
    s = recolor(s)
    # bigger, blacker sockets (front)
    s = s.replace('rx="17" ry="15" fill="#000000" opacity=".6"', 'rx="19" ry="17" fill="#000000" opacity=".93"')
    # face: details under the eyes (before the first expression group), hair over everything (end of head group)
    for view, fn in (('front', face_front), ('side', face_side)):
        under, over = fn()
        a, b = grp(s, '%s-%s-head' % (NAME, view))
        g = s[a:b]
        k = g.index('<g id="%s-%s-expr-neutral"' % (NAME, view))
        g = g[:k] + under + g[k:]
        g = g[:-4] + over + '</g>'
        s = s[:a] + g + s[b:]
    s = set_mouths(s)
    # torn ragged hems + stains
    for view, hw, y in (('front', 76, -30), ('back', 76, -30), ('side', 47, -30)):
        s = insert_before_close(s, '%s-%s-torso' % (NAME, view), ragged(hw + 3, y + 3, 11 if view != 'side' else 7, 22, '#4d0909') + ragged(hw - 6, y - 2, 9 if view != 'side' else 5, 15, '#5e594c') + (stains(hw) if view != 'side' else stains(52)))
    return s

if __name__ == '__main__':
    force = '--force' in sys.argv
    dst = os.path.join(CH, NAME + '.svg')
    if os.path.exists(dst) and not force:
        sys.exit('%s exists (use --force)' % NAME)
    open(dst, 'w', encoding='utf-8').write(build())
    subprocess.check_call([sys.executable, os.path.join(ROOT, 'tools', 'build_chars.py')])
    print('created', NAME)
