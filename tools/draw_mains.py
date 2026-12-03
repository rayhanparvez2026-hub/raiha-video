#!/usr/bin/env python3
"""Original detailed redesign of the two main characters (man-kurta, woman-saree).

Writes public/characters/<name>.svg with front + back views drawn here; the side (3/4) view is
then generated from the front view by make_three_quarter.py. Same rig contract as before.
usage: python3 draw_mains.py <characters-dir>
"""
import os, sys

O = '#2A1A12'          # outline (not a role colour, never recoloured)
IRIS, PUPIL = '#3b2416', '#0d0805'
MOUTH_DK, TONGUE = '#6b1e1e', '#d9696f'

def st(w=3.2):
    return f'stroke="{O}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'

def mirror_path(d):
    """mirror an absolute path with only M/L/Q/C/Z commands around x=0"""
    import re
    out = []
    for tok in re.findall(r'[MLQCZHV]|-?[\d.]+', d):
        out.append(tok)
    res, i, cmd, n = [], 0, None, 0
    while i < len(out):
        t = out[i]
        if t.isalpha():
            cmd = t; res.append(t); i += 1; n = 0; continue
        v = float(t)
        if cmd == 'H' or (cmd != 'V' and n % 2 == 0):
            v = -v
        res.append(('%g' % v)); n += 1; i += 1
    return ' '.join(res)

# ---------------------------------------------------------------- eyes / mouths ----------
def eye(kind, x, y, inn, skin, hair, lashes=False, pretty=False):
    """one eye group; inn = +1 for the viewer-left eye (its inner corner points to +x)"""
    if pretty:
        return pretty_eye(kind, x, y, inn, skin, hair)
    o, i_ = -13 * inn, 12 * inn
    def brow(yo, yi, lift=0):
        return (f'<path d="M{o} {yo} Q{0} {min(yo, yi) - 8 - lift} {i_} {yi} Q0 {min(yo, yi) - 3 - lift} {o} {yo}Z" '
                f'fill="{hair}" stroke="{hair}" stroke-width="1.5" stroke-linejoin="round"/>')
    lash = f'<path d="M{-12 * inn} -1 L{-17 * inn} -6 M{-9 * inn} -5 L{-12 * inn} -10" stroke="{O}" stroke-width="2.4" stroke-linecap="round" fill="none"/>' if lashes else ''
    white = f'<path d="M-12 0 Q0 -10.5 12 0 Q0 9 -12 0Z" fill="#fff" {st(2)}/>'
    iris = lambda cy=0.6, r=6: (f'<circle cy="{cy}" r="{r}" fill="{IRIS}"/><circle cy="{cy}" r="{r * 0.52:.1f}" fill="{PUPIL}"/>'
                                f'<circle cx="2" cy="{cy - 2.4:.1f}" r="1.9" fill="#fff"/>')
    lid = f'<path d="M-13 -0.5 Q0 -12 13 -0.5" stroke="{O}" stroke-width="3.6" stroke-linecap="round" fill="none"/>'
    clip_open = f'<clipPath id="EYECLIP"><path d="M-12 0 Q0 -10.5 12 0 Q0 9 -12 0Z"/></clipPath>'
    if kind == 'neutral':
        body = white + iris() + lid + lash + brow(-15, -18)
    elif kind == 'blink':
        body = f'<path d="M-12 1 Q0 7 12 1" stroke="{O}" stroke-width="3.6" stroke-linecap="round" fill="none"/>' + (lash.replace('-6', '0').replace('-10', '-3') if lashes else '') + brow(-14, -17)
    elif kind == 'happy':
        body = f'<path d="M-12 3 Q0 -9 12 3" stroke="{O}" stroke-width="4" stroke-linecap="round" fill="none"/>' + lash + brow(-19, -22, 2)
    elif kind == 'sad':
        body = white + iris(2.5) + f'<path d="M{-13 * inn} -4 Q0 -10 {13 * inn} 1" stroke="{O}" stroke-width="3.6" stroke-linecap="round" fill="none"/>' + lash + brow(-13, -24)
    elif kind == 'angry':
        body = (white + iris(1.5) + f'<path d="M{-14 * inn} -13 L{14 * inn} -13 L{14 * inn} 3 Z" fill="{skin}"/>'
                f'<path d="M{-13 * inn} -6 L{13 * inn} 1" stroke="{O}" stroke-width="3.6" stroke-linecap="round" fill="none"/>' + brow(-22, -11))
    elif kind == 'surprised':
        body = (f'<circle r="12.5" fill="#fff" {st(2)}/><circle cy="1" r="4.6" fill="{IRIS}"/><circle cy="1" r="2.4" fill="{PUPIL}"/>'
                f'<circle cx="1.5" cy="-1" r="1.4" fill="#fff"/>' + lash + brow(-26, -28, 2))
    return f'<g transform="translate({x} {y}) scale(1)">{body}</g>'

def pretty_eye(kind, x, y, inn, skin, hair):
    """large almond eye with eyeliner wing, long lashes, big glossy iris and thin arched brow (female lead)"""
    o = -inn  # +1 points to the outer corner
    def brow(yo, yi, lift=0):
        return (f'<path d="M{15 * o} {yo} Q{3 * o} {min(yo, yi) - 9 - lift} {-11 * o} {yi} Q{3 * o} {min(yo, yi) - 7.4 - lift} {15 * o} {yo}Z" '
                f'fill="{hair}" stroke="{hair}" stroke-width="1" stroke-linejoin="round"/>')
    white_d = f'M{-12 * o} 1.5 Q{-2 * o} -12.5 {13 * o} -0.5 Q{3 * o} 10 {-12 * o} 1.5Z'
    white = f'<path d="{white_d}" fill="#fff" {st(1.6)}/>'
    iris = lambda cy=0.2, r=7.6: (f'<circle cx="{0.5 * o}" cy="{cy}" r="{r}" fill="#4a2a18"/><circle cx="{0.5 * o}" cy="{cy}" r="{r * 0.62:.1f}" fill="#24130a"/>'
                                  f'<circle cx="{0.5 * o}" cy="{cy}" r="{r * 0.38:.1f}" fill="{PUPIL}"/>'
                                  f'<circle cx="{2.6 + 0.5 * o:.1f}" cy="{cy - 2.8:.1f}" r="2.3" fill="#fff"/><circle cx="{-2.2 + 0.5 * o:.1f}" cy="{cy + 2.6:.1f}" r="1.1" fill="#fff"/>')
    liner = (f'<path d="M{-13 * o} 0.5 Q{-2 * o} -14 {14 * o} -1 L{16 * o} -2.5" stroke="{O}" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" fill="none"/>')
    lashes = (f'<path d="M{11 * o} -7 Q{13 * o} -9.5 {16 * o} -9.5" '
              f'stroke="{O}" stroke-width="1.7" stroke-linecap="round" fill="none"/>')
    lower = f'<path d="M{-8 * o} 7.5 Q{3 * o} 10.5 {11 * o} 4" stroke="{O}" stroke-width="1" fill="none" opacity="0.45"/>'
    if kind == 'neutral':
        body = white + iris() + liner + lashes + lower + brow(-17, -20)
    elif kind == 'blink':
        body = (f'<path d="M{-13 * o} 1 Q{1 * o} 8 {15 * o} 0" stroke="{O}" stroke-width="3.2" stroke-linecap="round" fill="none"/>'
                f'<path d="M{6 * o} 5 L{8 * o} 9 M{11 * o} 3 L{14 * o} 7 M{1 * o} 6 L{2 * o} 10" stroke="{O}" stroke-width="2" stroke-linecap="round"/>' + brow(-16, -19))
    elif kind == 'happy':
        body = (f'<path d="M{-13 * o} 4 Q{1 * o} -10 {15 * o} 3" stroke="{O}" stroke-width="3.6" stroke-linecap="round" fill="none"/>'
                f'<path d="M{10 * o} -3 L{14 * o} -7 M{14 * o} 0 L{18 * o} -3" stroke="{O}" stroke-width="2" stroke-linecap="round"/>' + brow(-21, -24, 2))
    elif kind == 'sad':
        body = (white + iris(2.4) + f'<path d="M{-14 * o} -4 Q{-2 * o} -12 {15 * o} 1" stroke="{O}" stroke-width="3.2" stroke-linecap="round" fill="none"/>'
                + lashes + lower + brow(-15, -26))
    elif kind == 'angry':
        body = (white + iris(0.8) + f'<path d="M{-15 * o} -14 L{16 * o} -14 L{16 * o} -9.5 L{-15 * o} -2.5Z" fill="{skin}"/>'
                f'<path d="M{-13 * o} -2.5 L{14 * o} -8.5 L{17 * o} -6" stroke="{O}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' + lashes + brow(-24, -14))
    else:  # surprised
        body = (f'<ellipse rx="13.5" ry="12.5" fill="#fff" {st(1.6)}/><circle cy="1" r="5.4" fill="#4a2a18"/><circle cy="1" r="2.8" fill="{PUPIL}"/>'
                f'<circle cx="2" cy="-1.4" r="1.7" fill="#fff"/><path d="M{-13 * o} -3 Q0 -15 {14 * o} -3 L{19 * o} -7" stroke="{O}" stroke-width="3" fill="none" stroke-linecap="round"/>'
                + lashes + brow(-29, -31, 2))
    return f'<g transform="translate({x} {y}) scale(1)"><g transform="scale(1.13)">{body}</g></g>'

EXPRS = ['neutral', 'blink', 'happy', 'sad', 'angry', 'surprised']
def expr_groups(pre, ex, ey, skin, hair, lashes=False, pretty=False):
    out = []
    for e in EXPRS:
        disp = 'inline' if e == 'neutral' else 'none'
        out.append(f'<g id="{pre}-expr-{e}" data-expr="{e}" style="display:{disp}">'
                   + eye(e, -ex, ey, 1, skin, hair, lashes, pretty) + eye(e, ex, ey, -1, skin, hair, lashes, pretty) + '</g>')
    return ''.join(out)

def mouths(lip, pretty=False):
    s2 = st(2)
    if pretty:
        lp, lp2 = lip, '#a83440'
        base = mouths(lip)
        base['rest'] = (f'<path d="M-9 0 Q-5 -4 -1 -2 Q0 -1.5 1 -2 Q5 -4 9 0 Q5 1 0 0.6 Q-5 1 -9 0Z" fill="{lp2}"/>'
                        f'<path d="M-8.5 0.4 Q0 1.2 8.5 0.4 Q5 6 0 6 Q-5 6 -8.5 0.4Z" fill="{lp}"/><ellipse cx="2" cy="3" rx="2.4" ry="1" fill="#fff" opacity=".45"/>')
        base['MBP'] = f'<path d="M-9 0 Q-4 -3.5 0 -1.5 Q4 -3.5 9 0 Q4 4 0 4 Q-4 4 -9 0Z" fill="{lp}"/><path d="M-8 0 Q0 1 8 0" stroke="{lp2}" stroke-width="1.6" fill="none"/>'
        base['sad'] = f'<path d="M-8 3 Q0 -3 8 3 Q0 1.5 -8 3Z" fill="{lp}" stroke="{lp2}" stroke-width="1.6"/>'
        base['smile'] = (f'<path d="M-12 -2 Q0 13 12 -2 Q0 1 -12 -2Z" fill="{MOUTH_DK}" stroke="{lp}" stroke-width="2.4" stroke-linejoin="round"/>'
                         f'<path d="M-9 -0.6 Q0 2 9 -0.6 L8 2 Q0 4.4 -8 2Z" fill="#fff"/>')
        return base
    return {
        'rest': f'<path d="M-9 0 Q0 4.5 9 0" stroke="{lip}" stroke-width="3.4" stroke-linecap="round" fill="none"/>',
        'smile': f'<path d="M-13 -2 Q0 15 13 -2 Q0 2 -13 -2Z" fill="{MOUTH_DK}" {s2}/><path d="M-10 -0.8 Q0 2 10 -0.8 L9 2.4 Q0 5 -9 2.4Z" fill="#fff"/>',
        'sad': f'<path d="M-9 4 Q0 -3.5 9 4" stroke="{lip}" stroke-width="3.4" stroke-linecap="round" fill="none"/>',
        'A': f'<ellipse rx="8.5" ry="11" fill="{MOUTH_DK}" {s2}/><ellipse cy="5" rx="5" ry="3.8" fill="{TONGUE}"/>',
        'E': f'<path d="M-13 -3 Q0 -6 13 -3 Q0 11 -13 -3Z" fill="{MOUTH_DK}" {s2}/><path d="M-10 -3.5 L10 -3.5 L9 0 L-9 0Z" fill="#fff"/>',
        'O': f'<ellipse rx="6.5" ry="8.5" fill="{MOUTH_DK}" {s2}/>',
        'U': f'<ellipse rx="4.5" ry="5.5" fill="{MOUTH_DK}" {s2}/>',
        'MBP': f'<path d="M-10 0 Q0 2 10 0" stroke="{lip}" stroke-width="4.4" stroke-linecap="round" fill="none"/>',
        'FV': f'<path d="M-9 -3 L9 -3 L8 2 L-8 2Z" fill="#fff" {st(1.6)}/><path d="M-10 3.5 Q0 9 10 3.5" stroke="{lip}" stroke-width="3.4" stroke-linecap="round" fill="none"/>',
        'shout': f'<path d="M-14 3 Q0 -9 14 3 Q0 19 -14 3Z" fill="{MOUTH_DK}" {s2}/><path d="M-9 -1.5 L9 -1.5 L8 2 L-8 2Z" fill="#fff"/><ellipse cy="9" rx="6" ry="3.5" fill="{TONGUE}"/>',
    }

def mouth_groups(pre, my, lip, pretty=False):
    out = []
    for k, v in mouths(lip, pretty).items():
        disp = 'inline' if k == 'rest' else 'none'
        out.append(f'<g id="{pre}-mouth-{k}" data-mouth="{k}" transform="translate(0 {my})" style="display:{disp}">{v}</g>')
    return ''.join(out)

def part(pre, name, px, py, inner):
    return f'<g id="{pre}-{name}" data-part="{name}" data-px="{px}" data-py="{py}">{inner}</g>'

# ================================================================== MAN (kurta) ===========
M = dict(skin='#E3B993', skin2='#D4A981', skin3='#CDA37E', skin4='#BF956F', skin5='#A98560',
         shirt='#7EC8F0', shirt_dk='#69B4DC', shirt_lt='#A6DBF6', pants='#1c1c1f', pants_lt='#34343a',
         shoe='#7B4A2E', shoe_dk='#623b24', hair='#151515', hair_lt='#3a3a3a', lip='#9a4a3c')

def man_leg(side):
    s = -1 if side == 'l' else 1
    m = (lambda d: d) if s < 0 else mirror_path
    c = M
    return ''.join([
        f'<path d="{m("M-40 -154 L-3 -154 L-6 -24 L-34 -24 Z")}" fill="{c["pants"]}" {st()}/>',
        f'<path d="{m("M-26 -140 Q-28 -90 -25 -40")}" stroke="{c["pants_lt"]}" stroke-width="3" fill="none" stroke-linecap="round"/>',
        f'<path d="{m("M-34 -26 L-7 -26 L-5 -11 Q-21 -4 -40 -9 Z")}" fill="{c["skin"]}" {st(2.6)}/>',
        f'<path d="{m("M-47 -7 Q-24 3 -1 -7 L-1 -1 Q-24 8 -47 -1Z")}" fill="{c["shoe_dk"]}" {st(2.4)}/>',
        f'<path d="{m("M-35 -17 Q-22 -9 -9 -17")}" stroke="{c["shoe"]}" stroke-width="5.5" fill="none" stroke-linecap="round"/>',
    ])

def man_arm(side, back=False):
    s = -1 if side == 'l' else 1
    m = (lambda d: d) if s < 0 else mirror_path
    c = M
    return ''.join([
        f'<path d="{m("M-57 -299 Q-75 -297 -78 -276 L-82 -178 Q-68 -171 -54 -177 L-50 -272 Z")}" fill="{c["shirt"]}" {st()}/>',
        f'<path d="{m("M-60 -290 Q-72 -282 -74 -260 L-77 -186")}" stroke="{c["shirt_lt"]}" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.9"/>',
        f'<path d="{m("M-61 -250 Q-58 -220 -60 -190")}" stroke="{c["shirt_dk"]}" stroke-width="3" fill="none" stroke-linecap="round"/>',
        f'<path d="{m("M-79 -181 L-78 -152 Q-76 -140 -67 -138 Q-57 -140 -56 -152 L-57 -181 Z")}" fill="{c["skin"]}" {st(2.6)}/>',
        f'<path d="{m("M-79 -158 Q-81 -136 -68 -132 Q-55 -134 -55 -152 Q-60 -146 -66 -147 Q-74 -146 -79 -158Z")}" fill="{c["skin2"]}" {st(2.6)}/>',
        f'<path d="{m("M-82 -180 Q-68 -172 -54 -178")}" stroke="{O}" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
        '' if back else f'<path d="{m("M-73 -143 L-72 -136 M-67 -142 L-66 -134 M-61 -144 L-61 -137")}" stroke="{c["skin5"]}" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    ])

def man_torso(back=False):
    c = M
    body = (f'<path d="M-51 -299 Q-63 -297 -65 -281 L-73 -91 Q-71 -84 -63 -84 L63 -84 Q71 -84 73 -91 L65 -281 '
            f'Q63 -297 51 -299 Q26 -308 0 -308 Q-26 -308 -51 -299Z" fill="{c["shirt"]}" {st()}/>')
    shade = f'<path d="M40 -298 Q60 -294 63 -278 L71 -92 L50 -92 Q58 -190 40 -298Z" fill="{c["shirt_dk"]}"/>'
    folds = (f'<path d="M-30 -210 Q-35 -150 -28 -96 M30 -200 Q35 -146 29 -96 M-46 -160 Q-50 -120 -48 -94" '
             f'stroke="{c["shirt_dk"]}" stroke-width="3" fill="none" stroke-linecap="round"/>')
    slits = f'<path d="M-67 -84 L-66 -126 M67 -84 L66 -126" stroke="{O}" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
    hem = f'<path d="M-70 -96 L70 -96" stroke="{c["shirt_dk"]}" stroke-width="2.4" fill="none"/>'
    if back:
        seam = f'<path d="M0 -300 Q-3 -200 0 -96" stroke="{c["shirt_dk"]}" stroke-width="3" fill="none"/>'
        collar = f'<path d="M-22 -306 Q0 -300 22 -306 L20 -314 Q0 -309 -20 -314Z" fill="{c["shirt_lt"]}" {st(2.4)}/>'
        return body + shade + folds + slits + hem + seam + collar
    collar = f'<path d="M-24 -305 Q-14 -298 -9 -303 L-9 -316 Q-18 -314 -24 -313Z M24 -305 Q14 -298 9 -303 L9 -316 Q18 -314 24 -313Z" fill="{c["shirt_lt"]}" {st(2.4)}/>'
    placket = f'<path d="M-8 -304 L8 -304 L8 -196 Q0 -192 -8 -196Z" fill="{c["shirt_lt"]}" {st(2.4)}/>'
    buttons = ''.join(f'<circle cy="{y}" r="3.4" fill="#f4f1ea" stroke="{O}" stroke-width="1.5"/>' for y in (-286, -264, -242, -220))
    pocket = f'<path d="M24 -258 L46 -258 L45 -232 Q35 -228 25 -232Z" fill="{c["shirt"]}" stroke="{c["shirt_dk"]}" stroke-width="2.6"/>'
    return body + shade + folds + slits + hem + pocket + placket + buttons + collar

def man_head(pre, back=False):
    c = M
    neck = (f'<path d="M-13 -334 L-13 -306 Q0 -300 13 -306 L13 -334Z" fill="{c["skin3"]}" {st(2.6)}/>'
            f'<path d="M-13 -330 Q0 -318 13 -330 L13 -322 Q0 -312 -13 -322Z" fill="{c["skin5"]}" opacity="0.55"/>')
    ears = (f'<ellipse data-ear="l" cx="-40" cy="-352" rx="8" ry="12" fill="{c["skin2"]}" {st(2.6)}/>'
            f'<path data-ear="l" d="M-42 -360 Q-37 -354 -41 -346" stroke="{c["skin5"]}" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
            f'<ellipse data-ear="r" cx="40" cy="-352" rx="8" ry="12" fill="{c["skin2"]}" {st(2.6)}/>'
            f'<path data-ear="r" d="M42 -360 Q37 -354 41 -346" stroke="{c["skin5"]}" stroke-width="2.2" fill="none" stroke-linecap="round"/>')
    if back:
        hairb = (f'<path d="M-41 -364 Q-45 -412 0 -416 Q45 -412 41 -364 Q40 -338 26 -328 Q0 -322 -26 -328 Q-40 -338 -41 -364Z" fill="{c["hair"]}" {st()}/>'
                 f'<path d="M-24 -404 Q0 -412 22 -402 M-30 -380 Q-8 -390 12 -384" stroke="{c["hair_lt"]}" stroke-width="3" fill="none" stroke-linecap="round"/>')
        return part(pre, 'head', 0, -300, neck + ears + hairb)
    face = (f'<path d="M-39 -370 Q-41 -334 -29 -316 Q-15 -300 0 -299 Q15 -300 29 -316 Q41 -334 39 -370 '
            f'Q37 -402 0 -404 Q-37 -402 -39 -370Z" fill="{c["skin"]}" {st()}/>')
    cheek = f'<path d="M33 -350 Q34 -326 22 -311 Q31 -318 36 -332Z" fill="{c["skin2"]}"/>'
    stubble = f'<path d="M-31 -336 Q-28 -312 0 -302 Q28 -312 31 -336 Q15 -321 0 -321 Q-15 -321 -31 -336Z" fill="{c["hair"]}" opacity="0.13"/>'
    nose = (f'<path d="M-2 -352 Q-6 -338 -2 -334 Q3 -331 7 -335" stroke="{c["skin5"]}" stroke-width="3" fill="none" stroke-linecap="round"/>')
    mustache = (f'<path d="M-21 -322 Q-13 -335 0 -328 Q13 -335 21 -322 Q14 -318 8 -321 Q0 -317 -8 -321 Q-14 -318 -21 -322Z" '
                f'fill="{c["hair"]}" stroke="{O}" stroke-width="1.6" stroke-linejoin="round"/>')
    hair = (f'<path d="M-44 -360 Q-51 -402 -26 -418 Q0 -430 27 -419 Q51 -405 45 -360 Q42 -376 36 -385 '
            f'Q31 -373 18 -387 Q4 -376 -8 -390 Q-22 -375 -34 -386 Q-40 -374 -44 -360Z" fill="{c["hair"]}" {st()}/>'
            f'<path d="M-40 -372 L-35 -372 L-36 -350 L-40 -352Z M40 -372 L35 -372 L36 -350 L40 -352Z" fill="{c["hair"]}"/>'
            f'<path d="M-22 -414 Q2 -424 22 -412 M-34 -398 Q-24 -406 -12 -404" stroke="{c["hair_lt"]}" stroke-width="3.2" fill="none" stroke-linecap="round"/>')
    return part(pre, 'head', 0, -300,
                neck + ears + face + cheek + stubble + nose
                + expr_groups(pre, 17, -356, c['skin'], c['hair'])
                + mouth_groups(pre, -313, c['lip']) + mustache + hair)

def man_view(view):
    pre = f'man-kurta-{view}'
    back = view == 'back'
    rig = (part(pre, 'leg-l', -20, -150, man_leg('l')) + part(pre, 'leg-r', 20, -150, man_leg('r'))
           + part(pre, 'torso', 0, -150, man_torso(back))
           + part(pre, 'arm-l', -50, -288, man_arm('l', back)) + part(pre, 'arm-r', 50, -288, man_arm('r', back))
           + man_head(pre, back))
    x = {'front': 150, 'side': 450, 'back': 750}[view]
    return f'<g id="{pre}" transform="translate({x} 460) scale(0.7102)"><g id="{pre}-rig" data-part="rig" data-px="0" data-py="0">{rig}</g></g>'

# ================================================================= WOMAN (saree) ==========
W = dict(skin='#EDC49C', skin2='#DDB088', skin3='#D0A27C', skin4='#C39670', skin5='#9c7350',
         saree='#8A1FC4', saree2='#9B2FD6', saree_dk='#6A139A', border='#F2C21B', border_dk='#C99A0E',
         blouse='#8015BC', blouse_dk='#62108F', hijab='#7A16B0', hijab2='#5E0F8A', hijab_lt='#9A3FCF',
         hair='#1a1818', hair_lt='#3b3535', lip='#e0607a')

def woman_leg(side):
    s = -1 if side == 'l' else 1
    m = (lambda d: d) if s < 0 else mirror_path
    c = W
    return ''.join([
        f'<path d="{m("M-38 -154 L-4 -154 L-8 -60 L-32 -60 Z")}" fill="{c["saree"]}" {st()}/>',
        f'<path d="{m("M-31 -64 L-9 -64 L-8 -18 L-30 -18 Z")}" fill="{c["skin"]}" {st(2.6)}/>',
        f'<path d="{m("M-33 -18 L-7 -18 Q-3 -8 -9 -3 L-40 -3 Q-45 -9 -33 -18Z")}" fill="{c["skin"]}" {st(2.6)}/>',
        f'<path d="{m("M-31 -22 Q-19 -16 -8 -22")}" stroke="{c["border"]}" stroke-width="3.4" fill="none" stroke-linecap="round"/>',
        f'<path d="{m("M-38 -4 L-30 -4 M-28 -3 L-22 -3")}" stroke="{c["skin5"]}" stroke-width="1.6" fill="none"/>',
    ])

def woman_arm(side, back=False):
    s = -1 if side == 'l' else 1
    m = (lambda d: d) if s < 0 else mirror_path
    c = W
    return ''.join([
        f'<path d="{m("M-60 -252 L-63 -162 Q-61 -151 -54 -151 Q-47 -151 -46 -162 L-46 -252Z")}" fill="{c["skin"]}" {st(2.6)}/>',
        f'<path d="{m("M-63 -164 Q-65 -142 -55 -138 Q-45 -140 -45 -156 Q-49 -151 -54 -152 Q-60 -151 -63 -164Z")}" fill="{c["skin2"]}" {st(2.4)}/>',
        f'<path d="{m("M-63 -176 Q-54 -170 -46 -176")}" stroke="{c["border"]}" stroke-width="4" fill="none" stroke-linecap="round"/>',
        f'<path d="{m("M-63 -170 Q-54 -164 -46 -170")}" stroke="{c["blouse"]}" stroke-width="4" fill="none" stroke-linecap="round"/>',
        f'<path d="{m("M-63 -182 Q-54 -176 -46 -182")}" stroke="{c["blouse"]}" stroke-width="4" fill="none" stroke-linecap="round"/>',
        f'<path d="{m("M-63 -188 Q-54 -182 -46 -188")}" stroke="{c["border"]}" stroke-width="3.4" fill="none" stroke-linecap="round"/>',
        f'<path d="{m("M-63 -164 Q-54 -158 -46 -164")}" stroke="{c["border"]}" stroke-width="3.4" fill="none" stroke-linecap="round"/>',
        f'<path d="{m("M-45 -299 Q-63 -297 -65 -280 L-67 -244 Q-55 -238 -43 -244 L-41 -284Z")}" fill="{c["blouse"]}" {st()}/>',
        f'<path d="{m("M-66 -252 Q-55 -246 -43 -252")}" stroke="{c["border"]}" stroke-width="7" fill="none"/>',
    ])

def woman_torso(back=False):
    c = W
    skirt = f'<path d="M-40 -234 L40 -234 Q58 -140 78 -36 L-78 -36 Q-58 -140 -40 -234Z" fill="{c["saree"]}" {st()}/>'
    shade = f'<path d="M26 -234 L40 -234 Q58 -140 78 -50 L56 -50 Q46 -150 26 -234Z" fill="{c["saree_dk"]}" opacity="0.6"/>'
    border = f'<path d="M-76 -58 L76 -58 L78 -36 L-78 -36Z" fill="{c["border"]}" {st(2.6)}/>'
    blouse = (f'<path d="M-44 -300 Q-49 -296 -48 -284 L-40 -228 L40 -228 L48 -284 Q49 -296 44 -300 Q22 -307 0 -307 Q-22 -307 -44 -300Z" '
              f'fill="{c["blouse"]}" {st()}/>')
    tail = (f'<path d="M42 -294 L64 -288 L74 -104 L50 -104Z" fill="{c["saree2"]}" {st()}/>'
            + ''.join(f'<path d="M{50 + (y + 300) * 0.0:.0f} {y} L{73} {y} L{73} {y + 6} L{50} {y + 6}Z" fill="{c["border"]}" stroke="{O}" stroke-width="1.2"/>' for y in (-160, -146, -132, -118))
            + ''.join(f'<path d="M{x} -104 L{x} -96 M{x - 2.5} -96 L{x + 2.5} -96 L{x} -88Z" stroke="{O}" stroke-width="1.2" fill="{c["saree_dk"]}"/>' for x in (54, 61, 68)))
    if back:
        pallu = (f'<path d="M14 -306 L46 -300 L52 -230 L60 -60 L28 -60 L22 -220Z" fill="{c["saree2"]}" {st()}/>'
                 f'<path d="M22 -220 L28 -60 M46 -300 L60 -60" stroke="{c["border"]}" stroke-width="8" fill="none"/>'
                 f'<path d="M14 -306 L46 -300 L52 -230 L60 -60 L28 -60 L22 -220Z" fill="none" {st()}/>')
        return skirt + shade + border + blouse + pallu
    pleats = (f'<path d="M-4 -200 L-14 -60 M6 -200 L8 -60 M16 -200 L28 -60 M26 -198 L46 -60 M-14 -196 L-34 -60" stroke="{c["saree_dk"]}" stroke-width="2.6" fill="none" stroke-linecap="round"/>')
    pallu = (f'<path d="M-36 -307 L-6 -309 L50 -214 L56 -48 L30 -48 L22 -196 Z" fill="{c["saree2"]}" {st()}/>'
             f'<path d="M-30 -306 L26 -196 L33 -50" stroke="{c["border"]}" stroke-width="11" fill="none" stroke-linejoin="round"/>'
             f'<path d="M-2 -300 L44 -214 M40 -190 L44 -60" stroke="{c["saree_dk"]}" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
             f'<path d="M-36 -307 L-6 -309 L50 -214 L56 -48 L30 -48 L22 -196 Z" fill="none" {st()}/>')
    # the hijab drapes over the shoulders and chest in soft folds, a pearl brooch on her right shoulder
    cape = (f'<path d="M-52 -308 Q-62 -282 -58 -244 Q-30 -204 0 -198 Q32 -204 58 -246 Q62 -284 52 -308 Q0 -298 -52 -308Z" fill="{c["hijab"]}" {st()}/>'
            f'<path d="M-44 -284 Q0 -262 44 -286 M-50 -262 Q0 -234 50 -264 M-42 -238 Q0 -214 42 -240" stroke="{c["hijab2"]}" stroke-width="3" fill="none" stroke-linecap="round"/>'
            f'<path d="M-30 -292 Q0 -278 28 -292" stroke="{c["hijab_lt"]}" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
            + ''.join(f'<circle cx="{-42 + 8 * __import__("math").cos(a / 57.3):.1f}" cy="{-284 + 8 * __import__("math").sin(a / 57.3):.1f}" r="3.4" fill="#fbf7ee" stroke="{O}" stroke-width="0.8"/>' for a in range(0, 360, 45))
            + f'<circle cx="-42" cy="-284" r="4" fill="{c["border"]}" stroke="{O}" stroke-width="0.8"/>')
    return tail + skirt + shade + pleats + border + blouse + pallu + cape

def woman_head(pre, back=False):
    """Rahima wears a purple hijab: it frames the face, covers hair, ears and neck (no hair, no ears visible)."""
    c = W
    neck = f'<path d="M-12 -334 L-12 -304 Q0 -299 12 -304 L12 -334Z" fill="{c["skin3"]}" {st(2.6)}/>'
    if back:
        hood = (f'<path d="M-50 -350 Q-58 -440 0 -443 Q58 -440 50 -350 Q60 -300 58 -232 Q30 -214 0 -212 Q-30 -214 -58 -232 Q-60 -300 -50 -350Z" fill="{c["hijab"]}" {st()}/>'
                f'<path d="M-34 -420 Q0 -436 32 -420 M-48 -330 Q0 -312 48 -330 M-52 -290 Q0 -268 52 -290 M-54 -252 Q0 -232 54 -252" stroke="{c["hijab2"]}" stroke-width="3" fill="none" stroke-linecap="round"/>'
                f'<path d="M-20 -432 Q0 -440 20 -432" stroke="{c["hijab_lt"]}" stroke-width="3" fill="none" stroke-linecap="round"/>')
        return part(pre, 'head', 0, -300, neck + hood)
    hood_back = ''
    face = (f'<path d="M-35 -370 Q-36 -342 -27 -324 Q-14 -304 0 -298 Q14 -304 27 -324 Q36 -342 35 -370 '
            f'Q33 -405 0 -407 Q-33 -405 -35 -370Z" fill="{c["skin"]}" {st()}/>'
            f'<path d="M28 -350 Q29 -330 20 -316 Q26 -322 31 -336Z" fill="{c["skin2"]}" opacity=".7"/>')
    undercap = f'<path d="M-32 -386 Q0 -414 32 -386 Q0 -400 -32 -386Z" fill="{c["hair"]}" {st(1.6)}/>'
    blush = ''.join(f'<ellipse cx="{s * 22}" cy="-334" rx="7" ry="4" fill="#F0A090" opacity=".5"/>' for s in (-1, 1))
    nose = f'<path d="M1.5 -341 Q-0.5 -336.5 2.5 -335" stroke="{c["skin5"]}" stroke-width="2" fill="none" stroke-linecap="round"/>'
    # hijab frame drawn over the face edge (even-odd: outer hood minus the face opening)
    frame = (f'<path fill-rule="evenodd" d="M-53 -340 Q-58 -440 0 -443 Q58 -440 53 -340 Q55 -298 36 -288 L-36 -288 Q-55 -298 -53 -340Z '
             f'M-32 -372 Q-33 -342 -25 -326 Q-13 -308 0 -303 Q13 -308 25 -326 Q33 -342 32 -372 Q31 -398 0 -401 Q-31 -398 -32 -372Z" fill="{c["hijab"]}" {st()}/>'
             f'<path d="M-46 -350 Q-44 -310 -30 -296 M46 -350 Q44 -310 30 -296 M-40 -420 Q-50 -390 -46 -360 M40 -420 Q50 -390 46 -360" stroke="{c["hijab2"]}" stroke-width="3" fill="none" stroke-linecap="round"/>'
             f'<path d="M-24 -430 Q0 -440 24 -430 M-36 -408 Q-40 -396 -40 -384" stroke="{c["hijab_lt"]}" stroke-width="3" fill="none" stroke-linecap="round"/>')
    bindi = ''  # no red on the head (no bindi) - user rule
    return part(pre, 'head', 0, -300,
                neck + hood_back + face + undercap + blush + nose + bindi
                + expr_groups(pre, 18.5, -357, c['skin'], c['hair'], pretty=True)
                + mouth_groups(pre, -318, c['lip'], pretty=True) + frame)

def woman_view(view):
    pre = f'woman-saree-{view}'
    back = view == 'back'
    hair_behind = ''  # hair is covered by the hijab
    rig = (hair_behind + part(pre, 'leg-l', -20, -150, woman_leg('l')) + part(pre, 'leg-r', 20, -150, woman_leg('r'))
           + part(pre, 'torso', 0, -150, woman_torso(back))
           + part(pre, 'arm-l', -40, -288, woman_arm('l', back)) + part(pre, 'arm-r', 40, -288, woman_arm('r', back))
           + woman_head(pre, back))
    x = {'front': 150, 'side': 450, 'back': 750}[view]
    return f'<g id="{pre}" transform="translate({x} 460) scale(0.6476)"><g id="{pre}-rig" data-part="rig" data-px="0" data-py="0">{rig}</g></g>'

def write(d, name, title, view_fn):
    views = view_fn('front') + view_fn('front').replace(f'{name}-front', f'{name}-side').replace('translate(150 460)', 'translate(450 460)') + view_fn('back')
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 500" width="900" height="500"><title>{title}</title>{views}</svg>'
    # unique clip ids are not needed (no clip paths), make the eye clip placeholder harmless
    open(os.path.join(d, name + '.svg'), 'w', encoding='utf-8').write(svg)

if __name__ == '__main__':
    d = sys.argv[1]
    write(d, 'man-kurta', 'Man (kurta)', man_view)
    write(d, 'woman-saree', 'Woman (saree)', woman_view)
    print('drew man-kurta, woman-saree')
