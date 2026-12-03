# usage: python3 tools/make_rms.py public/voice.mp3 src/rms.json   (needs numpy: pip install numpy --break-system-packages)
#
# Writes TWO files from the narration audio (30 values per second, one per video frame):
#   src/rms.json  loudness per frame, 0..1                      (kept for old projects)
#   src/vis.json  lip-sync track: {"v": "<one letter per frame>", "o": "<one digit 0-9 per frame>"}
#       v: '.' silence / pause   A wide vowel   E spread vowel (e, i)   O rounded vowel (o)   U small round (u, w)
#          M lips pressed (m, b, p closure between sounds)   F teeth-on-lip / hiss (f, s, sh, h)
#       o: mouth opening 0..9 from the loudness of that frame (syllable peaks open wide, troughs half close)
# The vowel type is estimated from the spectrum of the voice (where the energy sits: low = rounded, high = spread),
# so the mouth shows A / E / O / U in the same rhythm as the real syllables instead of a random loop.
import subprocess, sys, json, os, numpy as np

src, out = sys.argv[1], sys.argv[2]
SR, FPS = 16000, 30
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
a = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
hop = SR // FPS                                   # 533 samples = one video frame
n = len(a) // hop

# ---- loudness (kept exactly as before: 30 values per second, 95th percentile = 1.0)
rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2)) for i in range(n)])
p95 = max(np.percentile(rms, 95), 1e-9)           # not the max: one loud word must not make normal speech look silent
r = np.clip(rms / p95, 0, 1)
json.dump([round(float(x), 3) for x in r], open(out, 'w'))
print(n, 'frames written to', out)

# ---- spectral features per frame (64 ms Hann window centred on the frame)
W = 1024
win = np.hanning(W)
freqs = np.fft.rfftfreq(W, 1 / SR)
pad = np.concatenate([np.zeros(W // 2), a, np.zeros(W)])
def band(P, lo, hi): return P[:, (freqs >= lo) & (freqs < hi)].sum(axis=1)
frames = np.stack([pad[i * hop + hop // 2: i * hop + hop // 2 + W] * win for i in range(n)]) if n else np.zeros((0, W))
P = np.abs(np.fft.rfft(frames, axis=1)) ** 2 + 1e-12
tot = band(P, 80, 7800) + 1e-12
low, f1b, mid, high = band(P, 80, 500), band(P, 500, 1000), band(P, 1000, 3000), band(P, 3500, 7800)
fv = (freqs >= 250) & (freqs < 3500)
centroid = (P[:, fv] * freqs[fv]).sum(axis=1) / P[:, fv].sum(axis=1)       # where the voiced energy sits (Hz)
hi_ratio = high / tot
zc = np.array([np.mean(np.abs(np.diff(np.sign(a[i * hop:(i + 1) * hop] + 1e-12)))) / 2 for i in range(n)])

# ---- classify
SIL, SPEECH = 0.07, 0.14
voiced = (r >= SPEECH) & (hi_ratio < 0.40) & (zc < 0.22)
hiss = (r >= SIL) & (hi_ratio >= 0.40)
cv = centroid[voiced] if voiced.any() else np.array([1000.0])
c_lo, c_hi = np.percentile(cv, 35), np.percentile(cv, 68)                  # adapt to this speaker's voice
v = np.array(['.'] * n, dtype='<U1')
for i in range(n):
    if voiced[i]:
        if centroid[i] <= c_lo: v[i] = 'O' if r[i] > 0.35 else 'U'
        elif centroid[i] >= c_hi: v[i] = 'E'
        else: v[i] = 'A'
        if v[i] == 'A' and r[i] < 0.22: v[i] = 'E' if centroid[i] > (c_lo + c_hi) / 2 else 'O'   # quiet = small shapes
    elif hiss[i]:
        v[i] = 'F' if r[i] < 0.5 else 'E'
    elif r[i] >= SIL:
        v[i] = 'U'                                                          # weak voiced murmur

# ---- lips pressed between sounds: a very short drop to silence inside speech (b, p, m, closures)
i = 0
while i < n:
    if v[i] == '.':
        j = i
        while j < n and v[j] == '.': j += 1
        if 0 < i and j < n and (j - i) <= 4: v[i:j] = 'M'                   # 1-4 frames (<=133 ms): a closure, not a pause
        i = j
    else:
        i += 1

# ---- remove flicker: a 1-frame shape is merged into its neighbour (mouths need >= 2 frames to read)
for _ in range(2):
    for i in range(1, n - 1):
        if v[i] != v[i - 1] and v[i] != v[i + 1] and v[i] not in '.M':
            v[i] = v[i - 1] if v[i - 1] == v[i + 1] or r[i - 1] >= r[i + 1] else v[i + 1]

# ---- opening 0..9: smoothed loudness, with a little compression so quiet syllables still move
sm = np.convolve(np.pad(r, 1, mode='edge'), [0.25, 0.5, 0.25], mode='valid')
o = np.clip(np.round(np.sqrt(sm) * 9), 0, 9).astype(int)
o[v == '.'] = 0
o[v == 'M'] = 0

vis = {'v': ''.join(v), 'o': ''.join(str(x) for x in o)}
vp = os.path.join(os.path.dirname(os.path.abspath(out)), 'vis.json')
json.dump(vis, open(vp, 'w'))
from collections import Counter
print(n, 'frames written to', vp, dict(Counter(vis['v'])))
