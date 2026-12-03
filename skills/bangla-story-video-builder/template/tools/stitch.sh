#!/usr/bin/env bash
# Joins out/part-*.mp4 into out/final.mp4.
# Picture: stream copy (no quality loss). Audio: every part is decoded to PCM, joined sample-exact,
# cleaned (rumble below 60 Hz and hiss above 10.5 kHz cut), loudness-normalised and encoded ONCE, so there are no clicks or gaps at the 20 s joins.
cd "$(dirname "$0")/.." || exit 1
ls out/part-*.done >/dev/null 2>&1 || { echo "no finished parts"; exit 1; }
tot=$(cat out/parts.total 2>/dev/null); n=$(ls out/part-*.done | wc -l)
[ -n "$tot" ] && [ "$n" -lt "$tot" ] && { echo "only $n of $tot parts are finished - wait for the rest"; exit 1; }
rm -rf out/stitch && mkdir -p out/stitch
: > out/stitch/v.txt; : > out/stitch/a.txt
for d in $(ls out/part-*.done | sort); do
  p="${d%.done}"; b=$(basename "$p")
  echo "file '$PWD/$p.mp4'" >> out/stitch/v.txt
  ffmpeg -y -loglevel error -i "$p.mp4" -vn -ac 2 -ar 44100 -c:a pcm_s16le "out/stitch/$b.wav" || exit 1
  echo "file '$PWD/out/stitch/$b.wav'" >> out/stitch/a.txt
done
ffmpeg -y -loglevel error -f concat -safe 0 -i out/stitch/v.txt -an -c:v copy out/stitch/video.mp4 || exit 1
ffmpeg -y -loglevel error -f concat -safe 0 -i out/stitch/a.txt -c:a pcm_s16le out/stitch/audio.wav || exit 1
ffmpeg -y -loglevel error -i out/stitch/video.mp4 -i out/stitch/audio.wav -map 0:v -map 1:a -c:v copy \
  -af highpass=f=60,lowpass=f=10500,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100 -c:a aac -b:a 160k -shortest -movflags +faststart out/final.mp4 || exit 1
rm -rf out/stitch
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of default=nw=1 out/final.mp4
