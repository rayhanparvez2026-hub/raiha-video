#!/usr/bin/env python3
"""author.py <voice.srt> <voice.mp3>

Raiha AI "pro" mode: an LLM (Gemini, free key) does what Claude does with the skill:
it reads the SRT and writes src/scenes.tsx plus the SPEAK / SCENE_TAGS / SFX parts of src/data.ts,
following skill/SKILL.md and the reference files. The result is type-checked (tsc) and, if it fails,
the errors are sent back to the model to fix (up to 4 rounds).

Env: GEMINI_API_KEY (required), GEMINI_MODELS (optional, comma list, default gemini-2.5-pro,gemini-2.5-flash)
Exit code 0 = src/scenes.tsx and src/data.ts are ready. Non-zero = caller should fall back to auto scenes.
"""
import json, os, re, subprocess, sys, time, urllib.request, urllib.error

srt, mp3 = sys.argv[1], sys.argv[2]
INS = open(sys.argv[3], encoding='utf-8').read().strip()[:8000] if len(sys.argv) > 3 and os.path.exists(sys.argv[3]) else ''
KEY = os.environ.get('GEMINI_API_KEY', '')
MODELS = [m.strip() for m in os.environ.get('GEMINI_MODELS', 'gemini-2.5-pro,gemini-2.5-flash').split(',') if m.strip()]
if not KEY:
    print('no GEMINI_API_KEY'); sys.exit(2)

def sh(cmd):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    return r.returncode, (r.stdout or '') + (r.stderr or '')

def read(p):
    return open(p, encoding='utf-8').read()

def gemini(prompt, model):
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={KEY}'
    body = json.dumps({'contents': [{'role': 'user', 'parts': [{'text': prompt}]}],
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
            last = f'{e.code} {e.read()[:200]!r}'
            if e.code in (429, 500, 503): time.sleep(20 * (attempt + 1)); continue
            raise RuntimeError(last)
        except Exception as e:  # timeouts etc.
            last = str(e); time.sleep(10)
    raise RuntimeError(last)

def ask(prompt):
    err = None
    for m in MODELS:
        try:
            print('model', m, flush=True)
            return gemini(prompt, m)
        except Exception as e:
            err = e; print('model failed', m, str(e)[:200], flush=True)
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

def write_data(speak, tags, sfx):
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

def check():
    rc, out = sh('npx tsc --noEmit 2>&1 | head -40')
    return ('error TS' not in out), out

# ---------- loop ----------
txt = ask(build_prompt())
tsx, speak, tags, sfx = parse(txt)
ok = False
for rnd in range(5):
    if not tsx or 'export const SCENES' not in tsx:
        txt = ask(build_prompt('\nYour previous answer did not follow the output format or had no `export const SCENES`. Answer again with all four blocks.'))
        tsx, speak, tags, sfx = parse(txt); continue
    open('src/scenes.tsx', 'w', encoding='utf-8').write(tsx + '\n')
    write_data(speak, tags, sfx)
    ok, errs = check()
    print('tsc round', rnd, 'ok' if ok else 'errors', flush=True)
    if ok: break
    fix = (f"\nYour src/scenes.tsx below fails the TypeScript check. Fix ALL errors and answer again with all four blocks (full file).\n"
           f"=== ERRORS ===\n{errs}\n=== YOUR scenes.tsx ===\n{tsx}\n")
    txt = ask(build_prompt(fix))
    tsx, speak, tags, sfx = parse(txt)

if not ok:
    print('author failed'); sys.exit(4)
print('author ok')
