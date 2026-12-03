# Extending the template

Add something new only when the story truly needs it and the existing characters, custom looks, scenery or sounds cannot cover it. Never edit `src/chars.generated.ts` by hand; it is rebuilt by the tools. Tell the user briefly in Bengali what was added.

Contents: new character, new roles or colours, new sound effect, find what is missing, new place/object/background, new scene helper.

## New character (closest-match clone)
1. Pick the closest library character (`python3 tools/new_char.py --list` shows every character and its colour roles).
2. Run, from the project root:
```bash
python3 tools/new_char.py rickshaw-driver --from bearded-man --title "Rickshaw driver" \
  --skin '#8a5a3a' --shirt '#f4efe0' --pants '#3b7a57'
```
Options: `--skin --shirt --pants --hair --shoes --cap --border --blouse --body` (only roles the source has), `--map '#old=#new'` for an exact hex (the only option for `petni`, `brahmadaitya`, which have no roles), `--force` to overwrite. Name: lowercase letters, digits, hyphens.
3. The tool copies the SVG with the same rig (all mouths, expressions, views, walk, fly), recolours it, registers it in `src/roles.json` and rebuilds `chars.generated.ts`. Use it as `{...CAST['rickshaw-driver']}`; add props (`glasses`, `mustache`, `lungi`, `long`) with normal Look props.
4. Check it in a still (front, side and back view) before using it in scenes. A change of body shape (taller, fatter, different hair style) is not possible this way: use the closest shape and say so.
Use a per-scene Custom look instead when the character appears in only one or two scenes.

## New roles or colours on an existing character
Add the role to that character in `src/roles.json` (`{"c": ["#hex", ...], "parts": ["leg-"]}`; `c[0]` is the base colour, the others are its shades; `parts` limits it to rig parts whose name starts with those words). Roles for new keys also need the key added to `ROLE_KEYS`/`LOOK_KEYS` in `src/figures.tsx`.

## New sound effect
`node tools/new_sfx.mjs --list` shows the ready presets: `cricket` (jhinjhi), `howl` (shiyal), `hoot` (pencha), `creak` (dorja), `footstep`, `heartbeat`, `whisper` (soft low murmur voice, NOT hiss), `bell` (ghonta), `thunder`, `stinger` (low hit; jump scares are not used), `knock`, `wind`, `drone` (dark bed, `--dur` seconds), `drip`, `chain`. Generate what you need (`node tools/new_sfx.mjs howl hoot stinger`, or `all`) and use `['name', second, volume]` in `SFX` in `data.ts`; beds (`drone`, `wind`, `cricket`) go in `Video.tsx` as extra `<Audio>` at volume 0.08 to 0.15 (add `loop` if shorter than the video).
For a sound with no preset: `node tools/new_sfx.mjs custom NAME --freq 220 --dur 1.2 --decay 4 --noise 0.3 --sweep -120` (the noise part is low-passed automatically), or add a new recipe to the `P` table in `tools/new_sfx.mjs`. Keep everything procedural; no copyrighted audio.

**Noise-free rule (v51).** Never put raw `rnd()` (white noise) into a sound: on a phone it is heard as a harsh "sha sha" under the narration. Build sounds from tones, or from noise that goes through `lpn(hz)` (low-passed below about 1 kHz) or the resonant `svf()` band-pass (both are at the top of `tools/new_sfx.mjs`). Thuds need a part above 150 Hz (phone speakers cannot play lower). After making or editing ANY sound run `python3 tools/check_audio.py --all`; a sound reported as `FAIL ... hissy` must not be used. For narration longer than 66 s, raise `dur` of the `pad` block in `gen-sfx.mjs` (or use `drone --dur`).

## Find what is missing
`python3 tools/check_assets.py` scans `scenes.tsx`, `kit.tsx`, `data.ts` and `Video.tsx` for characters, props, effects and sounds that are used but do not exist, and prints the exact command that creates each. Run it after writing the scenes and again after creating the missing pieces; it must end with "OK".

## New place, object or background
Anything the story needs that `src/props.tsx` lacks (a mosque, a boat, a bridge, a rice field, a bus stop, a hospital room, a school, a market...). First try to combine existing pieces. Otherwise:
```bash
python3 tools/new_prop.py Nouka --kind prop --desc "village boat"                  # one object: <P.Nouka x y s f />
python3 tools/new_prop.py MosjidNight --kind background --desc "mosque at night"   # full canvas: <P.MosjidNight f />
python3 tools/new_prop.py GlassCrack --kind effect --desc "cracking glass overlay"   # mood overlay in fx.tsx
python3 tools/new_prop.py --list                                                    # everything that exists
```
The tool appends a stub to `src/props.tsx` (below the ADDED PIECES marker). Replace the TODO with real SVG: flat shapes, palette colours from `theme.ts`, outline `OL`, ground at y = 0 with negative y going up, no images or external fonts, light motion through `f`. A background should reuse `Sky`, `Ground`, `Fog` and the existing pieces. Then run `npx tsc --noEmit`, render a still of a scene that uses it, and look at it before building the rest. Use it consistently in every scene of that place. If one scene needs a one-off decoration, draw it inside that scene instead.

## New scene helper
Reusable foreground items tied to a story (a desk, a prop in a character's hand) go in `src/kit.tsx`; story-specific scenes go in `src/scenes.tsx`. Run the TypeScript check and render stills afterwards.
