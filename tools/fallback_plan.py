#!/usr/bin/env python3
"""fallback_plan.py <voice.srt> <plan.json>: a simple multi-scene plan (used only when the AI planner is unavailable)."""
import json, re, sys
raw = open(sys.argv[1], encoding='utf-8-sig').read().replace('\r\n', '\n')
n = len([b for b in re.split(r'\n\s*\n', raw.strip()) if '-->' in b])
step = max(2, round(n / 12)) if n > 12 else 2
places = ['village_night', 'road', 'trees', 'pond', 'canal', 'village_night']
shots = ['wide', 'medium', 'close', 'medium']
scenes, a, k = [], 1, 0
while a <= n:
    b = min(n, a + step - 1)
    if n - b < 2: b = n
    cast = [{"who": "rahim", "pos": "left"}, {"who": "rahima", "pos": "right"}] if k % 3 != 2 else [{"who": "rahim", "pos": "center"}]
    scenes.append({"caps": [a, b], "place": places[k % len(places)], "mood": "night", "shot": shots[k % len(shots)], "cast": cast, "fx": []})
    a, k = b + 1, k + 1
json.dump({"roles": {"rahim": {"char": "rahim"}, "rahima": {"char": "rahima"}}, "scenes": scenes, "speakers": {}}, open(sys.argv[2], 'w'))
