#!/usr/bin/env python3
"""fallback_plan.py <voice.srt> <plan.json>: a simple one-scene plan (used when AI authoring fails)."""
import re, sys
raw = open(sys.argv[1], encoding='utf-8-sig').read().replace('\r\n', '\n')
n = len([b for b in re.split(r'\n\s*\n', raw.strip()) if '-->' in b])
import json
json.dump({"roles": {"rahim": {"char": "rahim"}, "rahima": {"char": "rahima"}},
           "scenes": [{"caps": [1, max(1, n)], "place": "village_night", "mood": "night", "cast": [{"who": "rahim", "pos": "left"}, {"who": "rahima", "pos": "right"}], "fx": []}],
           "speakers": {}}, open(sys.argv[2], 'w'))
