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
// Daytime / dusk versions: the same places, but with a day sky, light ground and no fog or night glow.
const DAYBG: Record<string, (f: number, dusk: boolean) => React.ReactNode> = {
  village: (f, d) => (<><P.Sky kind={d ? 'dusk' : 'day'} f={f} /><P.Tree kind="palm" x={470} y={560} s={0.8} f={f} /><P.Tree kind="mango" x={50} y={570} s={0.9} f={f} /><P.Ghorbari kind="mud" x={300} y={590} s={0.9} f={f} /><P.Ground color={d ? '#3a4a2c' : '#6f9a4a'} dark={d ? '#2b381f' : '#567c38'} /><P.Fence x={330} y={660} w={180} /><P.Bush x={70} y={640} s={1.1} /></>),
  pond: (f, d) => (<><P.Sky kind={d ? 'dusk' : 'day'} f={f} /><P.Tree kind="mango" x={70} y={570} s={1} f={f} /><P.Tree kind="palm" x={470} y={560} s={0.9} f={f} /><P.Ground color={d ? '#3a4a2c' : '#6f9a4a'} dark={d ? '#2b381f' : '#567c38'} /><P.Pukurghat x={270} y={620} s={1.1} f={f} /></>),
  trees: (f, d) => (<><P.Sky kind={d ? 'dusk' : 'day'} f={f} />{[30, 120, 210, 300, 390, 480].map((x, i) => <P.Tree key={i} kind="bamboo" x={x} y={600 + (i % 2) * 20} s={1.1 + (i % 3) * 0.1} f={f} />)}<P.Ground color={d ? '#34462a' : '#5f8a40'} dark={d ? '#27371f' : '#4a6e32'} /><P.Path /></>),
  canal: (f, d) => (<><P.Sky kind={d ? 'dusk' : 'day'} f={f} /><P.Tree kind="palm" x={450} y={560} s={0.9} f={f} /><P.Ground color={d ? '#4a5a2a' : '#7aa84a'} dark={d ? '#3a4a20' : '#5f8a38'} />{[0, 1, 2, 3, 4, 5].map((r) => Array.from({ length: 12 }, (_, c) => <P.Grass key={`${r}-${c}`} x={(c * 54 + r * 20) % 560} y={640 + r * 40} s={0.9 + r * 0.12} color={r % 2 ? '#8aa648' : '#6f9038'} />))}<P.Path /></>),
  ruin: (f, d) => (<><P.Sky kind={d ? 'dusk' : 'day'} f={f} /><P.Tree kind="banyan" x={90} y={585} s={1} f={f} /><P.Ground color={d ? '#3a4a2c' : '#6f9a4a'} dark={d ? '#2b381f' : '#567c38'} /><P.Mandir x={270} y={610} s={1.15} f={f} /><P.Bush x={470} y={650} /></>),
  graveyard: (f, d) => (<><P.Sky kind={d ? 'dusk' : 'day'} f={f} /><P.Tree kind="banyan" x={460} y={580} s={0.8} f={f} /><P.Ground color={d ? '#3a4a2c' : '#6f9a4a'} dark={d ? '#2b381f' : '#567c38'} /><P.GraveRows y={650} rows={3} /></>),
  haunted_room: () => (<><K.RoomDay /></>),
  jungle: (f, d) => (<><P.Sky kind={d ? 'dusk' : 'day'} f={f} /><P.Tree kind="banyan" x={170} y={590} s={0.9} f={f} /><P.Tree kind="banyan" x={400} y={600} s={1} f={f} /><P.Ground color={d ? '#2f4424' : '#4f7a38'} dark={d ? '#233319' : '#3c6128'} /><P.Path /><P.Bush x={90} y={680} /></>),
};
const DAYKEY: Record<string, string> = { village_night: 'village', river: 'pond' };
const POS: Record<string, number> = { left: 140, center: 270, right: 400 };
const BASE: Record<string, string> = {
  rahim: 'man-kurta', rahima: 'woman-saree', boy: 'boy-cap', girl: 'girl-purple', old_man: 'old-man',
  bearded_man: 'bearded-man', petni: 'petni', bhut: 'bhoyonkor-bhut', brahmadaitya: 'brahmadaitya',
  buri: 'buri', lomba_dari_buro: 'lomba-dari-buro', sele: 'sele-25',
  bhoyonkor_bhut: 'bhoyonkor-bhut', bhoyonkor_chele_bhut: 'bhoyonkor-chele-bhut',
};

type Actor = { who: string; pos?: string; x?: number; view?: string; flip?: boolean; expr?: string; walk?: [number, number]; fly?: boolean };
type Scene = { ride?: boolean; s: number; e: number; place: string; mood?: Mood; shot?: 'wide' | 'medium' | 'close'; cast: Actor[]; fx?: string[]; push?: number };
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
  const ff = f + Math.round(t0 * 30);
  const dk = DAYBG[DAYKEY[sc.place] || sc.place];
  // a day or dusk scene never gets a night background (the room indoors stays as it is)
  const bg = mood !== 'night' && dk ? dk(ff, mood === 'dusk') : (BG[sc.place] || BG.road)(ff, mood);
  const shot = sc.shot || (sc.cast.length > 1 ? 'wide' : 'medium');
  const fx = sc.fx || [];
  return (
    <Stage dur={dur} push={sc.push ?? 0.06}>
      {bg}
      {sc.ride && sc.cast[0] && (() => {
        const rp = roleProps(sc.cast[0].who);
        const u = Math.min(1, Math.max(0, (t - sc.s) / Math.max(0.5, sc.e - sc.s - 0.4)));
        const x = -90 + u * 720, y = 705 - 128.3 * 0.918 + Math.sin(f / 3) * 1.6;
        return (
          <>
            <P.Motorcycle x={x} y={y} s={1} spin={f * 22} />
            <Person key="rider" {...rp} x={x} y={y} s={1} pose="sit" view="side" expr={(sc.cast[0].expr || 'neutral') as any} mouth={mouthOpen(sc.cast[0].who, t)} />
          </>
        );
      })()}
      {!sc.ride && sc.cast.map((a, k) => {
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
      {fx.includes('fog') && <P.Fog f={f} opacity={0.12} />}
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
