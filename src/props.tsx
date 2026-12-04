import React from 'react';
import { C } from './theme';

/**
 * SCENERY + PROPS LIBRARY (SVG only, drawn inside <Stage>; canvas 540 x 960, ground line ~ y 606).
 *
 * Conventions every piece follows (keep them when you add new ones):
 *  - props take `x, y, s`: x = horizontal centre, y = the GROUND line the piece stands on, s = scale (1 = normal).
 *  - `f` (current frame) is optional and only used for light motion (sway, flicker, drifting fog).
 *  - flat vector style: fills from the palette below, outline `OL`, no images, no external fonts.
 *  - background components (names ending ...Night/...Day) fill the whole 540 x 960 canvas.
 *
 * New pieces: `python3 tools/new_prop.py <Name> --kind prop|background --desc "..."` appends a stub at the end
 * of this file (below the ADDED PIECES marker); fill in the SVG, then use it from scenes.tsx.
 */
const OL = C.outline;
const wob = (f: number | undefined, a = 1, p = 30, k = 0) => Math.sin(((f ?? 0) + k * 13) / p) * a;
const flick = (f: number | undefined, k = 0) => 0.8 + 0.2 * Math.sin(((f ?? 0) + k * 7) / 3) * Math.sin(((f ?? 0) + k) / 5);

// ---------------------------------------------------------------- sky, ground, light
export const Sky: React.FC<{ kind?: 'night' | 'dusk' | 'day' | 'eerie'; f?: number; moon?: boolean }> = ({ kind = 'night', f = 0, moon = true }) => {
  const g = {
    night: ['#10142b', '#2a3158'],
    dusk: ['#3a2a4e', '#d9825b'],
    day: ['#9fd0e6', '#e9f3e8'],
    eerie: ['#0b0f1a', '#2c3a3a'],
  }[kind];
  const id = `sky-${kind}`;
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={g[0]} /><stop offset="1" stopColor={g[1]} /></linearGradient>
        <radialGradient id="moonglow"><stop offset="0" stopColor="#fff6cf" stopOpacity="0.5" /><stop offset="1" stopColor="#fff6cf" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={540} height={960} fill={`url(#${id})`} />
      {(kind === 'night' || kind === 'eerie') && [[60, 150], [140, 210], [230, 130], [330, 200], [420, 160], [480, 240], [90, 290], [300, 110]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.8} fill="#fff" opacity={0.45 + 0.45 * Math.sin(f / 14 + i * 2)} />
      ))}
      {moon && kind !== 'day' && (
        <>
          <circle cx={410} cy={190} r={90} fill="url(#moonglow)" />
          <circle cx={410} cy={190} r={34} fill="#f6efcf" />
          <circle cx={422} cy={182} r={30} fill={g[0]} opacity={kind === 'dusk' ? 0 : 0.0} />
        </>
      )}
      {kind === 'day' && <circle cx={420} cy={170} r={40} fill="#ffe08a" />}
    </>
  );
};
export const Ground: React.FC<{ y?: number; color?: string; dark?: string }> = ({ y = 606, color = '#2f3b2a', dark = '#263122' }) => (
  <>
    <rect y={y} width={540} height={960 - y} fill={color} />
    <rect y={y} width={540} height={6} fill={dark} />
    {[40, 130, 210, 300, 380, 470].map((x, i) => <path key={i} d={`M${x} ${y + 40 + (i % 3) * 30} q6 -12 12 0 M${x + 8} ${y + 40 + (i % 3) * 30} q4 -14 8 0`} stroke={dark} strokeWidth={3} fill="none" strokeLinecap="round" />)}
  </>
);
/** Global kuyasha strength: 0.5 = half of the original look. Applies to every <Fog>, whatever its `opacity`. Set to 1 for the old strength. */
export const FOG_STRENGTH = 0.3;
/** Kuyasha (mist): 15 cloud-like clusters of soft feather-edged puffs that drift across the WHOLE frame at different heights,
 *  sizes and speeds. Put it in FRONT of the ground and behind the characters. The `*Night` backgrounds already include it.
 *  `y` is kept for compatibility only; `opacity` = overall strength (0.22 default, 0.12 for a barely-there mist). */
export const Fog: React.FC<{ y?: number; f?: number; opacity?: number }> = ({ y = 590, f = 0, opacity = 0.22 }) => {
  const k = (opacity / 0.22) * FOG_STRENGTH;
  // cloud-like mist (megh megh): each cloud is a cluster of overlapping feather-edged puffs, so the mist has billowy, uneven
  // density instead of straight bands. Clouds drift across the whole frame at different heights, sizes and speeds.
  const PUFFS: number[][] = [[-120, 8, 70], [-62, -14, 88], [0, 6, 100], [64, -10, 84], [126, 10, 68], [-30, 26, 62], [40, 24, 60]];
  const clouds = [
    { y: 20, s: 1.2, sp: 0.38, x: 300, a: 0.3 },
    { y: 75, s: 1.4, sp: -0.4, x: 60, a: 0.32 },
    { y: 125, s: 1.0, sp: 0.5, x: 560, a: 0.3 },
    { y: 150, s: 1.1, sp: 0.42, x: 80, a: 0.34 },
    { y: 250, s: 1.3, sp: -0.3, x: 420, a: 0.36 },
    { y: 350, s: 1.0, sp: 0.55, x: 700, a: 0.32 },
    { y: 440, s: 1.4, sp: -0.45, x: 230, a: 0.38 },
    { y: 530, s: 1.2, sp: 0.36, x: 560, a: 0.38 },
    { y: 620, s: 1.45, sp: -0.52, x: 40, a: 0.38 },
    { y: 710, s: 1.2, sp: 0.4, x: 330, a: 0.36 },
    { y: 800, s: 1.35, sp: -0.34, x: 600, a: 0.34 },
    { y: 890, s: 1.1, sp: 0.3, x: 180, a: 0.3 },
    { y: 220, s: 0.8, sp: -0.7, x: 650, a: 0.24 },
    { y: 580, s: 0.85, sp: 0.75, x: 150, a: 0.24 },
    { y: 760, s: 0.8, sp: -0.8, x: 480, a: 0.22 },
  ];
  const W = 540 + 2 * 300;
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id="fog-puff">
          {[[0, 0.8], [0.3, 0.55], [0.55, 0.28], [0.8, 0.08], [1, 0]].map(([o, a], i) => <stop key={i} offset={o} stopColor="#dbe5ee" stopOpacity={a} />)}
        </radialGradient>
      </defs>
      {clouds.map((c, i) => {
        const cx = (((c.x + f * c.sp) % W) + W) % W - 300;
        const breathe = 1 + 0.06 * Math.sin(f / (100 + i * 19) + i);
        return (
          <g key={i} transform={`translate(${cx},${c.y + Math.sin(f / (110 + i * 17) + i) * 6}) scale(${c.s * breathe},${c.s * 0.8 * breathe})`} opacity={Math.min(1, c.a * k * 0.32 * Math.min(1, 0.2 + c.y / 520) * (1 + 0.1 * Math.max(0, Math.min(1, 1.6 - Math.abs(c.y - 480) / 130))))}>
            {PUFFS.map(([dx, dy, r], n) => (
              <circle key={n} cx={dx * (i % 2 ? -1 : 1)} cy={dy + Math.sin(f / 80 + n + i) * 3} r={r} fill="url(#fog-puff)" />
            ))}
          </g>
        );
      })}
    </g>
  );
};
/** Soft light halo (smooth radial falloff). Use this for every lamp / fire / lantern glow: a flat `<circle opacity>` shows a hard visible ring. */
export const SoftGlow: React.FC<{ cx?: number; cy?: number; r: number; color: string; opacity?: number }> = ({ cx = 0, cy = 0, r, color, opacity = 1 }) => {
  const id = `sg-${color.replace('#', '')}`;
  return (
    <g opacity={opacity} pointerEvents="none">
      <defs>
        <radialGradient id={id}>
          {[[0, 1], [0.15, 0.9], [0.3, 0.7], [0.45, 0.48], [0.6, 0.28], [0.75, 0.12], [0.9, 0.03], [1, 0]].map(([o, a], i) => <stop key={i} offset={o} stopColor={color} stopOpacity={a} />)}
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
    </g>
  );
};

export const Lantern: React.FC<{ x: number; y: number; s?: number; f?: number; lit?: boolean }> = ({ x, y, s = 1, f = 0, lit = true }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {lit && <SoftGlow cy={-30} r={100} color="#ffd98a" opacity={0.4 * flick(f)} />}
    <path d="M0 -62 L0 -52" stroke={OL} strokeWidth={3} />
    <rect x={-13} y={-52} width={26} height={8} rx={3} fill="#3a2e1f" />
    <rect x={-14} y={-44} width={28} height={34} rx={6} fill={lit ? '#f7c948' : '#6b6250'} stroke={OL} strokeWidth={3} />
    <rect x={-13} y={-10} width={26} height={7} rx={3} fill="#3a2e1f" />
  </g>
);

/** BHOYONKOR GACH (scary tree): gnarled trunk with a dark hollow and two glowing red eyes inside it, claw-like branches that reach out
 *  and sway, drooping vines and crows. Use it as THE fear object: `<Tree {...fearSpot('scary', 1.5)} kind="scary" f={f} />`. */
export const ScaryTree: React.FC<{ x: number; y: number; s?: number; f?: number; eyes?: boolean }> = ({ x, y, s = 1, f = 0, eyes = true }) => {
  const sway = (a: number, per: number, ph = 0) => Math.sin(f / per + ph) * a;
  const blink = f % 150 < 4 ? 0.1 : 1;
  const pulse = 0.8 + 0.2 * Math.sin(f / 7);
  const bark = '#2b221d', dark = '#0d0a09';
  const claw = (d: string, w: number, fingers: string) => (
    <g stroke={bark} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={d} strokeWidth={w} />
      <path d={fingers} strokeWidth={Math.max(2, w * 0.38)} />
    </g>
  );
  const crow = (cx: number, cy: number, k: number, fl: number) => (
    <g transform={`translate(${cx},${cy}) scale(${k * fl},${k})`} fill="#07060a">
      <ellipse rx={9} ry={5.5} /><circle cx={9} cy={-3} r={4} /><path d="M12 -4 L20 -2 L12 -1Z" /><path d="M-8 -1 L-20 3 L-9 3Z" />
      <path d="M-2 4 L-3 9 M3 4 L4 9" stroke="#07060a" strokeWidth={1.2} />
    </g>
  );
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <defs>
        <radialGradient id="st-eye">
          {[[0, 0.85], [0.35, 0.5], [0.65, 0.18], [1, 0]].map(([o, a], i) => <stop key={i} offset={o} stopColor="#ff2a1f" stopOpacity={a} />)}
        </radialGradient>
      </defs>
      <ellipse cy={3} rx={74} ry={10} fill="#000" opacity={0.35} />
      {/* roots + trunk */}
      <path d="M-34 0 Q-58 2 -78 12 M-26 0 Q-36 10 -46 18 M36 0 Q60 4 80 12 M28 0 Q40 12 52 18" stroke={bark} strokeWidth={9} fill="none" strokeLinecap="round" />
      <path d="M-36 2 Q-27 -40 -23 -92 Q-22 -142 -16 -178 L18 -180 Q24 -136 27 -92 Q31 -40 42 2Z" fill={bark} stroke={OL} strokeWidth={3} strokeLinejoin="round" />
      <path d="M20 -178 Q26 -136 29 -92 Q33 -40 44 0" stroke="#6d5b4d" strokeWidth={2.4} fill="none" opacity={0.55} strokeLinecap="round" />
      <path d="M-14 -20 Q-18 -60 -12 -96 M12 -30 Q18 -70 14 -120 M-6 -140 Q-9 -160 -4 -176 M22 -50 Q26 -70 24 -92" stroke={dark} strokeWidth={2.4} fill="none" strokeLinecap="round" opacity={0.8} />
      {/* hollow with red eyes */}
      <ellipse cx={2} cy={-96} rx={19} ry={29} fill="#2a2019" />
      <ellipse cx={2} cy={-96} rx={16} ry={26} fill="#030203" />
      {eyes && [-7, 11].map((ex, i) => (
        <g key={i} transform={`translate(${ex},${-102}) scale(1,${blink})`}>
          <circle r={15} fill="url(#st-eye)" opacity={0.6 * pulse} />
          <ellipse rx={5.4} ry={3.4} fill="#ff2a1f" opacity={0.95} />
          <ellipse rx={1.3} ry={2.8} fill="#fff1c9" />
        </g>
      ))}
      {/* claw branches */}
      <g transform={`rotate(${sway(1.6, 70)} -10 -150)`}>
        {claw('M-12 -150 Q-62 -196 -104 -176 Q-130 -164 -142 -132', 9, 'M-104 -176 L-124 -200 M-118 -168 L-146 -176 M-142 -132 L-152 -108 M-142 -132 L-132 -104')}
      </g>
      <g transform={`rotate(${sway(1.4, 83, 1.5)} 12 -160)`}>
        {claw('M12 -160 Q62 -212 106 -192 L128 -222', 8, 'M106 -192 L138 -182 M128 -222 L146 -236 M128 -222 L122 -246')}
      </g>
      <g transform={`rotate(${sway(2, 64, 3)} -14 -128)`}>
        {claw('M-16 -128 Q-74 -138 -92 -96 Q-100 -76 -94 -52', 8, 'M-94 -52 L-104 -34 M-94 -52 L-92 -30 M-94 -52 L-82 -34')}
      </g>
      <g transform={`rotate(${sway(1.8, 76, 4.5)} 22 -120)`}>
        {claw('M24 -122 Q74 -128 96 -92 Q104 -72 98 -50', 7, 'M98 -50 L108 -32 M98 -50 L96 -28 M98 -50 L86 -32')}
      </g>
      <path d="M-2 -178 L-8 -222 M6 -180 L16 -226 M0 -180 L2 -240" stroke={bark} strokeWidth={6} strokeLinecap="round" />
      {/* hanging vines */}
      {[[-76, -176, 48], [-40, -184, 30], [64, -192, 56], [112, -190, 36]].map(([vx, vy, vl], i) => (
        <path key={i} d={`M${vx} ${vy} q${3 + sway(3, 40, i)} ${vl / 2} ${sway(5, 36, i * 2)} ${vl}`} stroke="#2a2420" strokeWidth={2.2} fill="none" strokeLinecap="round" />
      ))}
      {/* crows */}
      {crow(-122, -196, 0.9, 1)}
      {crow(120, -198, 0.8, -1)}
      {crow(-3 + sway(1, 90), -242, 0.7, 1)}
    </g>
  );
};

// ---------------------------------------------------------------- trees and plants (gaspala)
/** kind: 'scary' (bhoyonkor gach: hollow with red eyes, claw branches, crows; use with fearSpot), 'banyan' (boro bot gach), 'palm' (taal/narkel), 'mango' (aam gach), 'dead' (nyara, shukno gach), 'bamboo' (bansh jhar) */
export const Tree: React.FC<{ x: number; y: number; s?: number; kind?: 'banyan' | 'palm' | 'mango' | 'dead' | 'bamboo' | 'scary'; f?: number; tone?: string }> = ({ x, y, s = 1, kind = 'mango', f = 0, tone }) => {
  if (kind === 'scary') return <ScaryTree x={x} y={y} s={s} f={f} />;
  const leaf = tone ?? { banyan: '#2f5a35', palm: '#3d7a45', mango: '#3a6b3a', dead: '#000', bamboo: '#5c8a45', scary: '#000' }[kind];
  const trunk = kind === 'dead' ? '#2a2420' : '#4a3426';
  const sw = wob(f, 1.2, 40, x);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cy={2} rx={kind === 'banyan' ? 90 : 50} ry={9} fill="#000" opacity={0.25} />
      {kind === 'mango' && (
        <>
          <path d="M-12 0 L-8 -120 L8 -120 L14 0Z" fill={trunk} stroke={OL} strokeWidth={3} strokeLinejoin="round" />
          <g transform={`rotate(${sw} 0 -120)`}>
            <circle cx={-45} cy={-150} r={52} fill={leaf} /><circle cx={42} cy={-155} r={55} fill={leaf} />
            <circle cx={0} cy={-195} r={58} fill={leaf} /><circle cx={0} cy={-140} r={50} fill="#2f5a2f" opacity={0.6} />
          </g>
        </>
      )}
      {kind === 'banyan' && (
        <>
          <path d="M-30 0 Q-24 -80 -16 -150 L18 -150 Q26 -80 34 0Z" fill={trunk} stroke={OL} strokeWidth={3} />
          {[-70, -48, 52, 74].map((rx, i) => <path key={i} d={`M${rx} -165 L${rx + (i % 2 ? 3 : -3)} 0`} stroke={trunk} strokeWidth={5} />)}
          <g transform={`rotate(${sw * 0.6} 0 -150)`}>
            <ellipse cx={0} cy={-205} rx={115} ry={62} fill={leaf} /><ellipse cx={-60} cy={-165} rx={60} ry={40} fill={leaf} />
            <ellipse cx={62} cy={-168} rx={60} ry={40} fill={leaf} /><ellipse cx={0} cy={-225} rx={70} ry={36} fill="#244a2b" opacity={0.7} />
          </g>
        </>
      )}
      {kind === 'palm' && (
        <>
          <path d="M-8 0 Q-14 -90 -4 -190 L8 -190 Q4 -90 12 0Z" fill="#6b5237" stroke={OL} strokeWidth={3} />
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M0 -190 q${-70 + i * 35} ${-30 - (i % 2) * 14} ${-95 + i * 48} ${10 + (i % 2) * 20}`} stroke={leaf} strokeWidth={9} fill="none" strokeLinecap="round" transform={`rotate(${sw} 0 -190)`} />)}
        </>
      )}
      {kind === 'dead' && (
        <g stroke={trunk} strokeLinecap="round" fill="none">
          <path d="M-8 0 L-4 -130 L6 -130 L10 0Z" fill={trunk} strokeWidth={3} />
          <path d="M0 -110 L-55 -170 L-70 -165 M-30 -145 L-48 -195 M2 -125 L60 -185 L78 -180 M40 -165 L56 -215 M0 -130 L-4 -210" strokeWidth={7} />
          <path d="M-55 -170 L-92 -178 M60 -185 L88 -222" strokeWidth={4} />
        </g>
      )}
      {kind === 'bamboo' && [-26, -10, 8, 24].map((bx, i) => (
        <g key={i} transform={`rotate(${sw * (1 + i * 0.3) + (i - 1.5) * 3} ${bx} 0)`}>
          <rect x={bx - 4} y={-230 + i * 12} width={8} height={230 - i * 12} fill="#7fa04e" stroke={OL} strokeWidth={2} />
          {[0, 1, 2, 3].map((k) => <rect key={k} x={bx - 5} y={-60 - k * 48 + i * 6} width={10} height={4} fill="#4f6a30" />)}
          <path d={`M${bx} ${-200 + i * 12} q22 -8 34 6 M${bx} ${-160 + i * 12} q-22 -8 -34 6`} stroke={leaf} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
};
export const Bush: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = '#2f5a35' }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cy={2} rx={44} ry={7} fill="#000" opacity={0.22} />
    <circle cx={-22} cy={-18} r={22} fill={color} /><circle cx={10} cy={-26} r={28} fill={color} /><circle cx={34} cy={-14} r={18} fill={color} />
  </g>
);
export const Grass: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = '#3d5a35' }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} stroke={color} strokeWidth={3} strokeLinecap="round" fill="none">
    <path d="M-10 0 q-2 -16 -8 -22 M0 0 q0 -22 2 -30 M10 0 q4 -14 10 -20" />
  </g>
);

// ---------------------------------------------------------------- buildings (ghorbari)
/** Bengal village house. kind: 'mud' (mati-r ghor, khorer chal), 'tin' (tiner chal), 'brick' (pakka bari, 2 tolar). `lit` = light in the window. */
export const Ghorbari: React.FC<{ x: number; y: number; s?: number; kind?: 'mud' | 'tin' | 'brick' | 'ruined'; lit?: boolean; f?: number; door?: 'closed' | 'open' }> = ({ x, y, s = 1, kind = 'mud', lit = true, f = 0, door = 'closed' }) => {
  const wall = { mud: '#a98a62', tin: '#c9b995', brick: '#b5654a', ruined: '#6f6a60' }[kind];
  const roof = { mud: '#b8a050', tin: '#8d9498', brick: '#6b3a30', ruined: '#3a3a3a' }[kind];
  const W = kind === 'brick' ? 210 : 190, H = kind === 'brick' ? 190 : 120;
  const glow = lit ? '#ffd98a' : '#1b1f2c';
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cy={3} rx={W / 2 + 14} ry={9} fill="#000" opacity={0.25} />
      <rect x={-W / 2} y={-H} width={W} height={H} fill={wall} stroke={OL} strokeWidth={3} />
      {kind === 'brick' && [-1, 0, 1].map((i) => <path key={i} d={`M${-W / 2} ${-H + 64 + i * 50} H${W / 2}`} stroke="#00000022" strokeWidth={2} />)}
      {kind === 'ruined' && <path d={`M${-W / 2} ${-H} l30 20 l20 -14 l30 24 l24 -16 l40 18 l20 -12 l26 20 V${-H}Z`} fill="#10141f" opacity={0.7} />}
      {/* roof */}
      {kind === 'brick' ? (
        <path d={`M${-W / 2 - 12} ${-H} L0 ${-H - 56} L${W / 2 + 12} ${-H}Z`} fill={roof} stroke={OL} strokeWidth={3} strokeLinejoin="round" />
      ) : (
        <>
          <path d={`M${-W / 2 - 18} ${-H + 4} Q0 ${-H - 66} ${W / 2 + 18} ${-H + 4}Z`} fill={roof} stroke={OL} strokeWidth={3} strokeLinejoin="round" />
          {kind === 'mud' && [-60, -30, 0, 30, 60].map((rx, i) => <path key={i} d={`M${rx} ${-H - 24 + Math.abs(rx) * 0.18} v22`} stroke="#8a7634" strokeWidth={3} />)}
          {kind === 'tin' && [-60, -30, 0, 30, 60].map((rx, i) => <path key={i} d={`M${rx} ${-H - 36 + Math.abs(rx) * 0.2} v32`} stroke="#6f777b" strokeWidth={2.5} />)}
        </>
      )}
      {/* door */}
      <rect x={-22} y={-78} width={44} height={78} rx={3} fill={door === 'open' ? '#0b0d16' : '#5a3d28'} stroke={OL} strokeWidth={3} />
      {door === 'open' && <path d="M-22 -78 L-44 -70 L-44 -4 L-22 0Z" fill="#5a3d28" stroke={OL} strokeWidth={3} />}
      {door === 'closed' && <circle cx={14} cy={-38} r={3} fill="#d9b66a" />}
      {/* windows */}
      {[-W / 2 + 26, W / 2 - 62].map((wx, i) => (
        <g key={i}>
          <rect x={wx} y={-86} width={36} height={34} fill={glow} opacity={lit ? flick(f, i) : 1} stroke={OL} strokeWidth={3} />
          <path d={`M${wx + 18} -86 v34 M${wx} -69 h36`} stroke={OL} strokeWidth={2.5} />
        </g>
      ))}
      {kind === 'brick' && [-W / 2 + 26, W / 2 - 62].map((wx, i) => (
        <g key={i}><rect x={wx} y={-160} width={36} height={34} fill={glow} opacity={lit ? flick(f, i + 2) : 1} stroke={OL} strokeWidth={3} /><path d={`M${wx + 18} -160 v34`} stroke={OL} strokeWidth={2.5} /></g>
      ))}
    </g>
  );
};
export const Fence: React.FC<{ x: number; y: number; w?: number; s?: number; color?: string }> = ({ x, y, w = 200, s = 1, color = '#6b5237' }) => {
  const n = Math.max(2, Math.round(w / 32));
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d={`M0 -34 H${w} M0 -14 H${w}`} stroke={color} strokeWidth={5} />
      {Array.from({ length: n + 1 }, (_, i) => <path key={i} d={`M${(i * w) / n} 0 V-48`} stroke={color} strokeWidth={7} strokeLinecap="round" />)}
    </g>
  );
};
export const Well: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-34} y={-34} width={68} height={34} rx={4} fill="#8a8478" stroke={OL} strokeWidth={3} />
    <ellipse cy={-34} rx={34} ry={9} fill="#0e1018" stroke={OL} strokeWidth={3} />
    <path d="M-30 -34 V-96 M30 -34 V-96 M-34 -96 H34" stroke="#5a3d28" strokeWidth={6} />
  </g>
);

// ---------------------------------------------------------------- koborsthan (graveyard)
/** a single grave (kobor): earth mound + small headstone. kind: 'slab' (pathor fholok), 'bamboo' (banser kheta), 'cross' */
export const Grave: React.FC<{ x: number; y: number; s?: number; kind?: 'slab' | 'bamboo' | 'cross' }> = ({ x, y, s = 1, kind = 'slab' }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cy={2} rx={50} ry={8} fill="#000" opacity={0.25} />
    <path d="M-48 0 Q-40 -26 0 -28 Q40 -26 48 0Z" fill="#5b4a3a" stroke={OL} strokeWidth={3} />
    {[-24, -8, 10, 28].map((gx, i) => <path key={i} d={`M${gx} -6 q3 -9 6 0`} stroke="#4a6b3a" strokeWidth={2.5} fill="none" />)}
    {kind === 'slab' && <path d="M-18 -26 V-74 Q0 -88 18 -74 V-26Z" fill="#a9a79e" stroke={OL} strokeWidth={3} />}
    {kind === 'bamboo' && <path d="M-40 -10 V-52 M40 -10 V-52 M-40 -40 H40" stroke="#8a7a50" strokeWidth={5} strokeLinecap="round" />}
    {kind === 'cross' && <path d="M0 -26 V-90 M-20 -68 H20" stroke="#cfcbbf" strokeWidth={9} strokeLinecap="round" />}
  </g>
);
/** rows of graves receding into the distance (set y = nearest row's ground line) */
export const GraveRows: React.FC<{ y?: number; rows?: number }> = ({ y = 640, rows = 3 }) => (
  <>
    {Array.from({ length: rows }, (_, r) => {
      const k = 1 - r * 0.2, yy = y - r * 46;
      return [60, 190, 330, 470].map((gx, i) => <Grave key={`${r}${i}`} x={gx + (r % 2 ? 40 : 0) - r * 6} y={yy} s={0.85 * k} kind={(['slab', 'bamboo', 'slab', 'cross'] as const)[(i + r) % 4]} />);
    })}
  </>
);

// ---------------------------------------------------------------- sosan (cremation ground)
/** funeral pyre (chita) with optional fire */
export const Chita: React.FC<{ x: number; y: number; s?: number; burning?: boolean; f?: number }> = ({ x, y, s = 1, burning = false, f = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cy={2} rx={80} ry={9} fill="#000" opacity={0.3} />
    {[0, 1, 2, 3].map((i) => <rect key={i} x={-64 + i * 6} y={-14 - i * 14} width={128 - i * 12} height={13} rx={6} fill={i % 2 ? '#5a3d28' : '#6b4a32'} stroke={OL} strokeWidth={2.5} />)}
    {burning && [0, 1, 2, 3, 4].map((i) => {
      const h = 60 + 28 * Math.abs(Math.sin((f + i * 9) / 6)) + (i % 2) * 18;
      return <path key={i} d={`M${-46 + i * 23} -56 Q${-52 + i * 23} ${-56 - h * 0.5} ${-46 + i * 23} ${-56 - h} Q${-34 + i * 23} ${-56 - h * 0.4} ${-30 + i * 23} -56Z`} fill={i % 2 ? '#ff8a2a' : '#ffc23a'} opacity={0.92} />;
    })}
    {burning && <SoftGlow cy={-70} r={150} color="#ff8a2a" opacity={0.25 * flick(f)} />}
  </g>
);
export const Matka: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-16 -34 Q-24 -12 -12 0 H12 Q24 -12 16 -34 Q10 -42 0 -42 Q-10 -42 -16 -34Z" fill="#b5654a" stroke={OL} strokeWidth={3} />
    <rect x={-9} y={-48} width={18} height={8} rx={3} fill="#a0553c" stroke={OL} strokeWidth={2.5} />
  </g>
);
/** bamboo pole with hanging earthen pots, typical of a sosan */
export const MatkaPole: React.FC<{ x: number; y: number; s?: number; f?: number }> = ({ x, y, s = 1, f = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-4} y={-240} width={8} height={240} fill="#8a7a50" stroke={OL} strokeWidth={2.5} />
    <path d="M-40 -226 H40" stroke="#8a7a50" strokeWidth={6} />
    {[-34, 0, 34].map((px, i) => (
      <g key={i} transform={`rotate(${wob(f, 3, 22, i)} ${px} -226)`}>
        <path d={`M${px} -226 V-196`} stroke="#6b5237" strokeWidth={2} />
        <g transform={`translate(${px},-160) scale(0.8)`}><Matka x={0} y={0} /></g>
      </g>
    ))}
  </g>
);
export const Skull: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-16 -4 Q-20 -30 0 -32 Q20 -30 16 -4 L8 -4 V0 H-8 V-4Z" fill="#ece6d3" stroke={OL} strokeWidth={2.5} />
    <circle cx={-7} cy={-16} r={4} fill="#1a1612" /><circle cx={7} cy={-16} r={4} fill="#1a1612" />
  </g>
);
export const Smoke: React.FC<{ x: number; y: number; f?: number; s?: number }> = ({ x, y, f = 0, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} fill="#cfd3d6">
    {[0, 1, 2, 3].map((i) => {
      const p = ((f + i * 22) % 88) / 88;
      return <circle key={i} cx={wob(f + i * 20, 10, 20) + p * 14} cy={-p * 150} r={12 + p * 26} opacity={0.4 * (1 - p)} />;
    })}
  </g>
);

// ---------------------------------------------------------------- water, paths
export const Pond: React.FC<{ x: number; y: number; w?: number; f?: number }> = ({ x, y, w = 260, f = 0 }) => (
  <g transform={`translate(${x},${y})`}>
    <ellipse rx={w / 2} ry={w / 8} fill="#1d3550" stroke="#0f1d2e" strokeWidth={3} />
    {[0, 1, 2].map((i) => <path key={i} d={`M${-w / 4 + i * (w / 4)} ${-4 + i * 3} q10 -5 20 0`} stroke="#6f93b5" strokeWidth={2.5} fill="none" opacity={0.5 + 0.4 * Math.sin(f / 10 + i)} />)}
  </g>
);
export const Path: React.FC<{ y?: number; color?: string }> = ({ y = 606, color = '#6b5a43' }) => (
  <path d={`M200 ${y} L340 ${y} L520 960 L20 960Z`} fill={color} opacity={0.9} />
);

/** Sideways road: a flat band across the whole screen (left <-> right). Characters walk along it with walkAcross() (side view). Feet go on y + h/2. */
export const RoadAcross: React.FC<{ y?: number; h?: number; color?: string; edge?: string }> = ({ y = 655, h = 120, color = '#6b5a43', edge = '#4f4231' }) => (
  <g>
    <rect x={-10} y={y} width={560} height={h} fill={color} opacity={0.95} />
    <rect x={-10} y={y} width={560} height={5} fill={edge} opacity={0.8} />
    <rect x={-10} y={y + h - 5} width={560} height={5} fill={edge} opacity={0.8} />
    {[30, 120, 215, 300, 395, 480].map((x, i) => <ellipse key={i} cx={x} cy={y + 24 + (i % 3) * 32} rx={9 + (i % 2) * 4} ry={3} fill={edge} opacity={0.35} />)}
  </g>
);

/** One road component for both directions: dir="across" = runs left <-> right, dir="ahead" = runs towards / away from the viewer. Pair it with walkOn() from kit.tsx using the SAME dir. */
export const Road: React.FC<{ dir?: 'across' | 'ahead'; color?: string }> = ({ dir = 'ahead', color }) =>
  dir === 'across' ? <RoadAcross color={color} /> : <Path color={color} />;

// ---------------------------------------------------------------- ready-made backgrounds
/** gram-er raat: night sky, houses, trees, fog */
export const VillageNight: React.FC<{ f?: number }> = ({ f = 0 }) => (
  <>
    <Sky kind="night" f={f} />
    <Tree kind="palm" x={470} y={560} s={0.8} f={f} /><Tree kind="mango" x={50} y={570} s={0.9} f={f} />
    <Ghorbari kind="mud" x={300} y={590} s={0.9} f={f} />
    <Ground color="#26331f" dark="#1d2818" />
    <Fence x={330} y={660} w={180} /><Bush x={70} y={640} s={1.1} />
    <Fog y={600} f={f} />
  </>
);
/** koborsthan-er raat: graves, dead tree, fog, moon */
export const KoborsthanNight: React.FC<{ f?: number }> = ({ f = 0 }) => (
  <>
    <Sky kind="eerie" f={f} />
    <Tree kind="dead" x={90} y={590} s={1.2} f={f} /><Tree kind="banyan" x={460} y={580} s={0.8} f={f} tone="#1f3a2a" />
    <Ground color="#1f2a24" dark="#18211c" />
    <GraveRows y={650} rows={3} />
    <Fog y={610} f={f} opacity={0.28} />
  </>
);
/** sosan-er raat: banyan, matka pole, pyre with fire, smoke */
export const SosanNight: React.FC<{ f?: number; fire?: boolean }> = ({ f = 0, fire = true }) => (
  <>
    <Sky kind="eerie" f={f} />
    <Tree kind="banyan" x={110} y={585} s={1.05} f={f} tone="#1f3a2a" />
    <Ground color="#2a2622" dark="#201c19" />
    <MatkaPole x={440} y={610} s={0.9} f={f} />
    <Chita x={290} y={640} s={0.95} burning={fire} f={f} />
    <Smoke x={290} y={540} f={f} />
    <Skull x={60} y={690} s={0.9} />
    <Fog y={620} f={f} opacity={0.2} />
  </>
);
/** gram-er pothe: day or dusk, path, trees, pond */
/** gram-er pothe, road runs LEFT <-> RIGHT across the screen (use with walkAcross) */
export const VillageRoad: React.FC<{ f?: number; dusk?: boolean }> = ({ f = 0, dusk = false }) => (
  <>
    <Sky kind={dusk ? 'dusk' : 'day'} f={f} />
    <Tree kind="palm" x={60} y={620} s={0.9} f={f} /><Tree kind="mango" x={480} y={620} s={1} f={f} />
    <Ground color={dusk ? '#3a4a2c' : '#6f9a4a'} dark={dusk ? '#2b381f' : '#567c38'} />
    <RoadAcross />
    <Bush x={430} y={800} />
  </>
);
export const VillagePath: React.FC<{ f?: number; dusk?: boolean }> = ({ f = 0, dusk = false }) => (
  <>
    <Sky kind={dusk ? 'dusk' : 'day'} f={f} />
    <Tree kind="palm" x={60} y={600} s={0.9} f={f} /><Tree kind="mango" x={480} y={600} s={1} f={f} />
    <Ground color={dusk ? '#3a4a2c' : '#6f9a4a'} dark={dusk ? '#2b381f' : '#567c38'} />
    <Pond x={105} y={700} w={170} f={f} />
    <Path />
    <Bush x={430} y={650} />
  </>
);

// ---------------------------------------------------------------- animals and spooky extras (jontu, bhoutik jinish)
/** pencha (owl) sitting on a branch/ground; eyes can glow */
export const Owl: React.FC<{ x: number; y: number; s?: number; f?: number; glow?: boolean; flip?: boolean }> = ({ x, y, s = 1, f = 0, glow = true, flip }) => {
  const blink = f % 120 < 4 ? 0.1 : 1;
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
      <path d="M-26 0 Q-34 -40 -22 -66 Q0 -84 22 -66 Q34 -40 26 0Z" fill="#6b5a48" stroke={OL} strokeWidth={3} />
      <path d="M-22 -66 L-26 -86 L-10 -74Z M22 -66 L26 -86 L10 -74Z" fill="#6b5a48" stroke={OL} strokeWidth={3} strokeLinejoin="round" />
      <ellipse cy={-30} rx={16} ry={20} fill="#c9b595" opacity={0.7} />
      {[-11, 11].map((ex, i) => (
        <g key={i} transform={`translate(${ex},-56) scale(1,${blink})`}>
          {glow && <circle r={14} fill="#ffd34a" opacity={0.25} />}
          <circle r={9} fill="#ffd34a" stroke={OL} strokeWidth={2} /><circle r={3.6} fill="#111" />
        </g>
      ))}
      <path d="M0 -50 L-4 -44 L4 -44Z" fill="#d98a2a" />
      <path d="M-10 0 v8 M10 0 v8" stroke="#d98a2a" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
};
/** kalo biral (black cat). pose: 'sit' | 'arch' (back arched, scared/angry) */
export const Cat: React.FC<{ x: number; y: number; s?: number; f?: number; pose?: 'sit' | 'arch'; flip?: boolean; color?: string; glow?: boolean }> = ({ x, y, s = 1, f = 0, pose = 'sit', flip, color = '#14141a', glow = true }) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    <ellipse cy={2} rx={34} ry={6} fill="#000" opacity={0.25} />
    {pose === 'sit' ? (
      <>
        <path d="M-24 0 Q-30 -34 -14 -50 L14 -50 Q30 -34 24 0Z" fill={color} />
        <path d={`M22 -4 Q${52 + wob(f, 6, 18)} -10 ${44 + wob(f, 6, 18)} -52`} stroke={color} strokeWidth={9} fill="none" strokeLinecap="round" />
        <circle cy={-62} r={19} fill={color} /><path d="M-17 -72 L-14 -92 L-4 -78Z M17 -72 L14 -92 L4 -78Z" fill={color} />
        {[-7, 7].map((ex, i) => <g key={i}>{glow && <circle cx={ex} cy={-64} r={9} fill="#9cff4a" opacity={0.2} />}<ellipse cx={ex} cy={-64} rx={4.5} ry={5.5} fill="#9cff4a" /><rect x={ex - 0.9} y={-69} width={1.8} height={10} fill="#111" /></g>)}
      </>
    ) : (
      <>
        <path d="M-40 0 Q-44 -58 0 -64 Q44 -58 40 0 L24 0 L20 -28 L-20 -28 L-24 0Z" fill={color} />
        <path d="M36 -40 Q60 -62 52 -92" stroke={color} strokeWidth={9} fill="none" strokeLinecap="round" />
        <circle cx={-40} cy={-36} r={15} fill={color} /><path d="M-52 -46 L-54 -62 L-44 -52Z M-30 -48 L-28 -62 L-38 -52Z" fill={color} />
        {[-45, -35].map((ex, i) => <g key={i}>{glow && <circle cx={ex} cy={-38} r={8} fill="#9cff4a" opacity={0.2} />}<ellipse cx={ex} cy={-38} rx={3.4} ry={4.4} fill="#9cff4a" /></g>)}
      </>
    )}
  </g>
);
/** shiyal (jackal / fox), side view facing right; `howl` lifts the head */
export const Fox: React.FC<{ x: number; y: number; s?: number; f?: number; howl?: boolean; flip?: boolean; color?: string }> = ({ x, y, s = 1, f = 0, howl = false, flip, color = '#7a6a55' }) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    <ellipse cy={2} rx={52} ry={7} fill="#000" opacity={0.25} />
    <path d="M-48 -46 Q-60 -40 -62 -20 Q-44 -24 -36 -34Z" fill={color} />
    <path d="M-40 -30 Q-44 -64 -10 -66 Q30 -66 36 -44 L36 -30 L28 -30 L26 0 L18 0 L18 -26 L-18 -26 L-20 0 L-28 0 L-30 -26Z" fill={color} stroke={OL} strokeWidth={2.5} strokeLinejoin="round" />
    {howl ? (
      <g transform={`rotate(${-48 + wob(f, 3, 10)} 30 -56)`}>
        <path d="M26 -62 Q32 -84 52 -86 L84 -82 Q56 -74 50 -58Z" fill={color} stroke={OL} strokeWidth={2.5} /><path d="M32 -78 L30 -96 L42 -84Z" fill={color} />
      </g>
    ) : (
      <g>
        <path d="M28 -62 Q36 -82 56 -78 L82 -64 Q54 -58 48 -48 L34 -46Z" fill={color} stroke={OL} strokeWidth={2.5} /><path d="M36 -76 L36 -94 L48 -80Z" fill={color} />
        <circle cx={52} cy={-70} r={2.6} fill="#ffd34a" />
      </g>
    )}
  </g>
);
/** bat (badur), wings flap with `f` */
export const Bat: React.FC<{ x: number; y: number; s?: number; f?: number }> = ({ x, y, s = 1, f = 0 }) => {
  const w = Math.sin(f / 2.2) * 0.55 + 0.45;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} fill="#0b0b10">
      <path d={`M0 0 Q-20 ${-30 * w} -50 ${-10 * w} Q-36 6 -24 8 Q-16 -2 0 6Z`} /><path d={`M0 0 Q20 ${-30 * w} 50 ${-10 * w} Q36 6 24 8 Q16 -2 0 6Z`} />
      <ellipse cy={4} rx={7} ry={11} /><path d="M-6 -4 L-8 -14 L-2 -8Z M6 -4 L8 -14 L2 -8Z" /><circle cx={-2.6} cy={0} r={1.4} fill="#ff4a3a" /><circle cx={2.6} cy={0} r={1.4} fill="#ff4a3a" />
    </g>
  );
};
export const BatSwarm: React.FC<{ f?: number; n?: number; y?: number }> = ({ f = 0, n = 5, y = 220 }) => (
  <>{Array.from({ length: n }, (_, i) => <Bat key={i} x={((f * (2 + i * 0.6) + i * 140) % 640) - 50} y={y + Math.sin((f + i * 30) / 14) * 40 + i * 22} s={0.5 + (i % 3) * 0.2} f={f + i * 4} />)}</>
);
/** aleya (will-o'-the-wisp): drifting pale-blue lights over fields and marshes */
export const Aleya: React.FC<{ x: number; y: number; f?: number; n?: number; color?: string }> = ({ x, y, f = 0, n = 3, color = '#7fe0ff' }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const cx = x + i * 46 + wob(f, 22, 36, i), cy = y + wob(f, 16, 27, i + 2) - i * 12;
      return <g key={i} opacity={0.6 + 0.4 * Math.sin(f / 7 + i)}><SoftGlow cx={cx} cy={cy} r={30} color={color} opacity={0.3} /><circle cx={cx} cy={cy} r={8} fill={color} opacity={0.5} /><circle cx={cx} cy={cy} r={3.4} fill="#fff" /></g>;
    })}
  </g>
);
export const KeroseneLamp: React.FC<{ x: number; y: number; s?: number; f?: number; lit?: boolean }> = ({ x, y, s = 1, f = 0, lit = true }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {lit && <SoftGlow cy={-34} r={115} color="#ffcf6a" opacity={0.38 * flick(f)} />}
    <rect x={-16} y={-10} width={32} height={10} rx={3} fill="#4a3a2a" stroke={OL} strokeWidth={2.5} />
    <path d="M-12 -10 Q-22 -32 -9 -44 H9 Q22 -32 12 -10Z" fill={lit ? '#ffd98a' : '#9aa0a8'} opacity={0.9} stroke={OL} strokeWidth={2.5} />
    {lit && <path d="M0 -14 Q-5 -24 0 -34 Q5 -24 0 -14Z" fill="#ff9a2a" />}
    <rect x={-8} y={-50} width={16} height={7} rx={2} fill="#4a3a2a" /><path d="M-16 -4 q-20 0 -22 -14" stroke="#4a3a2a" strokeWidth={3} fill="none" />
  </g>
);
/** purono ayna (old mirror) on the wall; `crack` adds a crack, `ghost` a faint pale face behind the glass */
export const Mirror: React.FC<{ x: number; y: number; s?: number; crack?: boolean; ghost?: boolean; f?: number }> = ({ x, y, s = 1, crack = true, ghost = false, f = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse rx={46} ry={66} fill="#3a2a1c" stroke={OL} strokeWidth={3} />
    <ellipse rx={36} ry={56} fill="#7e93a0" opacity={0.85} />
    <path d="M-20 -30 Q-8 -46 10 -44" stroke="#fff" strokeWidth={4} opacity={0.3} fill="none" strokeLinecap="round" />
    {crack && <path d="M6 -50 L-2 -20 L12 -4 L0 22 L10 50 M-2 -20 L-22 -10" stroke="#1d242a" strokeWidth={2} fill="none" />}
    {ghost && <g opacity={0.18 + 0.12 * Math.sin(f / 9)}><ellipse cy={-8} rx={14} ry={18} fill="#f3f3f0" /><circle cx={-5} cy={-12} r={3} fill="#111" /><circle cx={5} cy={-12} r={3} fill="#111" /></g>}
  </g>
);
export const Cobweb: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} stroke="#d9dde0" strokeWidth={1.6} fill="none" opacity={0.6}>
    <path d="M0 0 L70 70 M0 0 L30 82 M0 0 L82 28 M0 0 L0 90 M0 0 L90 0" />
    <path d="M20 20 Q40 18 50 50 M36 36 Q60 34 66 66 M52 52 Q70 50 80 80" />
  </g>
);
/** bhanga mandir (ruined temple), `lit` puts a diya in the doorway */
export const Mandir: React.FC<{ x: number; y: number; s?: number; lit?: boolean; f?: number }> = ({ x, y, s = 1, lit = false, f = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cy={3} rx={110} ry={9} fill="#000" opacity={0.3} />
    <rect x={-80} y={-20} width={160} height={20} fill="#6f6a60" stroke={OL} strokeWidth={3} />
    <rect x={-62} y={-150} width={124} height={130} fill="#8a8478" stroke={OL} strokeWidth={3} />
    <path d="M-62 -150 L-46 -150 L-50 -168 L-30 -168 L-34 -190 L-12 -190 L-14 -216 L0 -236 L14 -216 L12 -190 L34 -190 L30 -168 L50 -168 L46 -150 L62 -150Z" fill="#7a746a" stroke={OL} strokeWidth={3} strokeLinejoin="round" />
    <path d="M-24 -20 V-86 Q0 -108 24 -86 V-20Z" fill={lit ? '#2a1a0c' : '#0a0c14'} stroke={OL} strokeWidth={3} />
    {lit && <><SoftGlow cy={-44} r={52} color="#ffb84a" opacity={0.4 * flick(f)} /><path d="M0 -34 Q-6 -46 0 -58 Q6 -46 0 -34Z" fill="#ffb84a" /></>}
    <path d="M-62 -100 l16 10 l-12 14 M62 -70 l-14 8 l10 18" stroke="#4d4a42" strokeWidth={3} fill="none" />
    <path d="M-62 -20 q8 -20 14 0 M40 -20 q8 -24 16 0" fill="#3d5a35" />
  </g>
);
/** pukurghat: steps down into the pond */
export const Pukurghat: React.FC<{ x: number; y: number; s?: number; f?: number }> = ({ x, y, s = 1, f = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${-90 + i * 14} ${i * 16} H${90 - i * 14} V${i * 16 + 16} H${-90 + i * 14}Z`} fill={['#8a8478', '#7c776c', '#6f6a60', '#625e55'][i]} stroke={OL} strokeWidth={2.5} />)}
    <ellipse cy={84} rx={130} ry={26} fill="#16283d" /><path d={`M-60 84 q10 -5 20 0 M20 90 q10 -5 20 0`} stroke="#6f93b5" strokeWidth={2.5} fill="none" opacity={0.5 + 0.4 * Math.sin(f / 10)} />
  </g>
);
/** ghuri (kite) stuck in a tree, swaying */
export const Ghuri: React.FC<{ x: number; y: number; s?: number; f?: number; color?: string }> = ({ x, y, s = 1, f = 0, color = '#d94a3a' }) => (
  <g transform={`translate(${x},${y}) rotate(${wob(f, 8, 26)}) scale(${s})`}>
    <path d="M0 -30 L22 0 L0 40 L-22 0Z" fill={color} stroke={OL} strokeWidth={2.5} /><path d="M0 -30 V40 M-22 0 H22" stroke={OL} strokeWidth={1.6} />
    <path d="M0 40 q-8 14 2 26 q-8 12 0 24" stroke="#d9d2c0" strokeWidth={2} fill="none" />
  </g>
);

// ---------------------------------------------------------------- more full backgrounds
export const HauntedRoomNight: React.FC<{ f?: number }> = ({ f = 0 }) => (
  <>
    <rect width={540} height={960} fill="#262235" /><rect y={606} width={540} height={354} fill="#181521" /><rect y={602} width={540} height={6} fill="#120f19" />
    <rect x={40} y={140} width={130} height={170} fill="#0e1424" stroke="#4a3a2a" strokeWidth={8} /><path d="M105 140 V310 M40 225 H170" stroke="#4a3a2a" strokeWidth={5} />
    <circle cx={130} cy={190} r={14} fill="#e9e0b8" opacity={0.85} />
    <Mirror x={270} y={330} s={1.3} ghost f={f} /><Cobweb x={0} y={0} s={1.2} /><Cobweb x={540} y={0} s={-1.2} />
    <KeroseneLamp x={300} y={640} s={1.2} f={f} />
    <rect x={0} y={606} width={540} height={5} fill="#000" opacity={0.2} />
  </>
);
export const MandirNight: React.FC<{ f?: number }> = ({ f = 0 }) => (
  <><Sky kind="eerie" f={f} /><Tree kind="banyan" x={90} y={585} s={1} f={f} tone="#1f3a2a" /><Ground color="#1f2a24" dark="#18211c" /><Mandir x={270} y={610} s={1.15} lit f={f} /><Bush x={470} y={650} /><Fog y={615} f={f} opacity={0.22} /></>
);
export const PukurghatNight: React.FC<{ f?: number }> = ({ f = 0 }) => (
  <><Sky kind="night" f={f} /><Tree kind="mango" x={70} y={570} s={1} f={f} /><Tree kind="palm" x={470} y={560} s={0.9} f={f} /><Ground color="#26331f" dark="#1d2818" /><Pukurghat x={270} y={620} s={1.1} f={f} /><Aleya x={110} y={520} f={f} /><Fog y={600} f={f} opacity={0.2} /></>
);
export const BanshBaganNight: React.FC<{ f?: number }> = ({ f = 0 }) => (
  <><Sky kind="eerie" f={f} />{[30, 120, 210, 300, 390, 480].map((x, i) => <Tree key={i} kind="bamboo" x={x} y={600 + (i % 2) * 20} s={1.1 + (i % 3) * 0.1} f={f} />)}<Ground color="#1f2a20" dark="#18211a" /><Path /><Fog y={620} f={f} opacity={0.25} /></>
);
export const DhanKhetNight: React.FC<{ f?: number }> = ({ f = 0 }) => (
  <>
    <Sky kind="night" f={f} /><Tree kind="palm" x={450} y={560} s={0.9} f={f} />
    <Ground color="#3a4a2a" dark="#2c3a20" />
    {[0, 1, 2, 3, 4, 5].map((r) => Array.from({ length: 12 }, (_, c) => <Grass key={`${r}-${c}`} x={(c * 54 + r * 20) % 560} y={640 + r * 40} s={0.9 + r * 0.12} color={r % 2 ? '#8aa648' : '#6f9038'} />))}
    <Path /><Aleya x={80} y={540} f={f} n={4} /><Fog y={610} f={f} opacity={0.18} />
  </>
);
export const RailLineNight: React.FC<{ f?: number }> = ({ f = 0 }) => (
  <>
    <Sky kind="night" f={f} /><Ground color="#2a2a2a" dark="#1e1e1e" />
    <path d="M250 606 L290 606 L470 960 L70 960Z" fill="#3a3530" />
    <path d="M262 606 L300 960 M278 606 L370 960" stroke="#9aa0a8" strokeWidth={5} />
    {Array.from({ length: 9 }, (_, i) => { const k = (i + 1) / 9; return <rect key={i} x={270 - 90 * k * 1.2} y={606 + 354 * k * k} width={60 + 150 * k * k} height={6 + 14 * k * k} fill="#4a3a2a" />; })}
    <Fog y={610} f={f} opacity={0.2} />
  </>
);
export const JongolNight: React.FC<{ f?: number }> = ({ f = 0 }) => (
  <><Sky kind="eerie" f={f} moon={false} /><Tree kind="dead" x={50} y={600} s={1.1} f={f} /><Tree kind="banyan" x={170} y={590} s={0.9} f={f} tone="#1b3524" /><Tree kind="banyan" x={400} y={600} s={1} f={f} tone="#163020" /><Tree kind="dead" x={500} y={590} s={1} f={f} /><Ground color="#1a2418" dark="#141c13" /><Path /><Bush x={90} y={680} /><Fog y={620} f={f} opacity={0.3} /></>
);

// ================================================================ ADDED PIECES (new_prop.py appends below this line)

// ---------------------------------------------------------------- motorcycle (side view, faces right)
// Same units as Chair: give it the SAME x, y and s as the rider (<Person pose="sit" view="side" />, hip point). `spin` = wheel angle in degrees.
export const Motorcycle: React.FC<{ x: number; y: number; s?: number; spin?: number; flip?: boolean; color?: string }> = ({ x, y, s = 1, spin = 0, flip, color = '#c0392b' }) => {
  const k = seatK(s);
  const Wheel: React.FC<{ cx: number }> = ({ cx }) => (
    <g transform={`translate(${cx},38)`}>
      <circle r={32} fill="#1b1b1f" stroke={OL} strokeWidth={2.5} />
      <circle r={20} fill="#9aa0a8" stroke={OL} strokeWidth={2} />
      <g transform={`rotate(${spin})`} stroke="#5a6068" strokeWidth={2.4}>
        <path d="M-20 0H20M0 -20V20M-14 -14L14 14M14 -14L-14 14" />
      </g>
      <circle r={5} fill="#5a6068" />
    </g>
  );
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -k : k},${k}) translate(0,17) scale(2.1) translate(0,-17)`} strokeLinejoin="round" strokeLinecap="round">
      <Wheel cx={-42} /><Wheel cx={92} />
      <path d="M92 38 L70 -4" stroke="#7d848c" strokeWidth={7} fill="none" />
      <path d="M58 -8 L78 -12" stroke="#222" strokeWidth={6} fill="none" />
      <path d="M-42 38 L-8 26 L52 30 L70 -2" stroke={OL} strokeWidth={5} fill="none" />
      <path d="M-46 14 Q-50 4 -36 8 L22 16 L22 24 L-30 28 Q-44 28 -46 14Z" fill="#2b2b30" stroke={OL} strokeWidth={2.5} />
      <path d="M18 6 Q34 -6 56 4 Q62 10 56 22 L20 24Z" fill={color} stroke={OL} strokeWidth={2.5} />
      <rect x={-12} y={26} width={54} height={16} rx={6} fill="#6b7077" stroke={OL} strokeWidth={2.5} />
      <path d="M-44 36 L-72 34" stroke="#6b7077" strokeWidth={7} />
      <circle cx={80} cy={-4} r={9} fill="#ffe9a0" stroke={OL} strokeWidth={2.5} />
      <path d="M86 -4 L150 -22 L150 12Z" fill="#ffe9a0" opacity={0.16} stroke="none" />
    </g>
  );
};

// ---------------------------------------------------------------- seats for sitting characters
// Sitting characters have no seat of their own. Give a seat the SAME x, y and s as the sitter:
//   <Chair x={270} y={520} s={0.8} />  then  <Person x={270} y={520} s={0.8} pose="sit" />
// (x, y = the sitter's hip point; the seat top sits right under the thigh and the legs reach the floor line.)
// `view` 'side' = seen from the side (backrest behind the sitter, faces right; `flip` faces left);
//        'front' = seen from the front (backrest behind the sitter's back).
// Draw the seat BEFORE the Person so the body is in front of it.
const seatK = (s: number) => 1.35 * 0.68 * s; // average sitter scale: hip to seat top ~ 17 k, hip to floor ~ 66 k
export const Chair: React.FC<{ x: number; y: number; s?: number; view?: 'side' | 'front'; flip?: boolean; wood?: string; dark?: string }> = ({ x, y, s = 1, view = 'side', flip, wood = '#8a5a34', dark = '#654022' }) => {
  const k = seatK(s), top = 17, floor = 70;
  if (view === 'front') return (
    <g transform={`translate(${x},${y}) scale(${k})`} stroke={OL} strokeWidth={2.2} strokeLinejoin="round">
      <rect x={-52} y={-150} width={104} height={118} rx={8} fill={dark} />
      <rect x={-46} y={-144} width={92} height={22} rx={6} fill={wood} />
      <rect x={-58} y={top} width={116} height={16} rx={5} fill={wood} />
      <rect x={-52} y={top + 16} width={12} height={floor - top - 16} fill={dark} />
      <rect x={40} y={top + 16} width={12} height={floor - top - 16} fill={dark} />
    </g>
  );
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -k : k},${k})`} stroke={OL} strokeWidth={2.2} strokeLinejoin="round">
      <rect x={-52} y={-150} width={14} height={top + 150 + 16} rx={5} fill={dark} />
      <rect x={-50} y={-150} width={16} height={12} rx={4} fill={wood} />
      <rect x={-50} y={top} width={160} height={16} rx={5} fill={wood} />
      <rect x={-50} y={top + 16} width={12} height={floor - top - 16} fill={dark} />
      <rect x={92} y={top + 16} width={12} height={floor - top - 16} fill={dark} />
    </g>
  );
};

/** a low stool (no backrest): same placement rule as Chair. */
export const Stool: React.FC<{ x: number; y: number; s?: number; wood?: string }> = ({ x, y, s = 1, wood = '#8a5a34' }) => {
  const k = seatK(s), top = 17, floor = 70;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} stroke={OL} strokeWidth={2.2} strokeLinejoin="round">
      <rect x={-46} y={top} width={150} height={14} rx={6} fill={wood} />
      <rect x={-34} y={top + 14} width={11} height={floor - top - 14} fill="#654022" />
      <rect x={80} y={top + 14} width={11} height={floor - top - 14} fill="#654022" />
    </g>
  );
};

/** a long bench for two (w = width in px at s=1): place x at the middle of the two sitters. */
export const Bench: React.FC<{ x: number; y: number; w?: number; s?: number; wood?: string }> = ({ x, y, w = 240, s = 1, wood = '#8a5a34' }) => {
  const k = seatK(s), top = 17, floor = 70, h = w / k / 2;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} stroke={OL} strokeWidth={2.2} strokeLinejoin="round">
      <rect x={-h} y={top} width={h * 2} height={14} rx={6} fill={wood} />
      <rect x={-h + 12} y={top + 14} width={12} height={floor - top - 14} fill="#654022" />
      <rect x={h - 24} y={top + 14} width={12} height={floor - top - 14} fill="#654022" />
    </g>
  );
};

// ---------------------------------------------------------------- khat (bed) for lying / sitting-up characters
/**
 * KHAT (wooden bed, side view). x = middle of the bed, y = the TOP OF THE MATTRESS (the line the person's back rests on).
 * The headboard and the pillow are on the LEFT, the foot end on the right: this matches `pose="lie"` (head left, facing up).
 * Draw order: <Khat/> first, then the <Person pose="lie" .../>, then <Kombol/> (blanket) on top if the legs are covered.
 * Size: w = length at s=1. A character at s 0.8 is about 320 px long when lying flat, so w 430 leaves room.
 * `net` adds a mosquito net (mosharir) frame behind and above; `sheet` is the bed-sheet colour.
 */
export const Khat: React.FC<{ x: number; y: number; s?: number; w?: number; sheet?: string; wood?: string; net?: boolean; f?: number }> = ({
  x, y, s = 1, w = 430, sheet = '#d9c7a3', wood = '#7a4a2a', net = false, f = 0,
}) => {
  const h = w / 2, dark = '#5a3419';
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} stroke={OL} strokeWidth={2.4} strokeLinejoin="round">
      {net && (
        <g opacity={0.5} stroke="none">
          <path d={`M${-h + 6} -250 L${h - 6} -250 L${h + 14} 6 L${-h - 14} 6 Z`} fill="#e9eef2" opacity={0.28} />
          <path d={`M${-h + 6} -250 L${h - 6} -250`} stroke="#c9d3da" strokeWidth={4} />
        </g>
      )}
      {/* far legs, then frame */}
      <rect x={-h + 14} y={30} width={16} height={74} fill={dark} />
      <rect x={h - 30} y={30} width={16} height={74} fill={dark} />
      {/* headboard (left) and footboard (right) */}
      <rect x={-h - 6} y={-96} width={24} height={150} rx={8} fill={wood} />
      <rect x={-h + 2} y={-86} width={8} height={130} rx={4} fill={dark} opacity={0.35} stroke="none" />
      <rect x={h - 12} y={-34} width={20} height={90} rx={7} fill={wood} />
      {/* near legs */}
      <rect x={-h - 2} y={40} width={20} height={70} rx={4} fill={wood} />
      <rect x={h - 16} y={40} width={20} height={70} rx={4} fill={wood} />
      {/* bed frame (side rail) */}
      <rect x={-h - 4} y={18} width={w + 12} height={26} rx={6} fill={wood} />
      <path d={`M${-h + 14} 31 H${h - 6}`} stroke={dark} strokeWidth={2} opacity={0.35} fill="none" />
      {/* mattress + sheet */}
      <rect x={-h + 8} y={-4} width={w - 8} height={24} rx={11} fill={sheet} />
      <path d={`M${-h + 24} 12 H${h - 16}`} stroke="#b9a37c" strokeWidth={1.6} opacity={0.6} fill="none" strokeLinecap="round" />
      {/* pillow (head rests here) */}
      <rect x={-h + 14} y={-22} width={86} height={26} rx={13} fill="#f3ece0" />
      <path d={`M${-h + 30} -9 Q${-h + 56} -17 ${-h + 86} -9`} stroke="#cdbfa6" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <g transform={`translate(0,${Math.sin(f / 40) * 0.6})`} />
    </g>
  );
};

/**
 * KOMBOL (blanket) lying ON the person, drawn AFTER the person so it covers the body. Same x, y, s, w as the <Khat/>.
 * The cloth follows the body: it is pulled up to the chest (collar and head stay free), rises over the chest, dips at the belly,
 * lies over the hips, makes a small hump over the knees and a little tent over the feet, droops past the foot and hangs over the
 * side of the mattress in soft folds, so the whole body looks covered. `cover` 1 = pulled up to the chest (person lying: pass
 * `cover={lie}`), 0 = only over the legs, bunched in the lap (person sitting up). While `lie` goes 1 -> 0 the blanket slides
 * down by itself. `hipX` = x of the person's hip relative to the bed's middle (hip at x 300 on a bed at x 270 -> 30, default).
 * `top` = height of the cloth over the legs (default 52 for a character at s 0.8), `from` overrides the start x of the blanket.
 */
export const Kombol: React.FC<{ x: number; y: number; s?: number; w?: number; cover?: number; hipX?: number; from?: number; top?: number; color?: string; f?: number }> = ({
  x, y, s = 1, w = 430, cover = 0, hipX = 30, from, top = 52, color = '#b8554a', f = 0,
}) => {
  const c = Math.max(0, Math.min(1, cover));
  const e = w / 2 - 6;
  const a = from ?? (hipX - 10) - c * 92;               // start of the cloth: at the chest when covering, at the waist when sitting
  const L = top;
  const hc = L + 14 + 14 * c;                           // chest height (the bunched lap when sitting up)
  const br = Math.sin(f / 26) * 1.6 * c;                // slow breathing: the chest rises and falls a little
  // top contour: [x, height above the mattress]; x must increase
  const raw: [number, number][] = [
    [a, 0], [a + 3, hc * 0.5], [a + 16, hc * 0.93 + br], [a + 40, hc + br],
    [hipX - 15, hc + br * 0.6], [hipX + 35, hc - 3], [hipX + 74, L + 12],
    [hipX + 102, L + 9], [hipX + 128, L - 1], [hipX + 150, L + 15], [hipX + 174, L - 14], [e - 8, 8], [e, 0],
  ];
  const pts: [number, number][] = [];
  for (const q of raw) if (!pts.length || q[0] >= pts[pts.length - 1][0] + 9) pts.push(q);
  pts[pts.length - 1] = [e, 0];
  // smooth curve (Catmull-Rom -> cubic Bezier) through the contour points
  const P = pts.map(([px, h]) => [px, -h] as [number, number]);
  let top_d = `M${P[0][0]} ${P[0][1]}`;
  for (let k = 0; k < P.length - 1; k++) {
    const p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    top_d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  // hem: the cloth hangs over the near side of the mattress in soft scallops
  const hemY = 25, n = Math.max(3, Math.round((e - a) / 38)), stepX = (e - a) / n;
  let hem = `L${e} ${hemY - 3}`;
  for (let k = n; k > 0; k--) hem += ` Q${(a + stepX * (k - 0.5)).toFixed(1)} ${hemY + (k % 2 ? 6 : 3)} ${(a + stepX * (k - 1)).toFixed(1)} ${hemY - (k % 2 ? 1 : 3)}`;
  const body = `${top_d} ${hem} Z`;
  // soft fold lines running from the ridge down to the hem, a light ridge highlight and a shadow under the hem
  const ridge = P.slice(1, -2).map(([px, py]) => [px, py] as [number, number]);
  let hl = `M${ridge[0][0]} ${ridge[0][1] + 7}`;
  for (let k = 1; k < ridge.length; k++) hl += ` L${ridge[k][0]} ${ridge[k][1] + 7}`;
  const folds = [0.12, 0.3, 0.46, 0.63, 0.8].map((u) => a + (e - a) * u);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} stroke={OL} strokeWidth={2.4} strokeLinejoin="round">
      <path d={body} fill={color} />
      <g stroke="none">
        <path d={`M${a + 4} 8 H${e}`} stroke="#000" strokeWidth={9} opacity={0.1} fill="none" />
        <path d={hl} stroke="#fff" strokeWidth={4} opacity={0.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {folds.map((fx, k) => {
        const hh = (pts.find((q) => q[0] >= fx)?.[1] ?? L) * 0.7;
        return <path key={k} d={`M${fx} ${-hh} Q${fx + (k % 2 ? 9 : -9)} ${-hh * 0.4} ${fx + (k % 2 ? 4 : -4)} ${hemY - 2}`} stroke="#fff" strokeWidth={2} opacity={0.2} fill="none" strokeLinecap="round" />;
      })}
      {folds.map((fx, k) => <path key={'d' + k} d={`M${fx + 7} ${-L * 0.4} Q${fx + 12} ${-L * 0.1} ${fx + 9} ${hemY - 2}`} stroke="#6b2a22" strokeWidth={2} opacity={0.22} fill="none" strokeLinecap="round" />)}
      {c > 0.05 && <path d={`M${a + 3} ${-hc * 0.45} Q${a + 20} ${-hc * 0.35} ${a + 40} ${-hc * 0.5}`} stroke="#6b2a22" strokeWidth={2.2} opacity={0.3 * c} fill="none" strokeLinecap="round" />}
    </g>
  );
};
