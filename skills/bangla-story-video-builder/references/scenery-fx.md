# Scenery, props, mood effects and horror pacing

Contents: scenery and props library, mood effects, horror pacing playbook.

## Scenery and props library
`src/props.tsx` holds ready-made, animated, flat-vector scenery. All pieces are SVG, are drawn inside `<Stage>`, and follow one convention: `x` = centre, `y` = the ground line the piece stands on, `s` = scale, optional `f` (frame) for sway, flicker or drifting fog. Background pieces fill the whole 540 × 960 canvas. Import with `import * as P from './props';`.

| Piece | Bengali / use |
| --- | --- |
| `Sky` (`night`, `dusk`, `day`, `eerie`), `Ground`, `Fog` (kuyasha, see below), `Path`, `Pond`, `Lantern` | akash, jomi, kuyasha, poth, pukur, lanthon |
| `Tree` (`mango`, `banyan`, `palm`, `bamboo`, `dead`, `scary`), `Bush`, `Grass` | gaspala: aam, bot, taal, bansh jhar, shukno gach, bhoyonkor gach (`scary`: red eyes in a hollow, claw branches, crows), jhop |
| `Ghorbari` (`mud`, `tin`, `brick`, `ruined`; `lit`, `door` open/closed), `Fence`, `Well` | ghorbari: mati-r ghor, tiner ghor, pakka bari, bhanga bari; bera, kuya |
| `Grave` (`slab`, `bamboo`, `cross`), `GraveRows` | koborsthan |
| `Chita` (`burning`), `Matka`, `MatkaPole`, `Skull`, `Smoke` | sosan: chita, matka, kankal-er khuli, dhoa |
| `Owl` (pencha), `Cat` (`sit`/`arch`, kalo biral), `Fox` (shiyal, `howl`), `Bat`, `BatSwarm`, `Aleya` (aleya-r alo) | jontu ar bhoutik alo |
| `KeroseneLamp`, `Mirror` (`crack`, `ghost`), `Cobweb`, `Mandir` (bhanga mandir, `lit`), `Pukurghat`, `Ghuri` | purono bari, mandir, pukurghat, ghuri |
| `VillageNight`, `VillagePath`, `KoborsthanNight`, `SosanNight`, `HauntedRoomNight`, `MandirNight`, `PukurghatNight`, `BanshBaganNight`, `DhanKhetNight`, `RailLineNight`, `JongolNight` | full backgrounds (draw characters on top) |

**Day or night:** `VillagePath` is a DAY background (blue sky, green ground) unless `dusk` is set. For a night scene use `VillageNight` (or another `*Night` background). Every `*Night` background already contains `<Fog>`, so do NOT add a second `Fog` on top (the mist would be doubled); add only a `Path` if the scene needs one. Add `<Fog>` yourself only for `VillagePath` or a plain `Path` scene. Do not tag a scene as night with a day background.

Layering order inside a scene: `Sky` → far trees/houses → `Ground` → near props → `Fog` → characters. Keep important content between y≈115 and y≈720, put characters on the ground line (about y 560–660), and keep a character's `y` consistent with the props around it. Mix and match pieces (for example `VillageNight` plus an extra `Tree`) rather than rebuilding a place. Treat graveyards and cremation grounds respectfully: no gore, no mockery of any religion.

## Fog / kuyasha (`<Fog f={f} opacity={0.22} />`)
**v35: kuyasha is now 50% as strong as before.** A global `FOG_STRENGTH = 0.5` (exported constant at the top of the Fog section in `src/props.tsx`) halves every mist in every scene, so the numbers below describe the OLD strength: the visible result is half of them (default `opacity` 0.22 now looks like 0.11). Set `FOG_STRENGTH` to 1 for the old strength, or pass a bigger `opacity` for a heavier mist in a scene that needs it.
Cloud-like (megh megh) mist over the WHOLE frame: 15 clouds, each a cluster of soft feather-edged puffs, drifting left and right at different heights, sizes and speeds. No hard edges, no flat grey ovals. Thinner in the sky (so scene tags and branding stay clear), a little thicker around the character band (about y 300 to 660, +10%) and over the ground. `y` is ignored (kept for old scenes). `opacity` scales the strength: 0.22 default (light), 0.12 barely there, 0.3 heavy horror mist. Pass `f` so it drifts. Draw it after props and before characters, as the layering order says; the `*Night` backgrounds already include it.

## Mood effects (`src/fx.tsx`)
Overlays drawn last inside `<Stage>`, timed with the scene frame `f` (use `lf(sec)` to start them at a narrated moment):
`LightningFlash` (bijli), `Darkness` (andhokar: the whole scene is dimmed with a night-blue tint, default `opacity` 0.5, so it stays visible; optional `hole=[cx,cy,r]` eases the dimming smoothly towards a lamp or face), `LightWash` (a soft warm light over the WHOLE scene from a lamp at x,y), `Vignette` (dark or red edges), `Pulse` (heartbeat red pulse), `EyesGlow` (jol jol kora chokh in the dark with NO character: never on a ghost character, use `<Person redEyes>` which is automatic for `petni` / `brahmadaitya`), `CreepShadow` (chhaya baray/ogiye ashe), `Fade` (cut to black), `Flicker` (failing lamp). Add new ones with `new_prop.py --kind effect`. Slow `Stage push` (camera creeping in) also builds fear.

## Fear object in the middle (`fearSpot`)
If no ghost is on screen, the object the narration fears (house, door, mirror, temple, tree) is placed at the exact centre of the frame: `fearSpot('ruined' | 'mud' | 'tin' | 'brick' | 'mandir' | 'dead' | 'banyan' | 'scary' | 'mirror', s)` returns `{x:270, y, s}` with the object's vertical middle at y 420. Spread it onto the piece: `<Ghorbari {...fearSpot('ruined', 1.5)} kind="ruined" door="open" />`. The `MandirNight` and `HauntedRoomNight` backgrounds already put the temple and the mirror in the centre.

## Horror pacing playbook
Establish a calm, ordinary shot first; then add one wrong detail (a light, a sound, a shadow) before the ghost; keep the ghost small or partly hidden until the reveal. Combine a visual beat with a sound beat on the same frame (`LightningFlash` + `thunder`, `Darkness` + silence, reveal + `stinger`). Use drone/wind/cricket beds quietly under the narration (volume 0.08 to 0.15) and never louder than the voice. Do not add gore, cruelty to children or animals, or mockery of any religion or community.


## Soft light, never rings
Every lamp, fire or lantern halo must be a smooth gradient, never a flat `<circle opacity>` (it draws a visible hard ring in the video). Use `<SoftGlow cx cy r color opacity />` from `props.tsx` for new light sources; `Lantern`, `KeroseneLamp`, `Chita`, `Mandir` and `Aleya` already use it, and `Darkness` with `hole` is a single smooth radial gradient. Never stack several flat circles or hard masks to fake a spotlight.

**Dark room recipe:** no lamp: `<Darkness f={f} from={0} />`. With a lamp: draw `<KeroseneLamp/>`, then `<LightWash f={f} x y />`, then `<Darkness f={f} from={0} hole={[x,y,120]} />`. Never go near-black (opacity above 0.7) unless the narration says the light goes out.

## Khat (bed) and Kombol (blanket), v34
`<Khat x y s w sheet wood net f />` is a side-view wooden bed: x = middle, y = TOP OF THE MATTRESS, headboard and pillow on the left (matching `pose="lie"`), `w` = length (default 430, a character at s 0.8 is about 320 px long), `net` adds a mosquito-net frame. Draw it first, then the person, then `<Kombol x y s w cover hipX top color f />` on top: the cloth follows the body (chest, belly, hips, knee hump, foot tent), droops past the foot and hangs over the side of the mattress in folds, so the whole body looks covered (`cover` 1 = pulled up over the body to the chest, 0 = legs only: pass `cover={lie}` and it slides down by itself as the person sits up; `hipX` = the hip's x relative to the bed middle, default 30). Put it on a room background such as `RoomNight` or `HauntedRoomNight`; keep the bed between y 300 and 600 so the caption box stays free.


## Motorcycle (v-new)
`P.Motorcycle` (src/props.tsx, side view facing right, `flip` faces left). Give it the SAME `x`, `y`, `s` as the rider and draw the rider after it:
```tsx
const x = -90 + u * 720, y = 705 - 128.3 * 0.918;   // u = 0..1 progress across the scene, feet line 705
<P.Motorcycle x={x} y={y} s={1} spin={f * 22} />
<Person {...CAST.rahim} x={x} y={y} s={1} pose="sit" view="side" />
```
`spin` is the wheel angle in degrees (use `f * 22` for a moving bike). The bike is built about 2.1x the Chair size so it matches a rider of s=1. In auto mode a scene with `"ride": true` and one cast member does this for you.
