import React, { createContext, useContext, useEffect, useState } from 'react';
import { AbsoluteFill, Sequence, delayRender, continueRender, spring, staticFile, useCurrentFrame } from 'remotion';
import { interpolate } from './safe';
import { C, FPS, SPRING, T, clamp } from './theme';
import { CAPS, SCENE_TAGS, Cap } from './data';
import { PAGE_NAME } from './brand';

// [family, weight, file, unicodeRange?]
// Upstream bug: Hind Siliguri 600 draws the Bengali digit ১ (U+09E7) like a rounded "S". The last entry borrows that
// one digit from the 700 file (same design, no "S"), so every 600-weight text shows a normal ১.
const FONTS: [string, string, string, string?][] = [
  ['Hind', '600', 'hind-siliguri-bengali-600-normal.woff2'],
  ['Hind', '700', 'hind-siliguri-bengali-700-normal.woff2'],
  ['NSB', '800', 'noto-serif-bengali-bengali-800-normal.woff2'],
  ['Hind', '600', 'hind-siliguri-bengali-700-normal.woff2', 'U+09E7'],
];
export const useFonts = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all(FONTS.map(([f, w, u, r]) => new FontFace(f, `url(${staticFile('fonts/' + u)})`, r ? { weight: w, unicodeRange: r } : { weight: w }).load()))
      .then((faces) => { faces.forEach((ff) => document.fonts.add(ff)); continueRender(h); }) // added in order: the override wins
      .catch(() => continueRender(h));
  }, [h]);
};

// 540x960 design space scaled to 1080x1920, with slow push-in, fade-in, grain + vignette
const CamCtx = createContext(0);
/**
 * Parallax layer: wrap background pieces so they move at a different speed than the world when the camera pans.
 * depth 1 = moves with the ground and characters, 0.5 = half speed (trees, houses), 0.15 = almost still (sky), 0 = fixed to the screen.
 */
export const Layer: React.FC<{ depth?: number; children: React.ReactNode }> = ({ depth = 1, children }) => {
  const px = useContext(CamCtx);
  return <g transform={`translate(${(px * (1 - depth)).toFixed(2)},0)`}>{children}</g>;
};

// 540x960 design space scaled to 1080x1920, with slow push-in, optional sideways camera pan, fade-in
// `pan=[from,to]`: camera x offset in design px over the scene (positive = camera moves right, the world slides left).
// The stage zooms in just enough that a pan never shows an empty edge. Keep |pan| <= 40.
export const Stage: React.FC<{ dur: number; push?: number; pan?: [number, number]; children: React.ReactNode; bg?: string; shake?: [number, number, number?] }> = ({ dur, push = 0.05, pan, children, bg, shake }) => {
  const f = useCurrentFrame();
  const u = Math.min(1, f / Math.max(1, dur));
  const px = pan ? pan[0] + (pan[1] - pan[0]) * u : 0;
  const margin = pan ? Math.max(Math.abs(pan[0]), Math.abs(pan[1])) : 0;
  // shake=[fromFrame, toFrame, amp?]: gentle trembling of the whole picture (a ghost is near). Frames are local to the scene,
  // amp in design px (default 1.4 = barely noticeable, 3 = strong). It eases in and out over 8 frames and never jumps.
  const shOk = !!shake && shake[1] - shake[0] > 2;
const shAmp = shake && shOk ? (shake[2] ?? 1.4) : 0;
  const shR = shake ? Math.max(1, Math.min(8, (shake[1] - shake[0]) / 2)) : 1;
  const shEase = shake ? interpolate(f, [shake[0], shake[0] + shR, shake[1] - shR, shake[1]], [0, 1, 1, 0], clamp) : 0;
  const shX = shAmp * shEase * (Math.sin(f * 1.9) + 0.5 * Math.sin(f * 3.7 + 1)) * 2;
  const shY = shAmp * shEase * 0.7 * Math.sin(f * 2.3 + 2) * 2;
  const sc = (1 + push * u) * (1 + (2 * margin) / 540) * (shake ? 1 + (6 * shAmp) / 540 : 1);
  const op = interpolate(f, [0, 4], [0.55, 1], clamp);
  return (
    <AbsoluteFill style={{ background: bg ?? C.beige, opacity: op }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${shX.toFixed(2)}px,${shY.toFixed(2)}px) scale(${sc})`, transformOrigin: '50% 58%' }}>
        <div style={{ width: 540, height: 960, transform: 'scale(2)', transformOrigin: '0 0', position: 'relative', overflow: 'hidden' }}>
          <svg width={540} height={960} viewBox="0 0 540 960" style={{ position: 'absolute', left: 0, top: 0 }}>
            <CamCtx.Provider value={px}><g transform={`translate(${(-px).toFixed(2)},0)`}>{children}</g></CamCtx.Provider>
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const parse = (t: string) =>
  t.split('\n').map((line, i) => (
    <div key={i}>
      {line.split(/(\{[^}]+\})/).map((p, j) =>
        p.startsWith('{') ? <b key={j} style={{ color: C.red }}>{p.slice(1, -1)}</b> : <span key={j}>{p}</span>
      )}
    </div>
  ));

const WHO_BN: Record<string, string> = { rahim: 'রহিম', rahima: 'রহিমা', boy: 'ছেলে', girl: 'মেয়ে', old_man: 'বৃদ্ধ', bearded_man: 'দাড়িওয়ালা লোক', buri: 'বুড়ি', lomba_dari_buro: 'লম্বা দাড়ির বুড়ো', sele: 'যুবক', petni: 'পেত্নী', bhut: 'ভূত', brahmadaitya: 'ব্রহ্মদৈত্য' };
const Caption: React.FC<{ cap: Cap; len: number }> = ({ cap, len }) => {
  const f = useCurrentFrame();
  const sp = spring({ frame: f, fps: FPS, config: SPRING });
  const out = interpolate(f, [len - 5, len], [1, 0], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 168, display: 'flex', justifyContent: 'center', opacity: Math.min(1, sp) * out, transform: `translateY(${(1 - sp) * 14}px) scale(${0.92 + 0.08 * sp})` }}>
      <div style={{ padding: '12px 24px', borderRadius: 20, background: C.card, boxShadow: '0 4px 14px #0003', fontFamily: 'Hind', fontWeight: 700, fontSize: 28, lineHeight: 1.38, color: C.ink, textAlign: 'center', whiteSpace: 'nowrap' }}>
        {cap.who && <div style={{ fontSize: 14, fontWeight: 600, color: '#8a7a68', marginBottom: 2 }}>● {WHO_BN[cap.who] || cap.who}</div>}
        {parse(cap.t)}
      </div>
    </div>
  );
};

export const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const tag = SCENE_TAGS.find((x) => t >= x.s + 0.15 && t < x.e);
  const ts = tag ? tag.s : 0;
  const tsp = spring({ frame: f - T(ts + 0.2), fps: FPS, config: SPRING });
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', inset: 0 }}>
        <div style={{ width: 540, height: 960, transform: 'scale(2)', transformOrigin: '0 0', position: 'relative' }}>
          {PAGE_NAME !== '' && (
            <div style={{ position: 'absolute', left: '50%', top: 26, transform: 'translateX(-50%)', padding: '6px 26px', borderRadius: 24, background: '#f1e8d8d9', fontFamily: 'NSB', fontWeight: 800, fontSize: 17, color: C.ink, whiteSpace: 'nowrap' }}>— {PAGE_NAME} —</div>
          )}
          {tag && (
            <div style={{ position: 'absolute', left: '50%', top: 68, transform: `translateX(-50%) scale(${0.85 + 0.15 * Math.min(1, tsp)})`, opacity: Math.min(1, tsp), padding: '7px 24px 8px', borderRadius: 30, background: '#F6EFE8', border: `3px solid ${C.red}`, boxShadow: '0 4px 12px #0003', fontFamily: 'Hind', fontWeight: 700, fontSize: 27, lineHeight: 1.25, color: C.ink, whiteSpace: 'nowrap' }}>
              <i style={{ display: 'inline-block', width: 13, height: 13, borderRadius: '50%', background: C.red, marginRight: 11, verticalAlign: 'middle' }} />{tag.tag}
            </div>
          )}
          {CAPS.map((c, i) => {
            const len = T(c.e + 0.18) - T(c.s);
            return (
              <Sequence key={i} from={T(c.s)} durationInFrames={len}>
                <Caption cap={c} len={len} />
              </Sequence>
            );
          })}
        </div>
      </div>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(30,15,5,0.22) 100%)', pointerEvents: 'none' }} />
      <AbsoluteFill style={{ opacity: 0.1, mixBlendMode: 'multiply', pointerEvents: 'none', backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='${(f % 3) + 1}'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 0'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>")` }} />
    </AbsoluteFill>
  );
};
