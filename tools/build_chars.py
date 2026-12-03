#!/usr/bin/env python3
"""Reads every SVG in public/characters/ and writes src/chars.generated.ts.

Each SVG holds three rigged views (front / side / back). The generated file stores the
inner markup of each view as a string so figures.tsx can draw any character as pure SVG.
Run this again whenever a character SVG is added, replaced or edited:
    python3 tools/build_chars.py
"""
import glob, json, os, re
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SVG_NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', SVG_NS)

def inner(el):
    out = []
    for ch in el:
        s = ET.tostring(ch, encoding='unicode')
        s = s.replace(' xmlns="%s"' % SVG_NS, '')
        out.append(s)
    return ''.join(out)

chars = {}
for path in sorted(glob.glob(os.path.join(ROOT, 'public', 'characters', '*.svg'))):
    name = os.path.splitext(os.path.basename(path))[0]
    tree = ET.parse(path).getroot()
    title = (tree.find('{%s}title' % SVG_NS).text or name).strip()
    views, scale = {}, 1.0
    for g in tree.findall('{%s}g' % SVG_NS):
        gid = g.get('id', '')
        m = re.match(r'^%s-(front|side|back3|back)$' % re.escape(name), gid)
        if not m:
            continue
        views[m.group(1)] = inner(g)
        sc = re.search(r'scale\(([\d.]+)', g.get('transform', ''))
        if sc:
            scale = float(sc.group(1))
    if 'front' not in views:
        raise SystemExit('missing front view in %s' % path)
    chars[name] = {'title': title, 'scale': scale, 'views': views}

# ---- characters made from the user's own picture (tools/add_image_char.py): the picture itself is the character,
# with blink lids and talking mouths drawn on top. An image character replaces an SVG character of the same name.
DARK, LIP, TONGUE = '#3a0d14', '#d9506a', '#e07b86'
def overlay(v):
    H, w, h = v['height'], v['w'], v['h']; sc = H / h
    X = lambda px: (px - w / 2) * sc; Y = lambda py: -H + py * sc
    f = lambda n: ('%.2f' % n).rstrip('0').rstrip('.')
    exprs = {e: '' for e in ['neutral', 'blink', 'happy', 'sad', 'angry', 'surprised']}
    if v.get('eye'):
        ew, eh = v['eye'][0] * sc, v['eye'][1] * sc
        lids = closed = ''
        for (ex, ey) in v['eyes']:
            cx, cy = X(ex), Y(ey)
            rx, ry = ew * 0.66, eh * 0.78
            lid = f'<ellipse cx="{f(cx)}" cy="{f(cy - eh * 0.05)}" rx="{f(rx)}" ry="{f(ry)}" fill="{v["skin"]}"/>'
            lids += lid + f'<path d="M{f(cx - rx * 0.95)} {f(cy)} Q{f(cx)} {f(cy + ry * 0.75)} {f(cx + rx * 0.95)} {f(cy)}" stroke="#1d0f0a" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
            closed += lid + f'<path d="M{f(cx - rx * 0.9)} {f(cy + ry * 0.3)} Q{f(cx)} {f(cy - ry * 0.7)} {f(cx + rx * 0.9)} {f(cy + ry * 0.3)}" stroke="#1d0f0a" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
        exprs['blink'] = lids; exprs['happy'] = closed
    mouths = {k: '' for k in ['rest', 'smile', 'sad', 'A', 'E', 'O', 'U', 'MBP', 'FV', 'shout']}
    if v.get('mouth'):
        mx, my, mw = X(v['mouth'][0]), Y(v['mouth'][1]), v['mouth'][2] * sc
        cover = f'<ellipse cx="{f(mx)}" cy="{f(my)}" rx="{f(mw * 0.62)}" ry="{f(mw * 0.36)}" fill="{v["skin"]}"/>'
        def open_(rx, ry, tongue=True, teeth=False):
            o = cover + f'<ellipse cx="{f(mx)}" cy="{f(my)}" rx="{f(mw * rx + 1.4)}" ry="{f(mw * ry + 1.4)}" fill="{LIP}"/>'
            o += f'<ellipse cx="{f(mx)}" cy="{f(my)}" rx="{f(mw * rx)}" ry="{f(mw * ry)}" fill="{DARK}"/>'
            if teeth: o += f'<rect x="{f(mx - mw * rx * 0.8)}" y="{f(my - mw * ry)}" width="{f(mw * rx * 1.6)}" height="{f(mw * ry * 0.45)}" rx="0.8" fill="#fff"/>'
            if tongue: o += f'<ellipse cx="{f(mx)}" cy="{f(my + mw * ry * 0.5)}" rx="{f(mw * rx * 0.6)}" ry="{f(mw * ry * 0.35)}" fill="{TONGUE}"/>'
            return o
        mouths['A'] = open_(0.30, 0.30); mouths['E'] = open_(0.42, 0.17, False, True); mouths['O'] = open_(0.22, 0.26, False)
        mouths['U'] = open_(0.14, 0.17, False); mouths['FV'] = open_(0.34, 0.12, False, True); mouths['shout'] = open_(0.40, 0.40, True, True)
        mouths['smile'] = open_(0.42, 0.16, False, True)
    g = ''.join(f'<g data-expr="{k}" style="display:{"inline" if k == "neutral" else "none"}">{x}</g>' for k, x in exprs.items())
    g += ''.join(f'<g data-mouth="{k}" style="display:{"inline" if k == "rest" else "none"}">{x}</g>' for k, x in mouths.items())
    img = {'href': v['webp'], 'x': -w / 2 * sc, 'y': -H, 'w': w * sc, 'h': H}
    if v.get('parts'):  # puppet: head / arms / legs drawn separately so they can move
        img['parts'] = {n: {'href': q['webp'], 'x': X(q['x']), 'y': Y(q['y']), 'w': q['w'] * sc, 'h': q['h'] * sc,
                            'px': X(q['px']), 'py': Y(q['py'])} for n, q in v['parts'].items()}
    return '<g data-part="rig" data-px="0" data-py="0">' + g + '</g>', img

for path in sorted(glob.glob(os.path.join(ROOT, 'public', 'characters', '*.imgchar.json'))):
    name = os.path.basename(path)[:-len('.imgchar.json')]
    spec = json.load(open(path))
    views, imgs = {}, {}
    for vn, v in spec['views'].items():
        views[vn], imgs[vn] = overlay(v)
    chars[name] = {'title': spec.get('title', name), 'scale': {'woman-saree': 0.6476, 'man-kurta': 0.7102}.get(name, 0.6963), 'views': views, 'imgs': imgs}

body = json.dumps(chars, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(ROOT, 'src', 'chars.generated.ts'), 'w', encoding='utf-8') as f:
    f.write('// AUTO-GENERATED by tools/build_chars.py - do not edit by hand.\n')
    f.write('export type CharData = { title: string; scale: number; views: { front: string; side?: string; back?: string; back3?: string }; imgs?: Record<string, { href: string; x: number; y: number; w: number; h: number; parts?: Record<string, { href: string; x: number; y: number; w: number; h: number; px: number; py: number }> }> };\n')
    f.write('export const CHARS: Record<string, CharData> = %s;\n' % body)
    f.write('export type CharName = %s;\n' % ' | '.join(json.dumps(k) for k in chars))
print('wrote %d characters: %s' % (len(chars), ', '.join(chars)))
