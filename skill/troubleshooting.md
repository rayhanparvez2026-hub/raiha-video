# Troubleshooting and environment

Contents: Chrome / browser problems, other runtime problems, what to tell the user.

## Run the doctor first
```bash
bash tools/doctor.sh
```
It checks Node 18+, FFmpeg/FFprobe, NumPy, `npm install`, and a browser for Remotion, and prints the fix for every failure.

## Chrome / browser cannot be downloaded
Remotion renders frames in Chrome Headless Shell. On first use it downloads the browser from `remotion.media`. In a sandbox whose network allow-list does not include that host, `npx remotion browser ensure` fails with `getaddrinfo ENOTFOUND remotion.media` (confirmed in the Claude.ai code sandbox). `doctor.sh` tries step 0 automatically. Options, in this order:
0. `bash tools/get_chrome.sh` installs Chromium from npm (`@sparticuz/chromium`, npm is normally allowed) and prints its path; `doctor.sh` stores it in `.browser-path` and `tools/render.sh` adds `--browser-executable=<path> --chrome-mode=headless-shell` for you.
1. A system browser already exists (`chromium`, `google-chrome`): render with `--browser-executable=/path/to/chrome`. `doctor.sh` prints the exact flag.
2. The user can allow `remotion.media` (and the other hosts listed at https://www.remotion.dev/docs/miscellaneous/chrome-headless-shell#download-hosts) in the network settings, then run `npx remotion browser ensure` again.
3. Render somewhere with normal internet: Claude Code, Cowork, or the user's own computer. In that case prepare everything here (data.ts, scenes.tsx, voice.mp3, rms.json), run the checks that do not need Chrome (`python3 tools/check_assets.py`, `npx tsc --noEmit`), and give the user the project folder plus these two commands:
```bash
npm install
npx remotion render StoryVideo out/video.mp4 --codec=h264
```
Never say a video was created if no MP4 exists. Say plainly that rendering is blocked and what is needed.

## Render time and tool time-outs
- A single tool call times out after about 5 minutes. Never run a long render in the foreground: use `bash tools/render.sh final` (background) and poll `bash tools/render.sh status`.
- `--concurrency` must not exceed the CPU cores (`Error: concurrency is set higher than ... cores`). `render.sh` sets it from `nproc`.
- Speed: do NOT force `--gl=swangle`; software GL is about 7x slower (1.4 s vs 0.2 s per frame on 1 core). `tools/_flags.sh` probes the default GL once with a still, caches the result in `.gl-mode`, and falls back to swangle only if the probe fails (delete `.gl-mode` to probe again). It also uses `--x264-preset=veryfast`.
- `bash tools/render.sh chunks` renders 20 s parts (`CHUNK_SECONDS=N` changes the length) so each part can be sent when done; `bash tools/stitch.sh` joins them. If a part fails the script stops and prints `PART N FAILED`; fix the cause and run `render.sh chunks` again.
- `bash tools/render.sh draft` renders half size (`--scale=0.5`) for a quick check; the final render is full quality.

## Other problems
| Symptom | Cause / fix |
| --- | --- |
| `MISSING sound 'pad'` (or `drone`, `tick`, `pop`, `stamp`) in `check_assets.py` | the base sounds are not bundled: run `node gen-sfx.mjs` |
| Background has a harsh "sha sha" / hiss under the voice | (1) a noise-based sound effect: old `whisper`, `wind`, `whoosh`, `printer`, `chain` were white noise (fixed in v51: they are tones now). Regenerate: `rm -rf public/sfx && node gen-sfx.mjs && node tools/new_sfx.mjs <names>`, then `python3 tools/check_audio.py --all` must say OK. (2) the narration file itself has a hiss floor: `python3 tools/check_audio.py --voice`; if FAIL run `bash tools/clean_voice.sh`. (3) diagnose a finished video: `python3 tools/check_audio.py out/final.mp4` lists the seconds with broadband bursts; match them with `SFX` in `data.ts`. `stitch.sh` also cuts everything above 10.5 kHz and below 60 Hz |
| `Image format mismatch: out/x.png was given as the out name ... "jpeg"` when rendering a still | `tools/_flags.sh` sets `--image-format=jpeg`, so a still must be named `.jpg`: `npx remotion still StoryVideo out/s.jpg --frame=75 $flags` (load the flags with `bash -c 'source tools/_flags.sh; ...'`; plain `sh` has no `source`) |
| Mouth/eyes look right in a still but never change in the video | `applyLook` in `figures.tsx` caches per character; `pick()` for eyes/mouth must run AFTER it. If you edit `Char`, keep that order. Test with frames cut from a rendered video, not stills |
| Mouths never move | check in this order: (0) run `python3 tools/check_assets.py`: it reports missing or bad `SPEAK` entries and an empty rms.json; (1) the character's name in `SPEAK` (`data.ts`) must be exactly the string passed to `mouthOpen('name', t)` and the time window must cover the line; (2) `src/rms.json` is still `[]` or `src/vis.json` is still `{"v":"","o":""}`: run `python3 tools/make_rms.py public/voice.mp3 src/rms.json` (it writes both; with an empty vis.json the mouth only follows loudness, with both empty it follows the `SPEAK` window alone); (3) the `<Person>` must receive `mouth={mouthOpen('name', t)}`; every quoted line of a character needs its own `[start, end]` in `SPEAK`, because narration alone never moves a character's lips. The shape follows the voice (vowel type from the spectrum: A wide, E spread, O/U round; opening from the loudness; short gaps = lips pressed (MBP), pauses = rest). If the mouth looks too busy or too stiff, tune the thresholds in `mouthOpen()` (`src/kit.tsx`) or `SIL` / `SPEECH` in `tools/make_rms.py` |
| Blinking looks robotic | `<Person>` blinks by itself (irregular 2-5 s gaps, per-character timing, occasional double blink, half-closed lid frames). Do not pass `expr` for normal scenes (it replaces the idle eyes); `happy`/`surprised` eyes do not blink |
| Background music ends before the narration | the drone/pad loops in `Video.tsx`. If an old project lacks `loop` on that `<Audio>`, add it |
| Background music too loud or too quiet | change `volume` of the drone `<Audio>` in `Video.tsx` (default 0.2; the voice stays at 1) or set `MUSIC = 'none'` in `src/brand.ts` |
| Clicks or gaps every 20 s in the final video | use the current `tools/stitch.sh` (decodes the audio parts and encodes once) |
| Wrong or typo captions | regenerate `CAPS` with `tools/srt_to_caps.py`; do not retype the SRT |
| Bengali letters look broken | a font weight that is not bundled was requested; only Hind Siliguri 600/700 and Noto Serif Bengali 800 exist. Use those weights. Hind 600 draws the digit ১ like an "S" (upstream bug); `chrome.tsx` already replaces that one digit with the 700 glyph, keep that last FONTS entry |
| `Cannot find module` after adding a character or prop | run `python3 tools/build_chars.py` and `npx tsc --noEmit` |
| Remotion complains about mismatching versions | all `@remotion/*` packages must have the same version; `package.json` pins them exactly, do not use `^` |
| Big visible circles / rings around characters or lamps | a flat glow circle or a hard-edged `Darkness` hole. Use `<SoftGlow>` and `Darkness hole=[cx,cy,r]`; never draw a light as `<circle opacity>` |

## What to tell the user (in Bengali)
Keep it to one or two plain sentences: what is blocking, and the one thing needed to continue. No stack traces unless asked.


## Seated people are rotated, upside down or torn apart
Cause (fixed in v32): the leg groups of every character contain NESTED groups (the foot and shoe, added in v16). `sitLegs()` in `src/figures.tsx` used to find a leg group with a lazy regex that stopped at the first `</g>` (the foot's), so the markup was cut in the wrong place and the whole figure came out rotated by the sit transform. It now uses `mapLegs()`, which counts `<g>` and `</g>`. If you add any new part with nested groups inside a leg, keep using `mapLegs()` / balanced matching and never a lazy `([\s\S]*?)</g>` for a group that can contain other groups. Quick test: render a still with `<Person pose="sit" char="man-kurta" />` (side) and `view="front"`; both must sit upright.

## A leg pokes out of the middle of a long kurta / lungi (standing, side view)
Cause (fixed in v39): in the character SVG the near leg is drawn after the torso, so it showed through the hem / lungi that `applyLook` (`figures.tsx`) adds behind the torso. Now the near leg is moved in front of that garment layer (order: leg-near, hem / lungi, torso), so the garment covers the leg and only the lower leg and shoe show below it. If an old copy still shows it, move the `leg-near` group before the hem / lungi polygon.

## Lungi / dhuti (or the `long` shirt) is wider than the body at the waist
Cause (fixed in v40): `applyLook` in `figures.tsx` drew the lungi and the `long` hem as fixed boxes (±44 / ±58) behind the torso, wider than many torsos (for example the old man's ±37). Now `torsoHalfWidth()` reads the width of the character's own torso and the garment starts at about 90% (lungi) or 100% (`long`) of it and flares only 10% to 20% towards the hem, with a curved hem and soft folds instead of a straight centre crease.
