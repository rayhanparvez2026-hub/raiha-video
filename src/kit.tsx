import React from 'react';
import { spring, useCurrentFrame } from 'remotion';
import { interpolate } from './safe';
import { C, FPS, SPRING, T, bn, clamp } from './theme';
import { Stage } from './chrome';
import { Person, Mini, Bubble, PersonP, CharName, Mouth } from './figures';
import { CHARS } from './chars.generated';
import { RMS, SPEAK, VIS } from './data';

/**
 * Lip-sync. Returns `false` (mouth closed) or a mouth value for character `who` at time `t`; spread it on a Person as
 *   mouth={mouthOpen('tanvir', t)}
 * The value is a Mouth shape plus how wide it opens, e.g. 'A:0.92' (Person understands both 'A' and 'A:0.92').
 *
 * How it looks human (needs src/vis.json, made by tools/make_rms.py together with rms.json):
 *  - the SHAPE follows the real vowel / consonant of the voice: wide A, spread E, round O, small U, pressed lips M
 *    for a closure between sounds, teeth-on-lip F for a hiss; a short pause inside a sentence closes the lips;
 *  - the OPENING follows the loudness of each syllable: peaks open wide, troughs half close, so the jaw keeps moving;
 *  - the mouth leads the sound by one frame (people's lips move just before the voice) and a long held vowel
 *    breathes a little instead of freezing;
 *  - outside the SPEAK windows of `who` the mouth is closed.
 * If vis.json is empty it falls back to rms.json (loudness only), and if that is empty too to a varied talking loop.
 */
export const mouthOpen = (who: string, t: number): false | Mouth | `${Mouth}:${number}` => {
  const w = SPEAK[who] || [];
  if (!w.some(([a, b]) => t >= a - 0.04 && t <= b + 0.08)) return false;
  const fr = Math.floor(t * 30);
  if (VIS.v.length) {
    const i = Math.min(VIS.v.length - 1, fr + 1);                       // lips lead the voice by one frame
    const c = VIS.v[i] ?? '.';
    const o = Number(VIS.o[i] ?? 0);
    const prevO = Number(VIS.o[Math.max(0, i - 1)] ?? 0), nextO = Number(VIS.o[Math.min(VIS.o.length - 1, i + 1)] ?? 0);
    const open = (o * 2 + prevO + nextO) / 4;                           // 0..9, smoothed
    const wob = 0.05 * Math.sin(fr * 1.7 + (who.length % 5)) + 0.03 * Math.sin(fr * 0.9);  // a held vowel is never perfectly still
    const amt = (base: number) => Math.max(0.55, Math.min(1.3, base + wob));
    let sh: Mouth;
    if (c === '.') return 'rest';
    if (c === 'M') return 'MBP';
    if (c === 'F') return open > 5 ? 'E:0.8' : 'FV';
    if (c === 'A') sh = open >= 5 ? 'A' : open >= 3 ? 'E' : 'U';        // a quiet A is a small mouth, not a wide one
    else if (c === 'E') sh = open >= 3 ? 'E' : 'U';
    else if (c === 'O') sh = open >= 3 ? 'O' : 'U';
    else sh = 'U';
    const k = sh === 'A' ? 0.78 + open * 0.045 : sh === 'U' ? 0.8 + open * 0.03 : 0.78 + open * 0.035;
    return `${sh}:${Math.round(amt(k) * 100) / 100}` as `${Mouth}:${number}`;
  }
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
/** FEAR BEAT: the scary house / door / mirror / temple / tree that the narration points at goes in the exact MIDDLE of the frame
 *  (x 270 = centre of 540; y 420 = centre of the safe zone y 115..720), big, with nothing else competing. Use fearSpot():
 *  `<Ghorbari {...fearSpot('ruined', 1.4)} kind="ruined" door="open" />`, `<Mirror {...fearSpot('mirror', 1.6)} ghost />`, `<Tree {...fearSpot('dead', 1.5)} kind="dead" />`.
 *  Ground-anchored pieces get the y that puts their vertical middle at FEAR_Y; the mirror is anchored at its own centre. */
export const FEAR_X = 270;
export const FEAR_Y = 420;
const FEAR_H: Record<string, number> = { mud: 170, tin: 175, ruined: 175, brick: 250, mandir: 236, dead: 227, banyan: 267, scary: 250, mirror: 0 };
export const fearSpot = (kind: 'mud' | 'tin' | 'ruined' | 'brick' | 'mandir' | 'dead' | 'banyan' | 'scary' | 'mirror', s = 1) => ({
  x: FEAR_X,
  y: Math.round(FEAR_Y + (FEAR_H[kind] * s) / 2),
  s,
});
export const TANVIR: Partial<PersonP> = { char: 'man-kurta' };
export const SHUVO: Partial<PersonP> = { char: 'boy-cap' };
export const CHACHA: Partial<PersonP> = { char: 'old-man' };
export const FATHER: Partial<PersonP> = { char: 'bearded-man' };
export const MOTHER: Partial<PersonP> = { char: 'woman-saree' };
// ready-made presets for the rest of the library
// Custom look: add recolour/props to any character and reuse it everywhere, e.g.
// export const UNCLE: Partial<PersonP> = { char: 'man-kurta', skin: '#8a5a3a', shirt: '#f4efe0', lungi: '#3b7a57', long: true, mustache: true };
// Bangla ghost presets (all made from library characters with custom looks, no new SVG needed)
export const SKONDHOKATA: Partial<PersonP> = { char: 'bearded-man', headless: true, skin: '#9aa3a0', shirt: '#d9d4c4', pants: '#4a4a4a' }; // headless man (never built from a main character)
// default look props of library characters that always wear the same clothes (panjabi = `long` hem, plus a lungi)
const CAST_DEFAULT: Partial<Record<string, Partial<PersonP>>> = {
  'lomba-dari-buro': { long: true, lungi: '#f6f6f1', bareLegs: true }, // long white-bearded old man: cream panjabi + white lungi, bare legs and feet in skin colour
};
export const CAST: Record<CharName, Partial<PersonP>> = Object.fromEntries(
  (Object.keys(CHARS) as CharName[]).map((c) => [c, { char: c, ...CAST_DEFAULT[c] }]),
) as Record<CharName, Partial<PersonP>>;
export const LOMBA_DARI: Partial<PersonP> = CAST['lomba-dari-buro' as CharName];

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
 *   <Person x={w.x} y={w.y} s={0.8} {...CAST['petni']} pose="stand" fly={w.fly} lean={w.lean} flip={w.flip} />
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
  const view: 'side' | 'front' | 'back' = Math.abs(dx) >= Math.abs(dy) ? 'side' : dy >= 0 ? 'front' : 'back';
  const s0 = from.s ?? 1, s1 = to.s ?? 1;
  return { x: from.x + dx * u, y: from.y + dy * u, s: s0 + (s1 - s0) * u, walk, view, flip: view === 'side' && dx < 0 };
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
 * Lying in bed -> sitting up ("suye thaka -> uthe bosha"). Spread the result into `lie` of a `pose="lie"` character:
 *   <Person x={190} y={402} s={0.8} {...CAST['man-kurta']} pose="lie" lie={wakeUp(t, 3.0, 4.6)} />
 * 1 = flat on the back before `start`, 0 = sitting up (legs stretched forward) after `end`. A slow start, a quicker middle and
 * a soft stop, like a real person pushing up on one arm. `lieDown(t, start, end)` is the reverse (sitting -> lying).
 */
export const wakeUp = (t: number, start: number, end: number) => {
  const u = Math.min(1, Math.max(0, (t - start) / Math.max(0.001, end - start)));
  const e = u * u * u * (u * (u * 6 - 15) + 10); // smootherstep
  return 1 - e;
};
export const lieDown = (t: number, start: number, end: number) => 1 - wakeUp(t, start, end);

/**
 * Jump arc: returns the extra height (design px) to pass as `jump` on a character.
 *   <Person ... jump={hopArc(t, 6.9, 0.5, 40)} />   // jumps at second 6.9, in the air 0.5 s, 40 px high
 */
export const hopArc = (t: number, start: number, dur: number, h = 40) => {
  const u = (t - start) / Math.max(0.001, dur);
  return u <= 0 || u >= 1 ? 0 : h * 4 * u * (1 - u);
};
/**
 * Fear amount 0..1 for `fear` of a <Person>: rises quickly at `start`, falls away at `end`, 0 before and after.
 *   <Person ... fear={scared(t, 12.0, 14.5)} />   // trembles only from second 12.0 to 14.5
 */
export const scared = (t: number, start: number, end: number) => {
  const r = Math.max(0.05, Math.min(0.3, (end - start) / 3));
  return interpolate(t, [start, start + r, end - r, end], [0, 1, 1, 0], clamp);
};

/**
 * PHONE CALL, arm amount 0..1 for the `phone` prop of a <Person>. The phone goes to the ear ONLY while the character is TALKING into it
 * (his / her SPEAK windows), never just because a call is on or the phone rings:
 *   <Person ... phone={phoneTalk('tanvir', t)} mouth={mouthOpen('tanvir', t)} />
 * The hand rises about 0.35 s before the first word, stays at the ear through short pauses between sentences (gaps shorter than `hold`
 * seconds, default 1.2) and goes down about 0.4 s after the last word. While the OTHER person is speaking the arm hangs (or holds the
 * phone down, see the `phone` prop) - pass a larger `hold` only if the same speaker should keep the phone up through longer silences.
 */
export const phoneTalk = (who: string, t: number, hold = 1.2, lead = 0.35, tail = 0.4) => {
  const w = [...(SPEAK[who] || [])].sort((a, b) => a[0] - b[0]);
  const m: [number, number][] = [];
  for (const [a, b] of w) {
    if (m.length && a - m[m.length - 1][1] < hold) m[m.length - 1][1] = Math.max(m[m.length - 1][1], b);
    else m.push([a, b]);
  }
  let best = 0;
  for (const [a, b] of m) {
    const u = interpolate(t, [a - lead - 0.45, a - lead, b + tail, b + tail + 0.45], [0, 1, 1, 0], clamp);
    best = Math.max(best, u * u * (3 - 2 * u)); // smoothstep
  }
  return best;
};
/** manual version of phoneTalk: raises the phone between `start` and `end` seconds (0.45 s up, 0.45 s down) */
export const phoneUp = (t: number, start: number, end: number) => {
  const u = interpolate(t, [start - 0.45, start, end, end + 0.45], [0, 1, 1, 0], clamp);
  return u * u * (3 - 2 * u);
};

/**
 * Turn the whole body ("pichone ghurlo"): 0..1 for `turn` of a <Person>. The character pivots between `start` and `end` seconds and STAYS turned after `end`
 *   <Person ... turn={turnTo(t, 4.0, 4.8)} />            // faces the other way from second 4.8 on
 *   <Person ... turn={turnTo(t, 9.0, 9.8, 1, 0)} />      // turns back (from 1 to 0)
 * Side view: side -> front -> opposite side. Front view: front -> back.
 */
export const turnTo = (t: number, start: number, end: number, from = 0, to = 1) => {
  const u = interpolate(t, [start, end], [0, 1], clamp);
  return from + (to - from) * u * u * (3 - 2 * u);
};
/**
 * Look at something only for a while: 0..1 for `lookAmt` of a <Person> that has `lookAt={[x, y]}` (or for `lookBack`).
 *   <Person ... lookAt={[480, 360]} lookAmt={lookDuring(t, 5.0, 7.2)} />   // eyes on the door for 2.2 s, then back to normal
 *   <Person ... lookBack={lookDuring(t, 3.0, 4.5)} />                      // glances over the shoulder
 * The head turns about 0.3 s before `start` and returns about 0.3 s after `end`.
 */
export const lookDuring = (t: number, start: number, end: number, ramp = 0.3) => {
  const u = interpolate(t, [start - ramp, start, end, end + ramp], [0, 1, 1, 0], clamp);
  return u * u * (3 - 2 * u);
};
/**
 * Waving hand: spread the result into `hand` of a character to wave.
 *   <Person ... hand={waveHand(t)} />
 */
export const waveHand = (t: number, hz = 2.4): [number, number] => [100 + 30 * Math.sin(t * 2 * Math.PI * hz), -185];

// ---------- crowd: every person is a NEW look, nobody appears twice ----------
const CROWD_CHARS: CharName[] = ['man-kurta', 'woman-saree', 'old-man', 'bearded-man', 'girl-purple', 'boy-cap'];
const CROWD_SKIN = ['#e3b993', '#c9996f', '#a97a55', '#8a5f40', '#d4a981'];
const CROWD_SHIRT = ['#c0392b', '#2e86ab', '#e0a526', '#4f9d69', '#7a5c8f', '#d9774a', '#3b5b8c', '#b8b8b0', '#8c4a5e', '#5a8f8a'];
const CROWD_PANTS = ['#1c1c1f', '#3b3f4a', '#5b4636', '#2f4a63', '#6b6b6b', '#4a3a52'];
const CROWD_HAIR = ['#151515', '#2b1d14', '#4a3426', '#6b6b6b'];
const CROWD_BORDER = ['#c0392b', '#d4a017', '#2e5aa8', '#222222'];
const CROWD_LUNGI = ['#3b7a57', '#2e5aa8', '#8c4a5e', '#555555', '#b5543a'];
/** big prime, coprime with every radix below, so index -> look is a bijection (no two indexes give the same look) */
const CROWD_P = 7919;
/**
 * Unique crowd looks. `crowdLooks(n, from)` returns the looks of people number from .. from+n-1 of one fixed, non-repeating
 * sequence made from the library characters (6 bodies) recoloured with skin, shirt, trousers/lungi, hair, glasses,
 * moustache, long shirt, cap and saree colours. Two different indexes NEVER give the same look, so when a story has several
 * crowd scenes give each scene its own range (scene 1: from 0, scene 2: from 12, ...) and no face repeats in the whole video.
 * The same (n, from) always gives the same people, so a crowd stays identical across the frames and cuts of one scene.
 * Neighbours always have different bodies (the body cycles through the 6 characters).
 */
export const crowdLooks = (n: number, from = 0): Partial<PersonP>[] =>
  Array.from({ length: n }, (_, k) => {
    const i = from + k;
    const char = CROWD_CHARS[i % CROWD_CHARS.length];
    // rest of the look: mixed-radix digits of a bijective scramble of the "round" number (i div 6)
    const RAD = [CROWD_SKIN.length, CROWD_SHIRT.length, CROWD_HAIR.length, CROWD_PANTS.length, 2, 2];
    const M = RAD.reduce((a, b) => a * b, 1);
    let j = ((Math.floor(i / CROWD_CHARS.length) * CROWD_P) + (i % CROWD_CHARS.length) * 131) % M;
    const dig = RAD.map((r) => { const d = j % r; j = Math.floor(j / r); return d; });
    const look: Partial<PersonP> = { char, skin: CROWD_SKIN[dig[0]], shirt: CROWD_SHIRT[dig[1]], hair: CROWD_HAIR[dig[2]] };
    const male = char === 'man-kurta' || char === 'bearded-man' || char === 'old-man' || char === 'boy-cap';
    if (char === 'woman-saree') { look.border = CROWD_BORDER[dig[3] % CROWD_BORDER.length]; look.blouse = CROWD_SHIRT[(dig[1] + 3) % CROWD_SHIRT.length]; }
    if (char === 'boy-cap') look.cap = CROWD_SHIRT[(dig[1] + 4) % CROWD_SHIRT.length];
    if (char === 'man-kurta' || char === 'bearded-man' || char === 'old-man' || char === 'boy-cap') {
      if (dig[4]) look.lungi = CROWD_LUNGI[dig[3] % CROWD_LUNGI.length]; else look.pants = CROWD_PANTS[dig[3]];
    }
    if (male && char !== 'boy-cap' && char !== 'bearded-man' && dig[5]) look.mustache = true;
    if (char !== 'old-man' && char !== 'girl-purple' && dig[5] && !dig[4]) look.glasses = true;
    if (char === 'man-kurta' && dig[4] && dig[5]) look.long = true;
    return look;
  });

/**
 * A crowd of `n` people (any number, 1..40) in rows, back rows smaller and higher, front rows bigger and lower, every person
 * a different look (see crowdLooks). `from` = first person number (use a new range for every crowd scene of the story).
 * `feetBack` / `feetFront` = y of the feet of the back / front row (keep feetFront <= 690 so legs stay above the captions).
 * Put the content the crowd looks at (a stage, a house, a tree) at the back, and keep the centre free when a ghost is the focus.
 */
export const Crowd: React.FC<{ n: number; from?: number; f?: number; x0?: number; x1?: number; horizon?: number; feetBack?: number; feetFront?: number; sBack?: number; sFront?: number; excite?: boolean }> = ({
  n, from = 0, f = 0, x0 = 45, x1 = 495, horizon = 606, feetBack, feetFront = 688, sBack = 1.15, sFront = 1.8, excite,
}) => {
  // the back row must stand on the GROUND, clearly below the horizon line (Ground default y 606), never on or above it (that looks like floating in the sky)
  const fb = Math.max(feetBack ?? horizon + 24, horizon + 16);
  const looks = crowdLooks(n, from);
  const rows = Math.max(1, Math.min(5, Math.ceil(n / 5)));
  const base = Math.floor(n / rows), extra = n % rows;
  let k = 0;
  const out: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const cnt = base + (r >= rows - extra ? 1 : 0);
    const u = rows === 1 ? 1 : r / (rows - 1);              // 0 = back row, 1 = front row
    const s = sBack + (sFront - sBack) * u;
    const feet = fb + (feetFront - fb) * u;
    const span = (x1 - x0) / cnt;
    const shift = (((r * 0.37) % 1) - 0.5) * span * 0.7;       // every row sits at a different offset, so nobody hides exactly behind the row in front
    for (let c = 0; c < cnt; c++) {
      const x = cnt === 1 ? (x0 + x1) / 2 + shift : x0 + span * (c + 0.5) + shift;
      const look = looks[k];
      const bob = excite ? Math.abs(Math.sin(f / 5 + k * 1.7)) * -7 : Math.sin(f / 22 + k * 1.3) * -1.5;
      const px = Math.round(x + ((k * 37) % 11) - 5);
      out.push(<ellipse key={`sh${k}`} cx={px} cy={feet + 2} rx={19 * s} ry={4.2 * s} fill="#000" opacity={0.22} />);
      out.push(<Mini key={k} x={px} y={feet - 38 * s} s={s} flip={k % 3 === 0} bob={bob} {...look} />);
      k++;
    }
  }
  return <>{out}</>;
};
