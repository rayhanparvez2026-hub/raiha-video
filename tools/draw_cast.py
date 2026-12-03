#!/usr/bin/env python3
"""Detailed outlined redesign of the 7 supporting characters (same rig as before).

Uses the eye / mouth / part helpers of draw_mains.py. Writes front + back views (the side view is a
placeholder copy of the front; make_three_quarter.py turns it into the 3/4 view afterwards).
usage: python3 draw_cast.py <characters-dir>
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from draw_mains import st, mirror_path, expr_groups, mouth_groups, part, O, eye, EXPRS, mouths

def mir(side):
    return (lambda d: d) if side == 'l' else mirror_path

# ------------------------------------------------------------------ shared pieces ----------
def trouser_leg(side, c, w=1.0):
    m = mir(side)
    x0, x1 = -40 * w - (4 if w > 1 else 0), -3
    return ''.join([
        f'<path d="{m(f"M{x0:.0f} -154 L{x1} -154 L-6 -24 L{x0 + 6:.0f} -24 Z")}" fill="{c["pants"]}" {st()}/>',
        f'<path d="{m("M-26 -140 Q-28 -90 -25 -40")}" stroke="{c["pants2"]}" stroke-width="3" fill="none" stroke-linecap="round"/>',
        f'<path d="{m("M-38 -28 L-4 -28 Q2 -12 -2 -4 L-46 -4 Q-50 -16 -38 -28Z")}" fill="{c["shoe"]}" {st(2.8)}/>',
        f'<path d="{m("M-46 -9 L-2 -9")}" stroke="{c["shoe2"]}" stroke-width="3" fill="none"/>',
    ])

def skin_leg(side, c, shoe=True):
    m = mir(side)
    out = [f'<path d="{m("M-33 -154 L-8 -154 L-9 -22 L-31 -22 Z")}" fill="{c["skin"]}" {st(2.8)}/>']
    if shoe:
        out.append(f'<path d="{m("M-36 -26 L-5 -26 Q0 -12 -3 -4 L-42 -4 Q-46 -15 -36 -26Z")}" fill="{c["shoe"]}" {st(2.8)}/>')
        out.append(f'<path d="{m("M-30 -24 Q-20 -18 -10 -24")}" stroke="{c["shoe2"]}" stroke-width="2.6" fill="none"/>')
    else:
        out.append(f'<path d="{m("M-33 -20 L-7 -20 Q-3 -8 -9 -3 L-40 -3 Q-45 -9 -33 -20Z")}" fill="{c["skin"]}" {st(2.6)}/>')
    return ''.join(out)

def arm(side, c, sleeve='long', sx=0, cloth=None):
    """sx shifts the whole arm outward (broad shoulders); sleeve: long | short | none"""
    m = mir(side)
    cl = cloth or c.get('shirt')
    X = lambda v: v - sx
    out = []
    out.append(f'<path d="{m(f"M{X(-57)} -290 Q{X(-76)} -286 {X(-79)} -266 L{X(-81)} -160 Q{X(-79)} -148 {X(-68)} -146 Q{X(-57)} -148 {X(-56)} -160 L{X(-52)} -272 Z")}" fill="{c["skin"]}" {st(2.8)}/>')
    out.append(f'<path d="{m(f"M{X(-81)} -166 Q{X(-83)} -140 {X(-69)} -135 Q{X(-55)} -137 {X(-55)} -156 Q{X(-61)} -150 {X(-68)} -151 Q{X(-76)} -150 {X(-81)} -166Z")}" fill="{c["skin2"]}" {st(2.6)}/>')
    if sleeve == 'long':
        out.append(f'<path d="{m(f"M{X(-57)} -299 Q{X(-75)} -297 {X(-78)} -276 L{X(-82)} -180 Q{X(-68)} -173 {X(-54)} -179 L{X(-50)} -272 Z")}" fill="{cl}" {st()}/>')
        out.append(f'<path d="{m(f"M{X(-61)} -250 Q{X(-58)} -220 {X(-60)} -192")}" stroke="{c["shirt2"]}" stroke-width="3" fill="none" stroke-linecap="round"/>')
        out.append(f'<path d="{m(f"M{X(-82)} -184 Q{X(-68)} -177 {X(-54)} -183")}" stroke="{O}" stroke-width="2.4" fill="none"/>')
    elif sleeve == 'short':
        out.append(f'<path d="{m(f"M{X(-55)} -299 Q{X(-75)} -297 {X(-78)} -276 L{X(-80)} -238 Q{X(-66)} -231 {X(-52)} -237 L{X(-50)} -276 Z")}" fill="{cl}" {st()}/>')
        out.append(f'<path d="{m(f"M{X(-80)} -244 Q{X(-66)} -237 {X(-52)} -243")}" stroke="{c["shirt2"]}" stroke-width="3" fill="none"/>')
    return ''.join(out)

def ears(c, y=-352, x=40, extra=''):
    return ''.join(
        f'<ellipse data-ear="{k}" cx="{s * x}" cy="{y}" rx="8" ry="12" fill="{c["skin2"]}" {st(2.6)}/>'
        f'<path data-ear="{k}" d="M{s * (x + 2)} {y - 8} Q{s * (x - 3)} {y - 2} {s * (x + 1)} {y + 6}" stroke="{c["skin5"]}" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
        for k, s in (('l', -1), ('r', 1))) + extra

def neck(c, w=13):
    return (f'<path d="M-{w} -334 L-{w} -304 Q0 -298 {w} -304 L{w} -334Z" fill="{c["skin3"]}" {st(2.6)}/>'
            f'<path d="M-{w} -330 Q0 -318 {w} -330 L{w} -322 Q0 -312 -{w} -322Z" fill="{c["skin5"]}" opacity="0.5"/>')

FACE_M = 'M-40 -370 Q-42 -334 -30 -316 Q-16 -300 0 -299 Q16 -300 30 -316 Q42 -334 40 -370 Q38 -404 0 -406 Q-38 -404 -40 -370Z'
FACE_ROUND = 'M-41 -366 Q-42 -330 -26 -312 Q-14 -302 0 -301 Q14 -302 26 -312 Q42 -330 41 -366 Q39 -404 0 -406 Q-39 -404 -41 -366Z'

def face(c, d=FACE_M):
    return (f'<path d="{d}" fill="{c["skin"]}" {st()}/>'
            f'<path d="M33 -352 Q34 -326 22 -311 Q31 -318 36 -334Z" fill="{c["skin2"]}"/>')

def nose(c):
    return f'<path d="M-2 -352 Q-6 -338 -2 -334 Q3 -331 7 -335" stroke="{c["skin5"]}" stroke-width="3" fill="none" stroke-linecap="round"/>'

def view_wrap(name, view, scale, rig):
    pre = f'{name}-{view}'
    x = {'front': 150, 'side': 450, 'back': 750}[view]
    return f'<g id="{pre}" transform="translate({x} 460) scale({scale})"><g id="{pre}-rig" data-part="rig" data-px="0" data-py="0">{rig}</g></g>'

def write(d, name, title, scale, build):
    fr = view_wrap(name, 'front', scale, build(f'{name}-front', False))
    sd = view_wrap(name, 'side', scale, build(f'{name}-side', False))
    bk = view_wrap(name, 'back', scale, build(f'{name}-back', True))
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 500" width="900" height="500"><title>{title}</title>{fr}{sd}{bk}</svg>'
    open(os.path.join(d, name + '.svg'), 'w', encoding='utf-8').write(svg)

# ---------------------------------------------------------------- shirt torsos -------------
def shirt_torso(c, hw=58, back=False, belly=0, hem=-138, tee=False):
    body = (f'<path d="M-{hw - 8} -300 Q-{hw + 4} -298 -{hw + 6} -282 L-{hw + 4 + belly} -200 Q-{hw + 6 + belly} -160 -{hw + 2} {hem} '
            f'L{hw + 2} {hem} Q{hw + 6 + belly} -160 {hw + 4 + belly} -200 L{hw + 6} -282 Q{hw + 4} -298 {hw - 8} -300 Q26 -308 0 -308 Q-26 -308 -{hw - 8} -300Z" '
            f'fill="{c["shirt"]}" {st()}/>')
    shade = f'<path d="M{hw - 16} -298 Q{hw + 4} -294 {hw + 5} -280 L{hw + 3 + belly} -200 Q{hw + 5 + belly} -160 {hw + 1} {hem - 3} L{hw - 14} {hem - 3} Q{hw - 4} -200 {hw - 16} -298Z" fill="{c["shirt2"]}"/>'
    folds = f'<path d="M-{hw // 2} -230 Q-{hw // 2 + 4} -190 -{hw // 2 - 2} {hem + 10} M{hw // 2} -220 Q{hw // 2 + 4} -180 {hw // 2 - 2} {hem + 10}" stroke="{c["shirt2"]}" stroke-width="3" fill="none" stroke-linecap="round"/>'
    if back:
        return body + shade + folds + f'<path d="M-24 -306 Q0 -300 24 -306 L22 -314 Q0 -309 -22 -314Z" fill="{c["shirt"]}" {st(2.4)}/>'
    if tee:
        neckline = f'<path d="M-20 -307 Q0 -290 20 -307" fill="{c["skin"]}" {st(2.6)}/><path d="M-22 -306 Q0 -286 22 -306" stroke="{c["shirt2"]}" stroke-width="4" fill="none"/>'
        star = f'<path d="M0 -258 L6 -244 L21 -243 L9 -233 L13 -218 L0 -227 L-13 -218 L-9 -233 L-21 -243 L-6 -244Z" fill="{c["print"]}" {st(2)}/>'
        return body + shade + folds + star + neckline
    collar = (f'<path d="M-24 -308 L-4 -300 L-14 -284 Z M24 -308 L4 -300 L14 -284 Z" fill="{c["shirt"]}" {st(2.4)}/>'
              f'<path d="M-6 -300 Q0 -296 6 -300 L0 -290Z" fill="{c["skin3"]}"/>')
    placket = f'<path d="M0 -296 L0 {hem + 2}" stroke="{c["shirt2"]}" stroke-width="3"/>'
    buttons = ''.join(f'<circle cx="4" cy="{y}" r="3" fill="#f4f1ea" stroke="{O}" stroke-width="1.4"/>' for y in range(-280, hem, 26))
    pocket = f'<path d="M-{hw - 12} -262 L-{hw - 34} -262 L-{hw - 34} -238 Q-{hw - 23} -233 -{hw - 12} -238Z" fill="{c["shirt"]}" stroke="{c["shirt2"]}" stroke-width="2.6"/>'
    return body + shade + folds + pocket + placket + buttons + collar

# ================================================================ bearded-man =============
BM = dict(skin='#B07548', skin2='#a36c42', skin3='#9a663f', skin4='#8c5d39', skin5='#7e5433',
          shirt='#3F8F6A', shirt2='#327254', pants='#2D3A58', pants2='#242e46', shoe='#2a2220', shoe2='#211b19',
          hair='#141414', hair2='#2c2c2c', lip='#7a3a30')
def bearded(pre, back):
    c = BM
    legs = part(pre, 'leg-l', -24, -150, trouser_leg('l', c, 1.1)) + part(pre, 'leg-r', 24, -150, trouser_leg('r', c, 1.1))
    torso = part(pre, 'torso', 0, -150, shirt_torso(c, 58, back))
    arms = part(pre, 'arm-l', -52, -288, arm('l', c, 'long', 6)) + part(pre, 'arm-r', 52, -288, arm('r', c, 'long', 6))
    if back:
        head = neck(c, 14) + ears(c) + (f'<path d="M-42 -362 Q-46 -414 0 -418 Q46 -414 42 -362 Q42 -336 28 -326 Q0 -320 -28 -326 Q-42 -336 -42 -362Z" fill="{c["hair"]}" {st()}/>'
                                         f'<path d="M-26 -404 Q0 -412 24 -402" stroke="{c["hair2"]}" stroke-width="3" fill="none"/>')
        return legs + torso + arms + part(pre, 'head', 0, -300, head)
    beard = (f'<path d="M-41 -358 Q-44 -318 -26 -296 Q-12 -282 0 -281 Q12 -282 26 -296 Q44 -318 41 -358 Q36 -340 30 -334 '
             f'Q20 -322 10 -326 Q0 -320 -10 -326 Q-20 -322 -30 -334 Q-36 -340 -41 -358Z" fill="{c["hair"]}" {st()}/>'
             f'<path d="M-20 -300 Q-10 -292 -4 -296 M20 -300 Q10 -292 4 -296 M-30 -318 Q-26 -306 -20 -302" stroke="{c["hair2"]}" stroke-width="2.4" fill="none" stroke-linecap="round"/>')
    must = f'<path d="M-22 -324 Q-12 -337 0 -329 Q12 -337 22 -324 Q14 -319 8 -322 Q0 -318 -8 -322 Q-14 -319 -22 -324Z" fill="{c["hair"]}" stroke="{O}" stroke-width="1.6"/>'
    hair = (f'<path d="M-45 -358 Q-50 -404 -20 -418 Q0 -424 20 -418 Q50 -404 45 -358 Q42 -378 30 -388 Q14 -380 0 -386 Q-14 -380 -30 -388 Q-42 -378 -45 -358Z" fill="{c["hair"]}" {st()}/>'
            f'<path d="M-22 -412 Q0 -420 20 -410" stroke="{c["hair2"]}" stroke-width="3" fill="none" stroke-linecap="round"/>')
    head = (neck(c, 14) + ears(c) + face(c) + nose(c) + expr_groups(pre, 17, -358, c['skin'], c['hair'])
            + beard + mouth_groups(pre, -313, c['lip']) + must + hair)
    return legs + torso + arms + part(pre, 'head', 0, -300, head)

# ================================================================== old-man ===============
OM = dict(skin='#C98D62', skin2='#ba835b', skin3='#b07c56', skin4='#a0704e', skin5='#906546',
          shirt='#8FA8C8', shirt2='#7286a0', pants='#5E6070', pants2='#4b4c59', shoe='#2a2220', shoe2='#211b19',
          hair='#f2f2f2', hair2='#d9d9d9', white='#f4f4f4', lip='#8a4a3a')
def oldman(pre, back):
    c = OM
    legs = part(pre, 'leg-l', -24, -150, trouser_leg('l', c, 1.1)) + part(pre, 'leg-r', 24, -150, trouser_leg('r', c, 1.1))
    torso = part(pre, 'torso', 0, -150, shirt_torso(c, 60, back, belly=6, hem=-132))
    arms = part(pre, 'arm-l', -54, -288, arm('l', c, 'long', 8)) + part(pre, 'arm-r', 54, -288, arm('r', c, 'long', 8))
    tufts = (f'<path d="M-44 -384 Q-56 -370 -50 -344 Q-44 -350 -40 -346 Q-38 -366 -44 -384Z" fill="{c["hair"]}" {st(2.4)}/>'
             f'<path d="M44 -384 Q56 -370 50 -344 Q44 -350 40 -346 Q38 -366 44 -384Z" fill="{c["hair"]}" {st(2.4)}/>')
    if back:
        head = (neck(c, 14) + ears(c) + f'<path d="{FACE_M}" fill="{c["skin"]}" {st()}/>'
                + f'<path d="M-42 -374 Q-46 -352 -36 -338 Q0 -330 36 -338 Q46 -352 42 -374 Q22 -360 0 -360 Q-22 -360 -42 -374Z" fill="{c["hair"]}" {st(2.4)}/>'
                + f'<ellipse cx="-12" cy="-392" rx="10" ry="5" fill="#ffffff" opacity=".35"/>')
        return legs + torso + arms + part(pre, 'head', 0, -300, head)
    beard = (f'<path d="M-36 -336 Q-38 -306 -20 -292 Q-8 -284 0 -284 Q8 -284 20 -292 Q38 -306 36 -336 Q24 -322 12 -326 Q0 -320 -12 -326 Q-24 -322 -36 -336Z" fill="{c["white"]}" {st()}/>'
             f'<path d="M-16 -300 Q-8 -292 0 -294 M16 -300 Q8 -292 0 -294" stroke="{c["hair2"]}" stroke-width="2.2" fill="none"/>')
    must = f'<path d="M-22 -326 Q-12 -337 0 -330 Q12 -337 22 -326 Q14 -320 8 -323 Q0 -319 -8 -323 Q-14 -320 -22 -326Z" fill="{c["white"]}" stroke="{O}" stroke-width="1.6"/>'
    wrinkles = f'<path d="M-18 -388 Q0 -392 18 -388 M-14 -380 Q0 -383 14 -380" stroke="{c["skin5"]}" stroke-width="2" fill="none" stroke-linecap="round"/>'
    shine = f'<ellipse cx="-14" cy="-396" rx="11" ry="5" fill="#ffffff" opacity=".35"/>'
    glasses = (f'<g fill="#ffffff" fill-opacity=".18" stroke="#3a3a3a" stroke-width="3.6"><circle cx="-18" cy="-356" r="15"/><circle cx="18" cy="-356" r="15"/></g>'
               f'<path d="M-3 -358 Q0 -361 3 -358 M-33 -358 L-40 -360 M33 -358 L40 -360" stroke="#3a3a3a" stroke-width="3.2" fill="none"/>')
    head = (neck(c, 14) + ears(c) + face(c) + wrinkles + shine + nose(c) + tufts
            + expr_groups(pre, 18, -356, c['skin'], c['hair']) + beard + mouth_groups(pre, -312, c['lip']) + must + glasses)
    return legs + torso + arms + part(pre, 'head', 0, -300, head)

# ================================================================== boy-cap ===============
BC = dict(skin='#D79B6B', skin2='#c79063', skin3='#bd885e', skin4='#ac7c55', skin5='#9a6f4d',
          shirt='#E8B93C', shirt2='#b99430', print='#DD5550', pants='#3B6592', pants2='#2f5074', shoe='#2a2220', shoe2='#f4f1ea',
          hair='#2a1d17', cap='#DD5550', cap2='#bb4844', lip='#8a4a35')
def boy(pre, back):
    c = BC
    legs = part(pre, 'leg-l', -20, -150, trouser_leg('l', c)) + part(pre, 'leg-r', 20, -150, trouser_leg('r', c))
    torso = part(pre, 'torso', 0, -150, shirt_torso(c, 48, back, hem=-136, tee=True))
    arms = part(pre, 'arm-l', -42, -288, arm('l', c, 'short', -6)) + part(pre, 'arm-r', 42, -288, arm('r', c, 'short', -6))
    cap = (f'<path d="M-46 -378 Q-50 -428 0 -430 Q50 -428 46 -378 Q24 -386 0 -386 Q-24 -386 -46 -378Z" fill="{c["cap"]}" {st()}/>'
           f'<path d="M-16 -426 Q-8 -404 -8 -384 M16 -426 Q8 -404 8 -384" stroke="{c["cap2"]}" stroke-width="2.6" fill="none"/>'
           f'<circle cy="-430" r="4.5" fill="{c["cap2"]}" {st(2)}/>')
    if back:
        head = (neck(c, 12) + ears(c, -352, 41) + f'<path d="M-43 -388 Q-46 -336 -28 -326 Q0 -320 28 -326 Q46 -336 43 -388Z" fill="{c["hair"]}" {st()}/>'
                + cap + f'<path d="M-14 -384 L14 -384 L12 -376 L-12 -376Z" fill="{c["cap2"]}" {st(2)}/>')
        return legs + torso + arms + part(pre, 'head', 0, -300, head)
    brim = f'<path d="M-50 -380 Q0 -392 50 -380 Q52 -370 44 -368 Q0 -378 -44 -368 Q-52 -370 -50 -380Z" fill="{c["cap2"]}" {st()}/>'
    hair = f'<path d="M-42 -372 Q-46 -356 -42 -344 L-38 -346 Q-40 -360 -36 -370Z M42 -372 Q46 -356 42 -344 L38 -346 Q40 -360 36 -370Z" fill="{c["hair"]}" {st(2)}/>'
    freckles = ''.join(f'<circle cx="{x}" cy="{y}" r="1.4" fill="{c["skin5"]}"/>' for x, y in ((-24, -338), (-19, -335), (-27, -333), (24, -338), (19, -335), (27, -333)))
    head = (neck(c, 12) + ears(c, -352, 41) + face(c, FACE_ROUND) + nose(c) + freckles + hair
            + expr_groups(pre, 17, -354, c['skin'], c['hair']) + mouth_groups(pre, -318, c['lip']) + cap + brim)
    return legs + torso + arms + part(pre, 'head', 0, -300, head)

# ================================================================ girl-purple =============
GP = dict(skin='#CF8F62', skin2='#c0845b', skin3='#b67d56', skin4='#a5724e', skin5='#956646',
          shirt='#9D6FD3', shirt2='#7d58a8', shoe='#7B4A2E', shoe2='#623b24', hair='#241e1e', hair2='#3d3434', lip='#b0453a', clip='#f2c94c')
def girl(pre, back):
    c = GP
    legs = part(pre, 'leg-l', -20, -150, skin_leg('l', c)) + part(pre, 'leg-r', 20, -150, skin_leg('r', c))
    dress = (f'<path d="M-36 -300 Q-44 -298 -44 -284 L-62 -112 Q0 -100 62 -112 L44 -284 Q44 -298 36 -300 Q18 -306 0 -306 Q-18 -306 -36 -300Z" fill="{c["shirt"]}" {st()}/>'
             f'<path d="M20 -298 Q40 -294 42 -280 L60 -116 L44 -112 Q36 -200 20 -298Z" fill="{c["shirt2"]}"/>'
             f'<path d="M-44 -226 Q0 -218 44 -226 L45 -214 Q0 -206 -45 -214Z" fill="{c["shirt2"]}" {st(2.4)}/>'
             f'<path d="M-20 -200 Q-26 -160 -30 -112 M14 -200 Q18 -160 22 -110" stroke="{c["shirt2"]}" stroke-width="2.6" fill="none"/>'
             f'<path d="M-58 -124 Q0 -112 58 -124" stroke="#f4f1ea" stroke-width="4" fill="none"/>')
    collar = f'<path d="M-22 -306 Q-12 -290 0 -300 Q12 -290 22 -306 Q0 -298 -22 -306Z" fill="#f4f1ea" {st(2.2)}/>'
    torso = part(pre, 'torso', 0, -150, dress + ('' if back else collar))
    arms = part(pre, 'arm-l', -36, -288, arm('l', c, 'short', -14)) + part(pre, 'arm-r', 36, -288, arm('r', c, 'short', -14))
    if back:
        head = (neck(c, 12) + ears(c, -352, 40) + f'<path d="M-50 -360 Q-56 -420 0 -422 Q56 -420 50 -360 Q50 -322 40 -316 Q0 -306 -40 -316 Q-50 -322 -50 -360Z" fill="{c["hair"]}" {st()}/>'
                + f'<path d="M-30 -404 Q0 -414 28 -404" stroke="{c["hair2"]}" stroke-width="3" fill="none"/>')
        return legs + torso + arms + part(pre, 'head', 0, -300, head)
    behind = f'<path d="M-50 -360 Q-54 -320 -42 -312 L42 -312 Q54 -320 50 -360Z" fill="{c["hair"]}" {st()}/>'
    bangs = (f'<path d="M-48 -352 Q-54 -420 0 -422 Q54 -420 48 -352 Q46 -374 36 -382 Q30 -370 22 -380 Q12 -372 4 -382 Q-6 -372 -14 -382 Q-24 -372 -32 -382 Q-42 -374 -48 -352Z" fill="{c["hair"]}" {st()}/>'
             f'<path d="M-28 -410 Q-6 -418 16 -412" stroke="{c["hair2"]}" stroke-width="3" fill="none"/>'
             f'<path d="M26 -404 L40 -398 L36 -388 L22 -394Z" fill="{c["clip"]}" {st(2)}/>')
    blush = ''.join(f'<ellipse cx="{s * 25}" cy="-332" rx="7" ry="4.5" fill="#EBA088" opacity=".6"/>' for s in (-1, 1))
    head = (behind + neck(c, 12) + ears(c, -352, 40) + face(c, FACE_ROUND) + blush + nose(c)
            + expr_groups(pre, 17, -354, c['skin'], c['hair'], lashes=True) + mouth_groups(pre, -318, c['lip']) + bangs)
    return legs + torso + arms + part(pre, 'head', 0, -300, head)

# ==================================================================== petni ===============
PT = dict(skin='#d5dbe8', skin2='#c6cbd7', skin3='#bbc0cc', skin4='#a9aebb', skin5='#8f94a3',
          saree='#f4f1ea', saree2='#e6e1d6', saree_dk='#d6cfc0', border='#C0392B', border_dk='#8a2230', hair='#0c0b10', hair2='#24222c', lip='#8a2230')
def petni(pre, back):
    c = PT
    legs = (part(pre, 'leg-l', -20, -150, f'<path d="M-36 -154 L-4 -154 L-8 -60 L-32 -60Z" fill="{c["saree"]}" {st()}/>'
                 + f'<path d="M-31 -64 L-9 -64 L-8 -18 L-30 -18Z" fill="{c["skin"]}" {st(2.6)}/>'
                 + f'<path d="M-6 -18 L-34 -18 Q-40 -8 -32 -3 L-2 -3 Q2 -9 -6 -18Z" fill="{c["skin"]}" {st(2.6)}/>')  # feet turned backwards
            + part(pre, 'leg-r', 20, -150, mirror_path('') if False else
                   f'<path d="M36 -154 L4 -154 L8 -60 L32 -60Z" fill="{c["saree"]}" {st()}/>'
                   + f'<path d="M31 -64 L9 -64 L8 -18 L30 -18Z" fill="{c["skin"]}" {st(2.6)}/>'
                   + f'<path d="M34 -18 L6 -18 Q0 -8 8 -3 L38 -3 Q42 -9 34 -18Z" fill="{c["skin"]}" {st(2.6)}/>'))
    skirt = (f'<path d="M-44 -232 L44 -232 Q60 -140 78 -34 L-78 -34 Q-60 -140 -44 -232Z" fill="{c["saree"]}" {st()}/>'
             f'<path d="M30 -232 L44 -232 Q60 -140 78 -48 L58 -48 Q48 -150 30 -232Z" fill="{c["saree_dk"]}" opacity=".6"/>'
             f'<path d="M-76 -52 L76 -52 L78 -34 L-78 -34Z" fill="{c["border"]}" {st(2.6)}/>')
    blouse = f'<path d="M-44 -300 Q-48 -296 -48 -284 L-44 -226 L44 -226 L48 -284 Q48 -296 44 -300 Q22 -307 0 -307 Q-22 -307 -44 -300Z" fill="{c["saree2"]}" {st()}/>'
    if back:
        torso = part(pre, 'torso', 0, -150, skirt + blouse)
    else:
        pallu = (f'<path d="M-36 -307 L-6 -309 L50 -214 L56 -48 L30 -48 L22 -196 Z" fill="{c["saree"]}" {st()}/>'
                 f'<path d="M-34 -306 L22 -196 L30 -48" stroke="{c["border"]}" stroke-width="6" fill="none"/>'
                 f'<path d="M-14 -300 L38 -206 M38 -190 L42 -60" stroke="{c["saree_dk"]}" stroke-width="2.4" fill="none"/>'
                 f'<path d="M-36 -307 L-6 -309 L50 -214 L56 -48 L30 -48 L22 -196 Z" fill="none" {st()}/>')
        torso = part(pre, 'torso', 0, -150, skirt + blouse + f'<path d="M-19 -307 Q0 -286 19 -307Z" fill="{c["skin"]}" {st(2.2)}/>' + pallu)
    long_arm = lambda side: (lambda m: f'<path d="{m("M-46 -299 Q-64 -297 -66 -280 L-70 -170 Q-58 -164 -46 -170 L-42 -284Z")}" fill="{c["saree2"]}" {st()}/>'
                             f'<path d="{m("M-70 -174 L-71 -150 Q-70 -136 -58 -134 Q-46 -136 -46 -150 L-46 -174Z")}" fill="{c["skin"]}" {st(2.6)}/>'
                             f'<path d="{m("M-70 -140 L-74 -128 M-64 -136 L-66 -122 M-58 -135 L-58 -121 M-52 -136 L-50 -123")}" stroke="{c["skin5"]}" stroke-width="2.6" stroke-linecap="round"/>')(mir(side))
    arms = part(pre, 'arm-l', -38, -288, long_arm('l')) + part(pre, 'arm-r', 38, -288, long_arm('r'))
    hair_back = (f'<path d="M-50 -372 Q-60 -300 -62 -200 Q-50 -210 -40 -196 Q-30 -214 -18 -200 L18 -200 Q30 -214 40 -196 Q50 -210 62 -200 Q60 -300 50 -372Z" fill="{c["hair"]}" {st()}/>')
    if back:
        head = (neck(c, 12) + ears(c, -350, 39)
                + f'<path d="M-46 -360 Q-50 -420 0 -422 Q50 -420 46 -360 L58 -190 Q40 -204 26 -188 Q12 -204 0 -188 Q-12 -204 -26 -188 Q-40 -204 -58 -190Z" fill="{c["hair"]}" {st()}/>'
                + f'<path d="M-30 -400 Q-36 -300 -40 -210 M0 -410 L0 -200 M30 -400 Q36 -300 40 -210" stroke="{c["hair2"]}" stroke-width="2.6" fill="none"/>')
        return hair_back.replace('-372', '-372') * 0 + legs + torso + arms + part(pre, 'head', 0, -300, head)
    rings = ''.join(f'<ellipse cx="{s * 17}" cy="-354" rx="16" ry="14" fill="#4a3f63" opacity=".55"/>' for s in (-1, 1))
    hair_front = (f'<path d="M-46 -350 Q-52 -418 0 -422 Q52 -418 46 -350 Q42 -386 22 -392 Q8 -394 0 -384 Q-8 -394 -22 -392 Q-42 -386 -46 -350Z" fill="{c["hair"]}" {st()}/>'
                  f'<path d="M-46 -356 Q-54 -300 -48 -250 L-38 -258 Q-44 -310 -40 -350Z M46 -356 Q54 -300 48 -250 L38 -258 Q44 -310 40 -350Z" fill="{c["hair"]}" {st(2.4)}/>'
                  f'<path d="M-26 -408 Q-10 -414 -2 -408" stroke="{c["hair2"]}" stroke-width="3" fill="none"/>')
    bindi = f'<circle cy="-378" r="4" fill="{c["border"]}" stroke="{O}" stroke-width="1"/>'
    head = (neck(c, 12) + ears(c, -350, 39) + face(c, FACE_M.replace('-299', '-302')) + rings + nose(c) + bindi
            + expr_groups(pre, 17, -354, c['skin'], c['hair'], lashes=True) + mouth_groups(pre, -316, c['lip']) + hair_front)
    return hair_back + legs + torso + arms + part(pre, 'head', 0, -300, head)

# ================================================================ brahmadaitya ============
BD = dict(skin='#b9c3d6', skin2='#acb5c7', skin3='#a2abbc', skin4='#9099ab', skin5='#7d8596',
          dhoti='#f7f7f7', dhoti2='#e0e0e8', thread='#ffffff', white='#f2f2f2', lip='#5a3f4a')
def brahma(pre, back):
    c = BD
    leg = lambda side: (lambda m: f'<path d="{m("M-34 -154 L-6 -154 L-8 -22 L-32 -22Z")}" fill="{c["skin"]}" {st(2.8)}/>'
                        f'<path d="{m("M-35 -20 L-6 -20 Q-2 -8 -8 -3 L-42 -3 Q-46 -9 -35 -20Z")}" fill="{c["skin"]}" {st(2.6)}/>'
                        f'<path d="{m("M-46 -1 Q-24 6 -2 -1")}" stroke="#6b4a32" stroke-width="4" fill="none"/>')(mir(side))
    legs = part(pre, 'leg-l', -20, -150, leg('l')) + part(pre, 'leg-r', 20, -150, leg('r'))
    dhoti = (f'<path d="M-68 -178 L68 -178 L84 -40 Q60 -30 40 -40 L24 -110 L0 -46 L-24 -110 L-40 -40 Q-60 -30 -84 -40Z" fill="{c["dhoti"]}" {st()}/>'
             f'<path d="M0 -176 L0 -60 M-30 -170 Q-36 -110 -46 -50 M30 -170 Q36 -110 46 -50 M-60 -160 Q-66 -100 -74 -48" stroke="{c["dhoti2"]}" stroke-width="3" fill="none"/>'
             f'<path d="M-6 -176 Q-14 -140 -4 -110 L6 -110 Q14 -140 6 -176Z" fill="{c["dhoti2"]}" {st(2)}/>')
    belly = (f'<path d="M-56 -300 Q-74 -290 -74 -240 Q-76 -190 -50 -172 Q0 -150 50 -172 Q76 -190 74 -240 Q74 -290 56 -300 Q28 -310 0 -310 Q-28 -310 -56 -300Z" fill="{c["skin"]}" {st()}/>'
             f'<path d="M40 -296 Q70 -280 70 -240 Q72 -196 48 -178 Q60 -220 40 -296Z" fill="{c["skin2"]}"/>'
             f'<circle cx="0" cy="-206" r="4" fill="none" stroke="{c["skin5"]}" stroke-width="2.4"/>'
             f'<path d="M-24 -280 Q-12 -272 -2 -278 M24 -280 Q12 -272 2 -278" stroke="{c["skin5"]}" stroke-width="2.4" fill="none"/>')
    thread = f'<path d="M-40 -300 Q-10 -240 30 -176" stroke="{c["thread"]}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-40 -300 Q-10 -240 30 -176" stroke="{O}" stroke-width="1" fill="none" opacity=".5"/>'
    if back:
        torso = part(pre, 'torso', 0, -150, dhoti + belly.replace(f'<circle cx="0" cy="-206" r="4" fill="none" stroke="{c["skin5"]}" stroke-width="2.4"/>', '') + f'<path d="M-40 -176 Q-10 -240 40 -300" stroke="{c["thread"]}" stroke-width="5" fill="none"/>')
    else:
        torso = part(pre, 'torso', 0, -150, dhoti + belly + thread)
    barm = lambda side: (lambda m: f'<path d="{m("M-60 -296 Q-80 -290 -82 -268 L-84 -160 Q-82 -148 -71 -146 Q-60 -148 -59 -160 L-56 -272Z")}" fill="{c["skin"]}" {st(2.8)}/>'
                         f'<path d="{m("M-84 -166 Q-86 -140 -72 -135 Q-58 -137 -58 -156 Q-64 -150 -71 -151 Q-79 -150 -84 -166Z")}" fill="{c["skin2"]}" {st(2.6)}/>'
                         f'<path d="{m("M-83 -250 Q-70 -244 -58 -250")}" stroke="{c["white"]}" stroke-width="3" fill="none"/>')(mir(side))
    arms = part(pre, 'arm-l', -56, -288, barm('l')) + part(pre, 'arm-r', 56, -288, barm('r'))
    tuft = f'<path d="M-4 -404 Q-12 -426 -2 -440 Q8 -428 4 -404Z" fill="{c["white"]}" {st(2.2)}/>'
    skull = f'<path d="{FACE_M}" fill="{c["skin"]}" {st()}/>'
    if back:
        head = neck(c, 14) + ears(c) + skull + tuft + f'<ellipse cx="-12" cy="-392" rx="11" ry="5" fill="#ffffff" opacity=".35"/>'
        return legs + torso + arms + part(pre, 'head', 0, -300, head)
    tilak = ''.join(f'<path d="M-20 {y} Q0 {y - 3} 20 {y}" stroke="#ffffff" stroke-width="3.2" fill="none" stroke-linecap="round"/>' for y in (-392, -385, -378))
    must = f'<path d="M-22 -326 Q-12 -337 0 -330 Q12 -337 22 -326 Q14 -320 8 -323 Q0 -319 -8 -323 Q-14 -320 -22 -326Z" fill="{c["white"]}" stroke="{O}" stroke-width="1.6"/>'
    head = (neck(c, 14) + ears(c) + face(c) + tilak + nose(c) + tuft
            + expr_groups(pre, 17, -356, c['skin'], c['white']) + mouth_groups(pre, -313, c['lip']) + must)
    return legs + torso + arms + part(pre, 'head', 0, -300, head)

# ====================================================================== bhut ==============
BH = dict(body='#f4f4fb', body2='#dbdbe1', ink='#15121f')
def bhut_eye(kind, x, y, inn):
    c = BH
    brow = lambda yo, yi: f'<path d="M{-10 * inn} {yo} L{10 * inn} {yi}" stroke="#8d8aa8" stroke-width="3.6" stroke-linecap="round" fill="none"/>'
    if kind == 'neutral':
        body = f'<ellipse rx="12" ry="17" fill="{c["ink"]}"/><circle cx="3" cy="-6" r="3.8" fill="#fff"/><circle cx="-3" cy="5" r="1.8" fill="#fff"/>' + brow(-24, -24)
    elif kind == 'blink':
        body = f'<path d="M-12 2 Q0 9 12 2" stroke="{c["ink"]}" stroke-width="4.5" fill="none" stroke-linecap="round"/>' + brow(-20, -20)
    elif kind == 'happy':
        body = f'<path d="M-12 6 Q0 -12 12 6" stroke="{c["ink"]}" stroke-width="5" fill="none" stroke-linecap="round"/>' + brow(-26, -28)
    elif kind == 'sad':
        body = f'<ellipse cy="3" rx="11" ry="14" fill="{c["ink"]}"/><circle cx="3" cy="-3" r="3.4" fill="#fff"/>' + brow(-18, -28)
    elif kind == 'angry':
        body = f'<ellipse rx="12" ry="15" fill="{c["ink"]}"/><path d="M{-14 * inn} -18 L{14 * inn} -18 L{14 * inn} 0Z" fill="{c["body"]}"/><circle cx="3" cy="-1" r="3" fill="#fff"/>' + brow(-24, -12)
    else:
        body = f'<ellipse rx="14" ry="20" fill="{c["ink"]}"/><circle cx="3" cy="-7" r="4.5" fill="#fff"/>' + brow(-32, -32)
    return f'<g transform="translate({x} {y}) scale(1)">{body}</g>'

def bhut(pre, back):
    c = BH
    sheet = (f'<path d="M-72 -275 Q-74 -410 0 -410 Q74 -410 72 -275 L74 -22 Q62 4 50 -16 Q38 12 24 -14 Q12 10 0 -14 Q-12 10 -24 -14 Q-38 12 -50 -16 Q-62 4 -74 -22Z" '
             f'fill="{c["body"]}" {st()}/>'
             f'<path d="M40 -390 Q66 -360 64 -280 L66 -30 Q58 -14 50 -22 Q54 -200 40 -390Z" fill="{c["body2"]}" opacity=".8"/>'
             f'<path d="M-30 -200 Q-36 -100 -32 -24 M20 -220 Q26 -120 22 -20" stroke="{c["body2"]}" stroke-width="3" fill="none" stroke-linecap="round"/>')
    if not back:
        sheet += ''.join(f'<ellipse cx="{s * 40}" cy="-292" rx="9" ry="5" fill="#f2b8c6" opacity=".6"/>' for s in (-1, 1))
    garm = lambda side: (lambda m: f'<path d="{m("M-70 -262 Q-92 -230 -90 -170 Q-80 -160 -70 -168 Q-72 -220 -58 -250Z")}" fill="{c["body"]}" {st()}/>')(mir(side))
    arms = part(pre, 'arm-l', -72, -255, garm('l')) + part(pre, 'arm-r', 72, -255, garm('r'))
    torso = part(pre, 'torso', 0, -20, sheet)
    if back:
        return arms[:0] + part(pre, 'arm-l', -72, -255, garm('l')) + torso + part(pre, 'arm-r', 72, -255, garm('r')) + part(pre, 'head', 0, -345, '')
    exprs = ''.join(f'<g id="{pre}-expr-{e}" data-expr="{e}" style="display:{"inline" if e == "neutral" else "none"}">'
                    + bhut_eye(e, -28, -325, 1) + bhut_eye(e, 28, -325, -1) + '</g>' for e in EXPRS)
    head = exprs + mouth_groups(pre, -276, c['ink'])
    return part(pre, 'arm-l', -72, -255, garm('l')) + torso + part(pre, 'arm-r', 72, -255, garm('r')) + part(pre, 'head', 0, -325, head)

if __name__ == '__main__':
    d = sys.argv[1]
    write(d, 'bearded-man', 'Bearded man', 0.7311, bearded)
    write(d, 'old-man', 'Old man', 0.6754, oldman)
    write(d, 'boy-cap', 'Boy (cap)', 0.5570, boy)
    write(d, 'girl-purple', 'Girl (purple dress)', 0.5710, girl)
    write(d, 'petni', 'Petni (female ghost)', 0.6963, petni)
    write(d, 'brahmadaitya', 'Brahmadaitya', 0.6963, brahma)
    write(d, 'bhut', 'Bhut (sheet ghost)', 0.6963, bhut)
    print('drew 7 supporting characters')
