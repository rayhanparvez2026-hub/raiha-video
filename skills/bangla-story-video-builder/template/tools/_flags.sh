#!/usr/bin/env bash
# Shared render flags (sourced by render.sh and render_chunks.sh). Run from the project root.
# Speed rules learned the hard way:
#   * NO --gl=swangle by default. Software GL made every frame about 7x slower (1.4 s -> 0.2 s/frame without it).
#     The default GL path is probed once with a single still; swangle is used ONLY if that probe fails.
#   * --x264-preset=veryfast: much faster encode, same visual quality at this bitrate.
#   * --concurrency = CPU cores (never more).
cores=$(nproc 2>/dev/null || echo 1)
flags="--codec=h264 --x264-preset=veryfast --concurrency=$cores --timeout=120000 --image-format=jpeg --jpeg-quality=90"
if [ -s .browser-path ]; then
  b=$(cat .browser-path)
  [ -x "$b" ] || { b=$(bash tools/get_chrome.sh 2>/dev/null | tail -1); [ -x "$b" ] && echo "$b" > .browser-path; }
  if [ -x "$b" ]; then
    flags="$flags --browser-executable=$b"
    # only the npm fallback (a headless shell build) needs headless-shell mode; a normal system Chrome does not
    case "$b" in /tmp/chromium*) flags="$flags --chrome-mode=headless-shell" ;; esac
  fi
fi
# GL mode: cached in .gl-mode ("default" or "swangle"); delete the file to probe again.
if [ ! -s .gl-mode ]; then
  mkdir -p out
  if timeout 90 npx remotion still StoryVideo out/.probe.jpg --frame=0 $flags >out/.probe.log 2>&1 && [ -s out/.probe.jpg ]; then
    echo default > .gl-mode
  elif timeout 90 npx remotion still StoryVideo out/.probe.jpg --frame=0 $flags --gl=swangle >out/.probe.log 2>&1 && [ -s out/.probe.jpg ]; then
    echo swangle > .gl-mode
  else
    echo "WARN: GL probe failed in both modes (see out/.probe.log); not caching, using default GL" >&2
  fi
  rm -f out/.probe.jpg
fi
mode=$(cat .gl-mode 2>/dev/null || echo default)
[ "$mode" = swangle ] && flags="$flags --gl=swangle"
echo "GL mode: $mode, cores: $cores"
