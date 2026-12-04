#!/usr/bin/env python3
"""make_story.py <plan.json> <voice.srt> <voice.mp3>
plan.json (from Raiha AI): {"roles":{...},"scenes":[{"caps":[a,b],"place":"road","mood":"day","cast":[{"who":"rahim","expr":"happy"}],"fx":[]}],
 "speakers":{"3":"rahim","5":"rahima"}}   (caps are 1-based SRT cue numbers, inclusive)
Writes src/story.json and src/data.ts (CAPS, SPEAK, TOTAL, SFX) so the template renders the story.
RULES enforced here: Rahima is always woman-saree, never a ghost or mother; woman-saree is never used for another role."""
import json, re, subprocess, sys
plan = json.load(open(sys.argv[1], encoding='utf-8')); srt, mp3 = sys.argv[2], sys.argv[3]
def ts(s):
    h, m, r = s.strip().split(':'); se, ms = re.split('[,.]', r); return int(h)*3600+int(m)*60+int(se)+int(ms.ljust(3,'0')[:3])/1000
raw = open(srt, encoding='utf-8-sig').read().replace('\r\n','\n')
cues = []
for blk in re.split(r'\n\s*\n', raw.strip()):
    L = [l for l in blk.split('\n') if l.strip()]; k = next((i for i,l in enumerate(L) if '-->' in l), None)
    if k is None: continue
    a, b = L[k].split('-->'); body = ' '.join(x.strip() for x in L[k+1:]).strip()
    if body: cues.append((ts(a), ts(b.split()[0]), body))
dur = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',mp3]).decode())
total = round(dur + 1.5, 2)
# captions: reuse wrapping from srt_to_caps
sys.path.insert(0, 'tools'); 
def wrap(text, MAXC=26):
    words = text.split()
    if len(text) <= MAXC: return text
    best, bd = None, 10**9
    for i in range(1, len(words)):
        a, b = ' '.join(words[:i]), ' '.join(words[i:]); d = abs(len(a)-len(b)) + (100 if max(len(a),len(b))>MAXC else 0)
        if d < bd: best, bd = (a, b), d
    return '\n'.join(best) if best else text
spk = {int(k): v for k, v in plan.get('speakers', {}).items()}
caps, speak = [], {}
for i, (s, e, t) in enumerate(cues, 1):
    c = {'s': round(s,2), 'e': round(e,2), 't': wrap(t)}
    if i in spk: c['who'] = spk[i]; speak.setdefault(spk[i], []).append([c['s'], c['e']])
    caps.append(c)
# roles: enforce user rules
roles = plan.get('roles', {})
roles['rahim'] = {'char': 'rahim'}; roles['rahima'] = {'char': 'rahima'}
for k, v in list(roles.items()):
    if k != 'rahima' and v.get('char') in ('rahima', 'woman-saree'): v['char'] = 'girl'
# scenes: map cue ranges to seconds, contiguous
sc = []
for j, s in enumerate(plan['scenes']):
    a, b = s['caps']; a = max(1, a); b = min(len(cues), b)
    s0 = 0.0 if j == 0 else cues[a-1][0] - 0.2
    s1 = total if j == len(plan['scenes'])-1 else cues[b-1][1] + 0.25
    cast = [c for c in s.get('cast', [])]
    for c in cast:
        if c['who'] == 'rahima': c.pop('fly', None); c['fly'] = False
    sc.append({'s': round(s0,2), 'e': round(s1,2), 'place': s.get('place','road'), 'mood': s.get('mood','day'), 'shot': s.get('shot'), 'cast': cast, 'fx': s.get('fx', []), **({'ride': True} if s.get('ride') else {})})
for i in range(1, len(sc)):                      # make contiguous
    sc[i]['s'] = sc[i-1]['e'] = round((sc[i-1]['e'] + sc[i]['s'])/2, 2)
for s in sc:
    if s['shot'] is None: del s['shot']
json.dump({'roles': roles, 'scenes': sc}, open('src/story.json','w'), ensure_ascii=False, indent=1)
open('src/data.ts','w', encoding='utf-8').write(
 "import rms from './rms.json';\nimport vis from './vis.json';\nexport const RMS: number[] = rms as number[];\nexport const VIS: { v: string; o: string } = vis as { v: string; o: string };\n"
 f"export const TOTAL = {total};\n"
 "export type Cap = { s: number; e: number; t: string; who?: string };\n"
 f"export const CAPS: Cap[] = {json.dumps(caps, ensure_ascii=False)};\n"
 f"export const SPEAK: Record<string, [number, number][]> = {json.dumps(speak, ensure_ascii=False)};\n"
 "export const SCENE_TAGS: { s: number; e: number; tag: string }[] = [];\n"
 "export const SFX: [string, number, number][] = [];\n")
print('ok', len(cues), 'cues', len(sc), 'scenes', total, 's')
