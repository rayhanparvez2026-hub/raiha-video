#!/usr/bin/env python3
"""Hiss / "sha sha" guard for every sound the video uses.  Run from the project root:

    python3 tools/check_audio.py                 # check public/sfx/*.wav that the story uses (+ the background music)
    python3 tools/check_audio.py --all           # check every wav in public/sfx
    python3 tools/check_audio.py --voice         # also check public/voice.mp3 for a hiss floor
    python3 tools/check_audio.py out/final.mp4   # timeline of broadband hiss bursts in a finished video (diagnosis)

Why: white noise in a sound effect (whisper, wind, whoosh, printer, chain ...) is heard on a phone as a harsh "sha sha"
under the narration. A sound passes when it is a tone, or noise that is low-passed (no hissy energy above ~2.5 kHz).
FAIL = a sound with much energy above 2.5 kHz that is also spectrally flat (noise-like). Exit code 1 on FAIL.
A pure high tone (cricket 4-5 kHz) is fine: it is not flat.
"""
import glob, os, re, subprocess, sys, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read() if os.path.exists(os.path.join(ROOT, p)) else ''


def load_wav(path):
    w = wave.open(path)
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
    if w.getnchannels() > 1:
        x = x.reshape(-1, w.getnchannels()).mean(axis=1)
    return x, w.getframerate()


def load_any(path, sr=44100):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vn', '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'],
                         capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(float) / 32768, sr


def metrics(x, sr):
    n = 2048
    if len(x) < n:
        x = np.pad(x, (0, n - len(x)))
    hop = n // 2
    P = np.mean([np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n))) ** 2 for i in range(0, len(x) - n + 1, hop)], axis=0)
    f = np.fft.rfftfreq(n, 1 / sr)
    tot = P.sum() + 1e-20
    hf = P[f > 2500].sum() / tot
    band = P[(f > 1500) & (f < 16000)] + 1e-20
    flat = float(np.exp(np.mean(np.log(band))) / np.mean(band))
    peak = float(np.abs(x).max())
    return hf, flat, peak


def sfx_check(all_files):
    sfx_dir = os.path.join(ROOT, 'public/sfx')
    files = sorted(glob.glob(os.path.join(sfx_dir, '*.wav')))
    if not all_files:
        used = set(re.findall(r"\[\s*['\"]([\w-]+)['\"]\s*,\s*[\d.]+\s*,\s*[\d.]+\s*\]", rd('src/data.ts')))
        used |= set(re.findall(r"sfx/([\w-]+)\.wav", rd('src/Video.tsx'))) | set(re.findall(r"sfx/\$\{[^}]*\}", ''))
        music = re.search(r"MUSIC[^=]*=\s*'(\w+)'", rd('src/brand.ts'))
        if music and music.group(1) != 'none':
            used.add(music.group(1))
        if re.search(r"SCENE_TICK\s*[:=][^;\n]*true", rd('src/brand.ts')):
            used.add('tick')
        files = [p for p in files if os.path.splitext(os.path.basename(p))[0] in used]
    bad = 0
    for p in files:
        x, sr = load_wav(p)
        hf, flat, peak = metrics(x, sr)
        name = os.path.basename(p)
        if hf > 0.15 and flat > 0.3:
            bad += 1
            print(f"FAIL {name}: hissy (noise-like, {hf*100:.0f}% of its energy above 2.5 kHz, flatness {flat:.2f})\n"
                  f"  -> do not use it. Replace it with a tone / low-passed version (node tools/new_sfx.mjs {os.path.splitext(name)[0]}) or remove the cue.")
        elif peak >= 0.99:
            print(f"WARN {name}: clips (peak {peak:.2f}) - crackle on phones; lower it or regenerate")
        elif peak < 0.05:
            print(f"WARN {name}: almost silent (peak {peak:.3f})")
        else:
            print(f"ok   {name}: hf {hf*100:4.1f}%  flat {flat:.2f}  peak {peak:.2f}")
    return bad


def voice_check():
    p = os.path.join(ROOT, 'public/voice.mp3')
    if not os.path.exists(p):
        print('WARN no public/voice.mp3'); return 0
    x, sr = load_any(p)
    n = int(sr * 0.05)
    fr = np.fft.rfftfreq(n, 1 / sr)
    rows = []
    for i in range(0, len(x) - n, n):
        s = x[i:i + n]
        F = np.abs(np.fft.rfft(s * np.hanning(n))) ** 2
        rows.append((10 * np.log10((s ** 2).mean() + 1e-12), 10 * np.log10(F[fr > 5000].sum() + 1e-12)))
    a = np.array(rows)
    quiet = a[a[:, 0] <= np.percentile(a[:, 0], 15)]      # the quietest 15%: pauses between words
    floor = quiet[:, 1].mean() - 58.4      # calibrated: approx level of a white-noise hiss in the pauses, dBFS
    print(f"voice.mp3: hiss level in the pauses between words is about {floor:.0f} dBFS (clean: below -65)")
    if floor > -62:
        print("FAIL voice.mp3 has a constant hiss under the speech\n  -> bash tools/clean_voice.sh   (then it re-runs make_rms.py)")
        return 1
    print("ok   voice.mp3 has a clean pause floor")
    return 0


def video_timeline(path):
    x, sr = load_any(path)
    n = int(sr * 0.05)
    fr = np.fft.rfftfreq(n, 1 / sr)
    hits = []
    for i in range(0, len(x) - n, n):
        s = x[i:i + n]
        F = np.abs(np.fft.rfft(s * np.hanning(n))) ** 2
        if F[fr > 6000].sum() / (F.sum() + 1e-20) > 0.06 and (s ** 2).mean() > 1e-7:
            hits.append(i / sr)
    print(f"{path}: broadband (hiss-like) bursts, energy above 6 kHz")
    groups = []
    for h in hits:
        if groups and h - groups[-1][1] <= 0.6:
            groups[-1][1] = h; groups[-1][2] += 1
        else:
            groups.append([h, h, 1])
    shown = [g for g in groups if g[2] >= 3]
    for g in shown:
        print(f"  {g[0]:6.1f}s - {g[1] + 0.05:6.1f}s  ({g[2]} bursts)")
    if not shown:
        print("  none")
    print("  Narrator's own s / sh sounds give short single bursts; a long run of regular bursts is a sound effect.\n  Compare these times with the SFX list in src/data.ts, remove or replace that cue.")


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if args:
        video_timeline(args[0]); sys.exit(0)
    bad = sfx_check('--all' in sys.argv)
    if '--voice' in sys.argv:
        bad += voice_check()
    print('OK' if not bad else f'{bad} problem(s)')
    sys.exit(1 if bad else 0)
