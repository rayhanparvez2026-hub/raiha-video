#!/usr/bin/env python3
"""author.py <voice.srt> <voice.mp3>

Raiha AI "pro" mode: an LLM (Gemini, free key) does what Claude does with the skill:
it reads the SRT and writes src/scenes.tsx plus the SPEAK / SCENE_TAGS / SFX parts of src/data.ts,
following skill/SKILL.md and the reference files. The result is type-checked (tsc) and, if it fails,
the errors are sent back to the model to fix (up to 4 rounds).

Env: GEMINI_API_KEY (required), GEMINI_MODELS (optional, comma list; default = auto-discovered from the API, best first)
Exit code 0 = src/scenes.tsx and src/data.ts are ready. Non-zero = caller should fall back to auto scenes.
"""
import json, os, re, subprocess, sys, time, urllib.request, urllib.error
START = time.time()
def note(t):
    try:
        if os.environ.get('JOB'): subprocess.run(['python3', 'tools/progress.py', os.environ['JOB'], 'detail', t], timeout=60)
    except Exception: pass

srt, mp3 = sys.argv[1], sys.argv[2]
INS = open(sys.argv[3], encoding='utf-8').read().strip()[:8000] if len(sys.argv) > 3 and os.path.exists(sys.argv[3]) else ''
_raw = ','.join(os.environ.get(n, '') for n in ('GEMINI_API_KEY', 'GEMINI_API_KEY_2', 'GEMINI_API_KEY_3', 'GEMINI_API_KEYS'))
KEYS = []
for _k in re.split(r'[\s,;]+', _raw):
    if _k and _k not in KEYS: KEYS.append(_k)
KEY = KEYS[0] if KEYS else ''
def discover_models():
    """Ask the API which models this key can use; best first (pro, then flash, then lite)."""
    try:
        url = f'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key={KEY}'
        with urllib.request.urlopen(url, timeout=60) as r:
            items = json.load(r).get('models', [])
    except Exception as e:
        print('model list failed', str(e)[:150], flush=True); items = []
    ranked = []
    for it in items:
        n = it.get('name', '').replace('models/', '')
        if not n.startswith('gemini-') or 'generateContent' not in it.get('supportedGenerationMethods', []): continue
        if re.search(r'image|tts|live|audio|embed|robot|computer|aqa|vision|thinking|learnlm|gemma|exp', n): continue
        v = re.match(r'gemini-(\d+(?:\.\d+)?)', n)
        ver = float(v.group(1)) if v else 0
        tier = 3 if '-pro' in n else (1 if 'lite' in n else 2)
        stable = 0 if 'preview' in n else 1
        ranked.append(((tier, stable, ver), n))
    ranked.sort(reverse=True)
    names = []
    for t, cap in ((3, 3), (2, 4), (1, 2)):  # a few from each tier so a pro quota problem still leaves flash models
        names += [n for (tt, _, _), n in ranked if tt == t][:cap]
    print('models found:', names, flush=True)
    return names

_env = os.environ.get('GEMINI_MODELS', '').strip()
MODELS = [m.strip() for m in _env.split(',') if m.strip()] if _env else (discover_models() or ['gemini-3.8-flash', 'gemini-3.5-flash-lite'])
if not KEY:
    print('no GEMINI_API_KEY'); sys.exit(2)

def sh(cmd):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    return r.returncode, (r.stdout or '') + (r.stderr or '')

def read(p):
    return open(p, encoding='utf-8').read()

def gemini(prompt, model):
    err = None
    for ki, k in enumerate(KEYS):  # backup keys: when one key is out of quota, the next one is used
        try:
            return gemini_one(prompt, model, k)
        except RuntimeError as e:
            err = e
            if '429' not in str(e): raise
            print('key', ki + 1, 'is out of quota for', model, flush=True)
    raise err

def gemini_one(prompt, model, KEY):
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={KEY}'
    parts_in = prompt if isinstance(prompt, list) else [{'text': prompt}]
    body = json.dumps({'contents': [{'role': 'user', 'parts': parts_in}],
                       'generationConfig': {'temperature': 0.6, 'maxOutputTokens': 60000}}).encode()
    last = None
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, data=body, headers={'content-type': 'application/json'})
            with urllib.request.urlopen(req, timeout=600) as r:
                d = json.load(r)
            parts = d['candidates'][0]['content']['parts']
            return ''.join(p.get('text', '') for p in parts)
        except urllib.error.HTTPError as e:
            raw = e.read()
            last = f'{e.code} {raw[:200]!r}'
            if e.code == 429 and b'limit: 0' in raw: raise RuntimeError(last)  # no free quota for this model: try the next one
            if e.code in (429, 500, 503) and attempt < 1: time.sleep(25); continue
            if e.code in (429, 500, 503): raise RuntimeError(last)
            raise RuntimeError(last)
        except Exception as e:  # timeouts etc.
            last = str(e); time.sleep(10)
    raise RuntimeError(last)

def ask(prompt):
    err = None
    for rnd in range(3):  # a per-minute quota clears, so wait and go round the models again
        for m in MODELS:
            try:
                print('model', m, flush=True)
                return gemini(prompt, m)
            except Exception as e:
                err = e; print('model failed', m, str(e)[:200], flush=True)
        if rnd < 2: print('all models busy, waiting 70 s', flush=True); time.sleep(70)
    raise RuntimeError(err)

# ---------- inputs ----------
rc, caps_out = sh(f'python3 tools/srt_to_caps.py {srt} {mp3}')
if rc != 0: print(caps_out); sys.exit(3)
total_m = re.search(r'TOTAL\s*=\s*([\d.]+)', caps_out)
total = total_m.group(1) if total_m else '60'
caps_m = re.search(r'export const CAPS[^\n]*=\s*\[.*?\n\];', caps_out, re.S)
caps_ts = caps_m.group(0) if caps_m else caps_out
rc, speak_out = sh(f'python3 tools/srt_to_speak.py {srt} {mp3}')
srt_text = read(srt)

doc = '\n\n'.join(read(f'skill/{n}') for n in ['SKILL.md', 'template-api.md', 'characters.md', 'scenery-fx.md'])
sample = read('skill/scenes.sample.txt')

RULES = """
HARD RULES (the user's own):
- Rahim is the young husband (char man-kurta). Rahima is ALWAYS Rahim's young wife (char woman-saree): never a mother, never a ghost, never flying, no red on her head.
- Never use woman-saree for any other role. Use girl-purple, buri, etc. for others.
- Never invent narration; the SRT is the only text. Captions are made from the SRT (CAPS below), do not rewrite them.
- Every scene must exist for the whole timeline: scenes are contiguous, the first starts at 0, the last ends at TOTAL.
- Only use components, props and helpers that exist in the API documented below or in the sample file. Do not import anything else.
- Keep the code compact. One scene component per scene is fine; share helpers where it saves lines.
- EVERY scene must show, with characters acting, exactly what its own narration lines say (who does what, where). The picture must match the words: if the line says he took him on a motorcycle, show the motorcycle ride; if it says he looked in the mirror, show the mirror.
- NEVER fill a scene with abstract infographics or generic icons (result card, loudspeaker, number grid, question mark, big symbol) unless the narration literally talks about that object. Use the place, the people and their action instead. Use the SAME character for the same person in every scene.
- Follow EVERYTHING the skill describes (characters, expressions, walking, shots, scenery, fx, fear, mirror, ghosts, vehicles). Use the library first. Whenever the narration shows an object, vehicle, animal or place that the library does not have, DRAW IT YOURSELF as a small React SVG component inside scenes.tsx (flat vector, dark outline like the library, sized to match the characters) and use it in the scene. Never skip it and never replace it with an abstract icon. A motorcycle already exists: P.Motorcycle in props (see template-api.md), with the rider as <Person pose="sit" view="side"> at the same x,y.
- Sound effects only for things the viewer SEES (door, thunder...). No tick, pop, whoosh, hiss. SFX may be an empty list.
"""

FORMAT = f"""
OUTPUT FORMAT (exactly these four blocks, nothing else, no markdown fences):
===SCENES_TSX===
<the complete src/scenes.tsx file. It must export const SCENES = [{{ s, e, C }}, ...]>
===SPEAK_JSON===
<JSON object: role name -> list of [startSecond, endSecond] while that character speaks; use the role names you pass to mouthOpen('name', t). {{}} if nobody speaks on screen>
===TAGS_JSON===
<JSON array of {{"s":number,"e":number,"tag":"short Bangla scene label"}}; may be []>
===SFX_JSON===
<JSON array of ["sfxname", startSecond, volume]; may be []>
"""

def build_prompt(extra=''):
    return f"""You are the video author of Raiha AI. Follow the skill below exactly to build the scenes for a Bangla animated story video from the SRT.

=== SKILL AND REFERENCES ===
{doc}

=== SAMPLE scenes.tsx FROM THE TEMPLATE (shows the API in use) ===
{sample}

{RULES}

PROJECT INSTRUCTIONS FROM THE USER (follow these for this video; they win over the style defaults in the skill, but never break the HARD RULES above):
{INS if INS else '(none)'}

TOTAL (seconds) = {total}

=== STORYBOARD TO FOLLOW (scene order, places, shots, actions; adjust times to the SRT if needed) ===
{BOARD if BOARD else '(none: plan the scenes yourself)'}

=== CAPS (already generated from the SRT, do not change) ===
{caps_ts}

=== DIALOGUE CANDIDATES (from the SRT) ===
{speak_out[:6000]}

=== SRT ===
{srt_text}

{FORMAT}
{extra}"""

def parse(txt):
    def blk(name, nxt):
        m = re.search(r'===' + name + r'===\s*(.*?)\s*(?:===' + nxt + r'===|\Z)', txt, re.S) if nxt else re.search(r'===' + name + r'===\s*(.*)\Z', txt, re.S)
        return m.group(1).strip() if m else ''
    tsx = blk('SCENES_TSX', 'SPEAK_JSON')
    speak = blk('SPEAK_JSON', 'TAGS_JSON'); tags = blk('TAGS_JSON', 'SFX_JSON'); sfx = blk('SFX_JSON', None)
    tsx = re.sub(r'^```[a-z]*\n|\n```$', '', tsx.strip())
    def js(s, default):
        s = re.sub(r'^```[a-z]*\n|\n```$', '', s.strip())
        try: return json.loads(s)
        except Exception: return default
    return tsx, js(speak, {}), js(tags, []), js(sfx, [])

def clean_sfx(sfx):
    """Keep only sound effects whose wav exists in public/sfx (a missing file stops the render)."""
    have = {f[:-4] for f in os.listdir('public/sfx') if f.endswith('.wav')} if os.path.isdir('public/sfx') else set()
    out = []
    for e in (sfx if isinstance(sfx, list) else []):
        try:
            n = str(e[0]).replace('.wav', '').split('/')[-1]
            if n in have: out.append([n, float(e[1]), float(e[2]) if len(e) > 2 else 0.5])
            else: print('dropped unknown sfx', e, flush=True)
        except Exception: pass
    return out

def write_data(speak, tags, sfx):
    sfx = clean_sfx(sfx)
    head = ("import rms from './rms.json';\nimport vis from './vis.json';\n"
            "export const RMS: number[] = rms as number[];\n"
            "export const VIS: { v: string; o: string } = vis as { v: string; o: string };\n"
            f"export const TOTAL = {total};\n"
            "export type Cap = { s: number; e: number; t: string; who?: string };\n")
    caps_clean = caps_ts if 'export const CAPS' in caps_ts else ''
    body = (caps_clean + '\n' +
            f"export const SPEAK: Record<string, [number, number][]> = {json.dumps(speak, ensure_ascii=False)};\n"
            f"export const SCENE_TAGS: {{ s: number; e: number; tag: string }}[] = {json.dumps(tags, ensure_ascii=False)};\n"
            f"export const SFX: [string, number, number][] = {json.dumps(sfx, ensure_ascii=False)};\n")
    open('src/data.ts', 'w', encoding='utf-8').write(head + body)

def missing_assets():
    """Asset files the generated code points at that do not exist (they would stop the render)."""
    miss = []
    for f in ('src/scenes.tsx', 'src/data.ts'):
        if not os.path.exists(f): continue
        t = open(f, encoding='utf-8').read()
        for m in re.finditer(r"""staticFile\(\s*['"`]([^'"`$]+)['"`]|['"`]((?:public/)?sfx/[A-Za-z0-9_.-]+\.wav)['"`]""", t):
            a = (m.group(1) or m.group(2)).replace('public/', '', 1)
            if not os.path.exists('public/' + a): miss.append(a)
    return sorted(set(miss))

def check():
    rc, out = sh('npx tsc --noEmit 2>&1 | head -40')
    ok = 'error TS' not in out
    mi = missing_assets()
    if mi:
        have = sorted(f for f in os.listdir('public/sfx') if f.endswith('.wav')) if os.path.isdir('public/sfx') else []
        out += '\nerror TS0000: missing asset files (render would fail): ' + ', '.join(mi) + '. Only these sound files exist in public/sfx: ' + ', '.join(have) + '. Remove or replace the missing ones.\n'
        ok = False
    return ok, out

# ---------- stage 1: storyboard ----------
def storyboard():
    p = f"""You are the director of a Bangla animated story video. Read the SRT and plan the scenes BEFORE any code is written.

=== WHAT THE VIDEO LIBRARY CAN SHOW (from the skill) ===
{read('skill/scenery-fx.md')}
{read('skill/characters.md')[:9000]}

PROJECT INSTRUCTIONS FROM THE USER (follow them):
{INS if INS else '(none)'}

TOTAL (seconds) = {total}
=== SRT ===
{srt_text}

Plan 8 to 16 scenes that are contiguous from 0 to TOTAL, cut inside the voice pauses. Vary the camera/composition (wide, medium, close; characters facing each other, seen from behind, walking across, etc.) and the place; show what the narration says, not just people standing. Never use abstract infographic scenes (result card, megaphone, number grid, icons) unless the words name that object; always show the people doing what the lines say. Rahim (man-kurta) is the young husband and Rahima (woman-saree) is always his young wife (never a mother, never a ghost).
Answer with ONLY a JSON array, no fences: [{{"s":0,"e":4.2,"place":"...","mood":"day|dusk|night|rain","who":["role names"],"shot":"wide|medium|close","action":"what happens, what the viewer sees","fx":["..."]}}]"""
    try:
        t = ask(p)
        t = re.sub(r'^```[a-z]*\n|\n```$', '', t.strip())
        m = re.search(r'\[.*\]', t, re.S)
        return json.dumps(json.loads(m.group(0)), ensure_ascii=False, indent=1) if m else ''
    except Exception as e:
        print('storyboard skipped', str(e)[:150]); return ''

note('Planning the scenes from your story')
BOARD = storyboard()
print('storyboard', 'ok' if BOARD else 'none', flush=True)

# ---------- loop ----------
note('Writing the scene code')
txt = ask(build_prompt())
tsx, speak, tags, sfx = parse(txt)
ok = False
for rnd in range(5):
    if not tsx or 'export const SCENES' not in tsx:
        txt = ask(build_prompt('\nYour previous answer did not follow the output format or had no `export const SCENES`. Answer again with all four blocks.'))
        tsx, speak, tags, sfx = parse(txt); continue
    open('src/scenes.tsx', 'w', encoding='utf-8').write(tsx + '\n')
    write_data(speak, tags, sfx)
    note('Checking the code (round %d)' % (rnd + 1))
    ok, errs = check()
    print('tsc round', rnd, 'ok' if ok else 'errors', flush=True)
    if ok: break
    fix = (f"\nYour src/scenes.tsx below fails the TypeScript check. Fix ALL errors and answer again with all four blocks (full file).\n"
           f"=== ERRORS ===\n{errs}\n=== YOUR scenes.tsx ===\n{tsx}\n")
    txt = ask(build_prompt(fix))
    tsx, speak, tags, sfx = parse(txt)

if not ok:
    print('author failed'); sys.exit(4)

# ---------- stage 3: look at the result and fix it ----------
import base64, glob
def stills():
    src = read('src/scenes.tsx')
    blk = src[src.rfind('export const SCENES'):]
    times = [(float(a), float(b)) for a, b in re.findall(r'\{\s*s:\s*([\d.]+)\s*,\s*e:\s*([\d.]+)', blk)]
    if not times: return []
    if len(times) > 12:
        step = len(times) / 12.0; times = [times[int(i * step)] for i in range(12)]
    out = []
    for i, (a, b) in enumerate(times):
        f = int(round((a + (b - a) * 0.55) * 30)); path = f'out/rev_{i:02d}.jpg'
        be = f' --browser-executable="{open(".browser-path").read().strip()}"' if os.path.exists('.browser-path') else ''
        rc, o = sh(f'npx remotion still StoryVideo {path} --frame={f} --scale=0.4 --image-format=jpeg --jpeg-quality=70 --timeout=120000{be} 2>&1 | tail -2')
        if os.path.exists(path): out.append((i, a, b, path))
    return out

def review_round(n):
    global tsx, speak, tags, sfx
    if time.time() - START > 2400: print('review skipped: time'); return False
    try:
        note('Looking at the finished pictures (round %d)' % (n + 1))
        shots = stills()
        if len(shots) < 2: print('review: no stills'); return False
        parts = [{'text': 'You are the quality checker of a Bangla animated story video. Below are frames, one per scene, in order. For each, the narration of that moment is in the SRT. Check: (1) the characters shown match the story (Rahim, Rahima...) and nobody is missing or cut off at the edge, (2) characters do not overlap each other or stand on top of the caption box (bottom 25 percent of the frame is for captions), (3) the place matches the story, (4) the frame is not empty or broken, (5) variety between scenes. Be strict but practical. Answer ONLY JSON: {"scenes":[{"i":0,"ok":true,"problem":"","fix":""}]} where i is the frame number below and fix is a concrete change to the scene code.\n\nSRT:\n' + srt_text[:5000]}]
        for (i, a, b, path) in shots:
            parts.append({'text': f'Frame {i} (scene {a:.1f}s to {b:.1f}s):'})
            parts.append({'inlineData': {'mimeType': 'image/jpeg', 'data': base64.b64encode(open(path, 'rb').read()).decode()}})
        t = ask(parts)
        t = re.sub(r'^```[a-z]*\n|\n```$', '', t.strip()); m = re.search(r'\{.*\}', t, re.S)
        bad = [x for x in json.loads(m.group(0)).get('scenes', []) if not x.get('ok', True)]
        print('review round', n, 'problems:', len(bad), flush=True)
        if not bad: return False
        notes = '\n'.join(f"- frame {x.get('i')}: {x.get('problem','')} -> {x.get('fix','')}" for x in bad)
        old = (tsx, speak, tags, sfx)
        fix = (f"\nA reviewer looked at the rendered frames of your scenes and found problems. Fix them in the full file and answer again with all four blocks. Keep what is fine.\n"
               f"=== PROBLEMS ===\n{notes}\n=== YOUR CURRENT scenes.tsx ===\n{tsx}\n")
        txt = ask(build_prompt(fix)); tsx, speak, tags, sfx = parse(txt)
        for k in range(3):
            if 'export const SCENES' not in tsx: break
            open('src/scenes.tsx', 'w', encoding='utf-8').write(tsx + '\n'); write_data(speak, tags, sfx)
            good, errs = check()
            if good: return True
            txt = ask(build_prompt(f"\nYour scenes.tsx fails the TypeScript check. Fix ALL errors, answer with all four blocks.\n=== ERRORS ===\n{errs}\n=== YOUR scenes.tsx ===\n{tsx}\n"))
            tsx, speak, tags, sfx = parse(txt)
        tsx, speak, tags, sfx = old                       # could not fix: keep the version that built
        open('src/scenes.tsx', 'w', encoding='utf-8').write(tsx + '\n'); write_data(speak, tags, sfx)
        return False
    except Exception as e:
        print('review skipped', str(e)[:200]); return False

for n in range(2):
    if not review_round(n): break
print('author ok')
