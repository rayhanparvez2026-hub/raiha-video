#!/usr/bin/env python3
"""Draft the SPEAK table (who speaks when) from the SRT + the narration MP3.

    python3 tools/srt_to_speak.py narration.srt public/voice.mp3 [--first-person-story] [--offset S] > out/speak.txt

What it does
  1. Splits every SRT cue into sentence pieces and marks the ones that look like a character's own words:
       QUOTE   inside quotation marks            (high confidence)
       DASH    a line starting with "-" (speaker change; may also be narration)   (check)
       LIKELY  first/second-person speech (আমি, আমার, তুমি, তোমার, তুই ...) or a question mark   (check)
  2. Estimates each piece's time inside its cue by character share, then SNAPS the start and end to the real
     speech edges found in the MP3 (FFmpeg silence detection), so narration that shares a cue is excluded.
  3. Prints the cue table and a SPEAK draft with placeholder names (WHO1, WHO2 ...). Replace WHO1 etc. with the
     role names used in mouthOpen('name', t). Nothing is guessed about WHO speaks: that stays a human decision.

--first-person-story : the narrator says "আমি/আমার" himself, so the pronoun rule is switched off (only QUOTE/DASH remain).
--offset S           : subtract S seconds from every time (use when the MP3/SRT were cut from a longer file).
Always read the table: a piece marked LIKELY or DASH may be narration. Delete or fix wrong rows before pasting into data.ts.
"""
import re, subprocess, sys

PRON = re.compile(r'(?<![\u0980-\u09FF])(আমি|আমার|আমাকে|আমরা|আমাদের|তুমি|তোমার|তোমাকে|তোমরা|তুই|তোর|তোকে|আপনি|আপনার|আপনাকে)(?![\u0980-\u09FF])')
QUOTES = '“”"'

def ts(s):
    m = re.match(r'(\d+):(\d+):(\d+)[,.](\d+)', s.strip()); h, mi, se, ms = m.groups()
    return int(h) * 3600 + int(mi) * 60 + int(se) + int(ms.ljust(3, '0')[:3]) / 1000

def read_srt(path):
    cues = []
    raw = open(path, encoding='utf-8-sig').read().replace('\r\n', '\n').replace('\r', '\n')
    for b in re.split(r'\n\s*\n', raw.strip()):
        l = [x for x in b.split('\n') if x.strip()]
        i = next((k for k, x in enumerate(l) if '-->' in x), None)      # cue number line is optional
        if i is None or len(l) <= i + 1: continue
        a, e = l[i].split('-->'); cues.append((ts(a), ts(e.split()[0]), l[i + 1:]))
    return cues

def speech_edges(mp3):
    """speech intervals = the gaps between silences (>=0.15 s below -30 dB)"""
    out = subprocess.run(['ffmpeg', '-hide_banner', '-i', mp3, '-af', 'silencedetect=n=-30dB:d=0.15', '-f', 'null', '-'], capture_output=True, text=True).stderr
    d = re.search(r'Duration: (\d+):(\d+):([\d.]+)', out)
    dur = int(d.group(1)) * 3600 + int(d.group(2)) * 60 + float(d.group(3))
    sil = []; st = None
    for m in re.finditer(r'silence_(start|end): ([\d.]+)', out):
        if m.group(1) == 'start': st = float(m.group(2))
        elif st is not None: sil.append((st, float(m.group(2)))); st = None
    if st is not None: sil.append((st, dur))
    sp = []; t = 0.0
    for a, b in sil:
        if a - t > 0.05: sp.append((t, a))
        t = b
    if dur - t > 0.05: sp.append((t, dur))
    return sp, dur

def pieces(cues):
    """-> list of (cue_no, text, kind|None, est_start, est_end, is_continuation)"""
    inq = False; carry = None; res = []        # carry = kind of an unfinished sentence (no . ? ! yet)
    for ci, (cs, ce, lines) in enumerate(cues):
        total = sum(len(x) for x in lines) or 1; pos = 0
        for line in lines:
            dash = line.startswith('-'); text = re.sub(r'\[[^\]]*\]', ' ', line.lstrip('-')).strip()   # [হাসির শব্দ] = sound note, not speech
            parts = re.findall(r'[^।?!“”"]+[।?!]?|[“”"]', text); first = True
            for p in parts:
                if p in QUOTES:
                    inq = (not inq) if p != '”' else False; continue
                t = p.strip()
                if not t: pos += len(p); continue
                s = cs + (ce - cs) * pos / total; pos += len(p); e = cs + (ce - cs) * pos / total
                kind = 'QUOTE' if inq else None; cont = False
                if kind is None and carry and first:
                    kind, cont = carry + '(cont)', True               # second half of a sentence that started in the line/cue before
                elif kind is None and dash and first: kind = 'DASH'
                if kind in (None, 'DASH') and (('?' in t) or (PRON_ON and PRON.search(t))): kind = 'LIKELY' if kind is None else 'DASH+LIKELY'
                res.append((ci + 1, t, kind, s, e, cont)); first = False
                carry = (kind.split('(')[0] if kind else None) if not re.search(r'[।?!]$', t) and kind and kind != 'DASH' else None
    return res

def snap(s, e, sp):
    """move the estimate onto real speech edges (within 0.6 s)"""
    ns = min(((abs(a - s), a) for a, _ in sp), default=(9, s)); ne = min(((abs(b - e), b) for _, b in sp), default=(9, e))
    return (ns[1] if ns[0] <= 0.6 else s), (ne[1] if ne[0] <= 0.6 else e)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    PRON_ON = '--first-person-story' not in sys.argv
    off = 0.0
    if '--offset' in sys.argv: off = float(sys.argv[sys.argv.index('--offset') + 1]); args = [a for a in args if a != str(off) and a != sys.argv[sys.argv.index('--offset') + 1]]
    if len(args) < 2: sys.exit(__doc__)
    cues = read_srt(args[0]); sp, dur = speech_edges(args[1]); ps = pieces(cues)
    rows = [(c, t, k, *snap(s, e, sp), cont) for c, t, k, s, e, cont in ps if k]
    # join a piece onto the one before it only when it is the continuation of that same sentence (or both are strong evidence)
    strong = lambda k: k.split('(')[0] in ('QUOTE', 'LIKELY', 'DASH+LIKELY')
    merged = []
    for c, t, k, s, e, cont in rows:
        if merged and (cont or (strong(k) and strong(merged[-1][2]) and merged[-1][0] == c)) and s - merged[-1][4] < 0.8:
            m = merged[-1]; merged[-1] = (m[0], m[1] + ' ' + t, m[2], m[3], max(m[4], e))
        else: merged.append((c, t, k, s, e))
    print('# dialogue candidates (cue, kind, start-end, text). CHECK each: DASH / LIKELY may be narration.', file=sys.stderr)
    for i, (c, t, k, s, e) in enumerate(merged, 1):
        print(f'WHO{i}  cue {c:>3}  {k:<14} {s - off:7.2f} - {e - off:7.2f}   {t}', file=sys.stderr)
    print('export const SPEAK: Record<string, [number, number][]> = {')
    for i, (c, t, k, s, e) in enumerate(merged, 1):
        print(f"  WHO{i}: [[{max(0, s - off):.2f}, {max(0, e - off):.2f}]],   // cue {c} {k}: {t[:40]}")
    print('};  // rename WHOn to the role names, merge lines of the same speaker into one array, delete narration rows')
