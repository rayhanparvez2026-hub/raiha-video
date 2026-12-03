#!/usr/bin/env bash
# Runtime check for the Bangla story video template. Run from the project root:
#   bash tools/doctor.sh
# Exit code 0 = ready to render, 1 = something blocks rendering (each problem prints the fix).
bad=0
ok()   { echo "OK    $1"; }
fail() { echo "FAIL  $1"; echo "      -> $2"; bad=1; }

# Node 18+
if command -v node >/dev/null 2>&1; then
  v=$(node -p 'process.versions.node.split(".")[0]')
  [ "$v" -ge 18 ] && ok "node $(node -v)" || fail "node $(node -v) is too old" "install Node 18 or newer"
else fail "node not found" "install Node 18 or newer"; fi

# FFmpeg + FFprobe
for b in ffmpeg ffprobe; do
  command -v $b >/dev/null 2>&1 && ok "$b found" || fail "$b not found" "install ffmpeg (apt install ffmpeg)"
done

# Python + NumPy (needed by tools/make_rms.py)
if python3 -c 'import numpy' >/dev/null 2>&1; then ok "python3 + numpy"
else fail "numpy missing" "pip install numpy --break-system-packages"; fi

# Project dependencies
[ -d node_modules/remotion ] && ok "npm dependencies installed" || fail "node_modules missing" "npm install"

# Browser for Remotion: explicit path, system Chrome/Chromium, or Remotion's own download
browser=""
for c in "$BROWSER_EXECUTABLE" chromium chromium-browser google-chrome google-chrome-stable chrome; do
  [ -n "$c" ] && command -v "$c" >/dev/null 2>&1 && browser=$(command -v "$c") && break
done
if [ -n "$browser" ]; then
  ok "browser: $browser"
elif [ -n "$(find node_modules/.remotion/chrome-headless-shell -type f -name "chrome-headless-shell*" ! -name "*.lock" -perm -u+x 2>/dev/null | head -1)" ]; then
  ok "Remotion Chrome Headless Shell already downloaded"
elif (timeout 90 npx remotion browser ensure >/tmp/remotion-browser.log 2>&1); then
  ok "Remotion Chrome Headless Shell downloaded"
else
  echo "WARN  Remotion could not download its browser; trying the npm Chromium fallback ..."
  if browser=$(bash tools/get_chrome.sh 2>/tmp/get-chrome.log | tail -1) && [ -x "$browser" ]; then
    ok "fallback browser: $browser (tools/render.sh uses it automatically)"
  else
    fail "no usable Chrome/Chromium (see /tmp/remotion-browser.log and /tmp/get-chrome.log)" \
         "allow remotion.media in the network settings, OR install Chrome/Chromium, OR render in Claude Code / Cowork / on the user's own PC (see references/troubleshooting.md)"
  fi
fi
if [ -n "$browser" ]; then echo "$browser" > .browser-path; else rm -f .browser-path; fi   # empty = use Remotion's own browser

# Machine resources: informational only (never fails)
cores=$(nproc 2>/dev/null || echo 1)
mem=$(awk '/MemAvailable/ {printf "%d", $2/1024}' /proc/meminfo 2>/dev/null || echo "?")
echo "INFO  CPU cores: $cores, free memory: ${mem} MB. tools/render.sh uses --concurrency=$cores."
[ "$cores" -le 1 ] && echo "INFO  1 core: expect roughly 0.2 to 0.3 s per frame without --gl=swangle (a 10 s video = 300 frames takes about 1 to 2 minutes), up to 1.5 s per frame if software GL is forced; use 'render.sh draft' for a quick check and run the render in the background."

[ $bad -eq 0 ] && echo && echo "READY: everything needed for rendering is available." || { echo; echo "NOT READY: fix the FAIL lines above. Do not tell the user a video was made."; }
exit $bad
