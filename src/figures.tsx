import React from 'react';
import { spring, useCurrentFrame } from 'remotion';
import { C, FPS, SPRING } from './theme';
import { CHARS, CharName } from './chars.generated';
import ROLES from './roles.json';
import { faceInfo, tearsMarkup, sweatMarkup, TearStrength } from './tears';
import { glowEyesMarkup } from './eyeglow';

const O = C.outline;

export type { CharName };
export type View = 'front' | 'side' | 'back';
export type Expr = 'neutral' | 'blink' | 'happy' | 'sad' | 'angry' | 'surprised';
export type Mouth = 'rest' | 'smile' | 'sad' | 'A' | 'E' | 'O' | 'U' | 'MBP' | 'FV' | 'shout';
/** a mouth shape, optionally with how wide it opens: 'A' or 'A:0.9' (0.55 narrow .. 1.25 wide). mouthOpen() returns the second form. */
export type MouthArg = Mouth | `${Mouth}:${number}`;

/**
 * Characters come from public/characters/*.svg (rigged: head / torso / arms / legs, six eye
 * expressions, ten mouth shapes, front / side / back views). tools/build_chars.py turns them into
 * src/chars.generated.ts. To change a character, replace its SVG and re-run that script.
 */
/**
 * Custom look for any library character (recolour + props). Everything is optional.
 * Role colours (hex strings): skin, shirt (main garment / saree / dress), pants (legs), hair, shoes,
 * cap (boy-cap), border + blouse (woman-saree). Roles come from src/roles.json;
 * shading is kept, so a darker/lighter variant of the old colour becomes a darker/lighter variant of the new one.
 * `colors` recolours any exact hex of the SVG ({ '#7ec8f0': '#c0392b' }) and wins over the roles.
 * Props: glasses, mustache (true or a colour), lungi (colour or true: lower garment), long (long shirt hem).
 */
export type Look = {
  skin?: string; shirt?: string; pants?: string; hair?: string; shoes?: string;
  cap?: string; border?: string; blouse?: string; body?: string;
  colors?: Record<string, string>;
  glasses?: boolean | string;
  mustache?: boolean | string;
  lungi?: boolean | string;
  long?: boolean;
  /** with `lungi`: a STANDING character shows bare legs in the skin colour below the lungi hem (walking / sitting characters have no lungi skirt, so their legs keep the lungi colour). Feet are drawn by the character SVG. */
  bareLegs?: boolean;
  /** no head (skondhokata): the head is removed and a neck stump is left. Ignored for the main characters man-kurta and woman-saree. */
  headless?: boolean;
};

export type CharP = Look & {
  char?: CharName;
  /** x = body centre, y = hip height (same anchor the old figures used) */
  x: number; y: number; s?: number; flip?: boolean;
  pose?: 'sit' | 'stand' | 'lie';
  /** pose="lie" (side view only): 1 = lying flat on the back (head to the left, facing up), 0 = sitting up in bed with the legs stretched forward.
   *  Animate it with wakeUp() / lieDown() from kit.tsx for "suye thaka -> uthe bosha". Default 1. Put the hip `y` on the mattress (see <Khat>). */
  lie?: number;
  /** side = faces right (use `flip` to face left); front = faces the viewer */
  view?: View;
  expr?: Expr; mouthShape?: Mouth;
  /** crying: tears roll down the cheeks. true / 'soft' = quiet crying, 'heavy' = sobbing (more, faster tears + a little sob shake of the head). Implies the sad eyes and sad mouth unless you pass expr / mouthShape / mouth. */
  tears?: boolean | TearStrength;
  /** red glowing GHOST EYES, drawn exactly on the character's own two eyes (follows head tilt, turn, flip, view and size) and nowhere else.
   *  Automatic (true) for the ghosts `petni` and `brahmadaitya`; `bhoyonkor-bhut` and `bhoyonkor-chele-bhut` already have red eyes in their art.
   *  Pass false to switch it off, true to force it on a custom ghost look. NEVER place a separate `<EyesGlow>` on a character: it cannot follow the head. */
  redEyes?: boolean;
  /** FEAR (v45): while `fear` is above about 0.25 the character also LOOKS scared (unless you pass `expr`): wide eyes with small pupils, worried raised brows
   *  (front view), a small gasping mouth when it is not speaking, and cold-sweat drops on the forehead. It trembles as described below. */
  /** FEAR: the character trembles while it is scared (sees a ghost, hears a noise). 0..1 (true = 1); animate it with `scared(t, start, end)` from kit.tsx so it
   *  shivers ONLY for the seconds of the fright and is still before and after. Only the frightened character moves, nobody else. */
  fear?: boolean | number;
  /** where the near hand should reach, in the old figure coordinates (shoulder = [0,-160]) */
  hand?: [number, number]; arm?: 'rest' | 'raise';
  /** PHONE CALL: the near hand holds a phone to the ear. The arm is BENT at the elbow (upper arm + forearm), the hand stops at the ear and the phone is
   *  drawn in it, in front of the head. true / 1 = phone at the ear, 0 = arm hanging, 0..1 = on the way up (animate with phoneUp() / phoneDown() from kit.tsx
   *  for "phone uthalo"). Side and front view; in back view the arm just hangs. Do NOT use `hand=` or `arm="raise"` for a call: those are straight-arm
   *  rigs, the hand ends up above the head. */
  phone?: boolean | number;
  // shortcuts kept so existing scenes keep working
  /** mouth: true = generic talking loop, or a Mouth shape (mouthOpen() returns one, driven by the real voice level). blink: automatic natural blinking is always on; a boolean is ignored, 'off' disables it (use expr="blink" for deliberately closed eyes). */
  mouth?: boolean | MouthArg; smile?: boolean; sad?: boolean; blink?: boolean | 'off';
  /** accepted for old scenes, not needed by the rig */
  elbow?: [number, number];
  /** walking: true = full walk cycle, 0..1 = amount (use walkTo() / walkPath() in kit.tsx to get it). Works in side, front and back view. */
  walk?: boolean | number;
  /** walk cycles per second (default 1.1) */
  walkSpeed?: number;
  /** flying / floating: true = fully in the air, 0..1 = amount (use flyTo() in kit.tsx for take-off, flight and landing). Any character can fly. */
  fly?: boolean | number;
  /** how high it floats above the ground at s=1 (default 70) */
  flyHeight?: number;
  /** lean in degrees, positive = forward in the facing direction (flyTo() sets it while flying) */
  lean?: number;
  /** running: true = full run, 0..1 = amount (use walkTo(...).walk as `run`). Faster cycle, bigger swing, forward lean. */
  run?: boolean | number;
  /** extra height in design px above the ground (use hopArc() in kit.tsx for a jump). Drops a shadow on the ground. */
  jump?: number;
  /** head tilt in degrees (positive = nod forward / down, negative = look up). */
  head?: number;
  /** turn the head left/right: -1 (looks left) .. 1 (looks right). Squeezes and shifts the face a little, so it reads as a turn. Use with view front. */
  look?: number;
  /** set false to turn off the tiny automatic head sway of idle characters */
  idle?: boolean;
  /** TURN THE WHOLE BODY ("pichone ghurlo", "ghure dekhlo"): 0 = as placed, 1 = turned round to face the opposite way. Side view: side -> front -> opposite side
   *  (a quick pivot), front view: front -> back. Animate it with turnTo(t, start, end) from kit.tsx and the character STAYS turned after `end`
   *  (give turn={1} in the later scene or use turnTo(t, a, b, 1, 0) to turn back). `flip` and `view` are the facing BEFORE the turn. */
  turn?: number;
  /** LOOK AT SOMETHING: scene coordinates [x, y] of the thing the character looks at (a door, a window, a person, the sky). The head turns / tilts that way:
   *  front view -> the face turns left / right, side view -> the head turns over the shoulder when the thing is BEHIND the character and nods up / down
   *  for a thing above / below. Pair it with lookAmt (0..1, default 1) animated by lookDuring(t, start, end) so the character looks only for those seconds. */
  lookAt?: [number, number];
  lookAmt?: number;
  /** side view only: head turned to look BEHIND (over the shoulder), 0 = ahead, 1 = fully backwards. lookAt does this automatically for a thing behind. */
  lookBack?: number;
  /** EYES ONLY: where the pupils look, [x, y] each -1..1, independent of the head. Front view: x +1 = to the viewer's right, -1 = left; side view: x +1 = forward
   *  (the way the face points), -1 = backward; y +1 = down, -1 = up. `lookAt` moves the pupils by itself (the eyes lead, the head follows); use `eyes`
   *  for a sideways glance without turning the head (suspicion, sneaking a look, fear). Animate with lookDuring() * a direction. */
  eyes?: [number, number];
};
export type PersonP = CharP;

const VISEMES: Mouth[] = ['A', 'E', 'O', 'A', 'U', 'E'];
const WALK_LEG = 24; // degrees of leg swing
const WALK_ARM = 20; // degrees of arm swing (side view)
const WALK_LIFT = 15; // how high a foot lifts (front / back view)
const WALK_FRONT_ARM = 8; // degrees of arm swing (front / back view)
const FLY_HEIGHT = 70; // default hover height
// Characters are pre-scaled to 69.63% in public/characters/*.svg so an adult at s=0.8 is ~33% of the
// 960-unit canvas height (~317 units). CHAR_SHRINK is only used to keep feet on the usual ground line.
const CHAR_SHRINK = 0.6963;
const K = 1.35;

// ---------- custom look: recolour + props ----------
type Role = { c: string[]; parts?: string[] };
type Rule = { map: Map<string, string>; parts?: string[] };
const ROLE_KEYS = ['skin', 'shirt', 'pants', 'hair', 'shoes', 'cap', 'border', 'blouse', 'body'] as const;
const LOOK_KEYS = [...ROLE_KEYS, 'colors', 'glasses', 'mustache', 'lungi', 'long', 'headless', 'bareLegs'] as const;
const roleTable = (char: string): Record<string, Role> => (ROLES as Record<string, Record<string, Role>>)[char] ?? {};

const hex6 = (h: string) => {
  h = h.toLowerCase();
  return h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h;
};
const rgb = (h: string) => { h = hex6(h); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const lum = (c: number[]) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
const toHex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** the old colour `orig` was a shade of `base`; return the same shade of `target` */
const shade = (orig: string, base: string, target: string) => {
  const r = lum(rgb(orig)) / Math.max(1, lum(rgb(base)));
  return toHex(rgb(target).map((v) => v * r));
};
const darker = (h: string, r = 0.8) => toHex(rgb(h).map((v) => v * r));

const buildRules = (char: string, look: Look): Rule[] => {
  const rules: Rule[] = [];
  if (look.colors) rules.push({ map: new Map(Object.entries(look.colors).map(([k, v]) => [hex6(k), v])) });
  const roles = roleTable(char);
  for (const key of ROLE_KEYS) {
    const target = look[key], role = roles[key];
    if (!target || !role) continue;
    rules.push({ map: new Map(role.c.map((h) => [hex6(h), shade(h, role.c[0], target)])), parts: role.parts });
  }
  return rules;
};

/** swap fill/stroke colours; a rule with `parts` only touches rig parts whose name starts with one of them */
const recolor = (svg: string, rules: Rule[]) => {
  if (!rules.length) return svg;
  let depth = 0, part: string | null = null, partDepth = 0;
  return svg.replace(/<\/g>|<[^>]+>/g, (tag) => {
    if (tag === '</g>') { if (part && depth === partDepth) part = null; depth--; return tag; }
    if (/^<g[\s>]/.test(tag) && !tag.endsWith('/>')) {
      depth++;
      const m = /data-part="([^"]+)"/.exec(tag);
      if (m && m[1] !== 'rig' && !part) { part = m[1]; partDepth = depth; }
    }
    return tag.replace(/(fill|stroke)="(#[0-9a-fA-F]{3,6})"/g, (all, a: string, h: string) => {
      const k = hex6(h);
      for (const r of rules) {
        if (r.parts && !(part && r.parts.some((q) => part!.startsWith(q)))) continue;
        const v = r.map.get(k);
        if (v) return `${a}="${v}"`;
      }
      return all;
    });
  });
};

const lookOf = (p: Look): Look => {
  const o: any = {};
  for (const k of LOOK_KEYS) if ((p as any)[k] !== undefined && (p as any)[k] !== false) o[k] = (p as any)[k];
  return o;
};


/** the two lead characters: `headless` is ignored for them, their head always stays on */
const MAIN_CHARS = ['man-kurta', 'woman-saree'];

/** remove the head group (all nested groups) of one view and leave a neck stump */
const cutHead = (svg: string, skin: string) => {
  const m = /<g [^>]*data-part="head"[^>]*>/.exec(svg);
  if (!m) return svg;
  let depth = 0, i = m.index;
  const re = /<g[\s>]|<\/g>/g; re.lastIndex = i;
  let mm: RegExpExecArray | null, end = -1;
  while ((mm = re.exec(svg))) {
    if (mm[0] === '</g>') { depth--; if (depth === 0) { end = mm.index + 4; break; } }
    else { const close = svg.indexOf('>', mm.index); if (svg[close - 1] !== '/') depth++; }
  }
  if (end < 0) return svg;
  const open = m[0];
  const stump = `${open}<rect x="-17" y="-318" width="34" height="34" fill="${skin}"/><ellipse cx="0" cy="-318" rx="17" ry="5" fill="#7a1f1f"/></g>`;
  return svg.slice(0, m.index) + stump + svg.slice(end);
};

/** half width of the torso at its lower edge (character units), read from the torso drawing itself, so a lungi / long shirt can start exactly as wide as the body */
const torsoHalfWidth = (svg: string): number | null => {
  const open = /<g [^>]*data-part="torso"[^>]*>/.exec(svg);
  if (!open) return null;
  let depth = 1, end = -1, t: RegExpExecArray | null;
  const tag = /<g[\s>]|<\/g>/g;
  tag.lastIndex = open.index + open[0].length;
  while ((t = tag.exec(svg))) { if (t[0] === '</g>') { depth--; if (depth === 0) { end = t.index; break; } } else depth++; }
  if (end < 0) return null;
  const body = svg.slice(open.index + open[0].length, end);
  const pts: [number, number][] = [];
  for (const m of body.matchAll(/<rect [^>]*>/g)) {
    const a = (k: string) => Number(new RegExp(`${k}="(-?[\\d.]+)"`).exec(m[0])?.[1]);
    const x = a('x'), y = a('y'), w = a('width'), h = a('height');
    if ([x, y, w, h].every(Number.isFinite)) pts.push([x, y + h], [x + w, y + h]);
  }
  for (const m of body.matchAll(/(?:points|d)="([^"]+)"/g)) {
    const n = m[1].match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
  }
  const low = pts.filter(([, y]) => y > -170);           // ignore the neck / shoulders
  if (!low.length) return null;
  const maxY = Math.max(...low.map(([, y]) => y));
  const w = Math.max(...low.filter(([, y]) => y >= maxY - 8).map(([x]) => Math.abs(x)));
  return Number.isFinite(w) ? Math.max(24, Math.min(80, w)) : null;
};

const LOOK_CACHE = new Map<string, string>();
/** recolour + add props (glasses, mustache, lungi, long shirt) to one view of a character */
const applyLook = (svg: string, char: string, view: View, look: Look, standing: boolean) => {
  const key = `${char}|${view}|${standing}|${JSON.stringify(look)}`;
  const hit = LOOK_CACHE.get(key);
  if (hit) return hit;
  const roles = roleTable(char);
  const hasLegs = svg.includes('data-part="leg-');
  const lungi = look.lungi ? (typeof look.lungi === 'string' ? look.lungi : '#8f98a0') : '';
  const legColor = look.pants ?? (lungi ? (standing && look.bareLegs ? (look.skin ?? roles.skin?.c[0] ?? lungi) : lungi) : undefined);
  let out = recolor(svg, buildRules(char, legColor ? { ...look, pants: legColor } : look));

  // garments that hang below the torso: drawn behind the torso, so the shirt hem stays on top
  let below = '';
  const front = view === 'front' || view === 'back';
  // the garments start exactly as wide as the BODY and only flare a little towards the hem (before: a stiff box wider than the torso)
  const half = torsoHalfWidth(out) ?? (front ? 60 : 38);
  if (hasLegs && standing && lungi) {
    const top = Math.max(22, half * 0.9).toFixed(1);           // at the waist: a little narrower than the torso, so it tucks under the shirt
    const bot = (half * 1.1).toFixed(1);                        // at the hem: only a gentle flare
    const dk = darker(lungi);
    // curved hem (lower in the middle, like cloth hanging) instead of a ruler-straight edge
    below += `<path d="M-${top},-150 L${top},-150 L${bot},-34 Q0,-22 -${bot},-34 Z" fill="${lungi}" stroke="${lungi}" stroke-width="6" stroke-linejoin="round"/>` +
      (front
        // front/back: the wrapped edge of the cloth (a soft curved fold off the centre) plus one side fold
        ? `<path d="M${(half * 0.12).toFixed(1)},-132 Q${(half * 0.2).toFixed(1)},-84 ${(half * 0.1).toFixed(1)},-30" stroke="${dk}" stroke-width="2.5" fill="none" opacity="0.45"/>` +
          `<path d="M-${(half * 0.42).toFixed(1)},-120 Q-${(half * 0.52).toFixed(1)},-80 -${(half * 0.5).toFixed(1)},-36" stroke="${dk}" stroke-width="2" fill="none" opacity="0.3"/>`
        // side: the cloth hangs in soft folds, no straight crease through the middle
        : `<path d="M-${(half * 0.1).toFixed(1)},-124 Q${(half * 0.12).toFixed(1)},-80 -${(half * 0.06).toFixed(1)},-32" stroke="${dk}" stroke-width="2.5" fill="none" opacity="0.4"/>` +
          `<path d="M${(half * 0.5).toFixed(1)},-118 Q${(half * 0.62).toFixed(1)},-80 ${(half * 0.55).toFixed(1)},-36" stroke="${dk}" stroke-width="2" fill="none" opacity="0.28"/>`);
  }
  if (hasLegs && standing && look.long) {
    const c = look.shirt ?? roles.shirt?.c[0] ?? '#888888';
    const top = (half * 1.0).toFixed(1), bot = (half * 1.2).toFixed(1);   // long shirt: starts as wide as the body, flares a little
    below += `<path d="M-${top},-150 L${top},-150 L${bot},-48 Q0,-40 -${bot},-48 Z" fill="${c}" stroke="${c}" stroke-width="8" stroke-linejoin="round"/>`;
  }
  if (below) {
    // side view: the near leg is drawn AFTER the torso, so it showed THROUGH the hem / lungi (a leg poking out of the middle of the
    // kurta). Move it in front of the garment layer: order becomes leg-near, garment, torso, so the garment covers the leg down to
    // the hem and only the lower leg and shoe stay visible below it.
    let leg = '';
    if (view === 'side') {
      const o = /<g [^>]*data-part="leg-near"[^>]*>/.exec(out);
      if (o) {
        let depth = 1;
        const tag = /<g[\s>]|<\/g>/g;
        tag.lastIndex = o.index + o[0].length;
        let t: RegExpExecArray | null, close = -1;
        while ((t = tag.exec(out))) {
          if (t[0] === '</g>') { depth--; if (depth === 0) { close = t.index; break; } } else depth++;
        }
        if (close >= 0) { leg = out.slice(o.index, close + 4); out = out.slice(0, o.index) + out.slice(close + 4); }
      }
    }
    out = out.replace(/<g [^>]*data-part="torso"/, (m) => leg + below + m);
  }

  const headless = !!look.headless && !MAIN_CHARS.includes(char); // main characters never lose their head
  if (headless) out = cutHead(out, look.skin ?? roles.skin?.c[0] ?? '#d4a981');

  // face props (no face in the back view)
  let face = '';
  if (view !== 'back' && !headless) {
    if (look.glasses) {
      const c = typeof look.glasses === 'string' ? look.glasses : '#3a3a3a';
      face += view === 'front'
        ? `<g fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"><circle cx="-19" cy="-352" r="13"/><circle cx="19" cy="-352" r="13"/><path d="M-6 -354 Q0 -358 6 -354"/><path d="M-32 -352 L-42 -354 M32 -352 L42 -354"/></g>`
        : `<g fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"><circle cx="20" cy="-352" r="12"/><path d="M8 -352 L-8 -354"/></g>`;
    }
    if (look.mustache) {
      const c = typeof look.mustache === 'string' ? look.mustache : look.hair ?? roles.hair?.c[0] ?? '#151515';
      face += view === 'front'
        ? `<path d="M-17 -332 Q-9 -342 0 -334 Q9 -342 17 -332 Q9 -328 0 -330 Q-9 -328 -17 -332Z" fill="${c}"/>`
        : `<path d="M22 -333 Q32 -341 44 -332 Q33 -328 22 -330Z" fill="${c}"/>`;
    }
  }
  // the rig group is the last element of the view string: append the face props inside it, on top
  if (face) out = out.replace(/<\/g>\s*$/, face + '</g>');
  LOOK_CACHE.set(key, out);
  return out;
};

/** show exactly one expression / mouth group */
const pick = (svg: string, attr: 'expr' | 'mouth', want: string, fallback: string) => {
  const name = svg.includes(`data-${attr}="${want}"`) ? want : fallback;
  return svg.replace(
    new RegExp(`data-${attr}="([^"]+)"([^>]*?)style="display:(?:inline|none)"`, 'g'),
    (_m, n: string, mid: string) => `data-${attr}="${n}"${mid}style="display:${n === name ? 'inline' : 'none'}"`,
  );
};

/** open / close the visible mouth like a jaw: scale it vertically about the lip line (k < 1 narrower, k > 1 wider) */
const scaleMouth = (svg: string, k: number) =>
  svg.replace(
    /(<g id="[^"]*-mouth-[A-Za-z]+" data-mouth="[^"]+"(?: data-my="[^"]+")? transform=")([^"]*)("[^>]*style="display:inline")/,
    (_m, a: string, tf: string, z: string) => {
      const py = tf.includes('translate(-4 353)') ? -322.5 : 0;   // side view of the human faces: lip line at y -322.5; front view and ghost: 0
      return `${a}${tf} translate(0 ${py}) scale(1 ${k.toFixed(3)}) translate(0 ${-py})${z}`;
    },
  );

const rotatePart = (svg: string, part: string, deg: number) =>
  svg.replace(
    new RegExp(`(data-part="${part}" data-px="(-?[\\d.]+)" data-py="(-?[\\d.]+)")`, 'g'),
    (_m, attrs: string, px: string, py: string) => `${attrs} transform="rotate(${deg.toFixed(1)} ${px} ${py})"`,
  );

/** apply any SVG transform to one rig part (used for the front/back step) */
const xformPart = (svg: string, part: string, tf: string) =>
  svg.replace(
    new RegExp(`(data-part="${part}" data-px="(?:-?[\\d.]+)" data-py="(?:-?[\\d.]+)")`, 'g'),
    (_m, attrs: string) => `${attrs} transform="${tf}"`,
  );

/**
 * Replace every leg group by fn(px, py, innerMarkup). The leg groups contain NESTED groups (the foot / shoe, v16), so the
 * end of a leg group is found by counting <g> and </g>; a lazy regex stopped at the first </g> (the foot's) and tore the
 * whole figure apart (seated people came out rotated and upside down).
 */
const mapLegs = (svg: string, fn: (px: string, py: string, body: string) => string): { out: string; any: boolean } => {
  const open = /<g id="[^"]*" data-part="leg-[a-z]+" data-px="(-?[\d.]+)" data-py="(-?[\d.]+)">/g;
  let out = '', last = 0, any = false, m: RegExpExecArray | null;
  while ((m = open.exec(svg))) {
    let depth = 1, i = m.index + m[0].length;
    const tag = /<g[\s>]|<\/g>/g;
    tag.lastIndex = i;
    let t: RegExpExecArray | null, close = -1;
    while ((t = tag.exec(svg))) {
      if (t[0] === '</g>') { depth--; if (depth === 0) { close = t.index; break; } } else depth++;
    }
    if (close < 0) break;
    out += svg.slice(last, m.index) + fn(m[1], m[2], svg.slice(i, close));
    last = close + 4;
    open.lastIndex = last;
    any = true;
  }
  return { out: out + svg.slice(last), any };
};

/** bend the legs: thigh forward at hip height, shin hanging from the knee */
const sitLegs = (svg: string, uid: string, view: View = 'side') => {
  if (view !== 'side') {
    // front/back: the thighs point at / away from the camera, so only a short stub is visible; the shins hang straight down
    const r = mapLegs(svg, (_px, _py, body) =>
      `<g clip-path="url(#${uid}-f)">${body}</g><g transform="translate(0 -58)"><g clip-path="url(#${uid}-s)">${body}</g></g>`);
    return r.any ? `<defs><clipPath id="${uid}-f"><rect x="-300" y="-153" width="600" height="13"/></clipPath><clipPath id="${uid}-s"><rect x="-300" y="-80" width="600" height="100"/></clipPath></defs>` + r.out : r.out;
  }
  const r = mapLegs(svg, (px, py, body) =>
    `<g transform="rotate(-90 ${px} ${py})"><g clip-path="url(#${uid}-t)">${body}</g></g>` +
    `<g transform="translate(70 -80)"><g clip-path="url(#${uid}-s)">${body}</g></g>`);
  if (!r.any) return r.out;
  return (
    `<defs><clipPath id="${uid}-t"><rect x="-300" y="-153" width="600" height="73"/></clipPath>` +
    `<clipPath id="${uid}-s"><rect x="-300" y="-80" width="600" height="100"/></clipPath></defs>` + r.out
  );
};


/**
 * Seated, front or back view: the thighs point at / away from the camera and the shins are lifted, so the standing hem (ankle
 * length once seated) would hide the shins and shoes. The kurta / long shirt is cut at the knee instead (a hem line closes it).
 */
const kurtaKnee = (svg: string, uid: string): string => {
  const open = /<g id="[^"]*" data-part="torso" data-px="-?[\d.]+" data-py="-?[\d.]+">/.exec(svg);
  if (!open) return svg;
  const col = /fill="(#[0-9a-fA-F]{6})"/.exec(svg.slice(open.index + open[0].length, open.index + open[0].length + 400));
  if (!col) return svg;
  let depth = 1, close = -1, t: RegExpExecArray | null;
  const tag = /<g[\s>]|<\/g>/g;
  tag.lastIndex = open.index + open[0].length;
  while ((t = tag.exec(svg))) {
    if (t[0] === '</g>') { depth--; if (depth === 0) { close = t.index + 4; break; } } else depth++;
  }
  if (close < 0) return svg;
  const d = darker(col[1]);
  return (
    svg.slice(0, open.index) +
    `<defs><clipPath id="${uid}-kk"><rect x="-300" y="-330" width="600" height="218"/></clipPath></defs>` +
    `<g clip-path="url(#${uid}-kk)">` + svg.slice(open.index, close) + `</g>` +
    `<path d="M-66 -114 L66 -114" stroke="${d}" stroke-width="3" opacity=".5" stroke-linecap="round"/>` +
    svg.slice(close)
  );
};

/**
 * Seated kurta / long shirt: the garment must reach the KNEE. In the side view the thighs point forward at hip height and the
 * torso ends above them, so a lap of the same cloth (colour taken from the torso, so every recolour follows) is drawn over the
 * thigh from the hip to the knee, right after the torso and under the near arm. Front and back views already hang the hem over the knees.
 */
const kurtaLap = (svg: string): string => {
  const open = /<g id="[^"]*" data-part="torso" data-px="-?[\d.]+" data-py="-?[\d.]+">/.exec(svg);
  if (!open) return svg;
  const col = /fill="(#[0-9a-fA-F]{6})"/.exec(svg.slice(open.index + open[0].length, open.index + open[0].length + 400));
  if (!col) return svg;
  // insert right before the near arm: that is after the torso AND after the near leg for every character (in old-man, bearded-man
  // and boy-cap the near leg is drawn after the torso, so a lap put right behind the torso ended up UNDER the thigh: pants over shirt)
  const arm = /<g id="[^"]*" data-part="arm-near"[^>]*>/.exec(svg);   // [^>]*: the arm group carries a transform by now
  if (!arm) return svg;
  const close = arm.index;
  const c = col[1], d = darker(c);
  const lap =
    `<g data-lap="1">` +
    `<path d="M-30 -167 L58 -167 Q84 -167 84 -145 Q84 -123 62 -123 L-30 -123 Z" fill="${c}" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M-26 -132 L60 -132" stroke="${d}" stroke-width="2.4" opacity=".35" stroke-linecap="round"/>` +
    `<path d="M10 -163 Q24 -146 12 -128 M40 -163 Q52 -146 44 -128" stroke="${d}" stroke-width="1.8" fill="none" opacity=".3" stroke-linecap="round"/>` +
    `<path d="M80 -160 Q87 -145 78 -127" stroke="${d}" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>` +
    `</g>`;
  return svg.slice(0, close) + lap + svg.slice(close);
};

// ---------- natural blinking ----------
// Irregular gaps (2.2-5.5 s) that differ per character, ~12% double blinks, and a 5-frame lid motion
// (half, closed, closed, half) instead of a hard 4-frame cut. Deterministic, so every render is identical.
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const BLINK_SEQ = [0.45, 0, 0, 0.45]; // eye height while the lid moves; 0 = fully closed (uses the 'blink' eye)
const blinkState = (f: number, seed: number): { closed: boolean; squash: number } => {
  let t = Math.floor(rnd(seed) * 70) + 20; // first blink at a different frame for every character
  for (let i = 0; i < 400 && t <= f + 20; i++) {
    const r = rnd(seed * 7 + i * 13);
    const dbl = r > 0.88;
    for (let rep = 0; rep < (dbl ? 2 : 1); rep++) {
      const k = f - (t + rep * 9);
      if (k >= 0 && k < BLINK_SEQ.length) return BLINK_SEQ[k] === 0 ? { closed: true, squash: 0 } : { closed: false, squash: BLINK_SEQ[k] };
    }
    t += Math.floor(66 + rnd(seed * 3 + i * 5) * 100); // 2.2 s .. 5.5 s
  }
  return { closed: false, squash: 1 };
};
/** front-view face length: 1.02 = 2% longer. Pivot = neck base of the head group (data-py of every character). */
const FRONT_FACE_LONG = 1.02;
const FACE_PIVOT_Y = -300;

/** vertical squash of the open eye (half-closed lid), keeps the brow where it is */
const squashEyes = (svg: string, sy: number) =>
  svg.replace(/(<g[^>]*data-expr="neutral"[^>]*>\s*<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\((-?[\d.]+)\))\)/g,
    (_m, head: string) => `${head} ${sy})`);


/**
 * Move the pupils inside the eye whites (they are clipped by the eye shape, so they can never leave the eye). Works on every expression group.
 * gx, gy in -1..1 (front view: gx + = screen right after the flip is taken out by the caller; side view: gx + = forward, in head coordinates).
 */
const gazeEyes = (svg: string, view: View, gx: number, gy: number, shrink = 1, browTilt = 0): string => {
  if (view === 'back' || (!gx && !gy && shrink === 1 && !browTilt)) return svg;
  const dx = (view === 'front' ? 6 : 3.6) * Math.max(-1, Math.min(1, gx));
  const dy = (view === 'front' ? 4.5 : 2.8) * Math.max(-1, Math.min(1, gy));
  const tf = `translate(${dx.toFixed(2)} ${dy.toFixed(2)})${shrink !== 1 ? ` scale(${shrink.toFixed(3)})` : ''}`;
  const exprOpen = /<g id="[^"]*" data-expr="[a-z]+"[^>]*>/g;
  let out = '', last = 0, m: RegExpExecArray | null;
  while ((m = exprOpen.exec(svg))) {
    const end = groupClose(svg, m.index);
    if (end < 0) break;
    const grp = svg.slice(m.index, end);
    let res = '', gl = 0, c: RegExpExecArray | null;
    const clipOpen = /<g clip-path="url\(#[^)]+\)">/g;
    while ((c = clipOpen.exec(grp))) {
      const ce = groupClose(grp, c.index);
      if (ce < 0) break;
      res += grp.slice(gl, c.index + c[0].length) + `<g transform="${tf}">` + grp.slice(c.index + c[0].length, ce - 4) + '</g></g>';
      gl = ce;
      clipOpen.lastIndex = ce;
    }
    let body = res + grp.slice(gl);
    // worried brows (front view): the inner ends go up, left brow first in the markup, right brow second
    if (browTilt && view === 'front' && /data-expr="surprised"/.test(m[0])) {
      let n = 0;
      body = body.replace(/<path data-brow="1"/g, () => `<path transform="rotate(${(n++ % 2 ? browTilt : -browTilt).toFixed(1)} 0 -28)" data-brow="1"`);
    }
    out += svg.slice(last, m.index) + body;
    last = end;
    exprOpen.lastIndex = end;
  }
  return out + svg.slice(last);
};

// ---------- phone call: bent arm + phone at the ear ----------
/** index just after the </g> that closes the <g> opening at `start` */
const groupClose = (svg: string, start: number): number => {
  const tag = /<g[\s>]|<\/g>/g;
  tag.lastIndex = start + 1;
  let depth = 1, m: RegExpExecArray | null;
  while ((m = tag.exec(svg))) {
    depth += m[0] === '</g>' ? -1 : 1;
    if (!depth) return m.index + 4;
  }
  return -1;
};
const PH_PALM = 138;   // shoulder -> palm centre of a straight arm
// per view: L1 = shoulder -> elbow (the sleeve / skin is cut there), stretch = forearm + hand are stretched a little so the big-headed
// characters can reach the ear with the elbow low, target = where the palm ends up (character coordinates, at the ear)
const PH: Record<'side' | 'front', { L1: number; stretch: number; target: [number, number] }> = {
  side: { L1: 62, stretch: 1.15, target: [6, -320] },
  front: { L1: 54, stretch: 1.0, target: [50, -322] },
};
const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Bend the near arm (side view: arm-near, front view: arm-r) so that the palm reaches the ear, and draw a phone in the hand.
 * The rig has no elbow, so the arm is cloned twice and clipped at the elbow: the upper arm turns about the shoulder, the forearm
 * (stretched a little) turns about the elbow, an elbow disc hides the seam. Everything is drawn AFTER the head so the hand and phone
 * are in front of the face / ear. amt 0..1 moves the joints from hanging (0) to the call pose (1).
 */
const phoneArm = (svg: string, view: View, amt: number, uid: string, restDeg = 0): string => {
  if (view === 'back') return svg;
  const part = view === 'front' ? 'arm-r' : 'arm-near';
  const open = new RegExp(`<g id="[^"]*" data-part="${part}" data-px="(-?[\\d.]+)" data-py="(-?[\\d.]+)">`).exec(svg);
  const headOpen = /<g id="[^"]*" data-part="head" data-px="-?[\d.]+" data-py="-?[\d.]+">/.exec(svg);
  if (!open || !headOpen) return svg;
  const aEnd = groupClose(svg, open.index), hEnd = groupClose(svg, headOpen.index);
  if (aEnd < 0 || hEnd < 0) return svg;
  const arm = svg.slice(open.index, aEnd);
  const sy = parseFloat(open[2]);
  // arm axis (centre of the long skin rect) and what colour the arm has at the elbow
  const rects = [...arm.matchAll(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"[^>]*?fill="([^"]+)"/g)]
    .map((r) => ({ x: +r[1], y: +r[2], w: +r[3], h: +r[4], fill: r[5] })).filter((r) => r.h >= 40);
  if (!rects.length) return svg;
  const sx = rects[0].x + rects[0].w / 2;
  const P = PH[view === 'front' ? 'front' : 'side'];
  const ey = sy + P.L1;
  const cover = [...rects].reverse().find((r) => r.y <= ey && ey <= r.y + r.h) ?? rects[0];
  const armW = cover.w;

  // two-bone IK at amt = 1 (elbow on the outer / forward side)
  const L1 = P.L1, L2 = (PH_PALM - P.L1) * P.stretch;
  const [tx, ty] = P.target;
  const Hx = tx, Hy = ty;
  let dx = Hx - sx, dy = Hy - sy;
  const d = Math.min(Math.hypot(dx, dy), L1 + L2 - 1);
  const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
  dx = ux * d; dy = uy * d;
  const a = (d * d + L1 * L1 - L2 * L2) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  // two elbow solutions (mirror images about the shoulder -> palm line): side view = the one in FRONT of the body, front view = the lower one (elbow tucked in, forearm up along the head)
  const nx = Math.abs(uy), ny = uy >= 0 ? -ux : ux;
  const c1 = { x: sx + ux * a + nx * h, y: sy + uy * a + ny * h }, c2 = { x: sx + ux * a - nx * h, y: sy + uy * a - ny * h };
  const { x: Ex, y: Ey } = view === 'front' ? (c1.y >= c2.y ? c1 : c2) : c1;
  const ang = (fx: number, fy: number, tx2: number, ty2: number) => (Math.atan2(-(tx2 - fx), ty2 - fy) * 180) / Math.PI;
  const A1 = ang(sx, sy, Ex, Ey);
  const A2 = ang(Ex, Ey, sx + dx, sy + dy);
  const k = Math.max(0, Math.min(1, amt));
  const th1 = restDeg + (A1 - restDeg) * k, rel = (A2 - A1) * k; // upper arm starts at restDeg (0 = hanging, about -27 = hand on the knee), forearm starts straight

  // forward kinematics of the palm for the phone (also correct while the arm is on its way up)
  const elbowX = sx - Math.sin(rad(th1)) * L1, elbowY = sy + Math.cos(rad(th1)) * L1;
  const th2 = th1 + rel;
  const palmX = elbowX - Math.sin(rad(th2)) * L2, palmY = elbowY + Math.cos(rad(th2)) * L2;

  const cu = `${uid}-u`, cf = `${uid}-f`;
  const defs = `<defs><clipPath id="${cu}"><rect x="${sx - 70}" y="${sy - 40}" width="140" height="${L1 + 40}"/></clipPath><clipPath id="${cf}"><rect x="${sx - 70}" y="${ey}" width="140" height="260"/></clipPath></defs>`;
  const inner = arm.replace(/ id="[^"]*"/, '').replace(/ data-part="[^"]*" data-px="[^"]*" data-py="[^"]*"/, '');
  const upper = `<g transform="rotate(${th1.toFixed(2)} ${sx} ${sy})" clip-path="url(#${cu})">${inner}</g>`;
  const fore = `<g transform="rotate(${th1.toFixed(2)} ${sx} ${sy}) rotate(${rel.toFixed(2)} ${sx} ${ey})"><g transform="translate(${sx} ${ey}) scale(1 ${P.stretch}) translate(${-sx} ${-ey})" clip-path="url(#${cf})">${inner}</g></g>`;
  const disc = `<g transform="rotate(${th1.toFixed(2)} ${sx} ${sy})"><circle cx="${sx}" cy="${ey}" r="${(armW / 2).toFixed(1)}" fill="${cover.fill}"/></g>`;
  // the phone: dark slab along the forearm, behind the fingers (the fingers are drawn over it)
  const front = view === 'front';
  const phone = `<g transform="translate(${palmX.toFixed(1)} ${palmY.toFixed(1)}) rotate(${th2.toFixed(1)})" opacity="${k > 0.05 ? 1 : 0}">`
    + `<rect x="${front ? -8 : -6.5}" y="-14" width="${front ? 16 : 13}" height="54" rx="4.5" fill="#1d1d23" stroke="#0c0c10" stroke-width="1.2"/>`
    + `<rect x="${front ? -5.5 : -4}" y="-10" width="${front ? 11 : 8}" height="46" rx="3" fill="#34343e"/>`
    + `<rect x="-2.5" y="-12" width="5" height="1.6" rx=".8" fill="#0c0c10"/></g>`;
  const parts = defs + upper + phone + fore + disc;
  return svg.slice(0, open.index) + svg.slice(aEnd, hEnd) + parts + svg.slice(hEnd);
};

const armAngle = (hand: [number, number]) => (Math.atan2(-hand[0], hand[1] + 160) * 180) / Math.PI;

export const Char: React.FC<CharP> = (p) => {
  const f = useCurrentFrame();
  const { char = 'man-kurta', x, y, s = 1, flip, pose = 'stand', mouthShape, smile, sad } = p;
  const data = CHARS[char];
  const baseView: View = (p.view && data.views[p.view] ? p.view : data.views.side ? 'side' : 'front') as View;
  // whole-body turn: side -> front -> opposite side, front -> back (the character is squeezed a little while it pivots)
  const tu = Math.max(0, Math.min(1, p.turn ?? 0));
  let view: View = baseView, flipEff = !!flip, turnXs = 1;
  if (tu > 0 && baseView === 'side' && data.views.front) {
    if (tu < 0.3) turnXs = 1 - 0.3 * (tu / 0.3);
    else if (tu <= 0.7) { view = 'front'; turnXs = 0.9; }
    else { flipEff = !flipEff; turnXs = 0.7 + 0.3 * ((tu - 0.7) / 0.3); }
  } else if (tu > 0 && baseView === 'front') {
    turnXs = 1 - 0.45 * Math.sin(Math.PI * tu);
    if (tu >= 0.5 && data.views.back) view = 'back';
  } else if (tu > 0 && baseView === 'back' && data.views.front) {
    turnXs = 1 - 0.45 * Math.sin(Math.PI * tu);
    if (tu >= 0.5) view = 'front';
  }
  let svg = data.views[view] as string;
  // a character made from the user's own picture: the picture is drawn as is, blink/mouth overlays come from `svg`
  const img = data.imgs ? (data.imgs[view] ?? data.imgs.front) : undefined;
  const sideways = ((p.view as string) === 'side' || (p.view as string) === 'back3') && !(data.imgs && data.imgs[p.view as string]);

  // natural, automatic blinking (the old `blink={blinkAt(f)}` boolean is ignored on purpose)
  const bl = p.blink === 'off' || p.expr === 'happy' || p.expr === 'surprised' ? { closed: false, squash: 1 } : blinkState(f, hash(char) + Math.round(x));
  const crying = !!p.tears;
  const fearAmt = p.fear === true ? 1 : Math.max(0, Math.min(1, Number(p.fear) || 0));
  const scaredFace = fearAmt > 0.25 && view !== 'back' && !crying && p.expr === undefined && !(char === 'petni' || char === 'brahmadaitya' || char.includes('bhut'));
  const baseExpr: Expr = p.expr ?? (scaredFace ? 'surprised' : sad || crying ? 'sad' : 'neutral');
  const expr: Expr = bl.closed ? 'blink' : baseExpr;
  const [mName, mAmt] = typeof p.mouth === 'string' ? p.mouth.split(':') : [null, null];
  const talk = (mName as Mouth | null) ?? (p.mouth ? VISEMES[Math.floor(f / 3) % VISEMES.length] : null);
  const mouthBase = mAmt ? Math.max(0.5, Math.min(1.3, parseFloat(mAmt))) : 1;
  // speaking mouths open 10% wider than the raw value (v42): at phone size the lips of a speaker were hard to tell from a listener's
  const MOUTH_BOOST = 1.1;
  const mouthK = Math.min(1.45, mouthBase * MOUTH_BOOST);
  const shape: Mouth = mouthShape ?? talk ?? (smile ? 'smile' : scaredFace ? 'O' : sad || crying ? 'sad' : 'rest');

  const flyAmt = p.fly === true ? 1 : p.fly ? Math.min(1, Math.max(0, p.fly)) : 0;
  const flying = flyAmt > 0;
  const runAmt = p.run === true ? 1 : p.run ? Math.min(1, Math.max(0, p.run)) : 0;
  const RM = runAmt > 0 ? 1.5 : 1; // run = bigger swing
  const walkAmt = Math.max(p.walk === true ? 1 : p.walk ? Math.min(1, Math.max(0, p.walk)) : 0, runAmt);
  const walking = walkAmt > 0 && !flying; // flying wins over walking
  const lying = pose === 'lie' && view === 'side' && !walking && !flying; // lying / sitting up in bed (side view only)
  const lieAmt = lying ? Math.max(0, Math.min(1, p.lie ?? 1)) : 0;
  const sit = (pose === 'sit' || (pose === 'lie' && !lying)) && !walking && !flying; // walking and flying characters are always upright
  // look at a thing / look behind: head only (the body does not move). See `lookAt`, `lookBack`, `turn`.
  let gazeX = p.eyes?.[0] ?? 0, gazeY = p.eyes?.[1] ?? 0;
  let lookX = p.look ?? 0, backAmt = view === 'side' ? Math.max(0, Math.min(1, p.lookBack ?? 0)) : 0, lookTilt = 0;
  if (p.lookAt && view !== 'back') {
    const amt = Math.max(0, Math.min(1, p.lookAmt ?? 1));
    const k0 = K * s * data.scale, ka = sit || lying ? k0 : k0 / CHAR_SHRINK;
    const headY = y + 150 * ka + (sit || lying ? 0 : 11 * s) - 353 * k0;      // where the head is in the scene
    const dx = p.lookAt[0] - x, dy = p.lookAt[1] - headY;
    const up = Math.atan2(dy, Math.max(30, Math.abs(dx))) * 180 / Math.PI;   // + = target below the head
    lookTilt = Math.max(-16, Math.min(16, up * 0.5)) * amt;
    // the pupils lead the head: they go to the thing first and further than the head turns
    gazeY += Math.max(-1, Math.min(1, dy / 90)) * amt;
    if (view === 'side') gazeX += 0.6 * amt; else gazeX += Math.max(-1, Math.min(1, dx / 70)) * amt;
    if (view === 'side') {
      const ahead = (flipEff ? -1 : 1) * dx >= 0;
      if (!ahead) backAmt = Math.max(backAmt, amt);
    } else lookX = Math.max(-1, Math.min(1, lookX + (dx / 110) * amt));
  }
  // seated, side view: the near hand rests on the knee (arm hangs 27 degrees forward); front/back: arms hang at the sides. For arms stretched forward (a table, a gesture) pass hand={[128, -126]}.
  const phoneAmt = p.phone === true ? 1 : p.phone ? Math.max(0, Math.min(1, p.phone)) : 0; // phone call: bent arm, see phoneArm()
  const phoneOn = !!p.phone && view !== 'back' && !(char === 'petni' || char === 'brahmadaitya' || char.includes('bhut'));
  const hand = phoneOn ? undefined : p.hand ?? (sit ? (view === 'side' ? [66, -30] : undefined) : p.arm === 'raise' ? [120, -150] : undefined);
  const armHeld = !!hand || phoneOn; // a held arm is not swung by walk / fly
  svg = applyLook(svg, char, view, lookOf(p), !sit && !walking && !flying);
  // IMPORTANT: pick the eyes / mouth AFTER applyLook. applyLook caches its result per (char, view, look); picking before
  // it froze the very first expression and mouth of a character for the whole video (stills looked fine, video never changed).
  svg = pick(svg, 'expr', expr, 'neutral');
  if (!bl.closed && bl.squash < 1 && expr === 'neutral') svg = squashEyes(svg, bl.squash);
  svg = gazeEyes(svg, view, view === 'front' && flipEff ? -gazeX : gazeX, gazeY, scaredFace ? 1 - 0.38 * fearAmt : 1, scaredFace ? 13 * fearAmt : 0); // pupils (eyes only), see `eyes` / `lookAt`; scared: small pupils, worried brows
  svg = pick(svg, 'mouth', shape, shape === 'shout' ? 'A' : 'rest');
  // frightened and silent: a small gasping 'O' that quivers
  const mk = scaredFace && !talk && !mouthShape ? 0.7 + 0.1 * Math.sin(f * 1.3) * fearAmt : mouthK;
  if (mk !== 1 && !['rest', 'smile', 'sad', 'MBP'].includes(shape)) svg = scaleMouth(svg, mk);
  if (crying && view !== 'back') {
    // tears live inside the head group (just before the mouth groups), so they follow tilt, turn and sob
    const info = faceInfo(data.views[view] as string, `${char}-${view}`);
    if (info) svg = svg.replace(/<g id="[^"]*-mouth-rest"/, (m) => tearsMarkup(f, view, info, p.tears === 'heavy' ? 'heavy' : 'soft', hash(char) % 7) + m);
  }
  if (scaredFace) {
    const info = faceInfo(data.views[view] as string, `${char}-${view}`);
    if (info) svg = svg.replace(/<g id="[^"]*-mouth-rest"/, (m) => sweatMarkup(f, view, info, fearAmt, hash(char) % 7) + m);
  }
  // ghost eyes: red, on the character's own eyes, inside the head group (see eyeglow.ts). Closed eyes (blink) show no glow.
  const ghostEyes = p.redEyes ?? (char === 'petni' || char === 'brahmadaitya');
  if (ghostEyes && view !== 'back' && !bl.closed && expr !== 'blink') {
    const info = faceInfo(data.views[view] as string, `${char}-${view}`);
    if (info) svg = svg.replace(/<g id="[^"]*-mouth-rest"/, (m) => glowEyesMarkup(f, view, info, bl.squash, hash(char) % 5) + m);
  }
  if (hand) svg = rotatePart(svg, view === 'front' ? 'arm-r' : 'arm-near', armAngle(hand));
  if (sit) svg = sitLegs(svg, `${char}-${view}-sit`, view);
  // garment to the knee while seated: kurta (man-kurta) and the shirts of the other men always (side view lap); `long` adds it to any
  // character, `long={false}` switches it off. Dresses and sarees keep their own shape.
  const lapChar = ['man-kurta', 'old-man', 'bearded-man', 'boy-cap'].includes(char);
  if (sit && p.long !== false && (lapChar || p.long)) {
    if (view === 'side') svg = kurtaLap(svg);
    else if (char === 'man-kurta' || p.long) svg = kurtaKnee(svg, `${char}-${view}-sit`);
  }

  // lying / sitting up: the whole body is rotated about the hip (see bodyRot below); the legs stay stretched forward on the bed
  // (net -90 degrees), the near arm pushes into the mattress while the body rises.
  let bodyRot = 0;
  if (lying) {
    bodyRot = -90 * lieAmt;
    svg = rotatePart(svg, 'leg-near', -90 - bodyRot);
    svg = rotatePart(svg, 'leg-far', -90 - bodyRot - 4 * lieAmt);
    svg = rotatePart(svg, 'arm-far', 6 * lieAmt);
    if (!armHeld) svg = rotatePart(svg, 'arm-near', -bodyRot * Math.sin(Math.PI * lieAmt) * 1.05);
  }

  // walk cycle: legs and arms swing in opposition, the hips dip when the legs are apart
  let drop = 0, hop = 0;
  if (walking) {
    const ph = (f / FPS) * 2 * Math.PI * (p.walkSpeed ?? (runAmt > 0 ? 2.3 : 1.1));
    const sw = Math.sin(ph);
    const legless = !svg.includes('data-part="leg-'); // ghosts have no legs: they glide with a gentle float
    if (legless) {
      const arm = WALK_ARM * 0.6 * walkAmt * sw;
      if (view === 'side') {
        if (!armHeld) svg = rotatePart(svg, 'arm-near', -arm);
        svg = rotatePart(svg, 'arm-far', arm);
      } else {
        svg = rotatePart(svg, 'arm-l', arm * 0.4);
        if (!armHeld) svg = rotatePart(svg, 'arm-r', -arm * 0.4);
      }
      hop = Math.abs(sw) * 5 * RM * walkAmt;
    } else if (view === 'side') {
      const leg = WALK_LEG * RM * walkAmt * sw, arm = WALK_ARM * RM * walkAmt * sw;
      svg = rotatePart(svg, 'leg-near', leg);
      svg = rotatePart(svg, 'leg-far', -leg);
      if (!armHeld) svg = rotatePart(svg, 'arm-near', -arm);
      svg = rotatePart(svg, 'arm-far', arm);
      drop = 140 * (1 - Math.cos((leg * Math.PI) / 180)); // hips dip as the legs open, so the front foot stays on the ground
    } else {
      // front / back view (walking towards or away from the viewer): feet lift alternately, arms swing a little
      const lift = (v: number) => Math.max(0, v) * WALK_LIFT * walkAmt;
      svg = xformPart(svg, 'leg-l', `translate(0 ${(-lift(sw)).toFixed(1)})`);
      svg = xformPart(svg, 'leg-r', `translate(0 ${(-lift(-sw)).toFixed(1)})`);
      const a = WALK_FRONT_ARM * walkAmt * sw;
      svg = rotatePart(svg, 'arm-l', a);
      if (!armHeld) svg = rotatePart(svg, 'arm-r', -a);
      hop = Math.abs(sw) * 2 * RM * walkAmt;
    }
  }

  // flying: the body rises and hovers, legs trail behind, arms float out
  let lift = 0;
  if (flying) {
    const t = f / FPS;
    const bob = Math.sin(t * 2 * Math.PI * 0.6) * 6, sway = Math.sin(t * 2 * Math.PI * 0.45);
    lift = ((p.flyHeight ?? FLY_HEIGHT) + bob) * flyAmt;
    const hasLegs = svg.includes('data-part="leg-');
    if (view === 'side') {
      if (hasLegs) {
        svg = rotatePart(svg, 'leg-near', (14 + 4 * sway) * flyAmt);
        svg = rotatePart(svg, 'leg-far', (20 - 4 * sway) * flyAmt);
      }
      if (!armHeld) svg = rotatePart(svg, 'arm-near', (-28 + 5 * sway) * flyAmt);
      svg = rotatePart(svg, 'arm-far', (-34 - 5 * sway) * flyAmt);
    } else {
      if (hasLegs) {
        svg = rotatePart(svg, 'leg-l', (4 + 2 * sway) * flyAmt);
        svg = rotatePart(svg, 'leg-r', (-4 - 2 * sway) * flyAmt);
      }
      svg = rotatePart(svg, 'arm-l', (22 + 4 * sway) * flyAmt);
      if (!armHeld) svg = rotatePart(svg, 'arm-r', (-22 - 4 * sway) * flyAmt);
    }
  }

  // jump: extra lift (see hopArc() in kit.tsx); legs tuck a little in the air
  const air = Math.max(0, p.jump ?? 0);
  if (air > 0) {
    lift += air;
    if (view === 'side') { svg = rotatePart(svg, 'leg-near', 18); svg = rotatePart(svg, 'leg-far', -10); }
  }
  if (phoneOn) svg = phoneArm(svg, view, phoneAmt, `ph-${char}-${view}`, sit && view === 'side' ? armAngle([66, -30]) : 0);
  // head tilt: explicit (`head`) plus a tiny idle sway so standing/sitting characters never look frozen
  const sob = p.tears === 'heavy' ? Math.sin(f * 0.62) * 1.1 * (0.6 + 0.4 * Math.sin(f * 0.11)) : 0; // sobbing: small quick shudder
  // while a character speaks the head follows the syllables a little (a nod of about 1 degree on each wide vowel), like a real talker
  const nod = mAmt && !['rest', 'MBP'].includes(shape) ? (mouthBase - 0.9) * 2.4 + Math.sin(f * 0.47) * 0.3 : 0;
  const fearK = p.fear === true ? 1 : Math.max(0, Math.min(1, Number(p.fear) || 0));
  const fearHead = fearK ? Math.sin(f * 2.6 + 1) * 1.6 * fearK : 0;
  const headDeg = (p.head ?? 0) + lookTilt + sob + nod + fearHead + (p.idle === false || walking || flying ? 0 : Math.sin(f / 38) * 1.3);
  // clamp: beyond about 18 degrees the neck separates from the torso and the head looks like it spins off
  const headSafe = Math.max(-18, Math.min(18, headDeg));
  const lk = Math.max(-1, Math.min(1, lookX));
  // front view: faces are 2% longer (vertical stretch of the head from the neck base, so it grows upward)
  const longFace = view === 'front' ? ` translate(0 ${FACE_PIVOT_Y}) scale(1 ${FRONT_FACE_LONG}) translate(0 ${-FACE_PIVOT_Y})` : '';
  // side view, head turned to look behind: the head is mirrored about its centre (squeezed thin on the way), the neck stays
  const backTf = backAmt > 0 ? ` translate(3 0) scale(${(() => { const c = Math.cos(Math.PI * Math.min(1, backAmt)); return (Math.abs(c) < 0.22 ? (c < 0 ? -0.22 : 0.22) : c).toFixed(3); })()} 1) translate(-3 0)` : '';
  if (headSafe || lk || longFace || backAmt) {
    const turn = longFace + backTf + (lk ? ` translate(${(lk * 9).toFixed(1)} 0) translate(0 -355) scale(${(1 - 0.16 * Math.abs(lk)).toFixed(3)} 1) translate(0 355)` : '');
    svg = svg.replace(
      /(data-part="head" data-px="(-?[\d.]+)" data-py="(-?[\d.]+)")/g,
      (_m, attrs: string, px: string, py: string) => `${attrs} transform="rotate(${headSafe.toFixed(1)} ${px} ${py})${turn}"`,
    );
  }

  const imgWalk = { sw: walking ? Math.sin((f / FPS) * 2 * Math.PI * (p.walkSpeed ?? (runAmt > 0 ? 2.3 : 1.1))) : 0, amt: walkAmt * RM };
  if (img && walking) hop = Math.abs(imgWalk.sw) * (img.parts ? 3 : 4) * walkAmt;
  const k = K * s * data.scale; // each SVG carries its own design scale (child / adult heights)
  // Where the feet touch the ground. Standing/walking/flying characters keep their feet on the same
  // ground line as before the resize (unshrunk size); seated characters stay hip-anchored so benches still fit.
  const kAnchor = sit || lying ? k : K * s * data.scale / CHAR_SHRINK;
  const gy = y + 150 * kAnchor + (sit || lying ? 0 : 11 * s) + drop * k - hop * s;
  const oy = gy - lift * s;
  const lean = (p.lean ?? 0) + 9 * runAmt + bodyRot;
  return (
    <>
      {(flying || air > 0) && (
        // shadow on the ground: smaller and lighter the higher the character floats
        <ellipse cx={x} cy={gy} rx={46 * k * (1 - Math.min(0.5, lift / 400))} ry={9 * k} fill="#000" opacity={0.22 * (1 - Math.min(0.8, lift / 260))} />
      )}
      <g transform={`translate(${(x + fearK * 1.5 * (Math.sin(f * 2.1) + 0.5 * Math.sin(f * 4.3 + 2))).toFixed(2)},${(oy + fearK * 0.8 * Math.sin(f * 2.9 + 1)).toFixed(2)}) scale(${(flipEff ? -k : k) * turnXs},${k})`}>
        <g transform={lean || (img && !img.parts && walking) ? `rotate(${(lean + (img && !img.parts && walking ? 1.6 * imgWalk.sw * walkAmt : 0)).toFixed(2)} 0 ${img && !img.parts ? 0 : -150})` : undefined}>
          <g transform={img && sideways ? 'skewY(-3.5) scale(0.9 1)' : undefined}>
          {img && !img.parts && <image href={img.href} x={img.x} y={img.y} width={img.w} height={img.h} />}
          {img && img.parts ? (() => {
            // picture puppet (user's own picture split into pieces): legs behind the body, arms and head in front
            const P = img.parts!;
            const side = (view as string) === 'side' || (view as string) === 'back3';
            const legA = (side ? 16 : 5) * imgWalk.sw * imgWalk.amt;
            const armA = (side ? 12 : 6) * imgWalk.sw * imgWalk.amt;
            const lift = (v: number) => (side ? 0 : Math.max(0, v) * 7 * imgWalk.amt);
            const piece = (n: string, tf: string) => P[n] ? (
              <g key={n} transform={tf}><image href={P[n].href} x={P[n].x} y={P[n].y} width={P[n].w} height={P[n].h} /></g>
            ) : null;
            const rot = (n: string, deg: number) => P[n] ? `rotate(${deg.toFixed(2)} ${P[n].px} ${P[n].py})` : '';
            const raise = hand ? armAngle(hand) : null;
            const hd = Math.max(-5, Math.min(5, headSafe));
            return (
              <>
                {piece('leg-l', `translate(0 ${(-lift(imgWalk.sw)).toFixed(2)}) ${rot('leg-l', legA)}`)}
                {piece('leg-r', `translate(0 ${(-lift(-imgWalk.sw)).toFixed(2)}) ${rot('leg-r', -legA)}`)}
                <image href={img.href} x={img.x} y={img.y} width={img.w} height={img.h} />
                {piece('arm-l', rot('arm-l', -armA))}
                {piece('arm-r', rot('arm-r', raise !== null ? raise : armA))}
                <g transform={P.head ? `rotate(${hd.toFixed(2)} ${P.head.px} ${P.head.py})${side ? ` translate(${(P.head.px * 0.0 + 5).toFixed(1)} 0) translate(${P.head.px} ${P.head.py}) scale(0.94 1) translate(${-P.head.px} ${-P.head.py})` : ''}` : undefined}>
                  {piece('head', '')}
                  <g dangerouslySetInnerHTML={{ __html: svg }} />
                </g>
              </>
            );
          })() : null}
          {!(img && img.parts) && <g dangerouslySetInnerHTML={{ __html: svg }} />}
          </g>
        </g>
      </g>
    </>
  );
};

/** drop-in for the old figure component (sits by default, like the old one) */
export const Person: React.FC<PersonP> = (p) => <Char pose="sit" {...p} />;

/** small crowd member: the same characters, front view, no speech */
const MINI_POOL: CharName[] = ['man-kurta', 'old-man', 'girl-purple', 'bearded-man', 'woman-saree', 'boy-cap'];
function hash(str: string): number { return Array.from(str).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); }
export const Mini: React.FC<{ x: number; y: number; s?: number; color?: string; char?: CharName; flip?: boolean; bob?: number } & Look> = (p) => {
  const { x, y, s = 1, color = '', char, flip, bob = 0 } = p;
  const f = useCurrentFrame();
  const name = char ?? MINI_POOL[hash(color) % MINI_POOL.length];
  const data = CHARS[name];
  let svg = applyLook(data.views.front, name, 'front', lookOf(p), true);
  svg = pick(svg, 'expr', blinkState(f, hash(name) + Math.round(x)).closed ? 'blink' : 'neutral', 'neutral');
  svg = pick(svg, 'mouth', 'rest', 'rest');
  const k = 0.37 * s * data.scale;
  return (
    <g transform={`translate(${x},${y + bob + 38 * s}) scale(${flip ? -k : k},${k})`}>
      <g dangerouslySetInnerHTML={{ __html: svg }} />
    </g>
  );
};

export const Bubble: React.FC<{ x: number; y: number; text: string; delay?: number; w?: number; tail?: 'l' | 'r'; dark?: boolean }> = ({ x, y, text, delay = 0, w = 70, tail = 'l', dark }) => {
  const f = useCurrentFrame();
  const sc = spring({ frame: f - delay, fps: FPS, config: SPRING });
  const fill = dark ? '#2f2a27' : '#F6EFE8';
  const tx = dark ? '#F6EFE8' : C.ink;
  return (
    <g transform={`translate(${x},${y}) scale(${sc})`} opacity={Math.min(1, sc)}>
      <rect x={-w / 2} y={-26} width={w} height={42} rx={20} fill={fill} stroke={O} strokeWidth={2.5} />
      <path d={tail === 'l' ? 'M-14 14 L-24 30 L2 14Z' : 'M14 14 L24 30 L-2 14Z'} fill={fill} stroke={O} strokeWidth={2.5} strokeLinejoin="round" />
      <rect x={-w / 2 + 3} y={8} width={w - 6} height={9} fill={fill} />
      <text x={0} y={5} textAnchor="middle" fontFamily="Hind" fontWeight={700} fontSize={22} fill={tx}>{text}</text>
    </g>
  );
};
