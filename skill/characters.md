# Characters and ghosts

Contents: character library, size table, Bangla ghosts and the `headless` look.

## Character library
All characters live in `public/characters/<name>.svg` and share the same rig, so **everything works for every character**: talking (10 mouth shapes), blinking, 6 expressions, front/side/back views, sitting, standing, raising an arm, and walking (see `walk` above). They are converted into `src/chars.generated.ts` by `python3 tools/build_chars.py` (already run; run it again only if an SVG is added, replaced or edited).

`man-kurta` and `woman-saree` are the **main characters**: use them for the lead male and lead female roles. The others are supporting characters.

| Name | Look | Good for |
| --- | --- | --- |
| `man-kurta` | **MAIN** bearded man, sky-blue kurta | main male lead |
| `woman-saree` | **MAIN** green saree, red blouse, long braid | main female lead |
| `bearded-man` | bearded man, green shirt, navy trousers | friend, father, villager |
| `boy-cap` | boy, red cap, yellow shirt, jeans | child, young friend |
| `old-man` | white beard, glasses, blue shirt | elder, uncle, grandfather |
| `lomba-dari-buro` | **light-brown (fairish) skin**, full white hair on the head, long face, very long pointed white beard, white moustache and brows, cream panjabi (placket + buttons), white lungi, brown leather shoes (juta) | village elder, pir/huzur, wise old man |
| `sele-25` | **young man, 25**: trimmed beard, 10% slimmer eyes, 10% smaller pupils, fuller cheeks (+10%), longer flatter (snub) nose, 10% bigger lips, white round glasses (baked in), olive (jolpai) short-sleeve round-neck genji, dark navy trousers, brown shoes; about 4% shorter than the main man | young friend, brother, village youth, second male lead |
| `buri` | **old woman (v50)**: short grey hair (only a little shows at the forehead), dirty dull-beige saree with muddy brown hem and stains, long-sleeve blouse, saree anchol over the head (front: hood framing the face; side: cloth reaches the forehead; back: head covered, cloth falls down the back), white eyebrows and white eyelashes, lip colour 80% paler (blended toward skin), rounder face (+10%), eyes 20% smaller, pupils 15% smaller, light wrinkles | grandmother, village old woman (buri), beggar/poor old woman |
| `girl-purple` | short hair, purple dress | young girl |
| `petni` | pale ghost woman, white saree with red border, long black hair | female ghost |
| `brahmadaitya` | grey-blue ghost, sacred thread, white dhoti | Brahmadaitya |
| `bhoyonkor-bhut` | **very scary** grey-green ghost: glowing red eyes in black sockets, blood tears, sharp-toothed wide mouth, stringy hair over the face, ragged bloody shroud | horror scenes, the main ghost |
| `bhoyonkor-chele-bhut` | **very scary male ghost**: corpse-green skin, ribs showing, glowing red eyes in black sockets, blood tears, cracked skull, sharp-toothed wide mouth, messy full head of hair (no tuft), torn bloody dhoti | horror scenes, male ghost; pair with `bhoyonkor-bhut` |

Presets in `kit.tsx`: `TANVIR` = `man-kurta`, `MOTHER` = `woman-saree`, `SHUVO` = `boy-cap`, `CHACHA` = `old-man`, `FATHER` = `bearded-man`. For any other character use `{...CAST['name']}`. Put the main characters in the lead roles and use supporting characters for everyone else.

## Size table (read this before choosing `s`)
Every character SVG is pre-scaled, but **not by the same amount**. `scale` is stored in `src/chars.generated.ts`. Using `s={0.8}`, a character with scale 0.6963 fills about 33% of the frame height; multiply that by the factor below for the others.

| Character | scale | Relative height | Tip |
| --- | --- | --- | --- |
| `bearded-man` | 0.7311 | x1.05 | slightly taller than the main man |
| `man-kurta` (MAIN) | 0.7102 | x1.02 | `s` 0.8 is fine |
| `petni`, `brahmadaitya`, `bhoyonkor-bhut`, `bhoyonkor-chele-bhut` | 0.6963 | x1.00 | reference size |
| `old-man` | 0.6754 | x0.97 | |
| `lomba-dari-buro` | 0.7311 | x1.05 | same body as `bearded-man`, taller than the main man |
| `sele-25` | 0.68 | x0.98 | a little shorter than the main man (`man-kurta`) |
| `woman-saree` (MAIN) | 0.6476 | x0.93 | about 7% shorter than `man-kurta`; this is intended |
| `girl-purple` | 0.5710 | x0.82 | young girl |
| `boy-cap` | 0.5570 | x0.80 | child |

When two characters stand side by side, keep the same `s` for both and let the table create the natural height difference. Do not raise `s` above 0.9 to compensate. Characters created with `new_char.py` keep the scale of the character they were cloned from.

## Bangla ghosts and the `headless` look
Presets in `kit.tsx`, all built from library characters: `SKONDHOKATA` (headless man built from `bearded-man`: the `headless` look prop removes the head and leaves a neck stump; face props are skipped). **The two main characters `man-kurta` and `woman-saree` must never be headless, decapitated, or have a detached head**; the code ignores `headless` for them. Use a supporting character for every headless or head-removed role, and keep the main characters' heads attached in every scene (also in horror scenes). Other ghosts: `petni`, `brahmadaitya`. Any character can `fly`, so ghosts hover with `fly`/`flyTo()`.


## Neck and collar (v14)
Every human supporting character (`bearded-man`, `boy-cap`, `old-man`, `girl-purple`) has the same shaped neck as the main characters: tapered neck with side shading, chin shadow, and a shirt collar in front, side and back views (`girl-purple` gets a round dress neckline). Done by `python3 tools/add_neck_collar.py` followed by `python3 tools/build_chars.py`; it is idempotent. Ghosts are unchanged. A long beard (`bearded-man`, `old-man`) hangs over the front collar, which is intended.

## Hands with fingers (v15)
Every character has hands with four separate fingers and a thumb (front view), a knuckle-line back of the hand (back view) and layered fingers with a forward thumb (side view), replacing the old round blob. Done by `python3 tools/add_fingers.py` followed by `python3 tools/build_chars.py`; idempotent. Fingertips hang about 28 units below the wrist, so a `hand=` target is reached by the wrist, with the fingers just beyond it.

## Feet and shoes (v16)
Every character has real feet instead of the flat oval. `man-kurta`, `bearded-man`, `boy-cap`, `old-man` and `girl-purple` wear shoes (toe cap, sole, laces, or a strap for the girl); `woman-saree`, `petni` and `brahmadaitya` are barefoot with five separate toes (big toe on the inner side). Front-view feet are 30% narrower and side-view feet 30% shorter (`SLIM` / `SHORT` in `tools/add_feet.py`); the bare side foot is one continuous outline with the big toe joined to the foot. Done by `python3 tools/add_feet.py` followed by `python3 tools/build_chars.py`; idempotent.

**v18 - girl-purple front view.** `python3 tools/fix_girl_front_feet.py` (then `python3 tools/build_chars.py`) gives her a real front foot: the leg tapers to an ankle, the instep is skin, and the Mary-Jane shoe has a toe box, toe-cap seam, instep strap with the buckle on the outer side, a sole with thickness, and the toes splayed 6 degrees outwards. Side and back views are unchanged. Idempotent.

**v18 - woman-saree (main female) and petni front view.** `python3 tools/fix_woman_front_feet.py` (then `python3 tools/build_chars.py`): the leg tapers to a slim ankle, the foot widens to the ball with an instep highlight and tendon hints, and five squarish, rounded-bottom toes sit in a gentle arc (big toe biggest and on the inner side, each toe with a small nail), splayed 6 degrees outwards. Side and back views are unchanged. Idempotent.

**v18 - side view leg order.** `girl-purple` and `petni` had the near leg drawn on top of the dress in the side view. `python3 tools/fix_side_leg_order.py` (then `python3 tools/build_chars.py`) draws it behind the torso, like `woman-saree`, so the leg comes out from under the hem. Idempotent.

**v18 - longer side feet.** In the side view every foot and shoe is 18% longer from heel to toe (`python3 tools/lengthen_side_feet.py [factor]`, then `python3 tools/build_chars.py`). Only the length changes: the foot group is stretched along x about the heel, so the heel stays under the leg, the sole stays on the ground and the height is unchanged. Front and back views are untouched. Idempotent (`data-len` marks lengthened feet); to change the factor, restore the original SVG first.

## Recolouring the new parts
`figures.tsx` recolours by exact hex match against `src/roles.json`. The tools `add_neck_collar.py`, `add_fingers.py` and `add_feet.py` register every extra shade they draw (via `tools/_roles.py`), so changing `skin`, `shirt` or `shoes` also recolours the neck, collar, fingers and feet. If you add a new part with new shades, register them the same way.

## Face style (v12.1, eyes; brows and lips replaced in v13, see below)
Human-like faces: almond eyes with iris, pupil, highlight and thick upper lash; a separate profile eye (forward-looking iris, lash flick) and arched brow in the side view; a soft nose in the front view; and a real face profile in the side view (forehead, short rounded nose, lips, chin, mouth moved to the lip line). After editing a character SVG run `python3 tools/build_chars.py`.

Front view faces are 2% longer than the raw SVG (`FRONT_FACE_LONG = 1.02` in `src/figures.tsx`, vertical stretch from the neck base at y=-300). Change that one number to adjust (1.03 = 3%); no `build_chars.py` run needed.

Front-view eyes are small pointed almond ("potol-chera") eyes: the eye group uses `scale(0.84 0.64)`, the iris group inside it `scale(0.85 1.12)` so the iris stays round. Edit those numbers in `public/characters/*.svg` and run `python3 tools/build_chars.py` to change eye size or flatness.

`woman-saree` side view: hair is open and loose and full (no braid): swept back from the forehead over the back half of the ear (front half of the ear visible, no lock in front of it) and falling in a wide wavy mass down the back to the hip (`woman-saree-side-hair` in the SVG). Front and back views are unchanged.


## Tears / crying (v12.2)
`tears` on `<Person>` makes a few small tears roll down the cheeks, very subtle: a tiny bead at the lower lid, then ONE small drop per eye that rolls down the cheek, falls off the jaw and fades, then a long pause. Works for every character and for front and side view (not back view), moves with head tilt / turn.

```tsx
<Person {...MINA} tears />                      // quiet crying ('soft'): sad eyes + sad mouth are set automatically
<Person {...MINA} tears="heavy" />              // sobbing: 2 drops per eye, shorter pauses, small head shudder (still subtle)
<Person {...MINA} tears mouth={mouthOpen('mina', t)} />   // crying while speaking: the mouth follows the voice, tears keep running
<Person {...MINA} tears expr="angry" />         // an explicit expr / mouthShape always wins
```
Switch it on only for the seconds the character cries, e.g. `tears={t > 12.0 && t < 18.5}`. Tear drawing lives in `src/tears.ts` (colours `#b9e4ff` / `#4f9fd4`, speed `P`, drops per eye `N`); eye and mouth positions are read from the character SVG, so new characters made with `new_char.py` get tears too.


## Human brows and lips (v13)
Every character has human-style eyebrows and lips (reference: a realistic cartoon woman in saree, front and side view).

* **Eyebrows:** a filled, tapered, arched brow (thicker at the inner end, thin tail) instead of a plain stroke. Each expression (neutral, happy, sad, angry, surprised, blink) keeps its own brow angle. Thickness per character is `BROW_W` in `tools/restyle_face.py` (women finer, men / old man fuller).
* **Lips:** all 10 mouth shapes (`rest smile sad A E O U MBP FV shout`) are drawn as upper lip with cupid's bow, fuller lower lip, mouth line and a soft highlight; open mouths show teeth and tongue. Lip colour per character: `LIPS` in `tools/restyle_face.py` (pink for woman-saree and girl-purple, natural tones for men, dark red for petni, muted mauve for brahmadaitya). Men's lips are a little thinner (`LIP_FULL`).
* **Side view:** the lips sit ON the face profile (small red upper lip, lower lip, mouth line going into the face), and the mouth opens as a dark wedge between the lips, like the side reference.
* To change a colour or thickness: edit the numbers at the top of `tools/restyle_face.py`, restore the character SVG (or use a fresh copy of the skill), run `python3 tools/restyle_face.py` and then `python3 tools/build_chars.py`. The script skips SVGs that already contain `data-style="v13"`.
* `tears` (v12.2) still works: tears start at the eye and run down the cheek.

## Neck and panjabi collar (v14.1)
`man-kurta` and `woman-saree` have a realistic neck: tapered, skin-matched gradient, chin shadow, collarbone lines (Adam's apple on the man), no flat rectangle. `man-kurta` also has a proper panjabi: sloped shoulders, low mandarin collar with V neckline (the collar edge sits just under the chin, higher at the back and lower at the front in side view, so a thin strip of neck stays visible above it in every view), same-fabric placket with stitching and 3 buttons, cuffs, hem line and side slits, back yoke seam. Edit the SVGs, then run `python3 tools/build_chars.py`.

**v19 - woman-saree side bare foot.** `python3 tools/fix_woman_side_foot.py` (then `python3 tools/build_chars.py`): removes the stepped bump at the front of the ankle, slims the ankle, smooth instep to big toe, faint toe lines; foot top extended under the hem (no gap). Length unchanged (x1.18 about the heel). Side view only; idempotent (`data-v="2"`).

**v23 - `bhoyonkor-bhut` (new very scary ghost).** Built from `petni` by `python3 tools/make_horror_ghost.py [--force]` (it runs `build_chars.py`). Same rig, so talk, blink, 6 expressions, front/side/back, walk, fly and sit all work. Use `{...CAST['bhoyonkor-bhut']}`, usually with `fly` and `s` 0.8. Works best with dark, red-tinted scenes and slow movement.

**v24 - `bhoyonkor-chele-bhut` (scary male ghost).** Built from `brahmadaitya` by `python3 tools/make_horror_ghost_male.py [--force]` (it reuses the helpers of `make_horror_ghost.py` and runs `build_chars.py`). Same rig and same scary look as `bhoyonkor-bhut`, so they work as a pair. Use `{...CAST['bhoyonkor-chele-bhut']}`.


**v27 - red ghost eyes.** `petni` and `brahmadaitya` get glowing red eyes automatically, drawn inside the head on the character's own two eyes (`redEyes` prop, `src/eyeglow.ts`). They follow tilt, turn, flip, front/side view and size, vanish while the eyes are closed in a blink, and nothing else on the body is red. `redEyes={false}` turns it off. Never put a separate `<EyesGlow>` on a character.


## Sitting and the kurta (v32)
`pose="sit"`: the thigh points forward at hip height (side view), the shin hangs from the knee, and the near hand rests on the knee (`hand` default `[66, -30]`; use `hand={[128, -126]}` for arms stretched forward). The kurta / shirt reaches the knee while seated: `man-kurta`, `old-man`, `bearded-man` and `boy-cap` always (`long={false}` = off), other characters with `long`. The lap is inserted right before the near arm, i.e. above the torso AND the near leg (in old-man, bearded-man and boy-cap the near leg is drawn after the torso, so a lap placed right behind the torso ended up under the pants) (the lap and the front/back knee hem take the colour of the torso, so `shirt` recolours follow). Front/back view: the hem is cut at the knee and a hem line closes it. Seated `woman-saree` and `girl-purple` keep their own dress shape (not changed).

## Lying in bed and sitting up (`pose="lie"`, v34)
`pose="lie"` (side view only) lays any character on the back: head to the LEFT, face up, legs stretched forward (flip with `flip` to put the head on the right). The `lie` prop sets how far the body is down: `1` = flat on the back, `0` = sitting up in bed with the legs still stretched out. Animate it with `wakeUp(t, start, end)` (lying -> sitting up, slow start, quick middle, soft stop; the near arm pushes into the mattress on the way) or `lieDown(t, start, end)` (sitting -> lying), both from `kit.tsx`:
```tsx
<Khat x={270} y={470} f={f} />
<Person x={300} y={470 - 38} s={0.8} {...CAST['man-kurta']} pose="lie" lie={wakeUp(t, 1.5, 3.5)} mouth={mouthOpen('who', t)} />
<Kombol x={270} y={470} f={f} cover={lie} />
```
The hip `y` is the body's centre line: use the mattress top minus about 38 at `s` 0.8 (about 48 at s 1.0) so the back rests on the sheet. Blinking, speech, `tears`, `expr`, `redEyes` and the head tilt keep working. Ghosts can lie and sit up too. Front and back view fall back to `pose="sit"`.


## Phone call (phone-e kotha bola)
`<Person ... phone={phoneTalk('tanvir', t)} mouth={mouthOpen('tanvir', t)} />` - the near arm bends at the elbow, the palm goes to the ear and a phone is drawn in the hand. Rule: the phone is at the ear ONLY while that character speaks into it. `phoneTalk(who, t, hold = 1.2)` reads the character's SPEAK windows: up 0.35 s before the first word, kept up through pauses shorter than `hold` seconds, down 0.4 s after the last word. For a fixed time window use `phoneUp(t, start, end)`. `phone` itself takes `true` (at the ear), `0` (off: normal arm, no phone drawn) or 0..1 (on the way up). Works standing, sitting, walking (side and front view; in back view the arm just hangs). Do NOT use `hand=` or `arm="raise"` for a call: those are straight-arm rigs and the hand lands above the head. Implemented by `phoneArm()` in `src/figures.tsx` (tune `PH` there: elbow length, stretch and ear target per view).


## Turning and looking (pichone ghora, kono dike dekha)
- `turn` (0..1, `turnTo(t, start, end, from?, to?)` in kit.tsx): the whole body pivots to face the opposite way and STAYS there. Side view goes side -> front -> opposite side, front view goes front -> back (the character is squeezed a little during the pivot). `flip` / `view` describe the facing BEFORE the turn.
- `lookBack` (0..1, side view, `lookDuring(t, start, end)`): head turned over the shoulder to look behind, the body does not move.
- `lookAt={[x, y]}` + `lookAmt` (0..1, `lookDuring(t, start, end)`): look at a scene position. A thing behind a side-view character turns the head back; above / below tilts the head up / down (max about 16 degrees); in front view the face turns left / right. The look lasts only while `lookAmt` is above 0, so animate it with `lookDuring`.
- Use the real coordinates of the thing looked at (the door, the window, the other person).
- **Pupils (v44):** the pupils move inside the eyes (clipped by the eye shape, so they never leave the eye). `lookAt` does it automatically and the pupils lead the head. `eyes={[x, y]}` (each -1..1) moves ONLY the pupils: front view x +1 = viewer's right, -1 = left; side view x +1 = forward, -1 = backward; y +1 = down, -1 = up. Use it for a sideways glance with the head still (suspicion, fear, sneaking a look): `<Person eyes={[lookDuring(t, 4, 5.5), 0]} />`. Closed eyes (blink, happy) show no pupils. Implemented by `gazeEyes()` in `src/figures.tsx` (tune the shift sizes there).
- `phone`, `hand`, `walk` and the other props keep working together with these.


## Mouth opening (v43)
A speaking mouth opens 10% wider than the raw `mouthOpen()` value (`MOUTH_BOOST` in `src/figures.tsx`, upper limit 1.45), so the speaker is easy to tell from a listener on a phone screen. If a story needs it smaller or larger, change `MOUTH_BOOST` there.


## Scared face (v45)
`fear` (0..1, `scared(t, start, end)`) now changes the FACE as well as the trembling, as soon as it is above about 0.25: `expr` 'surprised' (wide eyes), pupils shrunk up to 38%, brows tilted worried (front view, up to 13 degrees), a small 'O' mouth that quivers while the character is silent, and one or two cold-sweat drops sliding down the forehead (`sweatMarkup()` in `src/tears.ts`). Not for crying characters (`tears`), for an explicit `expr`, for the back view or for ghosts (`petni`, `brahmadaitya`, `bhoyonkor-*`). Combine with `lookAt` / `eyes` so the frightened character looks at what scares it.

## Long-bearded old man (v46, `lomba-dari-buro`)
Cloned from `bearded-man` (broad, tall body, full head of hair) with `tools/new_char.py`, recoloured with light-brown skin (`#b98b66`) and white hair/beard/moustache/brows, then edited in the SVG: a long narrow face (front ellipse rx 39, ry 57, side face stretched 1.12), flatter pointed almond "potol-chera" front eyes (`scale(0.95 0.432)`, 20% slimmer), a long pointed white beard that reaches the chest (front and side view), bare skin-coloured feet with toes in the first version (v46; replaced by brown leather shoes in v47-v48, see below), and a panjabi placket with three buttons (front view). It has no glasses and a full head of white hair, so it looks different from `old-man` (glasses, bald top, blue shirt). `CAST['lomba-dari-buro']` (also `LOMBA_DARI` in `kit.tsx`) already includes `long: true` (panjabi hem to the knee) and `lungi: '#f6f6f1'` (white) and `bareLegs: true` (standing: legs below the lungi are skin colour; walking or sitting: legs keep the lungi colour; the bare feet are in the SVG), so use `<Person {...CAST['lomba-dari-buro']} />`; override `lungi`, `shirt` or `skin` for other colours. Default looks of a library character live in `CAST_DEFAULT` in `src/kit.tsx`. The beard hangs over the front placket, which is intended.

## Shoes for the long-bearded old man (v47)
`lomba-dari-buro` now wears plain brown leather shoes (juta) in front, side and back views instead of bare feet. In the side view the foot is only the shoe (no skin ankle sticking out in front of the trouser leg and no curled toe). `CAST['lomba-dari-buro']` still has `bareLegs: true`; the shoes are part of the SVG so they stay on.

## Young man, 25 (v48-v49, `sele-25`)
Made with `python3 tools/new_char.py sele-25 --from man-kurta --pants '#232a3b'` (same body, face and trimmed beard as the main man), then edited in the SVG:
* **Eyes:** front eyes 10% slimmer than the main man (eye shape y-scale x0.9, e.g. `scale(0.84 0.64)` -> `scale(0.84 0.576)`) and pupils/iris 10% smaller in every expression and view.
* **Face:** cheeks 10% wider (face ellipse rx 42 -> 46.2, ears and hair follow), nose longer and flatter/snub (wider tip, wider nostrils; side view: nose group `scale(0.5 1.2)`), lips 10% bigger (each mouth shape is wrapped in `scale(1.1)`).
* **Glasses:** white round frames, baked into the SVG (`data-glasses="1"`) in front and side views, so do not add the `glasses` look prop on top of it.
* **Height:** scale 0.68 instead of 0.7102 (about 4% shorter than `man-kurta`).
* **Genji:** the kurta became a short-sleeve round-neck genji in olive (jolpai) green `#7b8a43` with darker neck/sleeve trims `#5b6830` / `#6a7938` (all registered in `src/roles.json`, so a scene `shirt` colour override recolours them). No placket, buttons or cuffs, hem at the hip so the navy trousers show (a small pelvis block in each leg fills the gap between the legs). Shoes are the main man's brown laced shoes.
Use `<Person {...CAST['sele-25']} />`; override `shirt`, `pants`, `skin`, `hair` or `shoes` for other colours. Run `python3 tools/build_chars.py` after editing the SVG.


## Old woman (v50, `buri`)
Made with `tools/new_char.py buri --from woman-saree` (skin `#d8ab85`, saree `#b9ae99`, border `#6e644f`, blouse `#8f8670`, hair `#d9d9dc`), then edited in the SVG: original long black hair removed; short grey hair only as a thin band under the anchol edge on the forehead; anchol hood over the head in all three views (front: drapes to the shoulders with a border line; side: cloth edge sits on the forehead and the cloth falls behind the shoulder; back: head fully covered, cloth hangs to the mid-back); long blouse sleeves to the wrist; slimmer, straighter saree skirt; soft brown stains (`#5b4a33`, low opacity) on the saree and cloth; front face 10% rounder (longface transform `scale(1.056 1.0)`); front eyes `scale(0.8)` (20% smaller), side eyes `scale(0.72)`, pupils 15% smaller. Use `<Person {...CAST['buri']} />`; the saree (`shirt`), `border`, `blouse` and `skin` colours can be overridden per scene. Same scale as `woman-saree` (0.6476). Rebuild with `python3 tools/build_chars.py` after editing the SVG.


## v50 - hair behind the body, no tip (bindi)
`python3 tools/fix_hair_back_no_bindi.py` (then `python3 tools/build_chars.py`): `petni` and `bhoyonkor-bhut` had the long hair falling over the chest in the front view; the long fall is now drawn behind the body (first element of the front rig) and only the hair around the head stays in the head group. The red/dark forehead tip (bindi) circle is removed from both ghosts in front and side view. No character in the library has a bindi or sidur now; do not add one. Idempotent.


## v51 - slimmer eyes, girl neck
`python3 tools/slim_eyes_girl_neck.py` (then `python3 tools/build_chars.py`): every character except the two main ones (`man-kurta`, `woman-saree`) has eyes 15% slimmer (eye height x0.85 in all expressions, front and side; the iris stays round). `girl-purple` front view: the hair ellipse is clipped above the chin so no hair shows at the throat. Idempotent (`data-eyeslim` on the `<svg>`). Characters made later with `new_char.py` from `man-kurta` or `woman-saree` keep the normal eye size.
