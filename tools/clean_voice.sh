#!/usr/bin/env bash
# Removes a constant hiss / hum from the narration (only when `python3 tools/check_audio.py --voice` says FAIL).
# Keeps the original as public/voice.original.mp3, writes the cleaned file to public/voice.mp3.
# Timing is unchanged (same length), so captions and SPEAK stay valid; re-run make_rms.py afterwards.
cd "$(dirname "$0")/.." || exit 1
[ -f public/voice.mp3 ] || { echo "no public/voice.mp3"; exit 1; }
[ -f public/voice.original.mp3 ] || cp public/voice.mp3 public/voice.original.mp3
ffmpeg -y -loglevel error -i public/voice.original.mp3 \
  -af "highpass=f=70,afftdn=nr=14:nf=-50:tn=1,deesser=i=0.35:m=0.5:f=0.5,lowpass=f=11000" \
  -c:a libmp3lame -b:a 192k public/voice.mp3 || exit 1
python3 tools/make_rms.py public/voice.mp3 src/rms.json
python3 tools/check_audio.py --voice
