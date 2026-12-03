// AUTO SCENES: renders scenes from src/story.json (made by tools/make_story.py). No hand-written scenes needed.
import React from 'react';
import { Stage } from './chrome';
import { Person } from './figures';
import * as P from './props';
import { Darkness, LightningFlash, Vignette } from './fx';
import * as K from './kit';
import story from './story.json';

const { mouthOpen, useT, walkAcross } = K;
const SHOTS = { wide: { s: 0.72, feet: 700 }, medium: { s: 0.95, feet: 692 }, close: { s: 2.3, feet: 1190 } } as const;
const atShot = (shot: keyof typeof SHOTS, x: number, dy = 0) => {
  const { s, feet } = SHOTS[shot];
  return { x, y: feet + dy - 213.5 * s, s };
};

type Mood = 'day' | 'dusk' | 'rain' | 'night';
const BG: Record<string, (f: number, mood: Mood) => React.ReactNode> = {
  road: (f, m) => <P.VillageRoad f={f} dusk={m !== 'day'} />,
  pond: (f) => <P.PukurghatNight f={f} />,
  trees: (f) => <P.BanshBaganNight f={f} />,
  canal: (f) => <P.DhanKhetNight f={f} />,
  ruin: (f) => <P.MandirNight f={f} />,
  river: (f) => <P.PukurghatNight f={f} />,
  village_night: (f) => <P.VillageNight f={f} />,
  graveyard: (f) => <P.KoborsthanNight f={f} />,
  haunted_room: (f) => <P.HauntedRoomNight f={f} />,
  jungle: (f) => <P.JongolNight f={f} />,
};
const POS: Record<string, number> = { left: 140, center: 270, right: 400 };
const BASE: Record<string, string> = {
  rahim: 'man-kurta', rahima: 'woman-saree', boy: 'boy-cap', girl: 'girl-purple', old_man: 'old-man',
  bearded_man: 'bearded-man', petni: 'petni', bhut: 'bhoyonkor-bhut', brahmadaitya: 'brahmadaitya',
  buri: 'buri', lomba_dari_buro: 'lomba-dari-buro', sele: 'sele-25',
  bhoyonkor_bhut: 'bhoyonkor-bhut', bhoyonkor_chele_bhut: 'bhoyonkor-chele-bhut',
};

type Actor = { who: string; pos?: string; x?: number; view?: string; flip?: boolean; expr?: string; walk?: [number, number]; fly?: boolean };
type Scene = { s: number; e: number; place: string; mood?: Mood; shot?: 'wide' | 'medium' | 'close'; cast: Actor[]; fx?: string[]; push?: number };
const SC = (story as any).scenes as Scene[];
const ROLES = ((story as any).roles || {}) as Record<string, { char?: string; look?: any }>;

const roleProps = (who: string) => {
  const r = ROLES[who] || {};
  const char = BASE[r.char || who] || r.char || BASE[who] || 'boy-cap';
  return { char: char as any, ...(r.look || {}) };
};

export const AutoScene: React.FC<{ i: number; t0: number; dur: number }> = ({ i, t0, dur }) => {
  const { f, t } = useT(t0);
  const sc = SC[i];
  const mood: Mood = sc.mood || 'day';
  const bg = (BG[sc.place] || BG.road)(f + Math.round(t0 * 30), mood);
  const shot = sc.shot || (sc.cast.length > 1 ? 'wide' : 'medium');
  const fx = sc.fx || [];
  return (
    <Stage dur={dur} push={sc.push ?? 0.04}>
      {bg}
      {sc.cast.map((a, k) => {
        const rp = roleProps(a.who);
        const ghost = ['petni', 'bhoyonkor-bhut', 'bhoyonkor-chele-bhut', 'brahmadaitya'].includes(rp.char);
        const n = sc.cast.length;
        const pos = a.pos || (n === 1 ? 'center' : n === 2 ? (k === 0 ? 'left' : 'right') : ['left', 'center', 'right'][k % 3]);
        const x = a.x ?? POS[pos] ?? 270;
        const flip = a.flip ?? (pos === 'right' && n > 1);
        const phase = k * 9;
        if (a.walk) {
          const w = walkAcross(t, a.walk[0], a.walk[1], sc.s + 0.3, sc.e - 0.4, { s: shot === 'wide' ? 0.72 : 0.8 });
          return <Person key={k} {...rp} {...w} pose="stand" expr={a.expr as any} mouth={mouthOpen(a.who, t)} />;
        }
        const base = atShot(shot, x);
        const fly = ghost && a.fly !== false;
        return (
          <Person key={k} {...rp} {...base} y={base.y - (fly ? 40 : 0) + Math.sin((f + phase) / 22) * 1.5} pose="stand"
            view={(a.view || (n > 1 ? 'side' : 'front')) as any} flip={flip} expr={(a.expr || 'neutral') as any} fly={fly || undefined}
            mouth={mouthOpen(a.who, t)} />
        );
      })}
      {fx.includes('fog') && <P.Fog f={f} />}
      {fx.includes('dark') && <Darkness f={f} from={0} opacity={0.4} />}
      {fx.includes('lightning') && <LightningFlash f={f} at={[Math.round(dur * 0.4)]} />}
      {fx.includes('vignette') && <Vignette strength={0.5} />}
    </Stage>
  );
};

export const AUTO_SCENES = SC.map((s, i) => ({
  s: s.s, e: s.e,
  C: (p: { t0: number; dur: number }) => <AutoScene i={i} {...p} />,
}));
