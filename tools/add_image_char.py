#!/usr/bin/env python3
"""Add (or replace) a character made from the user's own picture, used exactly as given.

The picture must be a cut-out PNG with a transparent background (feet at the bottom edge). The tool stores it as
WebP and writes public/characters/<name>.imgchar.json; tools/build_chars.py then turns it into a character whose
front view IS the picture, with talking mouths and blinking drawn on top of the face. A picture faces one way, so
side / back views reuse it until the user supplies pictures for them (--view side|back|back3).

usage:
  python3 tools/add_image_char.py <name> <cutout.png> --eyes LX,LY,RX,RY --eye-size W,H --mouth X,Y,W [--height 450] [--view front]
  (all positions in pixels of the cut-out PNG)
"""
import argparse, base64, io, json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('name'); ap.add_argument('png')
    ap.add_argument('--eyes', required=True); ap.add_argument('--eye-size', default='40,24')
    ap.add_argument('--mouth', required=True)
    ap.add_argument('--height', type=float, default=450.0, help='height in rig units (woman-saree vector was ~446)')
    ap.add_argument('--view', default='front', choices=['front', 'side', 'back', 'back3'])
    ap.add_argument('--title', default=None)
    ap.add_argument('--parts', default=None, help='folder from tools/split_puppet.py (base.png, head.png, arm-l.png, ... parts.json): the picture becomes a puppet whose head, arms and legs move')
    a = ap.parse_args()
    im = Image.open(a.png).convert('RGBA')
    w, h = im.size
    lx, ly, rx, ry = (float(v) for v in a.eyes.split(','))
    ew, eh = (float(v) for v in a.eye_size.split(','))
    mx, my, mw = (float(v) for v in a.mouth.split(','))
    # skin tone: median of the cheeks below the eyes
    px = [im.getpixel((int(x), int(y)))[:3] for x in range(int(lx), int(rx), 3) for y in range(int(ly + eh * 0.9), int(ly + eh * 1.6), 3)]
    px.sort(key=lambda c: sum(c)); skin = '#%02x%02x%02x' % px[len(px) // 2]
    def webp(img):
        b = io.BytesIO(); img.save(b, 'WEBP', quality=92, method=6)
        return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
    parts = None
    if a.parts:
        pj = json.load(open(os.path.join(a.parts, 'parts.json')))
        parts = {n: dict(v, webp=webp(Image.open(os.path.join(a.parts, n + '.png')).convert('RGBA'))) for n, v in pj['parts'].items()}
        im = Image.open(os.path.join(a.parts, 'base.png')).convert('RGBA')
    path = os.path.join(ROOT, 'public', 'characters', a.name + '.imgchar.json')
    spec = json.load(open(path)) if os.path.exists(path) else {'title': a.title or a.name, 'views': {}}
    if a.title: spec['title'] = a.title
    spec['views'][a.view] = {
        'w': w, 'h': h, 'height': a.height, 'skin': skin,
        'eyes': [[lx, ly], [rx, ry]], 'eye': [ew, eh] if a.view != 'back' and a.view != 'back3' else None,
        'mouth': [mx, my, mw] if a.view not in ('back', 'back3') else None,
        'webp': webp(im), 'parts': parts,
    }
    json.dump(spec, open(path, 'w'))
    print('wrote', path, '(%d KB)' % (os.path.getsize(path) // 1024), 'skin', skin)

if __name__ == '__main__':
    main()
