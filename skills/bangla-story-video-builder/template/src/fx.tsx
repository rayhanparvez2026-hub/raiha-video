import React from 'react';
import { C } from './theme';

/**
 * MOOD EFFECTS (SVG only, drawn inside <Stage>, usually LAST so they sit over the scene but under nothing else).
 * All take `f` (local frame, from useT) and/or `lf(sec)` results, so timing stays tied to the narration.
 *
 *   <LightningFlash f={f} at={[48, 120]} />     white flash + dark bolt at frame(s) in `at`
 *   <Darkness f={f} from={60} to={90} hole={[270,520,140]} />   scene goes dark; optional lit circle [cx,cy,r] with a soft edge
 *   <Vignette color="#000" strength={0.6} />    dark/red edges for fear
 *   <EyesGlow x y s f />                        pair of glowing eyes in the dark. NOT for ghost characters: they use <Person redEyes> (automatic for petni / brahmadaitya), which sits on their own eyes
 *   <CreepShadow x y from to f />               a shadow that slowly grows/approaches
 *   <Pulse f color rate />                      slow red pulse (heartbeat feeling)
 *   <Fade f from to />                          cut to black / blink
 * Add new effects at the bottom (same style: no images, only SVG + `f`).
 */
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const LightningFlash: React.FC<{ f: number; at: number[]; len?: number }> = ({ f, at, len = 9 }) => {
  const hit = at.find((a) => f >= a && f < a + len);
  if (hit === undefined) return null;
  const k = 1 - (f - hit) / len;
  const flick = (f - hit) % 4 < 2 ? 1 : 0.55;
  return (
    <g pointerEvents="none">
      <rect width={540} height={960} fill="#e9f1ff" opacity={0.85 * k * flick} />
      <path d="M380 0 L350 140 L395 150 L330 300 L372 308 L300 470" stroke="#fff" strokeWidth={5} fill="none" opacity={k} strokeLinejoin="round" />
    </g>
  );
};

/** darkens the whole scene between frames `from`..`to` (fades in over 6 frames); `hole` leaves one lit circle (a lantern, the face) */
export const Darkness: React.FC<{ f: number; from: number; to?: number; hole?: [number, number, number]; opacity?: number; tint?: string }> = ({ f, from, to = 1e9, hole, opacity = 0.5, tint = '#070b22' }) => {
  const a = clamp01((f - from) / 6) * (f < to ? 1 : clamp01(1 - (f - to) / 6));
  if (a <= 0) return null;
  const id = `dk-${from}`;
  // Whole scene stays VISIBLE, just dimmed with a night-blue tint (default 0.5, never near-black).
  // With `hole` (lamp / face) the dimming eases off smoothly towards [cx,cy]: one radial gradient, no hard edge, no rings.
  const R = hole ? hole[2] * 3 : 1;
  const stops = hole ? Array.from({ length: 13 }, (_, i) => {
    const u = i / 12, k = u * u * (3 - 2 * u);
    return { off: u, op: opacity * (0.35 + 0.65 * k) };          // 35% of the dimming at the centre, full dimming far away
  }) : [];
  return (
    <g pointerEvents="none" opacity={a}>
      {hole ? (
        <>
          <defs>
            <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={hole[0]} cy={hole[1]} r={R}>
              {stops.map((st, i) => <stop key={i} offset={st.off} stopColor={tint} stopOpacity={st.op} />)}
            </radialGradient>
          </defs>
          <rect width={540} height={960} fill={`url(#${id})`} />
        </>
      ) : (
        <rect width={540} height={960} fill={tint} opacity={opacity} />
      )}
    </g>
  );
};

/** soft warm light over the WHOLE scene from a lamp / lantern at (x,y): strongest near the lamp, still a gentle glow at the far edges. Draw it after the scene, before Darkness. */
export const LightWash: React.FC<{ f: number; x: number; y: number; color?: string; strength?: number }> = ({ f, x, y, color = '#ffb84a', strength = 0.22 }) => {
  const k = strength * (0.94 + 0.06 * Math.sin(f / 5) * Math.sin(f / 13));
  const id = `lw-${x}-${y}`;
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={620}>
          {[[0, 1], [0.12, 0.85], [0.28, 0.6], [0.45, 0.42], [0.65, 0.3], [0.85, 0.24], [1, 0.22]].map(([o, a], i) => <stop key={i} offset={o} stopColor={color} stopOpacity={k * a * 2.4} />)}
        </radialGradient>
      </defs>
      <rect width={540} height={960} fill={`url(#${id})`} style={{ mixBlendMode: 'screen' }} />
    </g>
  );
};

export const Vignette: React.FC<{ color?: string; strength?: number }> = ({ color = '#000', strength = 0.55 }) => (
  <g pointerEvents="none">
    <defs>
      <radialGradient id={`vg-${color.replace('#', '')}`} cx="50%" cy="50%" r="75%">
        <stop offset="0.45" stopColor={color} stopOpacity="0" /><stop offset="1" stopColor={color} stopOpacity={strength} />
      </radialGradient>
    </defs>
    <rect width={540} height={960} fill={`url(#vg-${color.replace('#', '')})`} />
  </g>
);

/** glowing eyes in the dark (jol jol kora chokh). `look` shifts the pupils sideways */
export const EyesGlow: React.FC<{ x: number; y: number; s?: number; f?: number; color?: string; blinkEvery?: number; show?: boolean }> = ({ x, y, s = 1, f = 0, color = '#ff3b2f', blinkEvery = 90, show = true }) => {
  if (!show) return null;
  const blink = f % blinkEvery < 4 ? 0.1 : 1;
  const pulse = 0.75 + 0.25 * Math.sin(f / 6);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {[-16, 16].map((ex, i) => (
        <g key={i} transform={`translate(${ex},0) scale(1,${blink})`}>
          <circle r={16} fill={color} opacity={0.18 * pulse} />
          <ellipse rx={8} ry={5} fill={color} opacity={0.95} />
          <ellipse rx={2.4} ry={4} fill="#fff6d8" />
        </g>
      ))}
    </g>
  );
};

/** a black silhouette that rises/grows on the wall or ground between frames `from`..`to` (chhaya) */
export const CreepShadow: React.FC<{ x: number; y: number; from: number; to: number; f: number; h?: number }> = ({ x, y, from, to, f, h = 260 }) => {
  const k = clamp01((f - from) / Math.max(1, to - from));
  if (k <= 0) return null;
  const H = h * (0.3 + 0.7 * k);
  return (
    <g transform={`translate(${x},${y})`} opacity={0.75 * k + 0.1} pointerEvents="none">
      <path d={`M-34 0 Q-40 ${-H * 0.5} -22 ${-H * 0.8} Q-26 ${-H} 0 ${-H} Q26 ${-H} 22 ${-H * 0.8} Q40 ${-H * 0.5} 34 0Z`} fill="#05060a" />
      <path d={`M-30 ${-H * 0.62} L-78 ${-H * 0.3} M30 ${-H * 0.62} L80 ${-H * 0.34}`} stroke="#05060a" strokeWidth={14} strokeLinecap="round" />
    </g>
  );
};

/** slow heartbeat-like red pulse on the edges */
export const Pulse: React.FC<{ f: number; color?: string; rate?: number }> = ({ f, color = '#b0121a', rate = 36 }) => {
  const ph = (f % rate) / rate;
  const beat = ph < 0.12 ? ph / 0.12 : ph < 0.3 ? 1 - (ph - 0.12) / 0.18 : 0;
  return <Vignette color={color} strength={0.12 + 0.5 * beat} />;
};

/** black cut: fade to black from `from` to `to` (use for the "hothat shob andhokar" beat) */
export const Fade: React.FC<{ f: number; from: number; to: number; color?: string }> = ({ f, from, to, color = '#000' }) => {
  const a = clamp01((f - from) / Math.max(1, to - from));
  return a > 0 ? <rect width={540} height={960} fill={color} opacity={a} pointerEvents="none" /> : null;
};

/** wrapper that makes anything flicker like a failing lamp between frames `from`..`to` */
export const Flicker: React.FC<{ f: number; from?: number; to?: number; children: React.ReactNode }> = ({ f, from = 0, to = 1e9, children }) => {
  const inRange = f >= from && f <= to;
  const on = !inRange || [1, 0, 1, 1, 0, 0, 1][Math.floor(f / 2) % 7] === 1;
  return <g opacity={on ? 1 : 0.25}>{children}</g>;
};

// ================================================================ ADDED EFFECTS (new_prop.py --kind effect appends below)
