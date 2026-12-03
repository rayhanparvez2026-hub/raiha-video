import React from 'react';
import { interpolate, spring, useCurrentFrame } from 'remotion';
import { C, FPS, SPRING, T, bn, clamp } from './theme';
import { Stage } from './chrome';
import { Person, Mini, Bubble, PersonP, CharName, Mouth } from './figures';
import { CHARS } from './chars.generated';
import { RMS, SPEAK } from './data';

/**
 * Lip-sync. Returns `false` (mouth closed) or a mouth shape (A / E / O / U / rest) for character `who` at time `t`.
 * The shape follows the REAL voice level (rms.json, 30 values per second): loud syllable = wide A, medium = E / O,
 * soft = small U, gap between syllables = closed. Spread it on a Person as  mouth={mouthOpen('tanvir', t)}.
 * Rules: (1) outside the SPEAK windows of `who` the mouth is closed; (2) if rms.json is empty the window alone
 * drives a varied talking loop; (3) the level is smoothed over 3 frames and the shape is held >= 2 frames,
 * so the mouth neither freezes on quiet words nor flickers.
 */
export const mouthOpen = (who: string, t: number): false | Mouth => {
  const w = SPEAK[who] || [];
  if (!w.some(([a, b]) => t >= a - 0.04 && t <= b + 0.08)) return false;
  const fr = Math.floor(t * 30);
  if (!RMS.length) return (['A', 'E', 'O', 'E', 'A', 'U'] as Mouth[])[Math.floor(fr / 3) % 6];
  const at = (i: number) => RMS[Math.max(0, i)] ?? 0;
  const lvl = (i: number) => (at(i - 1) + 2 * at(i) + at(i + 1)) / 4;
  const shapeAt = (i: number): Mouth => {
    const l = lvl(i), seed = Math.floor(i / 2); // seed: shape held for 2 frames
    if (l < 0.07) return 'rest';
    if (l < 0.2) return seed % 3 === 0 ? 'O' : 'U';
    if (l < 0.45) return seed % 2 ? 'E' : 'O';
    return seed % 3 === 0 ? 'E' : 'A';
  };
  return shapeAt(fr);
};

export type SP = { t0: number; dur: number };
export const O = C.outline;

// ---------- cast ----------
// Every character lives in public/characters/<name>.svg. Pick a character per role and keep it
// the same for the whole video. man-kurta (main male) and woman-saree (main female) are the main characters; the rest of the library are supporting characters with the same rig (talk, blink, expressions, walk).
export const TANVIR: Partial<PersonP> = { char: 'man-kurta' };
export const SHUVO: Partial<PersonP> = { char: 'boy-cap' };
export const CHACHA: Partial<PersonP> = { char: 'old-man' };
export const FATHER: Partial<PersonP> = { char: 'bearded-man' };
/** the fixed lead couple: Rahim (man-kurta) and his wife Rahima (woman-saree). Rahima is ALWAYS Rahim's wife:
 *  never a mother, never a ghost. There is no mother character in the library (do not use woman-saree for one). */
export const RAHIM: Partial<PersonP> = { char: 'man-kurta' };
export const RAHIMA: Partial<PersonP> = { char: 'woman-saree' };
// ready-made presets for the rest of the library
// Custom look: add recolour/props to any character and reuse it everywhere, e.g.
// export const UNCLE: Partial<PersonP> = { char: 'man-kurta', skin: '#8a5a3a', shirt: '#f4efe0', lungi: '#3b7a57', long: true, mustache: true };
// Bangla ghost presets (all made from library characters with custom looks, no new SVG needed)
export const MECHHO_BHUT: Partial<PersonP> = { char: 'bhut', body: '#7fa38f' }; // damp green-grey ghost from the pond
export const SKONDHOKATA: Partial<PersonP> = { char: 'bearded-man', headless: true, skin: '#9aa3a0', shirt: '#d9d4c4', pants: '#4a4a4a' }; // headless man (never built from a main character)
export const CAST: Record<CharName, Partial<PersonP>> = Object.fromEntries(
  (Object.keys(CHARS) as CharName[]).map((c) => [c, { char: c }]),
) as Record<CharName, Partial<PersonP>>;

export const useT = (t0: number) => {
  const f = useCurrentFrame();
  return { f, t: t0 + f / FPS, lf: (s: number) => f - T(s - t0) };
};
export const sp = (frame: number, cfg = SPRING) => spring({ frame, fps: FPS, config: cfg });
export const breathe = (f: number, a = 1.5, p = 22) => Math.sin(f / p) * a;
/** legacy helper: <Person> now blinks by itself at irregular, per-character intervals, so `blink={blinkAt(f)}` is ignored. Kept so old scenes still compile. */
export const blinkAt = (f: number) => f % 105 < 4;
/**
 * Walking path helper. Walk from x=`from` to x=`to` between absolute seconds `start` and `end`.
 * Returns { x, walk, flip } to spread onto a character:
 *   const w = walkTo(t, 90, 430, 1.0, 4.0);
 *   <Person x={w.x} y={520} s={0.8} {...TANVIR} pose="stand" walk={w.walk} flip={w.flip} />
 * `walk` is 0 before/after the walk and eases in/out (0.25 s), so the character starts and stops smoothly.
 */
export const walkTo = (t: number, from: number, to: number, start: number, end: number) => {
  const u = Math.min(1, Math.max(0, (t - start) / Math.max(0.001, end - start)));
  const edge = 0.25;
  const walk = t <= start || t >= end ? 0 : Math.min(1, (t - start) / edge, (end - t) / edge);
  return { x: from + (to - from) * u, walk, flip: to < from };
};
/**
 * Flying path helper (any character can fly; ghosts look best). The character lifts off, flies from
 * `from` to `to` between absolute seconds `start` and `end`, then lands (or keeps hovering with { land: false }).
 *   const w = flyTo(t, { x: 90, y: 520 }, { x: 440, y: 400 }, 1.0, 4.0);
 *   <Person x={w.x} y={w.y} s={0.8} {...CAST['bhut']} pose="stand" fly={w.fly} lean={w.lean} flip={w.flip} />
 * `fly` eases up and down (0.6 s), `lean` tilts the body forward while moving.
 */
export const flyTo = (
  t: number,
  from: { x: number; y: number },
  to: { x: number; y: number },
  start: number,
  end: number,
  opts: { land?: boolean } = {},
) => {
  const land = opts.land ?? true;
  const u = Math.min(1, Math.max(0, (t - start) / Math.max(0.001, end - start)));
  const ease = 0.6;
  const up = Math.min(1, Math.max(0, (t - start) / ease));
  const down = land ? Math.min(1, Math.max(0, (end - t) / ease)) : 1;
  const fly = t <= start ? 0 : Math.min(up, down);
  const moving = t > start && t < end ? 1 : 0;
  return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u, fly, lean: 8 * fly * moving, flip: to.x < from.x };
};
/**
 * Walking along any path, including towards or away from the viewer (depth).
 *   const w = walkPath(t, { x: 270, y: 380, s: 0.5 }, { x: 270, y: 560, s: 0.9 }, 1.0, 4.5);
 *   <Person {...w} {...TANVIR} pose="stand" />
 * Mostly sideways -> side view (flip when going left); moving down the screen -> front view
 * (towards the viewer, getting bigger with `s`); moving up the screen -> back view (walking away).
 */
export const walkPath = (
  t: number,
  from: { x: number; y: number; s?: number },
  to: { x: number; y: number; s?: number },
  start: number,
  end: number,
) => {
  const u = Math.min(1, Math.max(0, (t - start) / Math.max(0.001, end - start)));
  const edge = 0.25;
  const walk = t <= start || t >= end ? 0 : Math.min(1, (t - start) / edge, (end - t) / edge);
  const dx = to.x - from.x, dy = to.y - from.y;
  const s0 = from.s ?? 1, s1 = to.s ?? 1;
  // moving away (up the screen, or getting smaller) with some sideways motion = angled back view (back3)
  const away = dy < 0 || s1 < s0 - 0.05;
  const view: 'side' | 'front' | 'back' | 'back3' = Math.abs(dx) >= Math.abs(dy) * 1.6 && !(away && Math.abs(dx) < 120) ? 'side'
    : away ? (Math.abs(dx) > 8 ? 'back3' : 'back') : 'front';
  return { x: from.x + dx * u, y: from.y + dy * u, s: s0 + (s1 - s0) * u, walk, view, flip: (view === 'side' || view === 'back3') && dx < 0 };
};

/**
 * Walking ALONG the road drawn by <Path /> (it runs from the horizon at y=606 towards the viewer, narrow far away,
 * wide near). The character walks on the road in its direction: towards the viewer = front view, getting bigger;
 * away from the viewer = back view, getting smaller. Never use walkTo() (sideways) on a Path road.
 *   // coming down the road, left lane:          // walking away up the road, centre:
 *   const w = walkRoad(t, { feet: 640, lane: -0.4 }, { feet: 760, lane: -0.4 }, 1.0, 5.0);
 *   const w = walkRoad(t, { feet: 760 }, { feet: 640 }, 1.0, 5.0);
 *   <Person {...w} {...TANVIR} pose="stand" />
 * `feet` = the y where the feet touch the ground: keep it between 630 (far) and 770 (near, above the captions).
 * `lane` = -1 (left edge) .. 0 (middle) .. 1 (right edge) of the road. Size `s` and hip `y` are worked out for you.
 * Returns { x, y, s, walk, view, flip } like walkPath(). `y` is the hip position (what <Person y> expects).
 */
export const roadEdges = (feet: number) => { const u = (feet - 606) / 354; return { left: 200 - 180 * u, right: 340 + 180 * u, mid: 270 }; };
export const walkRoad = (
  t: number,
  from: { feet: number; lane?: number },
  to: { feet: number; lane?: number },
  start: number,
  end: number,
) => {
  const u = Math.min(1, Math.max(0, (t - start) / Math.max(0.001, end - start)));
  const edge = 0.25;
  const walk = t <= start || t >= end ? 0 : Math.min(1, (t - start) / edge, (end - t) / edge);
  const feet = from.feet + (to.feet - from.feet) * u;
  const lane = (from.lane ?? 0) + ((to.lane ?? 0) - (from.lane ?? 0)) * u;
  const e = roadEdges(feet);
  const s = Math.min(0.9, Math.max(0.35, 0.42 + ((feet - 630) / 140) * 0.4)); // perspective: far = small, near = big
  return {
    x: e.mid + lane * ((e.right - e.left) / 2) * 0.7,
    y: feet - 213.5 * s, // hip y from foot y (see Char in figures.tsx)
    s, walk,
    view: (to.feet >= from.feet ? 'front' : 'back') as 'front' | 'back',
    flip: false,
  };
};

/**
 * Walking left <-> right ALONG a sideways road (<RoadAcross /> / <VillageRoad />). Side view, flips when going left,
 * feet stay on the road. `feet` = y of the feet (default 715 = middle of RoadAcross), `s` = size (default 0.8).
 *   const w = walkAcross(t, 60, 480, 1.0, 5.0);       // left -> right
 *   const w = walkAcross(t, 480, 60, 1.0, 5.0);       // right -> left (flip is set for you)
 *   <Person {...w} {...TANVIR} pose="stand" />
 */
export const walkAcross = (t: number, fromX: number, toX: number, start: number, end: number, opts: { feet?: number; s?: number } = {}) => {
  const { feet = 715, s = 0.8 } = opts;
  const u = Math.min(1, Math.max(0, (t - start) / Math.max(0.001, end - start)));
  const edge = 0.25;
  const walk = t <= start || t >= end ? 0 : Math.min(1, (t - start) / edge, (end - t) / edge);
  return { x: fromX + (toX - fromX) * u, y: feet - 213.5 * s, s, walk, view: 'side' as const, flip: toX < fromX };
};

/**
 * ONE walking helper that follows the road. Use the same `dir` as the <Road dir=... /> in the scene:
 *   dir 'across' (road left <-> right): from / to are x positions. Side view, flips when going left.
 *   dir 'ahead'  (road towards / away from the viewer): from / to are foot positions `feet` (630 far .. 770 near).
 *                to > from = coming towards the viewer (front view, bigger); to < from = going away (back view, smaller).
 *   const w = walkOn(t, 'across', 60, 480, 1.0, 5.0);                 // left -> right (480 -> 60 = right -> left)
 *   const w = walkOn(t, 'ahead', 640, 760, 1.0, 5.0, { lane: -0.4 }); // comes forward on the left side of the road
 *   const w = walkOn(t, 'ahead', 760, 640, 1.0, 5.0);                 // walks away up the road
 *   <Person {...w} {...TANVIR} pose="stand" />
 */
export const walkOn = (t: number, dir: 'across' | 'ahead', from: number, to: number, start: number, end: number, opts: { lane?: number; feet?: number; s?: number } = {}) =>
  dir === 'across'
    ? walkAcross(t, from, to, start, end, { feet: opts.feet, s: opts.s })
    : walkRoad(t, { feet: from, lane: opts.lane }, { feet: to, lane: opts.lane }, start, end);

// ---------- backgrounds ----------
export const RoomNight: React.FC<{ f: number }> = ({ f }) => (
  <>
    <defs>
      <radialGradient id="glow"><stop offset="0" stopColor="#ffd98a" stopOpacity="0.55" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width={540} height={960} fill="#3b4466" />
    <rect y={606} width={540} height={354} fill="#2b3150" />
    <rect y={602} width={540} height={6} fill="#222741" />
    <rect x={40} y={130} width={150} height={120} fill="#141a33" />
    {[[70, 160], [110, 195], [150, 150], [165, 220], [85, 230]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={2.2} fill="#fff" opacity={0.5 + 0.5 * Math.sin(f / 12 + i)} />
    ))}
    <path d="M140 165 a18 18 0 1 0 14 28 a14 14 0 1 1 -14 -28Z" fill="#f3e7c0" />
    <rect x={40} y={130} width={150} height={120} fill="none" stroke="#8d7a5c" strokeWidth={6} />
    <rect x={112} y={130} width={6} height={120} fill="#8d7a5c" />
    <circle cx={436} cy={430} r={230} fill="url(#glow)" opacity={0.85 + 0.1 * Math.sin(f / 15)} />
  </>
);
export const DeskNight: React.FC = () => (
  <>
    <rect x={215} y={500} width={330} height={14} rx={5} fill="#6B4A32" stroke={O} strokeWidth={3} />
    <rect x={222} y={514} width={14} height={140} fill="#5a3d28" />
    <rect x={510} y={514} width={14} height={140} fill="#5a3d28" />
  </>
);
export const DeskTop: React.FC<{ lamp?: boolean }> = ({ lamp = true }) => (
  <>
    {([['#C8451E', 330], ['#2C483B', 318], ['#D9A93A', 306]] as [string, number][]).map(([c, y], i) => (
      <rect key={i} x={300 + i * 4} y={Number(y) + 130} width={90} height={14} rx={3} fill={c} stroke={O} strokeWidth={2.5} />
    ))}
    {lamp && (
      <g transform="translate(-34,0)">
        <rect x={470} y={488} width={46} height={12} rx={5} fill="#3b2a20" />
        <path d="M493 488 L480 420 L520 392" stroke="#3b2a20" strokeWidth={7} fill="none" strokeLinecap="round" />
        <path d="M505 384 L545 392 L530 418 Z" fill="#E8B84A" stroke={O} strokeWidth={3} />
      </g>
    )}
  </>
);
export const RoomDay: React.FC = () => (
  <>
    <rect width={540} height={960} fill="#E2D6BE" />
    <rect y={606} width={540} height={354} fill="#D3C7B1" />
    <rect y={602} width={540} height={6} fill="#c2b499" />
  </>
);
export const RoomLiving: React.FC = () => (
  <>
    <rect width={540} height={960} fill="#D9CBB1" />
    <rect y={606} width={540} height={354} fill="#C9BB9F" />
    <rect y={602} width={540} height={6} fill="#b6a789" />
    <rect x={190} y={140} width={160} height={110} rx={6} fill="#efe6d3" stroke="#6B4A32" strokeWidth={8} />
    <path d="M205 230 L255 185 L290 215 L320 190 L340 230Z" fill="#9db4a0" />
    <circle cx={300} cy={170} r={12} fill="#e3b04b" />
    <rect x={60} y={640} width={420} height={36} rx={18} fill="#b5543a" opacity={0.35} />
  </>
);

// ---------- scenes ----------

// ---------- reusable scene pieces ----------
const REL_A: CharName[] = ['woman-saree', 'old-man', 'girl-purple'];
const REL_B: CharName[] = ['bearded-man', 'woman-saree', 'boy-cap'];
export const Relatives: React.FC<{ t0: number; dur: number; colors: string[]; bubble: string; w?: number; laugh?: boolean }> = ({ t0, dur, colors, bubble, w = 70, laugh }) => {
  const { f } = useT(t0);
  const pool = laugh ? REL_B : REL_A;
  return (
    <Stage dur={dur}>
      <RoomLiving />
      {colors.map((c, i) => (
        <Mini key={i} x={90 + i * 95} y={560} s={1.9} color={c} char={pool[i % pool.length]} bob={laugh ? Math.abs(Math.sin(f / 5 + i * 1.7)) * -9 : 0} />
      ))}
      {colors.map((_, i) => (
        <Bubble key={i} x={95 + i * 95} y={300 + (i % 2) * 30} text={bubble} w={w} delay={6 + i * 5} />
      ))}
      <Mini x={440} y={560} s={1.9} char="man-kurta" flip bob={breathe(f, 1.5)} />
    </Stage>
  );
};
export const Eye: React.FC<{ x: number; y: number; d: number; look: [number, number]; f: number }> = ({ x, y, d, look, f }) => {
  const k = sp(f - d, { damping: 12, stiffness: 120, mass: 0.7 });
  const dx = look[0] - x, dy = look[1] - y, n = Math.hypot(dx, dy) || 1;
  return (
    <g transform={`translate(${x},${y}) scale(${k},${k})`} opacity={Math.min(1, k)}>
      <ellipse rx={24} ry={15} fill="#F6EFE8" stroke={O} strokeWidth={3} />
      <circle cx={(dx / n) * 8} cy={(dy / n) * 5} r={7} fill={O} />
    </g>
  );
};
export const Doc: React.FC<{ x: number; y: number; k?: number }> = ({ x, y, k = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${k})`}>
    <rect width={280} height={360} rx={14} fill="#F6EFE8" stroke={O} strokeWidth={3} />
    <rect width={280} height={60} rx={14} fill={C.teal} />
    <rect y={30} width={280} height={30} fill={C.teal} />
    <text x={140} y={42} textAnchor="middle" fontFamily="NSB" fontWeight={800} fontSize={26} fill="#fff">ফলাফল</text>
    {[0, 1, 2, 3].map((i) => <rect key={i} x={30} y={96 + i * 36} width={i % 2 ? 150 : 220} height={12} rx={6} fill="#cdbfa8" />)}
  </g>
);
export const Megaphone: React.FC<{ k: number; xk: number }> = ({ k, xk }) => (
  <g transform={`translate(270,430) scale(${k})`}>
    <path d="M-120 -40 L40 -120 L40 120 L-120 40Z" fill="#8c6a4f" stroke={O} strokeWidth={5} strokeLinejoin="round" />
    <rect x={-170} y={-46} width={64} height={92} rx={16} fill="#6B4A32" stroke={O} strokeWidth={5} />
    <rect x={-100} y={40} width={34} height={80} rx={12} fill="#6B4A32" stroke={O} strokeWidth={5} />
    {[0, 1, 2].map((i) => <path key={i} d={`M${70 + i * 34} ${-40 - i * 10} Q${100 + i * 34} 0 ${70 + i * 34} ${40 + i * 10}`} stroke={C.ink} strokeWidth={6} fill="none" strokeLinecap="round" />)}
    <g transform={`translate(80,70) scale(${xk})`} opacity={Math.min(1, xk)}>
      <circle r={62} fill={C.red} stroke={O} strokeWidth={5} />
      <path d="M-28 -28 L28 28 M28 -28 L-28 28" stroke="#fff" strokeWidth={14} strokeLinecap="round" />
    </g>
  </g>
);
export const StepCard: React.FC<{ y: number; n: string; text: string; k: number }> = ({ y, n, text, k }) => (
  <g transform={`translate(270,${y + (1 - Math.min(1, k)) * 40}) scale(${0.9 + 0.1 * Math.min(1, k)})`} opacity={Math.min(1, k)}>
    <rect x={-190} y={-70} width={380} height={140} rx={24} fill="#F6EFE8" stroke={O} strokeWidth={3} />
    <circle cx={-120} cy={0} r={34} fill={C.red} />
    <text x={-120} y={14} textAnchor="middle" fontFamily="NSB" fontWeight={800} fontSize={40} fill="#fff">{n}</text>
    <text x={-50} y={16} fontFamily="NSB" fontWeight={800} fontSize={50} fill={C.ink}>{text}</text>
  </g>
);

/**
 * Jump arc: returns the extra height (design px) to pass as `jump` on a character.
 *   <Person ... jump={hopArc(t, 6.9, 0.5, 40)} />   // jumps at second 6.9, in the air 0.5 s, 40 px high
 */
export const hopArc = (t: number, start: number, dur: number, h = 40) => {
  const u = (t - start) / Math.max(0.001, dur);
  return u <= 0 || u >= 1 ? 0 : h * 4 * u * (1 - u);
};
/**
 * Waving hand: spread the result into `hand` of a character to wave.
 *   <Person ... hand={waveHand(t)} />
 */
export const waveHand = (t: number, hz = 2.4): [number, number] => [100 + 30 * Math.sin(t * 2 * Math.PI * hz), -185];


// ---------- camera shots and turns (shot grammar of classic Bangla cartoon storytelling, see references/style-guide.md) ----------
/**
 * Shot presets: where to put a standing character so the frame reads as a wide, medium or close shot.
 *   const a = atShot('medium', 150);  <Person {...a} {...TANVIR} pose="stand" view="side" />
 * wide = whole body small in the scene (establishing), medium = knees up, close = chest up (emotional line).
 * Close shots push the legs below the caption box on purpose; keep the face between y 300 and 620.
 */
export const SHOTS = {
  wide: { s: 0.72, feet: 700 },
  medium: { s: 0.95, feet: 692 },
  close: { s: 2.3, feet: 1190 },
} as const;
export type ShotName = keyof typeof SHOTS;
export const atShot = (shot: ShotName, x: number, dy = 0) => {
  const { s, feet } = SHOTS[shot];
  return { x, y: feet + dy - 213.5 * s, s };
};
/**
 * Scripted turning: a list of [second, view, flip?] keys; the last key at or before t wins.
 *   const r = turnTo(t, [[0, 'back'], [2.1, 'front'], [3.0, 'side', true]]);   // looks at the river, turns to camera, then to the left
 *   <Person {...r} ... />
 * Turn order that reads naturally: back3 -> front -> side (never jump straight from back to the opposite side).
 * Someone looking at something in the distance or turning away = 'back3' (angled back, flip = facing upper left).
 */
export const turnTo = (t: number, keys: [number, 'front' | 'side' | 'back' | 'back3', boolean?][]) => {
  let cur = keys[0];
  for (const k of keys) if (t >= k[0]) cur = k;
  return { view: cur[1], flip: !!cur[2] };
};
/** two people talking: A on the left facing right, B on the right facing left (3/4 views), at one shot size */
export const twoShot = (shot: ShotName = 'medium', xa = 150, xb = 390) => ({
  a: { ...atShot(shot, xa), view: 'side' as const, flip: false },
  b: { ...atShot(shot, xb), view: 'side' as const, flip: true },
});
