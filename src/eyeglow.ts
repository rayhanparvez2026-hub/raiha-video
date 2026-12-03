/**
 * Red ghost eyes (lal chokh). Pure function, no Remotion import: returns SVG markup in HEAD coordinates that figures.tsx injects
 * into the head group (just like tears), so the red eyes sit exactly ON the character's own eyes and follow tilt, turn, flip,
 * front / side view and size. The red is confined to the two eye shapes plus a soft halo around them: nothing is ever drawn
 * anywhere else on the face, the body or the scene.
 */
type Eye = { x: number; y: number; s: number };

const f1 = (n: number) => n.toFixed(1);

/** half width / half height of the eye opening in head coordinates (measured on the rigs: front eye 13x0.84 / 10x0.64, side 9.5 / 7 at scale 0.9) */
const EYE_RX = { front: 10.5, side: 8.2 };
const EYE_RY = { front: 6.4, side: 6.0 };

export const glowEyesMarkup = (f: number, view: 'front' | 'side' | 'back', info: { eyes: Eye[] }, squash = 1, seed = 0): string => {
  if (view === 'back') return '';
  const pulse = 0.82 + 0.18 * Math.sin(f / 7 + seed);
  let out =
    '<defs><radialGradient id="rg-halo">' +
    [[0, 0.75], [0.3, 0.5], [0.55, 0.26], [0.8, 0.08], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="#ff2a1f" stop-opacity="${a}"/>`).join('') +
    '</radialGradient></defs>';
  info.eyes.forEach((e, i) => {
    const rx = EYE_RX[view] * e.s, ry = EYE_RY[view] * e.s * Math.max(0.15, squash);
    const cx = e.x + (view === 'side' ? 0.4 * e.s : 0), cy = e.y + (view === 'side' ? -0.6 * e.s : 0);
    const flick = 0.9 + 0.1 * Math.sin(f / 5 + i * 2 + seed);
    out +=
      `<g transform="translate(${f1(cx)} ${f1(cy)})">` +
      `<circle r="${f1(rx * 2.1)}" fill="url(#rg-halo)" opacity="${(0.55 * pulse).toFixed(2)}"/>` +
      `<ellipse rx="${f1(rx)}" ry="${f1(ry)}" fill="#1a0505"/>` +
      `<ellipse rx="${f1(rx * 0.86)}" ry="${f1(ry * 0.82)}" fill="#ff2a1f" opacity="${(0.95 * flick).toFixed(2)}"/>` +
      `<ellipse rx="${f1(rx * 0.22)}" ry="${f1(ry * 0.72)}" fill="#fff1c9"/>` +
      '</g>';
  });
  return out;
};
