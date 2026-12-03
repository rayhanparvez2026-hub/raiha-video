---
name: bangla-story-video-builder
description: "Builds a finished vertical (1080x1920, 30 fps, H.264) Bangla animated story video for Reels, Shorts and TikTok from a supplied narration MP3 plus its matching SRT subtitles, using a bundled Remotion template with flat-vector characters, scenery, Bangla captions, scene labels and procedural sound effects. Use this skill whenever the user uploads or mentions a Bangla/Bengali narration audio together with SRT subtitles and wants a story video, animation, reel, short, or ghost/horror story video made from them (for example: 'video banao', 'golper video', 'MP3 ar SRT diye video', or the same in Bengali script). Needs BOTH the MP3 and the SRT. Do not use for writing or rewriting a story, for videos without a supplied narration, or for general video editing such as cutting, subtitling or translating an existing video."
---

# Bangla Story Video Builder

## Mission
Convert the user's narration MP3 and its matching SRT into a finished, visually coherent Bangla story video for Reels and Shorts. The output is a 1080 x 1920, 30 fps H.264 MP4 with flat-vector scenes, readable Bangla captions, scene labels, and synchronized sound design.

This is a **video-production skill, not a story-writing skill**. Do not invent or rewrite narration. If the user provides only an idea, explain in concise Bengali that production needs the narration MP3 and the matching SRT, and ask for both.

## User communication
- Communicate in clear, brief Bengali unless the user asks for another language.
- Avoid technical jargon; explain any unavoidable limitation plainly.
- Deliver the finished MP4 through the available file-delivery mechanism.
- Never claim rendering or QA succeeded unless it actually did.

## Inputs
Required: (1) narration audio in MP3, (2) SRT subtitles matching the narration exactly.
Optional: channel/page name for a small watermark (`PAGE_NAME` in `src/brand.ts`); character, setting or visual preferences; a closing line, if compatible with the narration.

The SRT is authoritative for all caption wording. Never substitute speech recognition or paraphrase it. If the SRT is missing, incomplete or clearly mismatched, pause and ask for a corrected file.

## Reference files (read when needed)
| File | Read it when |
| --- | --- |
| `references/template-api.md` | writing scenes: timing helpers, `<Person>` props, walk/fly, custom looks, data conventions |
| `references/characters.md` | choosing characters, sizes (`s`), ghosts, the `headless` look |
| `references/scenery-fx.md` | choosing places, props, mood effects, horror pacing |
| `references/extending.md` | the library lacks a character, place, object, effect or sound |
| `references/troubleshooting.md` | rendering or setup fails, Chrome cannot be downloaded, mouths do not move |

## Production workflow

### 1. Prepare the project and check the runtime
Locate this skill's directory and copy the bundled `template/` into a clean working directory. Keep the user's uploads unchanged. Then run:
```bash
npm install
bash tools/doctor.sh
```
`doctor.sh` checks Node 18+, FFmpeg/FFprobe, Python with NumPy, installed dependencies and a Chrome browser for Remotion, reports CPU cores and memory, and prints the fix for each failure. If Remotion's own browser download is blocked, it automatically installs a fallback Chromium from npm (`tools/get_chrome.sh`) and stores the path in `.browser-path`; `tools/render.sh` uses it.

If the browser check still fails after the automatic fallback, do **not** stop the whole job: continue with steps 2 to 6 (everything except the final render) and follow `references/troubleshooting.md`. If you still cannot render, say so plainly in Bengali, give the user the prepared project and the render command, and never imply a video was made. If any other dependency is missing and cannot be installed, stop and tell the user what prevents the work.

### 2. Add the audio and sounds
- The Bengali fonts are bundled in `public/fonts/`; do not download or install other fonts.
- Sound effects are not bundled: run `node gen-sfx.mjs` (creates the base wavs in `public/sfx/`). **All sounds are hiss-free by design (v51):** tones or low-passed noise only, never white noise (`python3 tools/check_audio.py --all` proves it). Spooky and extra sounds come from `node tools/new_sfx.mjs <names>` (see `references/extending.md`).
- **Background music:** `node gen-sfx.mjs` also makes `public/sfx/drone.wav`, a dark, low horror drone (24 s, loops without a click, procedural, no copyright). `MUSIC` in `src/brand.ts` chooses it: `'drone'` (default, for ghost and horror stories), `'pad'` (warm and calm, for normal stories) or `'none'`. It loops automatically in `Video.tsx` at low volume so the voice stays clear; no extension is needed for longer narration. Pick `'pad'` for a story that is not scary.
- Copy the MP3 to `public/voice.mp3`. Run `python3 tools/check_audio.py --voice`: if it says FAIL (a constant hiss under the narration), run `bash tools/clean_voice.sh` (keeps the original as `voice.original.mp3`). Then create the loudness data used for lip-sync:
```bash
python3 tools/make_rms.py public/voice.mp3 src/rms.json
```
This writes `src/rms.json` (loudness) **and** `src/vis.json` (the lip-sync track: the vowel or consonant shape of every frame, A / E / O / U / M / F, plus how wide the mouth opens). `mouthOpen()` uses both, so speaking characters open and close their mouths in the rhythm of the real syllables, round the lips for O/U, spread them for E, press them for m/b/p, and nod the head a little. Run it again whenever `public/voice.mp3` changes.

### 3. Establish timing
Generate the captions straight from the SRT, never by hand: `python3 tools/srt_to_caps.py <file>.srt public/voice.mp3 > out/caps.ts.txt` writes the `CAPS` array (exact SRT wording, 2-line wrapping, overlap/length warnings) and the `TOTAL` value; paste both into `src/data.ts` and add `{word}` highlights afterwards. Then use FFmpeg silence detection to find natural pauses. The SRT supplies the wording; audio pauses refine caption and scene boundaries. **Who speaks when:** run `python3 tools/srt_to_speak.py <file>.srt public/voice.mp3 > out/speak.txt` (add `--first-person-story` if the narrator says আমি himself, `--offset S` for a trimmed clip). It lists dialogue candidates (QUOTE = in quotation marks, reliable; DASH and LIKELY = must be checked against the story, they may be narration) with start/end snapped to the real speech in the MP3, and prints a `SPEAK` draft with placeholder names WHO1, WHO2... Read the table, decide the speaker of each row from the story, delete narration rows, rename WHOn to the role names used in `mouthOpen('name', t)`, merge rows of the same speaker, and paste into `data.ts`. It cannot tell WHO speaks and misses spoken sentences that carry no marker (no quotes, dash, question mark or pronoun), so always read the whole SRT once for missing lines. Never cut a spoken word or split a phrase unnaturally. Set the composition duration (`TOTAL` in `data.ts`) to the narration duration plus about 1.5 s; the last scene must cover all of it.

### 4. Storyboard and implement
**The template ships with a sample story** (a Bangla "BCS" story in `src/data.ts` and `src/scenes.tsx`). Replace it completely: `CAPS`, `SPEAK`, `SCENE_TAGS`, `SFX`, `TOTAL` and the `SCENES` list. Delete sample scenes you do not reuse. Edit only the story files unless a shared-template fix is necessary:
- `src/data.ts`: duration, captions, speaker timing, scene tags, sound cues.
- `src/scenes.tsx`: scene components and the ordered scene list.

Plan scenes around changes of location, time, speaker or narrative beat. Each scene communicates one clear idea and visually represents the narration instead of relying on a static talking character. Keep clothing, props, positions and environment consistent across scenes.

For every location or object the narration mentions, look in the scenery library first (`references/scenery-fx.md`). If it is missing, create it (`references/extending.md`) rather than leaving the scene empty or using a wrong place.

**Asset gap check (do it yourself; do not ask the user, do not leave a scene empty).** After the storyboard, list every character, place, object, mood effect and sound the narration needs and match each against the libraries. Create what is missing with the tools in `references/extending.md`, run `python3 tools/check_assets.py`, and fix everything it reports. Mention in one short Bengali line what you created.

Do not add events, dialogue or claims absent from the narration. Do not add a receipt/bill card unless the story itself needs one.

### 5. Apply the design system
Use the components in `src/kit.tsx` and the existing palette. The canvas is 540 x 960, rendered at 2x. Keep scene content between y 115 and y 720. For standing or walking characters at `s` about 0.8, set the hip `y` to about 520 so the feet stay above the caption box (a hip `y` of 600 or more hides the legs behind captions); the template reserves the lower area for captions and the upper area for branding and scene labels.

- **Direction on a road:** draw `<Road dir="across" />` (road left <-> right) or `<Road dir="ahead" />` (road towards / away from the viewer) and move the character with `walkOn(t, dir, from, to, start, end)` using the SAME `dir`: the character always goes the way the road goes (left <-> right, or front <-> back with size and front/back view). Never `walkTo()` on an `ahead` road. `check_assets.py` warns when walk and road do not match.
- Day and night: `VillagePath` is a DAY scene (blue sky) unless `dusk` is set; for night stories use `VillageNight` or the other `*Night` backgrounds, so a scene tagged as night never looks like daytime. Keep the sky consistent within a story.
- Wrap each scene in `<Stage>`; its children must be SVG elements.
- **Character size:** an adult fills about 33% of the frame height at `s={0.8}` for characters with scale 0.6963. Scales differ per character, so check the size table in `references/characters.md`. Keep `s` between 0.7 and 0.9 for normal scenes and do not enlarge characters to fill the frame. Only a deliberate close-up (a ghost approaching) may go larger.
- Use only the characters in `public/characters/`. `man-kurta` (male) and `woman-saree` (female) are the main characters and take the lead roles; give every other role a supporting character and keep each role's character the same in every scene. Never draw new people with raw SVG shapes. If a role needs another look (skin tone, clothes colour, glasses, moustache, lungi, long shirt), make a custom look of the closest character and reuse it in every scene; if none fits, create one with `tools/new_char.py`.
- **Crowds (bhir, gram-er manush, aatmiyo-shojon, dorshok): never show the same person twice.** For any group of extra people use `<Crowd n={12} from={0} f={f} />` from `kit.tsx`, never a hand-made row of `<Mini>` with a few repeated characters. Every person gets a NEW look (body, skin, shirt, trousers or lungi, hair, glasses, moustache, long shirt, cap, saree colours) and the set of looks never repeats: two different person numbers never give the same look. `from` is the number of the first person; when the story has several crowd scenes give each its own range (scene 1 `from={0}`, scene 2 `from={12}`, scene 3 `from={24}` ...) so no face appears twice in the whole video, and use the SAME `from` for every shot of one crowd so those people stay the same. Rows (back smaller, front bigger) are built automatically, all standing on the ground below the horizon with a soft shadow (never floating in the sky), for 1 to 40 people; `excite` makes them jump when they cheer. A crowd member does not speak: the person who speaks is a separate `<Person>` with `mouthOpen()`, and a role that appears again in the story keeps its own fixed look (do not take it from the crowd). See `references/template-api.md` ("Crowds").
- **Sitting (`pose="sit"`, the default of `<Person>`):** the thighs go forward, the shins hang down and the near hand rests on the knee (side view). A **kurta / panjabi always reaches the knee when seated**: `man-kurta`, `old-man`, `bearded-man` and `boy-cap` get it automatically (side view: a lap of the same cloth covers the thigh from the waist to the knee, drawn ABOVE the thigh so the pants only show below the knee; `long={false}` switches it off), any other character gets it with the `long` look prop, and in front/back view the kurta hem is cut at the knee so the shins and shoes show. Dresses and sarees (`girl-purple`, `woman-saree`) keep their own shape. The hip `y` is the seat height, so put the character on a bench, chair or the floor accordingly. For arms stretched forward (a table, a gesture) pass `hand={[128, -126]}`. If seated people ever come out rotated or upside down, see `references/troubleshooting.md` (nested leg groups).
- **Phone call (phone-e kotha bola):** the character holds the phone to the EAR only while HE / SHE IS TALKING into it, never just because a call comes in or is on. Use `phone={phoneTalk('who', t)}` together with `mouth={mouthOpen('who', t)}` on that `<Person>` (`phoneTalk` and `phoneUp` are in `kit.tsx`): the hand rises just before the first word, stays up through short pauses and goes down after the last word; while the other person speaks the arm hangs. The arm is bent at the elbow and the phone is drawn in the hand, in front of the ear (side and front view). **Never fake a call with `hand={...}` or `arm="raise"`**: those are straight-arm rigs and the hand ends up above the head. See `references/characters.md` ("Phone call").
- **Looking behind / looking at something (pichone ghora, kono jinis-er dike dekha):** when the narration says a character turns round, looks back, or looks at a named thing (door, window, ghost, person, sky), the picture MUST show it. A character never stares straight ahead through such a line.
  - `turn={turnTo(t, start, end)}` turns the WHOLE body round ("pichone ghurlo"); it stays turned after `end` (side view: side -> front -> opposite side; front view: front -> back; `turnTo(t, a, b, 1, 0)` turns back).
  - `lookBack={lookDuring(t, start, end)}` is a quick glance over the shoulder (side view): the head turns, the body stays.
  - `lookAt={[x, y]} lookAmt={lookDuring(t, start, end)}` looks at the thing at scene position x, y: a thing behind -> head over the shoulder, above / below -> head up / down, front view -> face turns left / right. Use the real position of the prop or person being looked at, and look only for the seconds the narration says so.
  The PUPILS move too: `lookAt` shifts the pupils inside the eye whites (eyes lead, head follows). For a glance without turning the head use `eyes={[x, y]}` (-1..1; front view x +1 = viewer's right, side view x +1 = forward, y +1 = down). See `references/characters.md` ("Turning and looking").
- **Lying in bed / waking up (suye thaka, uthe bosha):** use `<Khat>` (bed), `<Person pose="lie" lie={wakeUp(t, start, end)} />` and `<Kombol>` (blanket); see `references/characters.md`. Never fake it with a rotated standing figure.
- Use the template's caption, scene-tag and overlay systems rather than duplicating them.
- Captions: at most two lines, about 26 characters per line; emphasise only a few key words with `{word}`.
- Scene tags: 1 to 3 Bengali words, always legible.
- Add motion to each scene: blinking, breathing, subtle movement, entrances, prop animation. For natural motion also use the camera and character helpers in `references/template-api.md` (slow `pan` with parallax `<Layer>`s, `run`, `hopArc` jumps, `head` tilt, `waveHand`), but only where the narration calls for them: they cost nothing extra to render, yet do not add a move to every scene.
- Use the procedural SFX only. Sound follows the picture: see step 5d. No copyrighted music.

### 5a. Make the environment feel alive
Every scene's setting must show gentle, continuous life, not a still picture. Drive all of it from the frame counter `f` so it is deterministic and costs nothing extra to render:
- **Wind and vegetation:** tree leaves sway in the breeze; grass and cloth (saree, kurta, curtains, flags) ripple. Use the `f` prop of the props (see `references/scenery-fx.md`) and give neighbouring pieces different phases and speeds so they never move in unison.
- **Drifting particles:** dust, falling leaves, fireflies (jonaki), rain (brishti) and mist (kuyasha) move at slightly different speeds and depths. Keep them subtle and never let them cover captions, faces or the scene tag.
- **Light:** lanterns, the moon and lamps flicker or shimmer softly (`Flicker`, `Lantern`). Light from inside a room or lantern must spill outside: add a soft glow on the ground, door or nearby characters, so indoor light visibly reaches the outdoors.
- **Mood match:** calm scenes get slow, small motion; tense or horror scenes get more restless wind, flicker and drifting fog. Do not add motion that contradicts the narration (no storm in a quiet moment).

### 5b. Natural timing
Nothing should start at the same moment as everything else. Offset events so the scene feels organic:
- Stagger entrances: characters, props, lights and effects begin a few frames apart, in a sensible order (the light first, then the figure, then the sound), not all on the first frame of the scene.
- Give each repeating motion its own phase and period (leaf sway, flame flicker, blinking, breathing) so they do not pulse in sync.
- Vary the eyes and mouth: blinking should happen at irregular intervals and with a different phase for each character, and mouth movement should follow the real speech (`mouthOpen`, driven by `src/vis.json`) rather than a fixed loop. Eye and mouth movement must not be perfectly proportional or synchronized with each other.
- Emotion beats: when the narration says a character cries (kanna, kadche, chokher jol), set `tears` on that `<Person>` for those seconds only (`tears` = quiet, `tears="heavy"` = sobbing); see `references/characters.md`. Use `expr` for angry/happy/surprised.
- Let reactions lag slightly behind causes (a head turns just after a sound, a character looks up just after a light changes).
- Keep the offsets small (roughly 3 to 15 frames) so the scene still reads clearly, and check that the key narration beat still lands on time.


### 5c. Fear beats: red ghost eyes and the centred fear object
Two fixed rules for horror moments. They are part of the quality checklist.

**A ghost is in the scene: its two eyes are red, and nothing else is.** `petni` and `brahmadaitya` get red glowing eyes automatically (`redEyes` prop on `<Person>`, drawn inside the head on the character's own two eyes, so they follow head tilt, turn, flip, front/side view and size; in side view only the visible eye glows; closed eyes during a blink show no glow). `bhoyonkor-bhut` and `bhoyonkor-chele-bhut` already have red eyes in their art. Pass `redEyes={false}` only for a calm, living look of a ghost character. **Never place a separate `<EyesGlow>` on or near a character**: it cannot follow the head and ends up on the legs, the hair or the background (this happened). `EyesGlow` is only for eyes with no character, for example eyes in a dark doorway or bush. No other red glow, blush or light on the ghost's face or body.

**No ghost in the scene: the thing that carries the fear goes in the exact middle of the frame.** When the narration points at a scary house (bhoyonkor bari), door (doroja), mirror (ayna), temple (mandir) or tree (bhoyonkor gach) and no ghost is shown, put THAT object at the centre, big, and keep other props away from it: `<Ghorbari {...fearSpot('ruined', 1.5)} kind="ruined" door="open" lit={false} />`, `<Mirror {...fearSpot('mirror', 1.6)} ghost />`, `<Tree {...fearSpot('scary', 1.5)} kind="scary" f={f} />` (bhoyonkor gach: hollow with two red eyes, claw branches, vines, crows; use `dead` for a plain bare tree), `<Mandir {...fearSpot('mandir', 1.3)} />`. `fearSpot(kind, s)` (in `src/kit.tsx`) returns `x` 270 (horizontal centre of 540) and the `y` that puts the object's vertical middle at y 420 (centre of the safe zone). A door is the door of a `Ghorbari` (it sits at the house's centre), so the door lands in the middle too. Add the wrong detail (open door, glowing window, cracked mirror, creeping `CreepShadow`) on that object, and use a slow `Stage push` towards it. Characters stand beside it, not in front of it.

**Fear = a short, light trembling, only while the characters are frightened. No jump scare.** A ghost on screen does NOT make anything shake by itself. Shake only for the few seconds in which the narration says a character sees the ghost and gets scared (bhoy pelo, chomke uthlo, kapte laglo, haat pa thandha hoye gelo). Before and after that moment everything is still.
- **Frightened character:** `<Person ... fear={scared(t, 12.0, 14.5)} />` (`scared` is in `kit.tsx`). Only that character trembles (body and head), and only between those two seconds. While `fear` is above about 0.25 the face ALSO looks scared by itself (v45): wide eyes with small pupils, worried raised brows (front view), a small quivering gasp mouth when the character is not speaking (a speaking frightened character keeps the voice-driven mouth), and cold-sweat drops on the forehead. Pass your own `expr` to override the face. Ghosts keep their own look. The ghost itself and the other characters do not shake. Strength 0..1 (default look is small and gentle).
- **Optional, only at the first moment of fright:** a very short picture tremble `<Stage dur={dur} shake={[from, to]}>` of 1 to 2 seconds at most (local frames of the scene, for example `shake={[T(3.0), T(4.5)]}`), default strength 1.4, never above 2.5. Never for the whole scene and never for the whole time the ghost is visible.
- Do not add a flash, a sudden zoom, a loud hit sound or a screen-filling ghost to make a scare; the quiet trembling plus the drone is the effect.
- `check_assets.py` warns if a ghost appears and neither `fear` nor `shake` is used, and if a `shake` lasts longer than 3 seconds.

### 5d. Sound design: the sound must match the picture, and it must never hiss
The viewer must always be able to point at the thing on screen that makes each sound. Sound that has no visible cause, or that sounds like static ("sha sha", "fish fish", a wash of noise), is a defect.

**Hard rules**
- **No hiss, ever.** Never use white noise, "static", "rain-noise", or a noise bed. Every sound effect comes from `gen-sfx.mjs` / `tools/new_sfx.mjs` (tones or low-passed noise). Never put raw `rnd()` in a new sound (see `references/extending.md`, "Noise-free rule"). `python3 tools/check_audio.py` must report no FAIL.
- **One cause, one sound, one moment.** Every `SFX` cue is placed at the exact second of a visible action (the frame the door opens, the foot lands, the hand knocks, the character turns), found from the scene's own timing, not guessed. No cue without an action on screen.
- **Quiet under the voice.** Effects 0.2 to 0.6, background bed 0.1 to 0.16 (`drone` is 0.16 in `Video.tsx`). The narration is the loudest thing in every second. Never stack more than two effects in the same second.
- **Silence is allowed.** A calm scene may have only the bed. Do not fill every pause with a sound.
- **No scene-change beeps.** `SCENE_TICK` stays `false`.
- **Beds match the place.** `cricket` only in a visible night village / field / pond scene; `wind` only when leaves, cloth or fog visibly move strongly; `drone` for horror, `pad` for calm stories, `none` for a plain cheerful story. Do not leave a bed running in a scene that shows the opposite (a bright, happy room).

**What to use for what (visible event -> sound)**
| On screen | Sound | Notes |
| --- | --- | --- |
| door opens / closes, gate, window | `creak` | start with the door's first movement |
| someone knocks, hits a table | `knock` | one cue per visible hit |
| a character walks / runs on a hard path | `footstep` | one cue per two steps, only while the walk is visible |
| bell, temple, school bell | `bell` | when the bell is drawn ringing |
| water drip, pond, ghat | `drip` | only with a visible drip or water |
| owl, jackal, night bird seen or named in the scene | `hoot`, `howl` | low volume, at the line that names them |
| night village / field | `cricket` bed | volume 0.04 to 0.08, loop |
| storm, lightning drawn | `thunder` | right after the flash |
| ghost very close, a character frightened | `heartbeat` | only for the `scared()` seconds |
| a character visibly whispers or mutters | `whisper` (soft low murmur) | not for an unseen "voice in the dark" |
| chain / metal drawn | `chain` | when it moves |
| stamp, result paper, button, pop-up | `stamp`, `pop` | exactly when it appears |
| something swishes past / a quick move | `whoosh` | only with a fast visible movement |

Leave the effects that need a moment to land after the cause by 3 to 6 frames at most (the sound can follow the action slightly, never lead it). After writing `SFX`, read it line by line against the scenes and delete every cue you cannot point to.

### 6. Validate before rendering
Run `python3 tools/check_assets.py` (must end with "OK"; it also runs the hiss check `tools/check_audio.py`) and `npx tsc --noEmit`. Render representative stills from every scene and caption state, assemble a contact sheet and inspect it. Fix:
- text clipping or wrong Bengali shaping;
- character or prop inconsistencies;
- caption or scene-tag overlap;
- content entering the reserved overlay zones;
- awkward transitions or missing visual beats;
- blank or wrongly rendered SVG scenes.

**Verify motion on video frames, never on stills.** A still is rendered in a fresh page, so it hides caching bugs that freeze a mouth or eyes in a real video (this exact bug once made mouths and blinks look dead). Render a short video slice that covers a spoken line (`npx remotion render StoryVideo out/test.mp4 --frames=A-B` with the flags from `tools/_flags.sh`), extract consecutive frames of the speaker's face with FFmpeg, and confirm the mouth shape changes with the voice (wide A, spread E, round O/U, closed between words) and the eyes close now and then. If the mouth looks identical in every frame, stop and fix it before the final render.

Do not render the final video blindly. (Stills also need the browser; if it is unavailable, see step 1.)

### 7. Render and finalize
Render in **20-second parts** so the user receives video as it is finished: `bash tools/render.sh chunks` (background; part N is finished when `out/part-NN.done` exists). Poll with `sleep 240; bash tools/render.sh status`. **As soon as a part is finished, send it to the user** (copy `out/part-NN.mp4` to `/mnt/user-data/outputs/` and call `present_files`, with one short Bengali line such as "Part 1 (0-20 sec) ready"), then keep polling for the next one. Never report a part or the whole video as done while it is still rendering. If rendering is interrupted, run `bash tools/render.sh chunks` again: finished parts are kept and only the missing ones render (`FORCE=1` starts over). When every part is done, run `bash tools/stitch.sh` (joins the picture without re-encoding, joins the audio sample-exact so there are no clicks at the joins, and normalises the audio to a social-video level into `out/final.mp4`) and send `final.mp4`.

Be honest about the limit: parts are sent only while Claude is working in the conversation. If the user's usage limit ends, Claude cannot send anything afterwards, so the parts already sent are what the user keeps. Never promise automatic delivery after a limit.

For a quick check use `bash tools/render.sh draft` (half size, one file). A single-file full render is `bash tools/render.sh final`; use it only for videos of 20 seconds or less. The final render and the parts have identical quality. All of them run in the background with the right browser, flags and `--concurrency` (no forced software GL and the veryfast encoder preset, so about 7x faster than before; see `tools/_flags.sh`), because a single tool call times out after about 5 minutes.

Verify with FFprobe: 1080 x 1920, 30 fps (a stitched file may report about 29.9 because of timestamp rounding), expected duration, valid video and audio streams. Inspect several frames of the final MP4 and confirm audio/video duration alignment.

### 8. Deliver
Provide the finished MP4 (the parts were already sent as they finished). Briefly state any known imperfection and, when useful, one concrete next step. If rendering fails, explain the failure and give the most useful diagnostic instead of claiming success.

## Licence
Remotion is free for individuals and small teams, but companies above its size limit need a paid Remotion licence. If the user publishes for a company, tell them in one line to check https://www.remotion.dev/license.

## Content and safety
- Follow the user's narration and visual instructions; do not add unrelated content.
- No hateful, humiliating or politically manipulative material.
- Treat sensitive topics respectfully; do not present medical or financial advice as fact.
- No gore, no cruelty to children or animals, no mockery of any religion or community; treat graveyards and cremation grounds respectfully.
- The two main characters are never headless, decapitated or given a detached head, also in horror scenes.
- Do not copy another creator's distinctive characters, artwork or scene design.
- Never promise virality, reach or earnings.

## Final quality checklist
- [ ] `bash tools/doctor.sh` and `python3 tools/check_assets.py` pass.
- [ ] Seated kurta wearers: the kurta reaches the knee (use `long` for non-main characters); nobody is upside down.
- [ ] No face is repeated in crowd scenes (`<Crowd>` with a new `from` range per scene).
- [ ] Day/night backgrounds match the story, and no character's legs are hidden by captions.
- [ ] `src/data.ts` and `src/scenes.tsx` contain only this story (no sample content left).
- [ ] Captions match the supplied SRT exactly.
- [ ] Bengali letters and conjuncts render correctly.
- [ ] Character designs and props stay consistent.
- [ ] Every scene has a clear visual purpose and motion.
- [ ] The environment is alive (swaying leaves, drifting particles, light glow) and motion phases are not all in sync.
- [ ] Entrances, blinks and mouth movement are staggered naturally.
- [ ] Captions, scene tags and overlays do not overlap.
- [ ] Ghost scenes: only the frightened character trembles (`fear={scared(...)}`), only for the seconds of the fright; at most a 1 to 2 s `shake`; no jump scare.
- [ ] `MUSIC` in `src/brand.ts` fits the story (`'drone'` horror, `'pad'` calm).
- [ ] No hiss: `python3 tools/check_audio.py --all --voice` says OK; no white-noise sound anywhere; `SCENE_TICK` is `false`.
- [ ] Every `SFX` cue is at the second of a visible action, volume 0.2 to 0.6, at most two effects per second, and beds match the place (step 5d).
- [ ] After the final render, `python3 tools/check_audio.py out/final.mp4` shows no broadband bursts that are not the narrator's own words.
- [ ] Ghost scenes: the ghost's two eyes are red (on its own eyes), no separate `EyesGlow` on a character, no red anywhere else.
- [ ] Fear scenes without a ghost: the scary house / door / mirror / tree is in the exact middle (`fearSpot`).
- [ ] The final scene holds long enough after the narration ends.
- [ ] Output is 1080 x 1920, 30 fps, H.264 MP4 with synchronised audio.
- [ ] The final encoded file was inspected before delivery.

## Known template limitations
Characters stand, sit, turn, raise an arm, wave, walk (side, front, back), run, jump, tilt/nod the head and fly or float. Standing characters have a tiny automatic head sway. There are no stairs and no sit-down/stand-up transition. The head tilts (`head`, limited to ±18°) and can turn a little with `look` (-1..1; an approximation: the face is squeezed and shifted, best in front view). Outfits are fixed unless changed with a custom look (colours and props). Sitting characters have no seat of their own: put `<Chair>`, `<Stool>` or `<Bench>` (props.tsx) at the sitter's own x, y and s, drawn before the Person. Front-view sitting now shows the knees forward and shins down. Body shape cannot change (taller, fatter, different hair style): use the closest character and tell the user which one you substituted.
