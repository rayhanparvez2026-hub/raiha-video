#!/usr/bin/env python3
"""plan_ai.py <voice.srt> <instructions.txt|-> <plan.json>
Gemini writes ONLY a small JSON storyboard (scene per group of SRT cues: place, mood, shot, cast, expressions, fx).
tools/make_story.py then builds guaranteed-valid scenes from it, so the render cannot break.
Exit 0 = plan.json written. Non-zero = caller falls back to tools/fallback_plan.py."""
import json, os, re, sys, time, urllib.request, urllib.error
srt, insf, out = sys.argv[1], sys.argv[2], sys.argv[3]
_raw = ','.join(os.environ.get(n, '') for n in ('GEMINI_API_KEY', 'GEMINI_API_KEY_2', 'GEMINI_API_KEY_3', 'GEMINI_API_KEYS'))
KEYS = []
for _k in re.split(r'[\s,;]+', _raw):
    if _k and _k not in KEYS: KEYS.append(_k)
KEY = KEYS[0] if KEYS else ''
if not KEY: print('no GEMINI_API_KEY'); sys.exit(2)
INS = open(insf, encoding='utf-8').read().strip() if insf != '-' and os.path.exists(insf) else ''
raw = open(srt, encoding='utf-8-sig').read().replace('\r\n', '\n')
cues = []
for blk in re.split(r'\n\s*\n', raw.strip()):
    L = [l for l in blk.split('\n') if l.strip()]
    k = next((i for i, l in enumerate(L) if '-->' in l), None)
    if k is None: continue
    body = ' '.join(x.strip() for x in L[k + 1:]).strip()
    if body: cues.append(body)
N = len(cues)
if N == 0: sys.exit(3)
PLACES = ['road', 'pond', 'trees', 'canal', 'ruin', 'river', 'village_night', 'graveyard', 'haunted_room', 'jungle']
CHARS = ['rahim', 'rahima', 'boy', 'girl', 'old_man', 'bearded_man', 'buri', 'lomba_dari_buro', 'sele', 'petni', 'bhut', 'brahmadaitya']
EXPRS = ['neutral', 'happy', 'sad', 'angry', 'surprised']
FX = ['fog', 'dark', 'lightning', 'vignette']

def models():
    try:
        with urllib.request.urlopen(f'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key={KEY}', timeout=60) as r:
            items = json.load(r).get('models', [])
    except Exception as e:
        print('model list failed', str(e)[:120], flush=True); items = []
    rk = []
    for it in items:
        n = it.get('name', '').replace('models/', '')
        if not n.startswith('gemini-') or 'generateContent' not in it.get('supportedGenerationMethods', []): continue
        if re.search(r'image|tts|live|audio|embed|robot|computer|aqa|vision|thinking|learnlm|gemma|exp', n): continue
        v = re.match(r'gemini-(\d+(?:\.\d+)?)', n)
        rk.append(((3 if '-pro' in n else (1 if 'lite' in n else 2), 0 if 'preview' in n else 1, float(v.group(1)) if v else 0), n))
    rk.sort(reverse=True)
    names = []
    for t, cap in ((2, 4), (3, 3), (1, 2)):   # flash first: a plan is small, flash is plenty and has free quota
        names += [n for (tt, _, _), n in rk if tt == t][:cap]
    print('models:', names, flush=True)
    return names or ['gemini-3.8-flash', 'gemini-3.5-flash-lite']

def call(prompt, model):
    err = None
    for ki, k in enumerate(KEYS):  # backup keys
        try:
            return call_one(prompt, model, k)
        except RuntimeError as e:
            err = e
            if '429' not in str(e): raise
            print('key', ki + 1, 'is out of quota for', model, flush=True)
    raise err

def call_one(prompt, model, KEY):
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={KEY}'
    body = json.dumps({'contents': [{'role': 'user', 'parts': [{'text': prompt}]}],
                       'generationConfig': {'temperature': 0.5, 'maxOutputTokens': 30000, 'responseMimeType': 'application/json'}}).encode()
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, data=body, headers={'content-type': 'application/json'})
            with urllib.request.urlopen(req, timeout=300) as r:
                d = json.load(r)
            return ''.join(p.get('text', '') for p in d['candidates'][0]['content']['parts'])
        except urllib.error.HTTPError as e:
            msg = e.read()[:160]
            if e.code in (429, 500, 503) and b'limit: 0' not in msg and attempt == 0: time.sleep(25); continue
            raise RuntimeError(f'{e.code} {msg!r}')
        except Exception as e:
            if attempt == 0: time.sleep(5); continue
            raise RuntimeError(str(e))

numbered = '\n'.join(f'{i}. {t}' for i, t in enumerate(cues, 1))
prompt = f"""You are the director of a Bangla animated story video. Below are the numbered narration lines (SRT cues). Plan the scenes.

Return ONLY JSON: {{"scenes":[{{"caps":[firstCueNo,lastCueNo],"place":"...","mood":"day|dusk|rain|night","shot":"wide|medium|close","cast":[{{"who":"...","expr":"...","pos":"left|center|right","move":"none|walk_left|walk_right"}}],"ride":false,"fx":[]}}],"speakers":{{"cueNo":"who"}}}}

RULES
- {N} cues in total. Scenes are in order, contiguous, cover cue 1 to cue {N} exactly, no gaps, no overlap. About {max(4, min(18, N // 3 or 1))} scenes: change the scene when the place, the people, the time or the action changes.
- Every scene must show WHO is in it and WHERE, exactly as its own narration lines say. Read the lines carefully; the picture must match the words (a graveyard scene when the lines are at the graveyard, a road scene when someone walks the road, the haunted room for the scary house...).
- place must be one of: {', '.join(PLACES)}. Pick the closest. (road = village road/day or dusk, pond = pond ghat, trees = bamboo grove, canal = rice field/canal, ruin = old temple, river = river bank, village_night = village homes at night, graveyard, haunted_room = a room with mirror, jungle = forest.)
- who must be one of: {', '.join(CHARS)}. rahim = the young husband (main man). rahima = Rahim's young wife only (never mother, never a ghost). Other people: boy, girl, old_man, bearded_man, buri (old woman), sele (young man), lomba_dari_buro (long beard old man). Ghosts only when the story has a ghost: petni, bhut, brahmadaitya. If the narrator tells it in first person, the narrator is rahim.
- 1 to 3 characters per scene. Use shot close for an emotional moment with one person, wide for walking/place, medium otherwise. Vary shots between neighbouring scenes.
- expr one of: {', '.join(EXPRS)} (scared or shocked = surprised, crying = sad).
- TIME OF DAY: mood must follow the narration. Day, morning, noon, "green village", happy daytime = day. Evening = dusk. Rain = rain. Night, dark, ghosts = night. Do NOT use night for a daytime line. The first scene of a happy village story is normally day.
- ONLY the people and ghosts that the narration itself mentions or clearly implies may appear. Never add a new person (for example an old man) who is not named in those lines. A moral or closing line ("greed ruins people", "he never was greedy again") is spoken by the narrator: show the main character (rahim), and leave it out of speakers.
- A scene that shows someone walking, going out, running home or coming back: shot wide, and give that one character move walk_right or walk_left (the rest none). Otherwise move is none. Not more than half of the scenes should have a walker.
- If the narration says someone RIDES a motorcycle or bike (motorcycle, bike, চালিয়ে), make that scene place road, shot wide, ride true, and put ONLY the rider in cast. ride is false everywhere else.
- speakers: only a cue that is completely inside quotation marks gets a speaker. A narrator line like: he said, "Baba, ... is narrator text: leave it out.
- Use close shots rarely: at most 2 scenes in the whole video.
- Use fx fog only for 1 or 2 really spooky scenes, never in a normal scene. Do not stack fog and dark in every scene.
- fx optional list from: {', '.join(FX)} (fog/dark for scary night, lightning for storm or a shock).
- speakers: for lines that are a character talking (inside quotes), map the cue number to who speaks; leave the narrator's lines out.
{('USER INSTRUCTIONS (follow them): ' + INS) if INS else ''}

NARRATION
{numbered}"""

err, raw_sc, plan = None, None, None
MODELS = models()
for rnd in range(3):
    for m in MODELS:
        try:
            print('model', m, flush=True)
            txt = re.sub(r'^```[a-z]*\n|\n```$', '', call(prompt, m).strip())
            plan = json.loads(txt)
            raw_sc = plan.get('scenes') or []
            if raw_sc: break
            raise RuntimeError('no scenes')
        except Exception as e:
            err = e; raw_sc = None; print('model failed', m, str(e)[:160], flush=True)
    if raw_sc: break
    if rnd < 2: print('all models busy, waiting 70 s', flush=True); time.sleep(70)
if not raw_sc: print('plan failed', err); sys.exit(4)

scenes, nxt = [], 1
for j, s in enumerate(raw_sc):
    try: a, b = int(s['caps'][0]), int(s['caps'][1])
    except Exception: continue
    a = nxt
    b = max(a, min(N, b))
    if j == len(raw_sc) - 1: b = N
    if a > N: break
    cast = []
    for c in (s.get('cast') or [])[:3]:
        w = str(c.get('who', '')).lower().replace('-', '_')
        if w not in CHARS: continue
        x = {'who': w, 'expr': c.get('expr') if c.get('expr') in EXPRS else 'neutral'}
        if c.get('pos') in ('left', 'center', 'right'): x['pos'] = c['pos']
        if c.get('move') == 'walk_right': x['walk'] = [90, 440]
        elif c.get('move') == 'walk_left': x['walk'] = [440, 90]
        cast.append(x)
    if not cast: cast = [{'who': 'rahim', 'expr': 'neutral'}]
    ws = [c for c in cast if 'walk' in c]
    for c in ws[1:]: c.pop('walk')
    scenes.append({'caps': [a, b], 'place': s.get('place') if s.get('place') in PLACES else 'road',
                   'mood': s.get('mood') if s.get('mood') in ('day', 'dusk', 'rain', 'night') else 'night',
                   'shot': s.get('shot') if s.get('shot') in ('wide', 'medium', 'close') else None,
                   'cast': cast, 'fx': [f for f in (s.get('fx') or []) if f in FX], 'ride': bool(s.get('ride'))})
    nxt = b + 1
if nxt <= N and scenes: scenes[-1]['caps'][1] = N
if not scenes: print('empty plan'); sys.exit(5)
sp = {str(k): str(v).lower() for k, v in (plan.get('speakers') or {}).items() if str(v).lower() in CHARS and str(k).isdigit() and 1 <= int(k) <= N}
roles = {w: {'char': w} for w in {c['who'] for s in scenes for c in s['cast']}}
json.dump({'roles': roles, 'scenes': scenes, 'speakers': sp}, open(out, 'w'), ensure_ascii=False)
print(f'plan ok: {len(scenes)} scenes', flush=True)
