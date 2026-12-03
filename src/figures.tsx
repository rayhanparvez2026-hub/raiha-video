import React from 'react';
import { spring, useCurrentFrame } from 'remotion';
import { C, FPS, SPRING } from './theme';
import { CHARS, CharName } from './chars.generated';
import ROLES from './roles.json';

const O = C.outline;

export type { CharName };
export type View = 'front' | 'side' | 'back' | 'back3';
export type Expr = 'neutral' | 'blink' | 'happy' | 'sad' | 'angry' | 'surprised';
export type Mouth = 'rest' | 'smile' | 'sad' | 'A' | 'E' | 'O' | 'U' | 'MBP' | 'FV' | 'shout';

/**
 * Characters come from public/characters/*.svg (rigged: head / torso / arms / legs, six eye
 * expressions, ten mouth shapes, front / side / back views). tools/build_chars.py turns them into
 * src/chars.generated.ts. To change a character, replace its SVG and re-run that script.
 */
/**
 * Custom look for any library character (recolour + props). Everything is optional.
 * Role colours (hex strings): skin, shirt (main garment / saree / dress), pants (legs), hair, shoes,
 * cap (boy-cap), border + blouse (woman-saree), body (bhut). Roles come from src/roles.json;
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
  /** no head (skondhokata): the head is removed and a neck stump is left. Ignored for the main characters man-kurta and woman-saree. */
  headless?: boolean;
};

export type CharP = Look & {
  char?: CharName;
  /** x = body centre, y = hip height (same anchor the old figures used) */
  x: number; y: number; s?: number; flip?: boolean;
  pose?: 'sit' | 'stand';
  /** side = three-quarter view turned to the right (both eyes visible; use `flip` to turn left); front = faces the viewer;
   *  back = seen straight from behind; back3 = seen from behind at an angle, facing away to the upper right (cheek edge and one ear visible; `flip` = upper left) */
  view?: View;
  expr?: Expr; mouthShape?: Mouth;
  /** where the near hand should reach, in the old figure coordinates (shoulder = [0,-160]) */
  hand?: [number, number]; arm?: 'rest' | 'raise';
  // shortcuts kept so existing scenes keep working
  /** mouth: true = generic talking loop, or a Mouth shape (mouthOpen() returns one, driven by the real voice level). blink: automatic natural blinking is always on; a boolean is ignored, 'off' disables it (use expr="blink" for deliberately closed eyes). */
  mouth?: boolean | Mouth; smile?: boolean; sad?: boolean; blink?: boolean | 'off';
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
const LOOK_KEYS = [...ROLE_KEYS, 'colors', 'glasses', 'mustache', 'lungi', 'long', 'headless'] as const;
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
/** the female lead: never a ghost (no flying, no headless, no pale/ghostly recolour of skin) */
const LEAD_WOMAN = 'woman-saree';
const humanLook = (l: Look): Look => {
  const o: Look = { ...l };
  delete o.skin; delete o.body; delete o.headless;
  if (o.colors) o.colors = Object.fromEntries(Object.entries(o.colors).filter(([k]) => !['#edc49c', '#ddb088', '#c39670', '#d0a27c', '#9c7350'].includes(k.toLowerCase())));
  return o;
};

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

const LOOK_CACHE = new Map<string, string>();
/** recolour + add props (glasses, mustache, lungi, long shirt) to one view of a character */
const applyLook = (svg: string, char: string, view: View, look: Look, standing: boolean) => {
  const key = `${char}|${view}|${standing}|${JSON.stringify(look)}`;
  const hit = LOOK_CACHE.get(key);
  if (hit) return hit;
  const roles = roleTable(char);
  const hasLegs = svg.includes('data-part="leg-');
  const lungi = look.lungi ? (typeof look.lungi === 'string' ? look.lungi : '#8f98a0') : '';
  let out = recolor(svg, buildRules(char, lungi && !look.pants ? { ...look, pants: lungi } : look));

  // garments that hang below the torso: drawn behind the torso, so the shirt hem stays on top
  let below = '';
  if (hasLegs && standing && lungi) {
    const pts = view !== 'side' ? '-58,-150 58,-150 64,-28 -64,-28' : '-45,-150 54.8,-150 58,-28 -52.1,-28';
    below += `<polygon points="${pts}" fill="${lungi}" stroke="${lungi}" stroke-width="6" stroke-linejoin="round"/>` +
      `<path d="M0 -104 L0 -34" stroke="${darker(lungi)}" stroke-width="2.5" opacity="0.6"/>`;
  }
  if (hasLegs && standing && look.long) {
    const c = look.shirt ?? roles.shirt?.c[0] ?? '#888888';
    const pts = view !== 'side' ? '-66,-150 66,-150 72,-48 -72,-48' : '-54.5,-150 59,-150 61.9,-48 -61.9,-48';
    below += `<polygon points="${pts}" fill="${c}" stroke="${c}" stroke-width="8" stroke-linejoin="round"/>`;
  }
  if (below) out = out.replace(/<g [^>]*data-part="torso"/, (m) => below + m);

  const headless = !!look.headless && !MAIN_CHARS.includes(char); // main characters never lose their head
  if (headless) out = cutHead(out, look.skin ?? roles.skin?.c[0] ?? '#d4a981');

  // face props (no face in the back view)
  let face = '';
  if (view !== 'back' && view !== 'back3' && !headless) {
    if (look.glasses) {
      const c = typeof look.glasses === 'string' ? look.glasses : '#3a3a3a';
      face += view === 'front'
        ? `<g fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"><circle cx="-19" cy="-352" r="13"/><circle cx="19" cy="-352" r="13"/><path d="M-6 -354 Q0 -358 6 -354"/><path d="M-32 -352 L-42 -354 M32 -352 L42 -354"/></g>`
        : `<g fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"><circle cx="-1.9" cy="-352" r="13"/><ellipse cx="33.4" cy="-352" rx="8" ry="13"/><path d="M11.1 -354 Q18 -358 25.4 -354"/><path d="M-14.9 -352 L-34 -354"/></g>`;
    }
    if (look.mustache) {
      const c = typeof look.mustache === 'string' ? look.mustache : look.hair ?? roles.hair?.c[0] ?? '#151515';
      face += view === 'front'
        ? `<path d="M-17 -332 Q-9 -342 0 -334 Q9 -342 17 -332 Q9 -328 0 -330 Q-9 -328 -17 -332Z" fill="${c}"/>`
        : `<path d="M0.6 -332 Q9.9 -342 19 -334 Q26.6 -342 32.2 -332 Q26.6 -328 19 -330 Q9.9 -328 0.6 -332Z" fill="${c}"/>`;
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

/** bend the legs: thigh forward at hip height, shin hanging from the knee */
const sitLegs = (svg: string, uid: string, view: View = 'side') => {
  let any = false;
  if (view !== 'side') {
    // front/back: the thighs point at / away from the camera, so only a short stub is visible; the shins hang straight down
    const o = svg.replace(
      /<g id="[^"]*" data-part="leg-[a-z]+" data-px="(-?[\d.]+)" data-py="(-?[\d.]+)">([\s\S]*?)<\/g>/g,
      (_m, _px: string, _py: string, body: string) => {
        any = true;
        return `<g clip-path="url(#${uid}-f)">${body}</g><g transform="translate(0 -58)"><g clip-path="url(#${uid}-s)">${body}</g></g>`;
      },
    );
    return any ? `<defs><clipPath id="${uid}-f"><rect x="-300" y="-153" width="600" height="13"/></clipPath><clipPath id="${uid}-s"><rect x="-300" y="-80" width="600" height="100"/></clipPath></defs>` + o : o;
  }
  const out = svg.replace(
    /<g id="[^"]*" data-part="leg-[a-z]+" data-px="(-?[\d.]+)" data-py="(-?[\d.]+)">([\s\S]*?)<\/g>/g,
    (_m, px: string, py: string, body: string) => {
      any = true;
      return (
        `<g transform="rotate(-90 ${px} ${py})"><g clip-path="url(#${uid}-t)">${body}</g></g>` +
        `<g transform="translate(70 -80)"><g clip-path="url(#${uid}-s)">${body}</g></g>`
      );
    },
  );
  if (!any) return out;
  return (
    `<defs><clipPath id="${uid}-t"><rect x="-300" y="-153" width="600" height="73"/></clipPath>` +
    `<clipPath id="${uid}-s"><rect x="-300" y="-80" width="600" height="100"/></clipPath></defs>` + out
  );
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
/** vertical squash of the open eye (half-closed lid), keeps the brow where it is */
const squashEyes = (svg: string, sy: number) =>
  svg.replace(/(<g[^>]*data-expr="neutral"[^>]*>\s*<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\((-?[\d.]+)\))\)/g,
    (_m, head: string) => `${head} ${sy})`);

const armAngle = (hand: [number, number]) => (Math.atan2(-hand[0], hand[1] + 160) * 180) / Math.PI;

export const Char: React.FC<CharP> = (p) => {
  const f = useCurrentFrame();
  const { char = 'man-kurta', x, y, s = 1, flip, pose = 'stand', mouthShape, smile, sad } = p;
  const data = CHARS[char];
  const view: View = (p.view && data.views[p.view] ? p.view : data.views.side ? 'side' : 'front') as View;
  let svg = data.views[view] as string;
  // a character made from the user's own picture: the picture is drawn as is, blink/mouth overlays come from `svg`
  const img = data.imgs ? (data.imgs[view] ?? data.imgs.front) : undefined;
  /** picture characters have one front picture: walking/turned sideways they get a slight angle (narrower, tilted) */
  const sideways = (p.view === 'side' || p.view === 'back3') && !(data.imgs && data.imgs[p.view]);

  // natural, automatic blinking (the old `blink={blinkAt(f)}` boolean is ignored on purpose)
  const bl = p.blink === 'off' || p.expr === 'happy' || p.expr === 'surprised' ? { closed: false, squash: 1 } : blinkState(f, hash(char) + Math.round(x));
  const baseExpr: Expr = p.expr ?? (sad ? 'sad' : 'neutral');
  const expr: Expr = bl.closed ? 'blink' : baseExpr;
  const talk = typeof p.mouth === 'string' ? p.mouth : p.mouth ? VISEMES[Math.floor(f / 3) % VISEMES.length] : null;
  const shape: Mouth = mouthShape ?? talk ?? (smile ? 'smile' : sad ? 'sad' : 'rest');

  // the female lead (woman-saree) is NEVER a ghost: she never flies/floats and keeps her own skin colour
  const leadWoman = char === LEAD_WOMAN;
  const flyAmt = leadWoman ? 0 : p.fly === true ? 1 : p.fly ? Math.min(1, Math.max(0, p.fly)) : 0;
  const flying = flyAmt > 0;
  const runAmt = p.run === true ? 1 : p.run ? Math.min(1, Math.max(0, p.run)) : 0;
  const RM = runAmt > 0 ? 1.5 : 1; // run = bigger swing
  const walkAmt = Math.max(p.walk === true ? 1 : p.walk ? Math.min(1, Math.max(0, p.walk)) : 0, runAmt);
  const walking = walkAmt > 0 && !flying; // flying wins over walking
  const sit = pose === 'sit' && !walking && !flying; // walking and flying characters are always upright
  const hand = p.hand ?? (sit && !data.imgs ? [128, -126] : p.arm === 'raise' ? [120, -150] : undefined);
  svg = applyLook(svg, char, view, leadWoman ? humanLook(lookOf(p)) : lookOf(p), !sit && !walking && !flying);
  // IMPORTANT: pick the eyes / mouth AFTER applyLook. applyLook caches its result per (char, view, look); picking before
  // it froze the very first expression and mouth of a character for the whole video (stills looked fine, video never changed).
  svg = pick(svg, 'expr', expr, 'neutral');
  if (!bl.closed && bl.squash < 1 && expr === 'neutral') svg = squashEyes(svg, bl.squash);
  svg = pick(svg, 'mouth', shape, shape === 'shout' ? 'A' : 'rest');
  if (hand) svg = rotatePart(svg, view === 'side' ? 'arm-near' : 'arm-r', armAngle(hand));
  if (sit) svg = sitLegs(svg, `${char}-${view}-sit`, view);

  // walk cycle: legs and arms swing in opposition, the hips dip when the legs are apart
  let drop = 0, hop = 0;
  if (walking) {
    const ph = (f / FPS) * 2 * Math.PI * (p.walkSpeed ?? (runAmt > 0 ? 2.3 : 1.1));
    const sw = Math.sin(ph);
    const legless = !svg.includes('data-part="leg-'); // ghosts have no legs: they glide with a gentle float
    if (legless) {
      const arm = WALK_ARM * 0.6 * walkAmt * sw;
      if (view === 'side') {
        if (!hand) svg = rotatePart(svg, 'arm-near', -arm);
        svg = rotatePart(svg, 'arm-far', arm);
      } else {
        svg = rotatePart(svg, 'arm-l', arm * 0.4);
        if (!hand) svg = rotatePart(svg, 'arm-r', -arm * 0.4);
      }
      hop = Math.abs(sw) * 5 * RM * walkAmt;
    } else if (view === 'side') {
      const leg = WALK_LEG * RM * walkAmt * sw, arm = WALK_ARM * RM * walkAmt * sw;
      svg = rotatePart(svg, 'leg-near', leg);
      svg = rotatePart(svg, 'leg-far', -leg);
      if (!hand) svg = rotatePart(svg, 'arm-near', -arm);
      svg = rotatePart(svg, 'arm-far', arm);
      drop = 140 * (1 - Math.cos((leg * Math.PI) / 180)); // hips dip as the legs open, so the front foot stays on the ground
    } else {
      // front / back view (walking towards or away from the viewer): feet lift alternately, arms swing a little
      const lift = (v: number) => Math.max(0, v) * WALK_LIFT * walkAmt;
      svg = xformPart(svg, 'leg-l', `translate(0 ${(-lift(sw)).toFixed(1)})`);
      svg = xformPart(svg, 'leg-r', `translate(0 ${(-lift(-sw)).toFixed(1)})`);
      const a = WALK_FRONT_ARM * walkAmt * sw;
      svg = rotatePart(svg, 'arm-l', a);
      if (!hand) svg = rotatePart(svg, 'arm-r', -a);
      hop = Math.abs(sw) * 2 * RM * walkAmt;
    }
  }

  // picture characters: walk phase for the puppet pieces, and a gentle body sway when the picture has no pieces
  const imgWalk = { sw: walking ? Math.sin((f / FPS) * 2 * Math.PI * (p.walkSpeed ?? (runAmt > 0 ? 2.3 : 1.1))) : 0, amt: walkAmt * RM };
  if (img && walking) hop = Math.abs(imgWalk.sw) * (img.parts ? 3 : 4) * walkAmt;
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
      if (!hand) svg = rotatePart(svg, 'arm-near', (-28 + 5 * sway) * flyAmt);
      svg = rotatePart(svg, 'arm-far', (-34 - 5 * sway) * flyAmt);
    } else {
      if (hasLegs) {
        svg = rotatePart(svg, 'leg-l', (4 + 2 * sway) * flyAmt);
        svg = rotatePart(svg, 'leg-r', (-4 - 2 * sway) * flyAmt);
      }
      svg = rotatePart(svg, 'arm-l', (22 + 4 * sway) * flyAmt);
      if (!hand) svg = rotatePart(svg, 'arm-r', (-22 - 4 * sway) * flyAmt);
    }
  }

  // jump: extra lift (see hopArc() in kit.tsx); legs tuck a little in the air
  const air = Math.max(0, p.jump ?? 0);
  if (air > 0) {
    lift += air;
    if (view === 'side') { svg = rotatePart(svg, 'leg-near', 18); svg = rotatePart(svg, 'leg-far', -10); }
  }
  // head tilt: explicit (`head`) plus a tiny idle sway so standing/sitting characters never look frozen
  const headDeg = (p.head ?? 0) + (p.idle === false || walking || flying ? 0 : Math.sin(f / 38) * 1.3);
  // clamp: beyond about 18 degrees the neck separates from the torso and the head looks like it spins off
  const headSafe = Math.max(-18, Math.min(18, headDeg));
  const lk = Math.max(-1, Math.min(1, p.look ?? 0));
  if (headSafe || lk) {
    const turn = lk ? ` translate(${(lk * 9).toFixed(1)} 0) translate(0 -355) scale(${(1 - 0.16 * Math.abs(lk)).toFixed(3)} 1) translate(0 355)` : '';
    svg = svg.replace(
      /(data-part="head" data-px="(-?[\d.]+)" data-py="(-?[\d.]+)")/g,
      (_m, attrs: string, px: string, py: string) => `${attrs} transform="rotate(${headSafe.toFixed(1)} ${px} ${py})${turn}"`,
    );
  }

  const k = K * s * data.scale; // each SVG carries its own design scale (child / adult heights)
  // Where the feet touch the ground. Standing/walking/flying characters keep their feet on the same
  // ground line as before the resize (unshrunk size); seated characters stay hip-anchored so benches still fit.
  const kAnchor = sit ? k : K * s * data.scale / CHAR_SHRINK;
  const gy = y + 150 * kAnchor + (sit ? 0 : 11 * s) + drop * k - hop * s;
  const oy = gy - lift * s;
  const lean = (p.lean ?? 0) + 9 * runAmt;
  return (
    <>
      {(flying || air > 0) && (
        // shadow on the ground: smaller and lighter the higher the character floats
        <ellipse cx={x} cy={gy} rx={46 * k * (1 - Math.min(0.5, lift / 400))} ry={9 * k} fill="#000" opacity={0.22 * (1 - Math.min(0.8, lift / 260))} />
      )}
      <g transform={`translate(${x},${oy}) scale(${flip ? -k : k},${k})`}>
        <g transform={lean || (img && !img.parts && walking) ? `rotate(${(lean + (img && !img.parts && walking ? 1.6 * imgWalk.sw * walkAmt : 0)).toFixed(2)} 0 ${img && !img.parts ? 0 : -150})` : undefined}>
          <g transform={img && sideways ? 'skewY(-3.5) scale(0.9 1)' : undefined}>
          {img && !img.parts && <image href={img.href} x={img.x} y={img.y} width={img.w} height={img.h} />}
          {img && img.parts ? (() => {
            // picture puppet (user's own picture split into pieces): legs behind the body, arms and head in front
            const P = img.parts!;
            const side = view === 'side' || view === 'back3';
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
const MINI_POOL: CharName[] = ['man-kurta', 'old-man', 'girl-purple', 'bearded-man', 'boy-cap'];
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
