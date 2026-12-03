#!/usr/bin/env bash
# Render helper. Always runs the render in the BACKGROUND (tool calls time out after about 5 minutes)
# and writes progress to out/render.log.
#   bash tools/render.sh draft     half-size quick preview  -> out/draft.mp4
#   bash tools/render.sh final     full 1080x1920            -> out/video.mp4
#   bash tools/render.sh chunks    (resumes; FORCE=1 starts over) renders in 20 s parts (out/part-NN.mp4); send each finished part to the user
#   bash tools/render.sh status    prints progress (call it repeatedly, e.g. with sleep 240)
# Run bash tools/doctor.sh first (it finds or installs a browser and writes .browser-path).
cd "$(dirname "$0")/.." || exit 1
mkdir -p out
mode=${1:-final}
if [ "$mode" = chunks ]; then
  echo "Rendering in parts of ${CHUNK_SECONDS:-20} s -> out/part-NN.mp4"
  (setsid nohup bash tools/render_chunks.sh > out/render.log 2>&1 &)
  sleep 5; bash tools/render.sh status; exit 0
fi
if [ "$mode" = status ]; then
  done_n=$(ls out/part-*.done 2>/dev/null | wc -l); tot=$(cat out/parts.total 2>/dev/null)
  [ -n "$tot" ] && echo "PARTS FINISHED: $done_n of $tot (finished: $(ls out/part-*.done 2>/dev/null | sed 's/\.done//' | tr '\n' ' '))"
  tr '\r' '\n' < out/render.log 2>/dev/null | grep -E "Rendered|Encoded|Error|error|\+ " | tail -2
  pgrep -f "remotion render" >/dev/null && echo "RUNNING" || echo "NOT RUNNING"
  exit 0
fi
source tools/_flags.sh
if [ "$mode" = draft ]; then out=out/draft.mp4; flags="$flags --scale=0.5"; else out=out/video.mp4; fi
echo "Rendering $mode -> $out with $cores core(s), GL=${mode}"
(setsid nohup npx remotion render StoryVideo "$out" $flags > out/render.log 2>&1 &)
sleep 5; bash tools/render.sh status
