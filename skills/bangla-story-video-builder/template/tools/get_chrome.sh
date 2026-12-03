#!/usr/bin/env bash
# Fallback browser for sandboxes that cannot reach remotion.media.
# Installs the npm package @sparticuz/chromium (npm is usually allowed), extracts the
# binary and prints its path on the last line. Usage: path=$(bash tools/get_chrome.sh | tail -1)
set -e
OUT=/tmp/chromium
if [ -x "$OUT" ] && "$OUT" --version >/dev/null 2>&1; then echo "$OUT"; exit 0; fi
D=/tmp/chrome-fallback; mkdir -p "$D"; cd "$D"
[ -f package.json ] || npm init -y >/dev/null 2>&1
npm i @sparticuz/chromium --no-audit --no-fund >/dev/null 2>&1 || { echo "npm install of @sparticuz/chromium failed" >&2; exit 1; }
node -e "import('@sparticuz/chromium').then(async m=>console.log(await m.default.executablePath()))" >/dev/null 2>&1 || true
if [ -x "$OUT" ] && "$OUT" --version >/dev/null 2>&1; then echo "$OUT"; else echo "could not extract Chromium" >&2; exit 1; fi
