#!/usr/bin/env python3
"""Convert the user's SRT into the CAPS array for src/data.ts (no hand typing, no typos).

    python3 tools/srt_to_caps.py narration.srt [public/voice.mp3] > out/caps.ts.txt

- Wording is copied from the SRT exactly (only line breaks are added: max 2 lines, ~26 chars each).
- Text already containing {word} or \\n markers keeps them.
- Prints warnings on stderr: >2 lines, overlapping cues, cues after the audio ends.
- With the MP3 it also prints the TOTAL to use (audio duration + 1.5 s).
"""
import json, re, subprocess, sys

MAXC = 26
def ts(s):
    m = re.match(r'(\d+):(\d+):(\d+)[,.](\d+)', s.strip())
    h, mi, se, ms = m.groups()
    return int(h) * 3600 + int(mi) * 60 + int(se) + int(ms.ljust(3, '0')[:3]) / 1000

def wrap(text):
    words = text.split()
    if len(re.sub(r'[{}]', '', text)) <= MAXC: return text
    best, bd = None, 10**9
    for i in range(1, len(words)):
        a, b = ' '.join(words[:i]), ' '.join(words[i:])
        la, lb = len(re.sub(r'[{}]', '', a)), len(re.sub(r'[{}]', '', b))
        d = abs(la - lb) + (100 if max(la, lb) > MAXC else 0)
        if d < bd: best, bd = (a, b), d
    return '\n'.join(best) if best else text

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    raw = open(sys.argv[1], encoding='utf-8-sig').read().replace('\r\n', '\n').replace('\r', '\n')
    cues = []
    for blk in re.split(r'\n\s*\n', raw.strip()):
        lines = [l for l in blk.split('\n') if l.strip()]
        i = next((k for k, l in enumerate(lines) if '-->' in l), None)
        if i is None: continue
        a, b = lines[i].split('-->')
        body = ' '.join(l.strip() for l in lines[i + 1:]).strip()
        if body: cues.append((ts(a), ts(b.split()[0]), body))
    cues.sort()
    dur = None
    if len(sys.argv) > 2:
        try:
            dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', sys.argv[2]], capture_output=True, text=True, check=True).stdout.strip())
        except Exception as e:
            print('WARN cannot read audio duration:', e, file=sys.stderr)
    out = ['export const CAPS: Cap[] = [']
    prev_e = 0
    for n, (s, e, body) in enumerate(cues, 1):
        t = body if '\\n' in body else wrap(body)
        if any(len(re.sub(r'[{}]', '', ln)) > MAXC + 4 for ln in t.replace('\\n', '\n').split('\n')): print(f'WARN cue {n} has a line longer than {MAXC} characters: split it or shorten the SRT', file=sys.stderr)
        if t.count('\n') > 1: print(f'WARN cue {n} needs more than 2 lines: split it or shorten the SRT', file=sys.stderr)
        if s < prev_e - 0.01: print(f'WARN cue {n} overlaps the previous one ({s:.2f} < {prev_e:.2f})', file=sys.stderr)
        if dur and s > dur: print(f'WARN cue {n} starts after the audio ends ({s:.2f} > {dur:.2f})', file=sys.stderr)
        prev_e = e
        out.append('  { s: %.2f, e: %.2f, t: %s },' % (s, e, json.dumps(t.replace('\\n', '\n'), ensure_ascii=False)))
    out.append('];')
    print('\n'.join(out))
    if dur: print(f'\n// TOTAL for src/data.ts:\nexport const TOTAL = {dur + 1.5:.1f};   // voice {dur:.2f} s + 1.5 s')
    print(f'{len(cues)} cues', file=sys.stderr)
main()
