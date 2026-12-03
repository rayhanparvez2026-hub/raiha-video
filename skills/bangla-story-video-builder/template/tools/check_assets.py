#!/usr/bin/env python3
"""Find everything the story files use that does not exist yet, and say how to create it.

    python3 tools/check_assets.py            # run from the project root, after editing src/data.ts + src/scenes.tsx

Checks:
  characters  CAST['name'], char: 'name', char="name"  -> public/characters/<name>.svg
  props/fx    P.Name / X.Name (import * as ... from './props' or './fx'), or named imports -> exported in src/props.tsx / src/fx.tsx
  sounds      SFX entries ['name', sec, vol] in data.ts, Audio sfx/<name>.wav in Video.tsx -> public/sfx/<name>.wav
Exit code 1 when something is missing, so it can gate the render step. For each gap it prints the command that creates it.
"""
import glob, hashlib, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read() if os.path.exists(os.path.join(ROOT, p)) else ''

story_files = {p: rd(p) for p in ['src/scenes.tsx', 'src/kit.tsx', 'src/data.ts', 'src/Video.tsx']}
all_src = '\n'.join(story_files.values())
missing = 0

# ---- characters
have_chars = {os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(ROOT, 'public/characters/*.svg'))}
used_chars = set(re.findall(r"CAST\[\s*['\"]([\w-]+)['\"]\s*\]", all_src)) | set(re.findall(r"\bchar\s*[:=]\s*[{]?\s*['\"]([\w-]+)['\"]", all_src))
for c in sorted(used_chars - have_chars):
    missing += 1
    print(f"MISSING character '{c}'\n  -> python3 tools/new_char.py {c} --from <closest> --skin #... --shirt #...   (python3 tools/new_char.py --list)")

# ---- rule: main characters never lose their head
# Main-character presets are found from the code itself (any `NAME = { char: 'man-kurta' ...}` in kit.tsx / scenes.tsx),
# so no story-specific names are hard-coded here.
MAIN = {'man-kurta', 'woman-saree'}
main_names = set(re.findall(r"export const (\w+)\s*:[^=\n]*=\s*\{\s*char\s*:\s*['\"](?:man-kurta|woman-saree)['\"]", all_src))
main_re = re.compile(r"man-kurta|woman-saree" + ''.join('|\\b%s\\b' % n for n in sorted(main_names)))
for path, text in story_files.items():
    for i, line in enumerate(text.splitlines(), 1):
        if 'headless' in line and main_re.search(line):
            missing += 1
            print(f"RULE BROKEN {path}:{i}: 'headless' on a main character (man-kurta / woman-saree). Use a supporting character (bearded-man, old-man ...) for headless roles.")

# ---- props / effects
exports = {}
for mod in ('props', 'fx'):
    exports[mod] = set(re.findall(r'^export const (\w+)\b', rd(f'src/{mod}.tsx'), flags=re.M))
for path, text in story_files.items():
    for alias, mod in re.findall(r"import \* as (\w+) from '\./(props|fx)'", text):
        for name in sorted(set(re.findall(r'\b%s\.(\w+)' % alias, text))):
            if name not in exports[mod]:
                missing += 1
                kind = 'effect' if mod == 'fx' else 'prop|background'
                print(f"MISSING {mod}.{name} (used in {path})\n  -> python3 tools/new_prop.py {name} --kind {kind} --desc \"...\"")
    for names, mod in re.findall(r"import \{([^}]*)\} from '\./(props|fx)'", text):
        for name in [n.strip().split(' as ')[0] for n in names.split(',') if n.strip()]:
            if name not in exports[mod]:
                missing += 1
                print(f"MISSING {mod}.{name} (imported in {path})\n  -> python3 tools/new_prop.py {name} --kind {'effect' if mod == 'fx' else 'prop|background'} --desc \"...\"")

# ---- mouths: every speaker needs a SPEAK window, and rms.json must hold the voice levels
data = story_files['src/data.ts']
m = re.search(r"export const SPEAK[^=]*=\s*\{(.*?)\n\};", data, flags=re.S)
speak = {}
if m:
    block = re.sub(r'//[^\n]*', '', m.group(1))   # srt_to_speak.py drafts carry '// cue ...' comments
    for name, body in re.findall(r"['\"]?([\w-]+)['\"]?\s*:\s*\[(.*?)\]\s*,?\s*(?:\n|$)", block, flags=re.S):
        speak[name] = [(float(a), float(b)) for a, b in re.findall(r"\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]", body)]
used_speakers = set(re.findall(r"mouthOpen\(\s*['\"]([\w-]+)['\"]", story_files['src/scenes.tsx']))
for n in sorted(used_speakers - set(speak)):
    missing += 1
    print(f"MISSING SPEAK entry for '{n}' (mouthOpen('{n}', t) in scenes.tsx): its mouth would never move\n  -> add  {n}: [[start_sec, end_sec]],  to SPEAK in src/data.ts (times from the SRT)")
for n, wins in sorted(speak.items()):
    if n in used_speakers and not wins:
        missing += 1
        print(f"EMPTY SPEAK window for '{n}': add [start_sec, end_sec] pairs from the SRT")
tm = re.search(r"TOTAL\s*=\s*([\d.]+)", data)
total = float(tm.group(1)) if tm else None
for n, wins in speak.items():
    for a, b in wins:
        if b <= a or (total and b > total + 0.5):
            missing += 1
            print(f"BAD SPEAK window {n}: [{a}, {b}] (end must be after start and inside TOTAL={total})")
try:
    import json
    rms = json.load(open(os.path.join(ROOT, 'src/rms.json')))
except Exception:
    rms = []
if used_speakers and not rms:
    print("WARN  src/rms.json is empty: mouths follow the SPEAK windows only (no silence detection).\n  -> python3 tools/make_rms.py public/voice.mp3 src/rms.json")
elif used_speakers and rms:
    try:
        vis = json.load(open(os.path.join(ROOT, 'src/vis.json')))
    except Exception:
        vis = {}
    if not vis.get('v'):
        print("WARN  src/vis.json is empty: mouths would only follow the loudness (less human). Run again:\n  -> python3 tools/make_rms.py public/voice.mp3 src/rms.json   (it writes src/vis.json too)")
if rms and total and abs(len(rms) / 30 - total) > 3:
    print(f"WARN  rms.json covers {len(rms)/30:.1f}s but TOTAL is {total}s: regenerate it from the final voice.mp3 (python3 tools/make_rms.py public/voice.mp3 src/rms.json)")

# ---- ghost scenes: fear tremble only while the characters are frightened
_sc = story_files.get('src/scenes.tsx', '')
if re.search(r"char=['\"](petni|brahmadaitya|bhoyonkor-bhut|bhoyonkor-chele-bhut)['\"]", _sc) and 'fear=' not in _sc and 'shake=' not in _sc:
    print("WARN  a ghost appears but no frightened character trembles: use <Person fear={scared(t, a, b)}> only for the seconds the character is scared (SKILL.md 5c)")
for _m in re.finditer(r"shake=\{\[\s*(?:T\()?([\d.]+)\)?\s*,\s*(?:T\()?([\d.]+)\)?", _sc):
    _a, _b = float(_m.group(1)), float(_m.group(2))
    if 'T(' in _m.group(0): _b *= 30; _a *= 30
    if _b - _a > 90:
        print(f"WARN  a <Stage shake> lasts {(_b-_a)/30:.1f}s: keep it to 1-2 s at the moment of fright, never the whole scene")

# ---- sounds
presets = set(re.findall(r"^\s{2}(\w+): \(", rd('tools/new_sfx.mjs'), flags=re.M))
base = {'tick', 'pop', 'stamp', 'printer', 'whoosh', 'pad', 'drone'}  # made by gen-sfx.mjs
have_sfx = {os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(ROOT, 'public/sfx/*.wav'))}
used_sfx = set(re.findall(r"\[\s*['\"]([\w-]+)['\"]\s*,\s*[\d.]+\s*,\s*[\d.]+\s*\]", story_files['src/data.ts'])) | set(re.findall(r"sfx/([\w-]+)\.wav", story_files['src/Video.tsx']))
for n in sorted(used_sfx - have_sfx):
    missing += 1
    if n in base:
        print(f"MISSING sound '{n}'\n  -> node gen-sfx.mjs")
    elif n in presets:
        print(f"MISSING sound '{n}' (preset exists)\n  -> node tools/new_sfx.mjs {n}")
    else:
        print(f"MISSING sound '{n}' (no preset)\n  -> node tools/new_sfx.mjs custom {n} --freq 220 --dur 1 --decay 4 --noise 0.2   (or add a preset)")

# ---- sound quality: no hiss ("sha sha") in any sound the video uses, and every cue sits inside the video
_ca = subprocess.run([sys.executable, os.path.join(ROOT, 'tools/check_audio.py')], capture_output=True, text=True)
for _l in _ca.stdout.splitlines():
    if _l.startswith(('FAIL', 'WARN', '  ->')):
        print(_l)
if _ca.returncode != 0:
    missing += 1
_tot = re.search(r"export const TOTAL\s*=\s*([\d.]+)", story_files['src/data.ts'])
for _n, _t, _v in re.findall(r"\[\s*['\"]([\w-]+)['\"]\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\]", story_files['src/data.ts']):
    if _tot and float(_t) > float(_tot.group(1)):
        print(f"WARN sound cue '{_n}' at {_t}s is after the end of the video")
    if float(_v) > 0.9:
        print(f"WARN sound cue '{_n}' volume {_v} is very loud: effects sit under the voice (0.2 - 0.6)")

# ---- story inputs: voice, lip-sync data, leftover sample story, TOTAL
data = story_files['src/data.ts']
vp = os.path.join(ROOT, 'public/voice.mp3')
if not os.path.exists(vp):
    missing += 1
    print("MISSING public/voice.mp3\n  -> copy the narration MP3 to public/voice.mp3")
else:
    rp = os.path.join(ROOT, 'src/rms.json')
    if not os.path.exists(rp) or len(rd('src/rms.json').strip()) < 10:
        missing += 1
        print("MISSING lip-sync data (src/rms.json is empty: mouths would not move)\n  -> python3 tools/make_rms.py public/voice.mp3 src/rms.json")
    try:
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vp], capture_output=True, text=True).stdout.strip())
        m = re.search(r'TOTAL\s*=\s*([\d.]+)', data)
        lo = dur - 0.3 if 'CLIP-EXACT' in data else dur + 0.5  # a clip cut from a longer narration may end right after the voice
        if m and not (lo <= float(m.group(1)) <= dur + 3.5):
            missing += 1
            print(f"WRONG TOTAL in data.ts: {m.group(1)} but the voice is {dur:.1f} s\n  -> set TOTAL = {dur + 1.5:.1f}")
    except Exception:
        pass
# Sample leftovers: the header marker, or 3+ captions identical to the bundled sample (compared by hash, so no
# sample text is stored in this file).
SAMPLE_HASHES = set(["0c8af58a8a15", "139bfa16b8a4", "242b96a8c069", "35334d7f282c", "431c407aa784", "55b04c0c0c15", "56210fe55770", "5d12d9a86084", "7d355546d81b", "7d5e03551e5a", "7f9c422e4840", "9ba4bb27e46b", "a121d93424f3", "a6353ebc966f", "b054133d41e1", "b09707952f62", "b1e1c0e0fd5d", "b25cc2f2e0d0", "c5d7b676b3f0", "d284f8216b15", "d787c16f471f", "da49c590fe11", "e40ec02664fd"])
norm = lambda s: re.sub(r'[{}\s]', '', s.replace('\\n', ''))
cap_texts = re.findall(r"t:\s*'((?:[^'\\]|\\.)*)'", data) + re.findall(r't:\s*"((?:[^"\\]|\\.)*)"', data)
same = sum(1 for c in cap_texts if hashlib.sha1(norm(c).encode()).hexdigest()[:12] in SAMPLE_HASHES)
if 'SAMPLE STORY' in data or same >= 3:
    missing += 1
    print("SAMPLE STORY still in src/data.ts\n  -> replace CAPS (python3 tools/srt_to_caps.py file.srt public/voice.mp3), SPEAK, SCENE_TAGS, SFX, TOTAL and delete the sample header comment")
if 'SAMPLE SCENES' in rd('src/scenes.tsx'):
    print("WARN src/scenes.tsx still has the sample-scenes header: delete the sample scenes this story does not use, then delete the header comment")

# ---- rule: the character walks in the direction of the road
#   road ahead (<Path />, VillagePath, <Road dir="ahead">)  -> walkRoad() / walkOn('ahead', ...), never walkTo() / walkAcross()
#   road across (<RoadAcross />, VillageRoad, <Road dir="across">) -> walkAcross() / walkOn('across', ...), never walkRoad()
sc = rd('src/scenes.tsx')
for chunk in re.split(r'\n(?=export const )', sc):
    nm = re.match(r'export const (\w+)', chunk)
    name = nm.group(1) if nm else '?'
    ahead = re.search(r'<Path\b|VillagePath|<Road\b(?![^>]*across)[^>]*>', chunk) and not re.search(r'<Road\b[^>]*across', chunk)
    across = re.search(r'RoadAcross|VillageRoad|<Road\b[^>]*across', chunk)
    if ahead and re.search(r'walkTo\(|walkAcross\(|walkOn\([^)]*across', chunk):
        print(f"WARN scene {name}: the road runs towards the viewer but the character walks sideways. Use walkOn(t, 'ahead', 640, 760, start, end) (see references/template-api.md)")
    if across and re.search(r'walkRoad\(|walkOn\([^)]*ahead', chunk):
        print(f"WARN scene {name}: the road runs left <-> right but the character walks towards / away from the viewer. Use walkOn(t, 'across', 60, 480, start, end)")

# fear-beat rule: a separate <EyesGlow> cannot follow a character's head (it once landed on the legs)
if '<EyesGlow' in rd('src/scenes.tsx'):
    print("WARN scenes.tsx uses <EyesGlow>: for a ghost CHARACTER do not use it, the red eyes are drawn on the character's own eyes by <Person redEyes> (automatic for petni / brahmadaitya). Keep <EyesGlow> only for eyes with no character (a dark doorway or bush).")

print('\nOK: every character, prop, effect and sound used by the story exists.' if not missing else f'\n{missing} missing item(s): create them with the commands above, then run this check again.')
sys.exit(1 if missing else 0)
