/**
 * Tears (kanna). Pure function, no Remotion import: returns SVG markup in HEAD coordinates that
 * figures.tsx injects into the head group (so the tears follow head tilt / turn / sob).
 *
 * Each eye gets a tiny bead at the lower lid and one small drop that rolls down the cheek, falls off the jaw and fades,
 * then a long pause. Very subtle: 'soft' = one drop per eye, long pauses; 'heavy' (sobbing) = 2 drops, shorter pauses.
 */
export type TearStrength = 'soft' | 'heavy';

type Eye = { x: number; y: number; s: number };

const eyeCache = new Map<string, { eyes: Eye[]; mouthY: number } | null>();

/** read eye centres + mouth height of this view from the rigged SVG markup (cached per character+view) */
export const faceInfo = (svg: string, key: string) => {
  if (eyeCache.has(key)) return eyeCache.get(key)!;
  const a = svg.indexOf('data-expr="neutral"');
  const b = svg.indexOf('data-expr="blink"');
  let out: { eyes: Eye[]; mouthY: number } | null = null;
  if (a >= 0 && b > a) {
    const seg = svg.slice(a, b);
    const eyes: Eye[] = [];
    const re = /<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\((-?[\d.]+)\)">/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(seg))) {
      const e = { x: +m[1], y: +m[2], s: Math.abs(+m[3]) || 1 };
      // the eye group is the first translate group of each eye; brows etc. are not wrapped in a translate+scale(1) group at the same spot twice
      if (!eyes.some((q) => Math.abs(q.x - e.x) < 0.5 && Math.abs(q.y - e.y) < 0.5)) eyes.push(e);
    }
    // mouth height: side view carries it as data-my (its transform is the face-profile transform), front view in translate(x y)
    const mm = svg.match(/data-mouth="rest" data-my="(-?[\d.]+)"/) ?? svg.match(/data-mouth="rest" transform="translate\((-?[\d.]+) (-?[\d.]+)\)/);
    // only the real eyes: those at the eye line (brows / lashes sit in the same groups but are not separate translates)
    const top = eyes.length ? Math.min(...eyes.map((e) => e.y)) : 0;
    const real = eyes.filter((e) => Math.abs(e.y - top) < 3).slice(0, 2);
    if (real.length) out = { eyes: real, mouthY: mm ? +mm[mm.length - 1] : real[0].y + 30 };
  }
  eyeCache.set(key, out);
  return out;
};

const f1 = (n: number) => n.toFixed(1);

const drop = (x: number, y: number, r: number, op: number) =>
  `<g transform="translate(${f1(x)} ${f1(y)})" opacity="${op.toFixed(2)}">` +
  `<path d="M0 ${f1(-r * 2.1)} Q${f1(r * 1.15)} ${f1(-r * 0.3)} ${f1(r * 0.95)} ${f1(r * 0.35)} A${f1(r)} ${f1(r)} 0 1 1 ${f1(-r * 0.95)} ${f1(r * 0.35)} Q${f1(-r * 1.15)} ${f1(-r * 0.3)} 0 ${f1(-r * 2.1)}Z" fill="#b9e4ff" stroke="#4f9fd4" stroke-width="0.7"/>` +
  `<circle cx="${f1(-r * 0.35)}" cy="${f1(r * 0.05)}" r="${f1(Math.max(0.5, r * 0.28))}" fill="#fff" opacity=".9"/></g>`;

/**
 * Subtle by design: ONE small drop per eye at a time, long pauses between drops, a faint wet trail only behind the
 * drop (no permanent streak). 'soft' is the everyday crying; 'heavy' (sobbing) is still modest: 2 drops, shorter pauses.
 */
export const tearsMarkup = (
  f: number,
  view: 'front' | 'side' | 'back',
  info: { eyes: Eye[]; mouthY: number },
  strength: TearStrength = 'soft',
  seed = 0,
): string => {
  if (view === 'back') return '';
  const heavy = strength === 'heavy';
  const N = heavy ? 2 : 1; // drops per eye
  const P = heavy ? 84 : 140; // frames of one drop cycle (roll + pause)
  const ROLL = heavy ? 40 : 62; // frames to roll down the cheek
  const FALL = 7; // frames of the short fall off the jaw
  const SCALE = heavy ? 0.85 : 0.7; // drop size
  let out = '';
  info.eyes.forEach((eye, ei) => {
    const side = view === 'side';
    const lean = side ? -3 : Math.sign(eye.x || 1) * 3.5;
    const sx = eye.x + (side ? 1.5 : 0);
    const sy = eye.y + 6.5 * eye.s;
    const L = Math.max(26, Math.min(62, info.mouthY - eye.y + 7)); // eye -> jaw
    let lid = 0; // 0..1 how full the lower lid is (bead + shine)

    for (let i = 0; i < N; i++) {
      const ph = (i / N + ((seed * 0.37 + ei * 0.43) % 1)) % 1;
      const c = (f + ph * P) % P;
      if (c < ROLL) {
        const u = c / ROLL;
        const e = Math.pow(u, 1.3);
        const y = sy + L * e, x = sx + lean * u;
        const r = (1.5 + 1.2 * Math.min(1, u * 4)) * SCALE;
        // faint wet trail only behind the drop, fading towards the top
        out += `<path d="M${f1(sx)} ${f1(sy)} L${f1(x)} ${f1(y - r)}" stroke="#bfe6ff" stroke-width="${heavy ? 1.5 : 1.1}" fill="none" stroke-linecap="round" opacity="${(heavy ? 0.22 : 0.16) * (1 - u * 0.6)}"/>`;
        out += drop(x, y, r, Math.min(1, u * 8));
        lid = Math.max(lid, 1 - Math.min(1, u * 5));
      } else if (c < ROLL + FALL) {
        const w = (c - ROLL) / FALL; // fall off the jaw and vanish
        out += drop(sx + lean, sy + L + 3 + w * w * 12, 2.4 * SCALE, 0.8 * (1 - w));
      } else if (c > P - 28) {
        lid = Math.max(lid, (c - (P - 28)) / 28); // the next tear gathers at the lid
      }
    }
    if (lid > 0.05) {
      out += `<ellipse cx="${f1(eye.x)}" cy="${f1(eye.y + 5.2 * eye.s)}" rx="${f1(8 * eye.s)}" ry="${f1(0.9 + 0.9 * lid)}" fill="#cdeaff" opacity="${(0.15 + 0.25 * lid).toFixed(2)}"/>`;
      out += `<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1((0.6 + 0.9 * lid) * SCALE)}" fill="#b9e4ff" stroke="#4f9fd4" stroke-width="0.5" opacity="${(0.35 + 0.5 * lid).toFixed(2)}"/>`;
    }
  });
  return `<g data-part="tears" style="pointer-events:none">${out}</g>`;
};

/**
 * Cold sweat (bhoy): one or two small drops on the forehead / temple that slide down slowly and fade, then start again. HEAD coordinates, injected like the tears.
 * k = 0..1 fear amount (the drops fade in with it).
 */
export const sweatMarkup = (
  f: number,
  view: 'front' | 'side' | 'back',
  info: { eyes: Eye[]; mouthY: number },
  k: number,
  seed = 0,
): string => {
  if (view === 'back' || k <= 0.2) return '';
  const eyeTop = Math.min(...info.eyes.map((e) => e.y));
  const P = 70;
  let out = '';
  const spots = view === 'side'
    ? [{ x: info.eyes[0].x - 22, ph: 0, w: 1 }, { x: info.eyes[0].x - 8, ph: 0.5, w: 0.8 }]
    : [{ x: Math.max(...info.eyes.map((e) => e.x)) + 12, ph: 0, w: 1 }, { x: Math.min(...info.eyes.map((e) => e.x)) - 6, ph: 0.55, w: 0.8 }];
  spots.forEach((sp, i) => {
    const c = (f + (sp.ph + ((seed * 0.29 + i * 0.17) % 1)) * P) % P, u = c / P;
    const y = eyeTop - 26 + 20 * u * u;
    const op = Math.min(1, u * 6) * (1 - Math.max(0, (u - 0.75) / 0.25)) * Math.min(1, (k - 0.2) * 3);
    out += drop(sp.x, y, 2.6 * sp.w, op);
  });
  return `<g data-part="sweat" style="pointer-events:none">${out}</g>`;
};
