# Template API reference

Read this before writing scenes. Contents: scene timing, characters and speech, custom looks, data conventions.

## Scene timing
A scene receives `{t0, dur}`. `useT(t0)` provides local frame `f`, absolute time `t`, and `lf(sec)` for converting an absolute second to a local frame. Use the template's spring helpers for animation.

## Characters and speech
Characters are rigged SVGs (head, torso, arms, legs; 6 eye expressions; 10 mouth shapes; front, side and back views). Draw them with `<Person>` (or `<Char>`, same props) from `figures.tsx`:

```tsx
<Person x={150} y={560 + breathe(f)} s={0.8} {...CAST['woman-saree']} blink={blinkAt(f)} mouth={mouthOpen('mina', t)} />
```
- Placement: for standing or walking characters at `s` 0.8 use hip `y` about 520 (sitting at a desk: about 560). A hip `y` of 600 or more puts the legs under the caption box.
- `char`: library name (use `{...CAST['name']}` or a preset such as `TANVIR`). `x` = body centre, `y` = hip height, `s` = size, `flip` = face left.
- `pose`: `'sit'` (default for `Person`) or `'stand'`. `view`: `'side'` (default, faces right), `'front'`, `'back'`.
- `mouth` (speaking: pass `mouth={mouthOpen('who', t)}`; it returns a mouth shape such as `'A:0.9'` (shape + how wide it opens) that follows the real voice: vowel shape, syllable loudness and lip closure for m/b/p come from `src/vis.json`; or `false` when silent. `mouth` also accepts a plain shape (`'O'`) or `'O:0.8'`; the head nods about 1 degree on wide vowels while the character speaks), `smile`, `sad`, `tears` (kanna: `tears` or `tears="heavy"`, a few small tears roll down the cheeks; sets sad eyes/mouth unless `expr` is given), `blink` (blinking is automatic and irregular per character; `blink={blinkAt(f)}` is ignored, `blink="off"` disables it), or exact control with `expr` (`neutral|blink|happy|sad|angry|surprised`) and `mouthShape` (`rest|smile|sad|A|E|O|U|MBP|FV|shout`).
- `arm='raise'` or `hand={[x,y]}` moves the near arm toward a point (shoulder is at `[0,-160]`; `[150,-62]` reaches a desk).
- `walk` makes the character walk: legs and arms swing in opposition and the hips dip with each step. Use side view (the default) and `pose="stand"`. Combine it with `walkTo()` from `kit.tsx`, which moves the character between two x positions and eases the walk in and out:

```tsx
const w = walkTo(t, 90, 430, 1.0, 4.0);   // from x=90 to x=430 between second 1.0 and 4.0
<Person x={w.x} y={520 + breathe(f)} s={0.8} {...CAST['man-kurta']} pose="stand" walk={w.walk} flip={w.flip} mouth={mouthOpen('tanvir', t)} />
```
`walk` is `true` for a full cycle or a number 0..1 for a partial one; `walkSpeed` (default 1.1) sets cycles per second. The character can talk while walking. Walking to the left sets `flip`; before `start` and after `end` the character stands still. `walk` works in all three views and for every character; ghosts without legs would glide with a gentle float and swinging arms instead. For walking **towards the viewer** (front view) or **away from the viewer** (back view) use `walkPath()`, which also changes the size with distance:

```tsx
// walks towards the viewer: starts small and far, ends big and near
const w = walkPath(t, { x: 270, y: 380, s: 0.5 }, { x: 270, y: 560, s: 0.9 }, 1.0, 4.5);
<Person {...w} {...CAST['woman-saree']} pose="stand" />
```
`walkPath` picks the view itself: mostly sideways = side view (flipped when going left), moving down the screen = front view, moving up the screen = back view. Keep `s` between about 0.5 (far) and 0.9 (near) so the character stays inside the safe area.

**Simplest way (any road): `<Road dir="across|ahead" />` + `walkOn(t, dir, from, to, start, end)`, same `dir` for both.** The character always walks in the direction of the road: road left <-> right = character left <-> right (flips when going left); road towards the viewer = front view getting bigger, going away = back view getting smaller.
```tsx
<Road dir="across" />   const w = walkOn(t, 'across', 60, 480, 1.0, 5.0);   // left -> right (480, 60 = right -> left)
<Road dir="ahead" />    const w = walkOn(t, 'ahead', 640, 760, 1.0, 5.0);   // comes towards the viewer (760, 640 = walks away)
<Person {...w} {...TANVIR} pose="stand" />
```
For 'across' the numbers are x positions; for 'ahead' they are foot positions (630 far .. 770 near). Optional `{ lane: -0.4 }` puts the character on the left side of an 'ahead' road. `check_assets.py` warns when the walk and the road do not match.

**Road (`<Path />`, `VillagePath`, the eerie path backgrounds):** the road runs from the horizon (y 606) towards the viewer, so the character must walk ALONG it, never sideways. Use `walkRoad()` from `kit.tsx`; it keeps the character on the road, picks front view (coming towards the viewer, getting bigger) or back view (walking away, getting smaller) and sets `s` and hip `y` itself:
```tsx
const w = walkRoad(t, { feet: 640, lane: -0.4 }, { feet: 760, lane: -0.4 }, 1.0, 5.0); // comes down the road
const w2 = walkRoad(t, { feet: 760 }, { feet: 640 }, 1.0, 5.0);                          // walks away up the road
<Person {...w} {...TANVIR} pose="stand" />
```
`feet` is the y of the feet (630 far .. 770 near), `lane` is -1 (left edge) .. 1 (right edge). **Road across the screen (left <-> right):** draw `<RoadAcross />` (or the background `VillageRoad`) and walk with `walkAcross(t, fromX, toX, start, end)`: side view, flips when going left, feet stay on the road. Example: `const w = walkAcross(t, 60, 480, 1.0, 5.0); <Person {...w} {...TANVIR} pose="stand" />`. A character may also stop and talk on the road with `mouth={mouthOpen('who', t)}`. Use `walkRoad()` only for the road that runs towards the viewer (`Path`).

Only use `walkTo()` (sideways) when the ground is flat with no road, or when the road is drawn horizontally.
- `fly` makes any character fly or float: the body rises and hovers with a gentle bob, a shadow appears on the ground, legs trail behind and arms float out. Ghosts (`petni`, `brahmadaitya`) look best, but every character can fly. Use `flyTo()` from `kit.tsx` for take-off, flight and landing:

```tsx
const w = flyTo(t, { x: 90, y: 520 }, { x: 440, y: 400 }, 1.0, 4.0);   // rises, flies, lands
<Person x={w.x} y={w.y} s={0.8} {...CAST['petni']} pose="stand" fly={w.fly} lean={w.lean} flip={w.flip} />
```
`fly` is `true` for a constant hover or a number 0..1 for a partial lift; `flyHeight` (default 70) sets the hover height; `lean` tilts the body forward. `flyTo(..., { land: false })` keeps the character hovering after `end`. Flying works in side, front and back view, and a flying character can talk. If both `walk` and `fly` are set, `fly` wins.
- `<Mini>` draws a small front-view crowd member from the same library (`char` optional).

## Crowds (unique people)
`<Crowd n from f />` (in `kit.tsx`) draws `n` people in rows, back rows smaller and higher, front rows bigger and lower, and **every person has a different look**. `crowdLooks(n, from)` returns the same looks as data (`Partial<PersonP>[]`, spreadable on `<Mini>`/`<Person>`), made from the 6 library bodies recoloured (skin, shirt, trousers or lungi, hair, glasses, moustache, long shirt, cap, saree border and blouse). The index -> look mapping is one-to-one, so person numbers never give the same look twice, neighbours always have different bodies, and the same `(n, from)` always gives the same people.

```tsx
<VillageRoad f={f} />
<Crowd n={12} from={0} f={f} />                    // scene 1: people 0..11
<Crowd n={9} from={12} f={f} excite />            // another scene: people 12..20, all new faces
const l = crowdLooks(1, 40)[0]; <Person x={300} y={520} s={0.8} {...l} />   // one new face as a speaking extra
```
Props: `x0`/`x1` (left/right limit, default 45..495), `horizon` (y of the ground's top edge, default 606 = the standard `Ground`; the back row's feet are always put at least 16 px below it, default 24 px, so nobody floats in the sky; give the real horizon if a background uses another `Ground y`), `feetBack`/`feetFront` (y of the feet of the back and front row, default horizon+24 / 688; keep the front row at 690 or less so legs stay above the captions). Every person gets a soft ground shadow under the feet, `sBack`/`sFront` (sizes 1.15 / 1.8), `excite` (jumping instead of gentle breathing). Place scenery that the crowd looks at behind it and keep the centre free when a ghost is the focus. Crowd members never speak; use a separate `<Person>` for a speaker.


## Custom looks (recolour and props)
Every library character can be restyled with these props (role colours: not `petni`/`brahmadaitya`, see below) on `<Person>` / `<Char>` / `<Mini>`; nothing has to be drawn by hand. `Look` (exported from `figures.tsx`) has:

| Prop | Effect |
| --- | --- |
| `skin`, `shirt`, `pants`, `hair`, `shoes` | role colours (hex). `shirt` = main garment (kurta, shirt, dress, saree body), `pants` = legs garment |
| `cap` (boy-cap), `border` and `blouse` (woman-saree) | extra roles for those characters |
| `colors={{ '#7ec8f0': '#c0392b' }}` | recolour any exact hex used in the SVG; wins over the roles |
| `glasses` | `true` or a colour; front and side view (the `old-man` already wears glasses) |
| `mustache` | `true` (hair colour) or a colour; front and side view |
| `headless` | removes the head and leaves a neck stump (supporting characters only; ignored for `man-kurta` and `woman-saree`; face props are skipped) |
| `lungi` | colour or `true` (grey): lower garment. Standing characters get a skirt; walking or sitting characters just get legs in that colour |
| `bareLegs` | `true` with `lungi`: a standing character shows bare legs in the skin colour below the lungi hem (default of `lomba-dari-buro`) |
| `long` | long shirt hem for standing characters (uses the `shirt` colour) |

Roles are listed per character in `src/roles.json`; shading is kept (a darker or lighter variant of the old colour becomes a darker or lighter variant of the new one). Not every character has every role (for example dresses have no `pants`). `petni` and `brahmadaitya` have no entries in `roles.json`, so the role props (`skin`, `shirt` ...) do nothing for them; recolour those two with `colors={{ '#hex': '#hex' }}` (exact hexes from their SVG) instead.

```tsx
// define the look once in kit.tsx and reuse it in every scene
export const UNCLE: Partial<PersonP> = { char: 'man-kurta', skin: '#8a5a3a', shirt: '#f4efe0', lungi: '#3b7a57', long: true, mustache: true, hair: '#555' };
<Person x={150} y={520} s={0.8} pose="stand" {...UNCLE} mouth={mouthOpen('uncle', t)} />
```
Presets can still be spread together with `walk`, `fly`, `expr` and so on. If a story needs a role the library lacks, make a new named character with `tools/new_char.py` (see **Extending the template** below) instead of hand-drawing one.

Define speaker intervals in `SPEAK` (draft them with `python3 tools/srt_to_speak.py <srt> public/voice.mp3`); the template's `mouthOpen()` also uses the generated lip-sync data (`src/vis.json` and `src/rms.json`, both made by `tools/make_rms.py`) so the mouth stays still in silence and follows the real syllables while speaking.

## Data conventions
- `CAPS`: `{s, e, t, who?}`; use `{word}` for highlighted words and `\n` for a deliberate line break.
- `SCENE_TAGS`: `{s, e, tag}`; concise Bengali labels.
- `SFX`: `[file, second, volume]`; use only available sound files. The second must be the exact second of the visible action (door opens, foot lands, hand knocks); volume 0.2 to 0.6 (the voice is 1). `SCENE_TICK` in `src/brand.ts` (default `false`) adds a blip at every scene change; leave it off.

Check the bundled `kit.tsx` and example scenes for exact component signatures before changing implementation details.

## Natural motion: running, jumping, head, waving, camera pan and parallax
Characters (`<Person>`):
- `run` (true or 0..1): like `walk` but faster, bigger swing, leans forward. Use with `walkTo()`: `run={w.walk}`.
- `jump` (design px above the ground): use `hopArc(t, start, dur, h)` from `kit.tsx`, e.g. `jump={hopArc(t, 6.9, 0.5, 40)}` for a fright jump. A shadow appears on the ground and the near leg tucks.
- `look` (-1..1): turns the head left/right (face squeezed and shifted; best in front view). Seats: `<Chair x y s view flip />`, `<Stool>`, `<Bench w>` from props.tsx, same x, y, s as the sitter, drawn before the Person.
- `head` (degrees, clamped to ±18): tilts the head, positive = nod forward, negative = look up. Use for fear, thinking, listening. `idle={false}` turns off the tiny automatic head sway.
- `hand={waveHand(t)}`: waves. The head cannot turn to another direction (2D rig).

Camera and depth (`chrome.tsx`):
- `<Stage pan={[from, to]}>` slides the camera sideways over the scene (design px, keep |pan| <= 40; positive = camera moves right). The stage zooms in just enough that no empty edge shows. It combines with `push`.
- `<Stage shake={[fromFrame, toFrame, amp?]}>` makes the whole picture tremble gently. Use it ONLY for a 1 to 2 s burst at the moment a character gets frightened, never for the whole scene. Frames are local to the scene (`T(sec)` works), `amp` in design px: 1.4 default (barely visible), 2.5 at most. It eases in and out and zooms in a hair so no edge shows. Combines with `push` and `pan`.
- `<Person fear={scared(t, start, end)} />`: that one character trembles (body and head) from `start` to `end` seconds and is still otherwise. `scared` is in `kit.tsx`. This is the main way to show fear; nobody else in the scene moves.
- `<Layer depth={d}>` wraps background pieces so they move at different speeds when the camera pans: 1 = with ground and characters, 0.6 = trees/houses, 0.15 = sky, 0 = fixed to the screen. Without `pan`, layers do nothing.
```tsx
<Stage dur={dur} pan={[0, 28]}>
  <Layer depth={0.15}><P.Sky kind="night" f={f} /></Layer>
  <Layer depth={0.6}><P.Tree kind="mango" x={50} y={570} s={0.9} f={f} /><P.Ghorbari kind="mud" x={300} y={590} s={0.9} f={f} /></Layer>
  <P.Ground />
  <Person ... />
</Stage>
```
`VillageNight` etc. are single pieces; to get parallax rebuild the place from its parts as above.

## Lying and waking up (v34)
`pose="lie"` + `lie` (1 = flat, 0 = sitting up) on `<Person>`; helpers `wakeUp(t, start, end)` and `lieDown(t, start, end)` in `kit.tsx`; props `<Khat>` and `<Kombol>` in `props.tsx`. See `references/characters.md` ("Lying in bed and sitting up") for the full example.


## Phone call helpers (kit.tsx)
- `phoneTalk(who, t, hold?, lead?, tail?)` -> 0..1 for `phone` of a `<Person>`: phone at the ear only while `who` speaks (from `SPEAK`), see `references/characters.md`.
- `phoneUp(t, start, end)` -> 0..1: phone at the ear between two seconds.


## Turn / look helpers (kit.tsx)
- `turnTo(t, start, end, from = 0, to = 1)` -> 0..1 for `turn` (whole body turns round, stays turned).
- `lookDuring(t, start, end, ramp = 0.3)` -> 0..1 for `lookAmt` / `lookBack` (look only between start and end).
- `<Person lookAt={[x, y]} lookAmt={lookDuring(t, 5, 7)} />`, `<Person lookBack={lookDuring(t, 3, 4.5)} />`, `<Person turn={turnTo(t, 4, 4.8)} />`. See `references/characters.md`.


## Motorcycle (v-new)
`P.Motorcycle` (src/props.tsx, side view facing right, `flip` faces left). Give it the SAME `x`, `y`, `s` as the rider and draw the rider after it:
```tsx
const x = -90 + u * 720, y = 705 - 128.3 * 0.918;   // u = 0..1 progress across the scene, feet line 705
<P.Motorcycle x={x} y={y} s={1} spin={f * 22} />
<Person {...CAST.rahim} x={x} y={y} s={1} pose="sit" view="side" />
```
`spin` is the wheel angle in degrees (use `f * 22` for a moving bike). The bike is built about 2.1x the Chair size so it matches a rider of s=1. In auto mode a scene with `"ride": true` and one cast member does this for you.
