#!/usr/bin/env python3
"""Split a standing front-view cut-out (arms hanging, legs visible under a long shirt) into puppet pieces: base body, head, two arms, two legs.
Writes PNGs + a parts.json (pixel boxes and pivots) next to the output prefix.
usage: python3 tools/split_puppet.py cutout.png outdir   (edge_l / edge_r, HEM, NECK and the pivots are set for the bundled Rahim picture: adjust them for another picture)
"""
import cv2, numpy as np, sys, json, os

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
h, w = im.shape[:2]
bgr, a = im[:, :, :3], im[:, :, 3]
hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
Y, X = np.mgrid[0:h, 0:w]
solid = a > 20
maroon = (cv2.inRange(hsv, (150, 60, 30), (180, 255, 255)) > 0) | (cv2.inRange(hsv, (0, 80, 30), (6, 255, 255)) > 0)
skin = cv2.inRange(hsv, (0, 15, 110), (28, 170, 255)) > 0

HEM, NECK = 1196, 292
def edge_l(y):   # left edge of the kurta body (viewer left) at row y
    return np.where(y < 650, 105 - (y - 330) * (28 / 320), 77 - (y - 650) * 0.035)
def edge_r(y):
    return np.where(y < 650, 375 + (y - 330) * (25 / 320), 400 + (y - 650) * 0.035)

arm_l = solid & (Y >= 300) & (Y < 975) & ((X < edge_l(Y)) | (skin & (X < edge_l(Y) + 40) & (Y > 640)))
arm_r = solid & (Y >= 300) & (Y < 975) & ((X > edge_r(Y)) | (skin & (X > edge_r(Y) - 40) & (Y > 640)))
legs = solid & (Y >= HEM) & ~maroon & (X > 110) & (X < 470)
leg_l = legs & (X < 238); leg_r = legs & (X >= 238)
head = solid & (Y < NECK)
neck_in = solid & skin & (Y >= NECK) & (Y < 330) & (X > 190) & (X < 290)   # neck inside the collar
head = head | neck_in

def save(mask, name, extend_up=0):
    ys, xs = np.where(mask)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    piece = np.zeros((y1 - y0 + extend_up, x1 - x0, 4), np.uint8)
    sub = im[y0:y1, x0:x1].copy(); sub[:, :, 3] = np.where(mask[y0:y1, x0:x1], sub[:, :, 3], 0)
    piece[extend_up:] = sub
    if extend_up:  # legs continue up under the kurta hem: repeat the top rows so no gap shows when they swing
        band = sub[25:35]
        for i in range(extend_up):
            piece[i] = band[i % len(band)]
    cv2.imwrite(os.path.join(out, name + '.png'), piece)
    return {'x': int(x0), 'y': int(y0 - extend_up), 'w': int(x1 - x0), 'h': int(y1 - y0 + extend_up)}

parts = {}
parts['leg-l'] = save(leg_l, 'leg-l', 70); parts['leg-l'].update(px=178, py=1080)
parts['leg-r'] = save(leg_r, 'leg-r', 70); parts['leg-r'].update(px=305, py=1080)
parts['arm-l'] = save(arm_l, 'arm-l'); parts['arm-l'].update(px=78, py=322)
parts['arm-r'] = save(arm_r, 'arm-r'); parts['arm-r'].update(px=402, py=322)
parts['head'] = save(head, 'head'); parts['head'].update(px=240, py=300)

# base = everything else; fill what the arms covered on the kurta, and the collar opening behind the neck
base = im.copy()
removed = arm_l | arm_r | legs | head
base[:, :, 3] = np.where(removed, 0, base[:, :, 3])
fill = np.zeros((h, w), np.uint8)
for m, ed, side in ((arm_l, edge_l, -1), (arm_r, edge_r, 1)):
    over = m & ((X >= ed(Y)) if side < 0 else (X <= ed(Y)))       # arm pixels lying over the kurta body
    fill[over] = 255
fill = cv2.dilate(fill, np.ones((5, 5), np.uint8))
filled = cv2.inpaint(bgr, fill, 9, cv2.INPAINT_TELEA)
base[:, :, :3] = np.where(fill[..., None] > 0, filled, base[:, :, :3])
base[:, :, 3] = np.where(fill > 0, 255, base[:, :, 3])
collar = neck_in.astype(np.uint8) * 255
base[:, :, :3] = np.where(collar[..., None] > 0, np.array([40, 20, 70], np.uint8), base[:, :, :3])  # dark inside of the collar
base[:, :, 3] = np.where(collar > 0, 255, base[:, :, 3])
cv2.imwrite(os.path.join(out, 'base.png'), base)
json.dump({'w': int(w), 'h': int(h), 'parts': parts}, open(os.path.join(out, 'parts.json'), 'w'), indent=1)
print(json.dumps(parts))
