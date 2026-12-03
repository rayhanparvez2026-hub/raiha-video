#!/usr/bin/env bash
# Renders the video in parts of CHUNK_SECONDS (default 20) so each finished part can be sent to the
# user at once. Started by: bash tools/render.sh chunks   (runs in the background)
# Part N is finished only when out/part-NN.done exists. Stitch with: bash tools/stitch.sh
cd "$(dirname "$0")/.." || exit 1
mkdir -p out
CH=${CHUNK_SECONDS:-20}; FPS=30
TOTAL=$(grep -oE 'TOTAL = [0-9.]+' src/data.ts | grep -oE '[0-9.]+$')
FR=$(python3 -c "print(round($TOTAL*$FPS))")
PER=$(python3 -c "print(round($CH*$FPS))")
N=$(python3 -c "import math;print(math.ceil($FR/$PER))")
[ -n "$MAX_PARTS" ] && [ "$MAX_PARTS" -lt "$N" ] && N=$MAX_PARTS
echo "$N" > out/parts.total
source tools/_flags.sh
[ "$DRAFT" = 1 ] && flags="$flags --scale=0.5"
# Resume: finished parts are kept (FORCE=1 re-renders everything).
[ "$FORCE" = 1 ] && rm -f out/part-*.mp4 out/part-*.done
for i in $(seq 1 "$N"); do
  a=$(( (i-1)*PER )); z=$(( i*PER-1 )); [ "$z" -ge $((FR-1)) ] && z=$((FR-1))
  p=$(printf "out/part-%02d" "$i")
  if [ -f "$p.done" ] && [ -s "$p.mp4" ]; then echo "== part $i/$N already done, skipped"; continue; fi
  rm -f "$p.mp4" "$p.done"
  echo "== part $i/$N frames $a-$z"
  npx remotion render StoryVideo "$p.mp4" $flags --frames="$a-$z" && touch "$p.done" || { echo "PART $i FAILED"; exit 1; }
done
echo "ALL PARTS DONE"
