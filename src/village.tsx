import React from 'react';
import { C } from './theme';

/**
 * DETAILED VILLAGE LIBRARY (outlined painted style, matches the redesigned characters).
 * Canvas 540 x 960. Every background takes `f` (frame, for gentle motion) and `mood`:
 *   'day' | 'dusk' | 'rain' | 'night'   (night = dark blue sky, moon, stars; good for ghost stories)
 * Backgrounds: GramerRasta (village road across), PukurGhat (pond with brick steps), Gachpala (trees, bamboo,
 * banyan grove), KhalPaar (canal with bamboo bridge), BhangaBari (ruined old brick house), plus NodirGhat in props.tsx.
 * Pieces (x = centre, y = ground line, s = scale): VSky, VGround, DTree, DPalm, DBanana, DBamboo, DHut, DTinHouse,
 * DRuin, DBoat, DGrass, DReeds, DBridge, DSteps, DHaystack, DFence, Moon, Rain.
 */
const OL = C.outline;
export type Mood = 'day' | 'dusk' | 'rain' | 'night';
type Pal = { s1: string; s2: string; far: string; far2: string; g1: string; g2: string; w1: string; w2: string; leaf: string; leaf2: string; leaf3: string; trunk: string; dirt: string; dirt2: string; shade: number };
export const PAL: Record<Mood, Pal> = {
  day: { s1: '#7cc4ec', s2: '#d8eef6', far: '#7fa98a', far2: '#5f8f6c', g1: '#7fb34a', g2: '#5e9136', w1: '#5cc3c0', w2: '#2f8f99', leaf: '#4f9244', leaf2: '#3f7d3a', leaf3: '#69ad4e', trunk: '#6b4a32', dirt: '#c8a06c', dirt2: '#a9824f', shade: 0 },
  dusk: { s1: '#e98b4f', s2: '#ffd9a0', far: '#8a6f5c', far2: '#6b5546', g1: '#7d8f3e', g2: '#5c6b2c', w1: '#e7a670', w2: '#8a6a6a', leaf: '#4f7a38', leaf2: '#3d6230', leaf3: '#6b8f42', trunk: '#5a3d28', dirt: '#b98a5c', dirt2: '#94693f', shade: 0.12 },
  rain: { s1: '#5f6b74', s2: '#a3adb2', far: '#5f7a68', far2: '#4a6253', g1: '#5f9440', g2: '#467530', w1: '#5aa7a4', w2: '#2e6f78', leaf: '#3f7d3a', leaf2: '#2f6630', leaf3: '#55924a', trunk: '#4f3826', dirt: '#9c7a52', dirt2: '#7c5e3c', shade: 0.15 },
  night: { s1: '#0f1733', s2: '#2c3a63', far: '#1f2e3a', far2: '#17232d', g1: '#22382a', g2: '#16261c', w1: '#2a4a5c', w2: '#16303d', leaf: '#1f3a2a', leaf2: '#162c20', leaf3: '#2a4a34', trunk: '#2b211a', dirt: '#4a4034', dirt2: '#3a3128', shade: 0.35 },
};
const sw = (f: number, k: number, a = 1.5, p = 28) => Math.sin(f / p + k) * a;

// ---------------------------------------------------------------- sky, ground, weather
export const Moon: React.FC<{ x?: number; y?: number; r?: number }> = ({ x = 420, y = 140, r = 34 }) => (
  <>
    <circle cx={x} cy={y} r={r * 3} fill="#fdf6d8" opacity={0.08} />
    <circle cx={x} cy={y} r={r * 1.8} fill="#fdf6d8" opacity={0.12} />
    <circle cx={x} cy={y} r={r} fill="#fbf3cf" stroke={OL} strokeWidth={2} />
    <circle cx={x - r * 0.3} cy={y - r * 0.2} r={r * 0.18} fill="#e9dfb4" /><circle cx={x + r * 0.25} cy={y + r * 0.3} r={r * 0.12} fill="#e9dfb4" />
  </>
);
export const VSky: React.FC<{ mood?: Mood; f?: number; h?: number; sun?: [number, number] }> = ({ mood = 'day', f = 0, h = 620, sun }) => {
  const P = PAL[mood];
  const id = `vsky-${mood}`;
  const drift = (x: number, sp: number) => ((x + f * sp) % 700) - 80;
  const [sx, sy] = sun ?? (mood === 'dusk' ? [380, 420] : [420, 150]);
  return (
    <>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={P.s1} /><stop offset="1" stopColor={P.s2} /></linearGradient></defs>
      <rect width={540} height={h} fill={`url(#${id})`} />
      {mood === 'night' && Array.from({ length: 40 }).map((_, i) => (
        <circle key={i} cx={(i * 97) % 540} cy={(i * 53) % 380} r={i % 5 ? 1.2 : 2} fill="#fff" opacity={0.4 + 0.5 * Math.abs(Math.sin(f / 20 + i))} />
      ))}
      {mood === 'night' && <Moon />}
      {(mood === 'day' || mood === 'dusk') && <><circle cx={sx} cy={sy} r={100} fill="#fff6c8" opacity={0.25} /><circle cx={sx} cy={sy} r={30} fill={mood === 'dusk' ? '#ffe2a0' : '#fff6c8'} /></>}
      {[[60, 150, 1], [300, 105, 1.3], [520, 215, 0.9]].map(([x, y, s], i) => (
        <path key={i} transform={`translate(${drift(x, 0.15 + i * 0.05)},${y}) scale(${s})`} opacity={mood === 'night' ? 0.25 : 0.9}
          d="M-60 10 Q-62 -14 -36 -14 Q-30 -40 0 -36 Q22 -54 44 -30 Q70 -32 68 -6 Q80 12 58 16 L-52 16 Q-70 16 -60 10Z"
          fill={mood === 'rain' ? '#c3c9cd' : mood === 'dusk' ? '#ffd0b0' : mood === 'night' ? '#55607d' : '#fff'} />
      ))}
    </>
  );
};
export const FarLine: React.FC<{ mood?: Mood; y?: number }> = ({ mood = 'day', y = 470 }) => {
  const P = PAL[mood];
  return (
    <>
      <path d={`M0 ${y} L0 ${y - 50} Q20 ${y - 74} 44 ${y - 58} Q60 ${y - 86} 92 ${y - 66} Q110 ${y - 90} 140 ${y - 70} Q170 ${y - 94} 200 ${y - 68} Q228 ${y - 82} 250 ${y - 62} Q280 ${y - 90} 316 ${y - 68} Q344 ${y - 84} 370 ${y - 64} Q400 ${y - 92} 432 ${y - 70} Q462 ${y - 86} 490 ${y - 66} Q516 ${y - 80} 540 ${y - 62} L540 ${y}Z`} fill={P.far} />
      <path d={`M0 ${y} L0 ${y - 24} Q60 ${y - 38} 120 ${y - 26} Q190 ${y - 40} 260 ${y - 24} Q330 ${y - 38} 400 ${y - 24} Q470 ${y - 36} 540 ${y - 24} L540 ${y}Z`} fill={P.far2} />
    </>
  );
};
export const VGround: React.FC<{ mood?: Mood; y?: number }> = ({ mood = 'day', y = 606 }) => {
  const P = PAL[mood];
  const id = `vg-${mood}`;
  return (
    <>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={P.g1} /><stop offset="1" stopColor={P.g2} /></linearGradient></defs>
      <rect y={y} width={540} height={960 - y} fill={`url(#${id})`} />
    </>
  );
};
export const Rain: React.FC<{ f?: number; n?: number; opacity?: number }> = ({ f = 0, n = 70, opacity = 0.55 }) => (
  <g stroke="#e8f0f4" strokeOpacity={opacity} strokeWidth={1.6} strokeLinecap="round">
    {Array.from({ length: n }).map((_, i) => <path key={i} d={`M${(i * 53) % 560} ${((i * 131 + f * 22) % 1000) - 40} l-5 22`} />)}
  </g>
);
/** darkens everything drawn before it a little (dusk / rain / night), keeps the sky colours readable */
export const MoodShade: React.FC<{ mood?: Mood }> = ({ mood = 'day' }) => {
  const a = PAL[mood].shade;
  return a ? <rect width={540} height={960} fill={mood === 'night' ? '#0b1430' : '#2b2018'} opacity={a} /> : null;
};

// ---------------------------------------------------------------- trees and plants
export const DTree: React.FC<{ x: number; y: number; s?: number; f?: number; kind?: 'mango' | 'banyan' | 'jackfruit'; mood?: Mood }> = ({ x, y, s = 1, f = 0, kind = 'mango', mood = 'day' }) => {
  const P = PAL[mood];
  const k = x * 0.01;
  const blob = (cx: number, cy: number, r: number, c: string) => <circle cx={cx + sw(f, k + cx, 1.2)} cy={cy} r={r} fill={c} stroke={OL} strokeWidth={2.4} />;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-16 0 Q-12 -60 -14 -120 L-34 -170 L-24 -172 L-6 -136 L-2 -190 L10 -190 L8 -136 L30 -168 L38 -162 L14 -118 Q12 -60 18 0Z" fill={P.trunk} stroke={OL} strokeWidth={2.6} strokeLinejoin="round" />
      <path d="M-6 -20 Q-4 -70 -6 -110 M6 -30 Q8 -70 6 -100" stroke="#00000033" strokeWidth={2.4} fill="none" />
      {kind === 'banyan' && [-60, -40, 40, 62].map((rx, i) => <path key={i} d={`M${rx} -150 Q${rx + 4} -80 ${rx - 2} 0`} stroke={P.trunk} strokeWidth={4} fill="none" />)}
      {blob(-58, -190, 46, P.leaf2)}{blob(58, -194, 48, P.leaf2)}{blob(0, -230, 60, P.leaf)}
      {blob(-36, -250, 42, P.leaf)}{blob(40, -252, 44, P.leaf)}{blob(0, -282, 40, P.leaf3)}
      {kind === 'banyan' && <>{blob(-96, -186, 36, P.leaf2)}{blob(96, -186, 36, P.leaf2)}</>}
      {kind === 'jackfruit' && [[-30, -170], [20, -160], [44, -190]].map(([a, b], i) => <ellipse key={i} cx={a} cy={b} rx={9} ry={13} fill="#a8b444" stroke={OL} strokeWidth={2} />)}
      {kind === 'mango' && [[-40, -200], [30, -214], [-6, -186]].map(([a, b], i) => <ellipse key={i} cx={a} cy={b} rx={6} ry={8} fill="#e8c23a" stroke={OL} strokeWidth={1.6} />)}
      <path d="M-30 -270 Q-10 -290 14 -284" stroke="#ffffff30" strokeWidth={5} fill="none" strokeLinecap="round" />
    </g>
  );
};
export const DPalm: React.FC<{ x: number; y: number; s?: number; f?: number; mood?: Mood; lean?: number }> = ({ x, y, s = 1, f = 0, mood = 'day', lean = 0 }) => {
  const P = PAL[mood];
  const k = x * 0.02, tx = lean + sw(f, k, 4);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d={`M-7 0 Q${-10 + tx * 0.4} -110 ${tx - 3} -230 L${tx + 7} -230 Q${4 + tx * 0.4} -110 9 0Z`} fill={P.trunk} stroke={OL} strokeWidth={2.6} />
      {[-200, -160, -120, -80, -40].map((yy, i) => <path key={i} d={`M${-8 + tx * (-yy / 230) * 0.9} ${yy} l16 -3`} stroke="#00000040" strokeWidth={2} />)}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = -175 + i * 46 + sw(f, k + i, 6);
        return <path key={i} transform={`translate(${tx + 2},-230) rotate(${a})`} d="M0 0 Q40 -20 86 8 Q44 -2 0 8Z" fill={i % 2 ? P.leaf2 : P.leaf} stroke={OL} strokeWidth={2.2} />;
      })}
      {[-8, 6, 0].map((dx, i) => <circle key={i} cx={tx + dx} cy={-224 + (i === 2 ? 10 : 0)} r={8} fill="#7a5a2a" stroke={OL} strokeWidth={1.8} />)}
    </g>
  );
};
export const DBanana: React.FC<{ x: number; y: number; s?: number; f?: number; mood?: Mood }> = ({ x, y, s = 1, f = 0, mood = 'day' }) => {
  const P = PAL[mood];
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(${sw(f, x, 1)})`}>
      <path d="M-9 0 L-7 -140 L9 -140 L11 0Z" fill={P.leaf3} stroke={OL} strokeWidth={2.4} />
      {[-70, -30, 20, 64, 100].map((a, i) => (
        <g key={i} transform={`translate(0,-138) rotate(${a + sw(f, i, 4)})`}>
          <path d="M0 0 Q26 -40 18 -120 Q-16 -60 0 0Z" fill={i % 2 ? P.leaf : P.leaf3} stroke={OL} strokeWidth={2} />
          <path d="M2 -6 Q14 -50 16 -110" stroke={P.leaf2} strokeWidth={2} fill="none" />
        </g>
      ))}
    </g>
  );
};
export const DBamboo: React.FC<{ x: number; y: number; s?: number; f?: number; mood?: Mood; n?: number }> = ({ x, y, s = 1, f = 0, mood = 'day', n = 6 }) => {
  const P = PAL[mood];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {Array.from({ length: n }).map((_, i) => {
        const bx = (i - n / 2) * 16, top = -300 - (i % 3) * 40, bend = sw(f, i, 6) + (i - n / 2) * 6;
        return (
          <g key={i}>
            <path d={`M${bx - 4} 0 Q${bx + bend * 0.4} ${top / 2} ${bx + bend} ${top} L${bx + bend + 7} ${top} Q${bx + 8 + bend * 0.4} ${top / 2} ${bx + 4} 0Z`} fill={i % 2 ? '#8fa84a' : '#a3b85a'} stroke={OL} strokeWidth={1.8} />
            {[0.2, 0.4, 0.6, 0.8].map((u, j) => <path key={j} d={`M${bx - 4 + bend * u * u} ${top * u} l10 0`} stroke="#5f7a2a" strokeWidth={2} />)}
            {[0.5, 0.75, 1].map((u, j) => <path key={`l${j}`} transform={`translate(${bx + bend * u},${top * u}) rotate(${(j % 2 ? 1 : -1) * 50 + sw(f, i + j, 8)})`} d="M0 0 Q14 -6 34 2 Q14 2 0 4Z" fill={P.leaf3} stroke={OL} strokeWidth={1.4} />)}
          </g>
        );
      })}
    </g>
  );
};
export const DGrass: React.FC<{ x: number; y: number; s?: number; f?: number; c?: string }> = ({ x, y, s = 1, f = 0, c = '#4f8a32' }) => (
  <path transform={`translate(${x},${y}) scale(${s})`} d={`M-14 0 Q-12 -18 ${-16 + sw(f, x, 2)} -30 Q-6 -16 -4 0 Q-2 -24 ${sw(f, x, 3)} -40 Q4 -22 4 0 Q8 -18 ${16 + sw(f, x, 2)} -28 Q12 -14 14 0Z`} fill={c} stroke={OL} strokeWidth={1.8} />
);
export const DReeds: React.FC<{ x: number; y: number; s?: number; f?: number }> = ({ x, y, s = 1, f = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {[-18, -8, 2, 12, 20].map((dx, i) => (
      <g key={i}>
        <path d={`M${dx} 0 Q${dx + sw(f, i, 3)} -50 ${dx + sw(f, i, 6)} -${80 + i * 8}`} stroke="#6a8a3a" strokeWidth={3} fill="none" />
        <ellipse cx={dx + sw(f, i, 6)} cy={-(80 + i * 8)} rx={4} ry={12} fill="#7a5a3a" stroke={OL} strokeWidth={1.4} />
      </g>
    ))}
  </g>
);
export const DHaystack: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-56 0 Q-60 -70 0 -96 Q60 -70 56 0Z" fill="#d9b25a" stroke={OL} strokeWidth={2.5} />
    <path d="M-40 -20 Q-30 -60 0 -80 M0 -10 Q4 -50 0 -90 M40 -20 Q30 -60 0 -80" stroke="#b48d36" strokeWidth={2} fill="none" />
    <path d="M0 -96 L0 -116" stroke="#5a3d28" strokeWidth={4} />
  </g>
);
export const DFence: React.FC<{ x: number; y: number; n?: number; s?: number }> = ({ x, y, n = 7, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {Array.from({ length: n }).map((_, i) => <rect key={i} x={i * 14} y={-52} width={7} height={52} rx={3} fill="#c7a466" stroke={OL} strokeWidth={1.6} />)}
    <path d={`M-4 -38 L${n * 14} -38 M-4 -16 L${n * 14} -16`} stroke="#a5843f" strokeWidth={4} />
  </g>
);

// ---------------------------------------------------------------- buildings
export const DHut: React.FC<{ x: number; y: number; s?: number; lit?: boolean }> = ({ x, y, s = 1, lit }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-90} y={-8} width={180} height={14} fill="#a07a50" stroke={OL} strokeWidth={2.5} />
    <path d="M-78 -8 L-78 -96 L78 -96 L78 -8Z" fill="#d2b183" stroke={OL} strokeWidth={2.5} />
    <path d="M-78 -40 L78 -40 M-78 -70 L78 -70" stroke="#b8956a" strokeWidth={2} />
    <path d="M-20 -8 L-20 -70 L20 -70 L20 -8Z" fill="#5a3d28" stroke={OL} strokeWidth={2.5} />
    <path d="M40 -70 L66 -70 L66 -44 L40 -44Z" fill={lit ? '#ffd27a' : '#3b2a20'} stroke={OL} strokeWidth={2} />
    <path d="M53 -70 L53 -44 M40 -57 L66 -57" stroke="#8a6a44" strokeWidth={2} />
    <path d="M-110 -86 Q-60 -170 0 -186 Q60 -170 110 -86 Q60 -98 0 -96 Q-60 -98 -110 -86Z" fill="#c9a24e" stroke={OL} strokeWidth={2.8} />
    {[-80, -56, -32, -8, 16, 40, 64, 88].map((xx, i) => <path key={i} d={`M${xx} -92 Q${xx * 0.55} -140 ${xx * 0.2} -176`} stroke="#a67f30" strokeWidth={2} fill="none" />)}
    <path d="M-110 -86 Q-60 -98 0 -96 Q60 -98 110 -86" stroke="#8d6a26" strokeWidth={5} fill="none" />
  </g>
);
export const DTinHouse: React.FC<{ x: number; y: number; s?: number; lit?: boolean }> = ({ x, y, s = 1, lit }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-100} y={-10} width={200} height={14} fill="#9a8a78" stroke={OL} strokeWidth={2.4} />
    <path d="M-88 -10 L-88 -100 L88 -100 L88 -10Z" fill="#e3ddd2" stroke={OL} strokeWidth={2.5} />
    <path d="M-18 -10 L-18 -76 L18 -76 L18 -10Z" fill="#c45a6a" stroke={OL} strokeWidth={2.4} />
    {[-62, 46].map((wx, i) => <g key={i}><rect x={wx} y={-78} width={22} height={30} fill={lit ? '#ffd27a' : '#c45a6a'} stroke={OL} strokeWidth={2} />{[4, 10, 16].map((b) => <path key={b} d={`M${wx + b + 1} -78 L${wx + b + 1} -48`} stroke="#5a3d28" strokeWidth={1.6} />)}</g>)}
    <path d="M-118 -96 L0 -150 L118 -96 L108 -88 L0 -138 L-108 -88Z" fill="#9aa6ae" stroke={OL} strokeWidth={2.6} />
    <path d="M-110 -94 L110 -94 L118 -96 L0 -150 L-118 -96Z" fill="#aab6be" stroke={OL} strokeWidth={2.4} />
    {[-90, -60, -30, 0, 30, 60, 90].map((xx, i) => <path key={i} d={`M${xx} -94 L${xx * 0.08} -146`} stroke="#7d8a92" strokeWidth={1.6} />)}
  </g>
);
/** bhanga purono bari: ruined old brick house (zamindar bari) with broken roof, cracks, arches, vines and a tree growing out of the wall */
export const DRuin: React.FC<{ x: number; y: number; s?: number; f?: number; mood?: Mood; glow?: boolean }> = ({ x, y, s = 1, f = 0, mood = 'day', glow }) => {
  const P = PAL[mood];
  const brick = mood === 'night' ? '#6a4a40' : '#b2654a', brick2 = mood === 'night' ? '#553a32' : '#94503a', plaster = mood === 'night' ? '#7d766a' : '#d8cdb4';
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-170 0 L-170 -230 L-120 -232 L-110 -250 L-60 -246 L-40 -270 L30 -262 L60 -276 L100 -250 L170 -256 L170 0Z" fill={plaster} stroke={OL} strokeWidth={3} strokeLinejoin="round" />
      {[[-150, -200, 60, 50], [40, -230, 70, 40], [-60, -110, 50, 40], [110, -90, 50, 50]].map(([bx, by, w, h], i) => (
        <g key={i}>
          <path d={`M${bx} ${by} L${bx + w} ${by - 6} L${bx + w + 6} ${by + h} L${bx - 4} ${by + h + 4}Z`} fill={brick} stroke={OL} strokeWidth={2} />
          {Array.from({ length: 4 }).map((_, j) => <path key={j} d={`M${bx} ${by + j * (h / 4) + 6} l${w} -2`} stroke={brick2} strokeWidth={2} />)}
        </g>
      ))}
      {[-110, -10, 90].map((ax, i) => (
        <g key={i}>
          <path d={`M${ax - 26} -20 L${ax - 26} -120 Q${ax} -156 ${ax + 26} -120 L${ax + 26} -20Z`} fill={glow && i === 1 ? '#ffcf70' : '#1d1612'} stroke={OL} strokeWidth={2.6} />
          <path d={`M${ax - 32} -120 Q${ax} -164 ${ax + 32} -120`} stroke={brick2} strokeWidth={6} fill="none" />
        </g>
      ))}
      {[-130, 20, 120].map((wx, i) => <path key={i} d={`M${wx - 12} -200 L${wx - 12} -228 Q${wx} -240 ${wx + 12} -228 L${wx + 12} -200Z`} fill="#1d1612" stroke={OL} strokeWidth={2} />)}
      <path d="M-40 -270 L-30 -230 L-44 -200 L-30 -170 M60 -276 L66 -240 L56 -210 M130 -250 L120 -200 L132 -160 L124 -120" stroke={OL} strokeWidth={2.4} fill="none" />
      <path d="M-180 0 L180 0 L180 8 L-180 8Z" fill={brick2} stroke={OL} strokeWidth={2} />
      {/* banyan growing out of the broken top */}
      <path d="M60 -276 Q70 -320 90 -340 M70 -300 Q50 -330 30 -340" stroke={P.trunk} strokeWidth={6} fill="none" strokeLinecap="round" />
      {[[90, -350, 30], [40, -350, 26], [64, -376, 28]].map(([cx, cy, r], i) => <circle key={i} cx={cx + sw(f, i, 1.5)} cy={cy} r={r} fill={i === 2 ? P.leaf3 : P.leaf} stroke={OL} strokeWidth={2.2} />)}
      {/* vines */}
      {[-170, -60, 170].map((vx, i) => <path key={i} d={`M${vx} -230 Q${vx + 10} -170 ${vx - 6} -120 Q${vx + 8} -70 ${vx} -20`} stroke={P.leaf2} strokeWidth={4} fill="none" />)}
      {[-170, -60, 170].flatMap((vx, i) => [-200, -150, -90, -50].map((vy, j) => <ellipse key={`${i}-${j}`} cx={vx + (j % 2 ? 8 : -6)} cy={vy} rx={7} ry={4} fill={P.leaf3} stroke={OL} strokeWidth={1.2} transform={`rotate(${j % 2 ? 30 : -30} ${vx} ${vy})`} />))}
      {[-150, -90, 0, 70, 150].map((gx, i) => <DGrass key={i} x={gx} y={6} s={1.1} f={f} c={P.leaf2} />)}
    </g>
  );
};
export const DBoat: React.FC<{ x: number; y: number; s?: number; f?: number; flip?: boolean }> = ({ x, y, s = 1, f = 0, flip }) => (
  <g transform={`translate(${x},${y + Math.sin(f / 22) * 2}) scale(${flip ? -s : s},${s}) rotate(${Math.sin(f / 22) * 1.2})`}>
    <path d="M-80 -6 Q-90 -24 -98 -30 Q-40 4 0 4 Q40 4 98 -30 Q90 -24 80 -6 Q40 14 0 14 Q-40 14 -80 -6Z" fill="#3b2a20" stroke={OL} strokeWidth={2.5} />
    <path d="M-70 -8 Q0 8 70 -8" stroke="#6b4a32" strokeWidth={2.5} fill="none" />
    <path d="M-34 -6 Q-30 -40 0 -44 Q30 -40 34 -6Z" fill="#a98a52" stroke={OL} strokeWidth={2.2} />
    <path d="M-24 -10 Q-22 -32 0 -35 M24 -10 Q22 -32 0 -35" stroke="#7d6538" strokeWidth={2} fill="none" />
    <path d="M60 -20 L92 -110" stroke="#5a3d28" strokeWidth={3} />
  </g>
);
/** bamboo bridge (sanko) across a canal; deck at height y-60 */
export const DBridge: React.FC<{ x: number; y: number; w?: number; s?: number }> = ({ x, y, w = 300, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {[-w / 2 + 20, -w / 6, w / 6, w / 2 - 20].map((px, i) => <path key={i} d={`M${px - 12} 30 L${px} -62 M${px + 12} 30 L${px} -62`} stroke="#8a6a3a" strokeWidth={5} />)}
    <path d={`M${-w / 2} -60 Q0 -74 ${w / 2} -60`} stroke="#c7a466" strokeWidth={9} fill="none" />
    <path d={`M${-w / 2} -60 Q0 -74 ${w / 2} -60`} stroke={OL} strokeWidth={1.6} fill="none" />
    <path d={`M${-w / 2} -100 Q0 -114 ${w / 2} -100`} stroke="#b08e50" strokeWidth={4} fill="none" />
    {[-w / 2 + 20, -w / 6, w / 6, w / 2 - 20].map((px, i) => <path key={`r${i}`} d={`M${px} -62 L${px} -104`} stroke="#8a6a3a" strokeWidth={4} />)}
  </g>
);
/** brick ghat steps going from the near bank (bottom edge at y) UP the screen into the water; n rows */
export const DSteps: React.FC<{ x: number; y: number; w?: number; s?: number; mood?: Mood; n?: number }> = ({ x, y, w = 220, s = 1, mood = 'day', n = 6 }) => {
  const b = mood === 'night' ? '#6a4a40' : '#b9735a', b2 = mood === 'night' ? '#553a32' : '#9a5a44';
  const rows = Array.from({ length: n }).map((_, i) => ({ y0: -i * 13, hw: w / 2 - i * 9 }));
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d={`M${-w / 2 - 26} 0 L${-w / 2} 0 L${-w / 2 + n * 9} ${-n * 13} L${-w / 2 + n * 9 - 18} ${-n * 13}Z M${w / 2 + 26} 0 L${w / 2} 0 L${w / 2 - n * 9} ${-n * 13} L${w / 2 - n * 9 + 18} ${-n * 13}Z`} fill={b2} stroke={OL} strokeWidth={2.4} />
      {rows.reverse().map(({ y0, hw }, i) => (
        <g key={i}>
          <path d={`M${-hw} ${y0 - 13} L${hw} ${y0 - 13} L${hw} ${y0} L${-hw} ${y0}Z`} fill={i % 2 ? b : b2} stroke={OL} strokeWidth={2} />
          <path d={`M${-hw} ${y0 - 13} L${hw} ${y0 - 13}`} stroke="#e7b49a" strokeWidth={2} opacity={0.6} />
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- full backgrounds
type BG = { f?: number; mood?: Mood };
const Water: React.FC<{ y: number; h: number; mood: Mood; f: number }> = ({ y, h, mood, f }) => {
  const P = PAL[mood];
  const id = `vw-${mood}-${y}`;
  return (
    <>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={P.w1} /><stop offset="1" stopColor={P.w2} /></linearGradient></defs>
      <rect y={y} width={540} height={h} fill={`url(#${id})`} />
      {Array.from({ length: Math.max(3, Math.floor(h / 20)) }).map((_, i) => (
        <path key={i} d={`M${((i * 97 + f * 0.6) % 600) - 60} ${y + 14 + i * 18} q18 -5 36 0 q18 5 36 0`} stroke="#ffffff" strokeOpacity={mood === 'night' ? 0.2 : 0.45} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      ))}
      {mood === 'night' && <ellipse cx={420} cy={y + h / 2} rx={20} ry={60} fill="#fdf6d8" opacity={0.12} />}
    </>
  );
};

/** village road running left <-> right (walk with walkAcross(), feet ~ y 715) under big trees */
export const GramerRasta: React.FC<BG> = ({ f = 0, mood = 'day' }) => {
  const P = PAL[mood];
  return (
    <>
      <VSky mood={mood} f={f} />
      <FarLine mood={mood} y={560} />
      <path d="M0 560 L540 560 L540 640 L0 640Z" fill={mood === 'night' ? '#2a3a22' : '#a9c45a'} />
      {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M${i * 48} 600 l20 -10 l20 10`} stroke={P.leaf2} strokeWidth={2} fill="none" />)}
      <DPalm x={250} y={600} s={0.6} f={f} mood={mood} />
      <DTinHouse x={150} y={612} s={0.45} lit={mood === 'night'} />
      <DTree x={70} y={650} s={1.05} f={f} mood={mood} kind="mango" />
      <DTree x={470} y={650} s={1.15} f={f} mood={mood} kind="jackfruit" />
      <VGround mood={mood} y={640} />
      <path d="M0 668 Q270 656 540 668 L540 770 Q270 756 0 770Z" fill={P.dirt} stroke={OL} strokeWidth={2} />
      <path d="M0 700 Q270 690 540 700 M0 740 Q270 728 540 740" stroke={P.dirt2} strokeWidth={3} fill="none" strokeDasharray="18 22" />
      <DBamboo x={510} y={680} s={0.7} f={f} mood={mood} n={5} />
      {[[30, 690], [200, 664], [380, 664], [120, 800], [300, 820], [470, 860], [60, 900]].map(([x, y], i) => <DGrass key={i} x={x} y={y} s={1} f={f} c={i % 2 ? P.leaf : P.leaf2} />)}
      <DBanana x={20} y={900} s={0.9} f={f} mood={mood} />
      {mood === 'rain' && <Rain f={f} />}
      <MoodShade mood={mood} />
    </>
  );
};

/** pukur ghat: pond with brick steps, palms and a banyan; characters stand on the near bank (feet y 690-860) or on the top step */
export const PukurGhat: React.FC<BG> = ({ f = 0, mood = 'day' }) => {
  const P = PAL[mood];
  return (
    <>
      <VSky mood={mood} f={f} />
      <FarLine mood={mood} y={470} />
      <DPalm x={70} y={470} s={0.7} f={f} mood={mood} lean={-10} /><DPalm x={470} y={470} s={0.75} f={f} mood={mood} lean={12} />
      <DTree x={300} y={470} s={0.6} f={f} mood={mood} kind="banyan" />
      <path d="M0 470 L540 470 L540 640 L0 640Z" fill={P.g2} />
      <path d="M40 490 Q270 470 500 490 Q540 560 470 620 Q270 650 70 620 Q0 560 40 490Z" fill={PAL[mood].w2} stroke={OL} strokeWidth={2.4} />
      <Water y={500} h={110} mood={mood} f={f} />
      <path d="M0 470 L40 470 L40 490 Q0 560 70 620 Q270 650 470 620 Q540 560 500 490 L500 470 L540 470 L540 640 L0 640Z" fill={P.g2} />
      {[[60, 520], [480, 530], [110, 600], [440, 600]].map(([x, y], i) => <DReeds key={i} x={x} y={y} s={0.7} f={f} />)}
      {[[200, 540], [330, 560]].map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y} rx={14} ry={5} fill={P.leaf} stroke={OL} strokeWidth={1.4} /><circle cx={x + 4} cy={y - 4} r={4} fill="#f2a6c0" stroke={OL} strokeWidth={1} /></g>)}
      <VGround mood={mood} y={636} />
      <DSteps x={270} y={652} w={250} mood={mood} n={6} />
      <rect x={150} y={574} width={240} height={34} fill={PAL[mood].w1} opacity={0.55} />
      <path d="M150 590 q20 -5 40 0 q20 5 40 0 q20 -5 40 0 q20 5 40 0 q20 -5 40 0 q20 5 40 0" stroke="#fff" strokeOpacity={0.5} strokeWidth={2} fill="none" />
      <DBanana x={40} y={820} s={1} f={f} mood={mood} />
      <DHaystack x={480} y={760} s={0.9} />
      {[[150, 760], [400, 800], [250, 900], [80, 920], [500, 900]].map(([x, y], i) => <DGrass key={i} x={x} y={y} s={1.1} f={f} c={i % 2 ? P.leaf : P.leaf2} />)}
      {mood === 'rain' && <Rain f={f} />}
      <MoodShade mood={mood} />
    </>
  );
};

/** gachpala: trees, bamboo grove and a big banyan; a forest path in the middle */
export const Gachpala: React.FC<BG> = ({ f = 0, mood = 'day' }) => {
  const P = PAL[mood];
  return (
    <>
      <VSky mood={mood} f={f} />
      <FarLine mood={mood} y={520} />
      <DTree x={420} y={560} s={0.7} f={f} mood={mood} kind="mango" />
      <DTree x={130} y={560} s={0.65} f={f} mood={mood} kind="jackfruit" />
      <DBamboo x={300} y={580} s={0.8} f={f} mood={mood} n={7} />
      <VGround mood={mood} y={580} />
      <path d="M200 960 Q240 800 262 680 Q270 620 282 580 L300 580 Q306 640 314 690 Q330 820 380 960Z" fill={P.dirt} stroke={OL} strokeWidth={2} strokeOpacity={0.6} />
      <DTree x={60} y={760} s={1.3} f={f} mood={mood} kind="banyan" />
      <DBamboo x={500} y={760} s={1} f={f} mood={mood} n={6} />
      <DBanana x={430} y={860} s={1.1} f={f} mood={mood} />
      {[[180, 640], [360, 650], [140, 860], [400, 940], [260, 940], [510, 900]].map(([x, y], i) => <DGrass key={i} x={x} y={y} s={1.2} f={f} c={i % 2 ? P.leaf : P.leaf2} />)}
      {mood === 'day' && [[220, 700], [330, 760], [180, 820]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={34} ry={10} fill="#fff6c8" opacity={0.18 + 0.06 * Math.sin(f / 30 + i)} />)}
      {mood === 'night' && Array.from({ length: 10 }).map((_, i) => <circle key={i} cx={(i * 71 + f * 0.4) % 540} cy={600 + ((i * 37) % 200) + Math.sin(f / 15 + i) * 8} r={2.4} fill="#e8ff8a" opacity={0.5 + 0.5 * Math.sin(f / 7 + i)} />)}
      {mood === 'rain' && <Rain f={f} />}
      <MoodShade mood={mood} />
    </>
  );
};

/** khal paar: a canal across the frame with a bamboo bridge (sanko) and a small boat; walk on the near bank (feet ~ 760) or on the bridge (feet ~ 548) */
export const KhalPaar: React.FC<BG> = ({ f = 0, mood = 'day' }) => {
  const P = PAL[mood];
  return (
    <>
      <VSky mood={mood} f={f} />
      <FarLine mood={mood} y={500} />
      <DPalm x={460} y={500} s={0.6} f={f} mood={mood} />
      <DHut x={110} y={508} s={0.45} lit={mood === 'night'} />
      <path d="M0 500 L540 500 L540 560 L0 560Z" fill={P.g2} />
      <Water y={556} h={130} mood={mood} f={f} />
      <path d="M0 556 Q270 548 540 556" stroke={OL} strokeWidth={2} fill="none" />
      <DBoat x={140 + Math.sin(f / 80) * 20} y={640} s={0.7} f={f} />
      <DBridge x={360} y={610} w={320} />
      {[[30, 600], [520, 610], [250, 690]].map(([x, y], i) => <DReeds key={i} x={x} y={y} s={0.8} f={f} />)}
      <path d="M0 686 Q270 676 540 686 L540 700 L0 700Z" fill={P.dirt2} stroke={OL} strokeWidth={2} />
      <VGround mood={mood} y={696} />
      <path d="M0 740 Q270 724 540 740 L540 790 Q270 774 0 790Z" fill={P.dirt} stroke={OL} strokeWidth={1.6} strokeOpacity={0.6} />
      <DBanana x={500} y={900} s={1} f={f} mood={mood} />
      {[[60, 730], [200, 820], [380, 860], [90, 920], [300, 940]].map(([x, y], i) => <DGrass key={i} x={x} y={y} s={1.1} f={f} c={i % 2 ? P.leaf : P.leaf2} />)}
      {mood === 'rain' && <Rain f={f} />}
      <MoodShade mood={mood} />
    </>
  );
};

/** bhanga bari: ruined old brick house in an overgrown yard; `glow` lights the middle arch (something inside...) */
export const BhangaBari: React.FC<BG & { glow?: boolean }> = ({ f = 0, mood = 'night', glow }) => {
  const P = PAL[mood];
  return (
    <>
      <VSky mood={mood} f={f} />
      <FarLine mood={mood} y={560} />
      <DTree x={60} y={600} s={0.9} f={f} mood={mood} kind="banyan" />
      <DPalm x={500} y={590} s={0.7} f={f} mood={mood} lean={14} />
      <VGround mood={mood} y={590} />
      <DRuin x={290} y={640} s={1} f={f} mood={mood} glow={glow} />
      <path d="M220 960 Q250 820 270 700 L310 700 Q330 820 360 960Z" fill={P.dirt} opacity={0.8} />
      <DBamboo x={510} y={760} s={0.9} f={f} mood={mood} n={5} />
      {[[40, 700], [130, 760], [420, 740], [80, 880], [470, 900], [180, 930], [360, 930]].map(([x, y], i) => <DGrass key={i} x={x} y={y} s={1.4} f={f} c={i % 2 ? P.leaf : P.leaf2} />)}
      {mood === 'night' && Array.from({ length: 8 }).map((_, i) => <circle key={i} cx={(i * 83 + f * 0.5) % 540} cy={620 + ((i * 41) % 220) + Math.sin(f / 15 + i) * 8} r={2.4} fill="#e8ff8a" opacity={0.5 + 0.5 * Math.sin(f / 7 + i)} />)}
      {mood === 'night' && <rect y={700} width={540} height={260} fill="#9fb3c8" opacity={0.08 + 0.04 * Math.sin(f / 40)} />}
      {mood === 'rain' && <Rain f={f} />}
      <MoodShade mood={mood} />
    </>
  );
};
