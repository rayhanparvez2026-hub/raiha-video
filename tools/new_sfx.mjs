#!/usr/bin/env node
// Make procedural sound effects on demand (no downloads, no copyrighted audio).
//
//   node tools/new_sfx.mjs --list
//   node tools/new_sfx.mjs cricket howl hoot          # one or more presets -> public/sfx/<name>.wav
//   node tools/new_sfx.mjs all                        # every preset
//   node tools/new_sfx.mjs drone --dur 90             # ambient presets take --dur seconds (default 66)
//   node tools/new_sfx.mjs custom mysound --freq 220 --dur 1.2 --decay 4 --noise 0.3 --sweep -120
//
// Then use the name in data.ts:  SFX: [name, second, volume]  e.g. ['stinger', 31.2, 0.9].
// Ambient loops (drone, crickets-bed) are for Video.tsx <Audio> beds at low volume (0.08 - 0.15).
// Run from the project root (the folder that contains public/).
import fs from 'fs';
fs.mkdirSync('public/sfx', { recursive: true });
const SR = 44100;
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
const PI2 = Math.PI * 2;
const wav = (name, s) => {
  const n = s.length; const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(s[i]));
  const g = peak > 0.95 ? 0.95 / peak : 1; // never clip
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s[i] * g)) * 32767), 44 + i * 2);
  fs.writeFileSync(`public/sfx/${name}.wav`, b);
  console.log(`public/sfx/${name}.wav  (${(n / SR).toFixed(2)} s)`);
};
const buf = (sec) => new Float32Array(Math.floor(SR * sec));
const lowpass = (s, a) => { let y = 0; for (let i = 0; i < s.length; i++) { y += a * (s[i] - y); s[i] = y; } return s; };
const env = (t, atk, dec) => Math.min(1, t / atk) * Math.exp(-t * dec);

const P = {
  // jhinjhi poka: bursts of high chirps, 5 s, loopable bed
  cricket: (o) => { const s = buf(o.dur ?? 5); for (let i = 0; i < s.length; i++) { const t = i / SR; const gate = (t * 7) % 1 < 0.55 ? 1 : 0; const trill = 0.5 + 0.5 * Math.sin(PI2 * 38 * t); s[i] = Math.sin(PI2 * 4300 * t) * gate * trill * 0.18 + Math.sin(PI2 * 5200 * t) * gate * trill * 0.08; } return s; },
  // shiyal-er dak: rising, wavering howl
  howl: () => { const s = buf(2.8); let ph = 0; for (let i = 0; i < s.length; i++) { const t = i / SR; const f = 380 + 260 * Math.sin(Math.PI * Math.min(1, t / 2.4)) + 14 * Math.sin(PI2 * 6 * t); ph += PI2 * f / SR; const a = Math.min(1, t / 0.25) * Math.min(1, (2.8 - t) / 0.5); s[i] = (Math.sin(ph) * 0.5 + Math.sin(ph * 2) * 0.22 + Math.sin(ph * 3) * 0.1) * a * 0.6; } return s; },
  // pencha-r dak: "hoo - hoo-hoo"
  hoot: () => { const s = buf(2.0); const hits = [0.1, 0.9, 1.35]; for (let i = 0; i < s.length; i++) { const t = i / SR; let v = 0; for (const h of hits) { const u = t - h; if (u > 0 && u < 0.4) v += Math.sin(PI2 * (330 - 40 * u) * u) * Math.sin(Math.PI * u / 0.4) ** 2; } s[i] = v * 0.7; } return s; },
  // dorja-r creak: squeaking sweep
  creak: () => { const s = buf(1.6); let ph = 0; for (let i = 0; i < s.length; i++) { const t = i / SR; const f = 140 + 120 * Math.sin(t * 5.2) + 60 * t; ph += PI2 * f / SR; const saw = ((ph / PI2) % 1) * 2 - 1; s[i] = saw * 0.35 * Math.sin(Math.PI * t / 1.6) * (0.6 + 0.4 * Math.sin(t * 40)) + rnd() * 0.03; } return lowpass(s, 0.35); },
  // paye-r shobdo: two soft steps
  footstep: () => { const s = buf(1.2); for (const h of [0.05, 0.62]) { for (let i = 0; i < SR * 0.25; i++) { const t = i / SR; const k = Math.floor((h) * SR) + i; if (k < s.length) s[k] += (Math.sin(PI2 * (90 - 40 * t) * t) * 0.8 + rnd() * 0.25) * Math.exp(-t * 20); } } return lowpass(s, 0.4); },
  // bukh-er dhuk dhuk
  heartbeat: () => { const s = buf(1.6); for (const h of [0.05, 0.3, 0.85, 1.1]) { for (let i = 0; i < SR * 0.3; i++) { const t = i / SR; const k = Math.floor(h * SR) + i; if (k < s.length) s[k] += Math.sin(PI2 * (60 - 20 * t) * t) * Math.exp(-t * 16) * (h < 0.5 ? 1 : 0.9); } } return s; },
  // fish-fish kore kotha: breathy noise with syllable rhythm
  // ghonta: inharmonic bell partials
  bell: () => { const s = buf(3.5); const parts = [[520, 1], [1180, 0.6], [1730, 0.4], [2410, 0.25]]; for (let i = 0; i < s.length; i++) { const t = i / SR; let v = 0; for (const [f, g] of parts) v += Math.sin(PI2 * f * t) * g * Math.exp(-t * (1.3 + f / 1200)); s[i] = v * 0.35 * Math.min(1, t / 0.003); } return s; },
  // megh-er gorjon
  thunder: () => { const s = buf(3.2); for (let i = 0; i < s.length; i++) { const t = i / SR; s[i] = rnd() * (Math.exp(-t * 0.9) * 0.9 + 0.35 * Math.exp(-Math.abs(t - 1.2) * 3)) * Math.min(1, t / 0.05); } return lowpass(lowpass(s, 0.08), 0.15).map((v) => v * 6); },
  // jump scare: noise burst + dissonant cluster
  stinger: () => { const s = buf(1.4); for (let i = 0; i < s.length; i++) { const t = i / SR; const e = Math.exp(-t * 3.2) * Math.min(1, t / 0.004); let v = 0; for (const f of [233, 247, 466, 494, 932]) v += (((f * t) % 1) * 2 - 1) * 0.12; s[i] = (v + rnd() * 0.5) * e + Math.sin(PI2 * (70 - 20 * t) * t) * 0.8 * Math.exp(-t * 9); } return s; },
  // dorja-y thok thok
  knock: () => { const s = buf(1.4); for (const h of [0.05, 0.38, 0.72]) { for (let i = 0; i < SR * 0.2; i++) { const t = i / SR; const k = Math.floor(h * SR) + i; if (k < s.length) s[k] += (Math.sin(PI2 * 180 * t) * 0.7 + rnd() * 0.3) * Math.exp(-t * 32); } } return lowpass(s, 0.5); },
  // batas: filtered noise swell (loop-friendly)
  // dark ambient bed: low unsettling drone, `--dur` seconds
  drone: (o) => { const d = o.dur ?? 66; const s = buf(d); for (let i = 0; i < s.length; i++) { const t = i / SR; let v = Math.sin(PI2 * 55 * t + Math.sin(t * 0.4)) * 0.3 + Math.sin(PI2 * 58.3 * t) * 0.2 + Math.sin(PI2 * 82.4 * t + Math.sin(t * 0.23) * 2) * 0.1 + Math.sin(PI2 * (220 + 6 * Math.sin(t * 0.17)) * t) * 0.025 * (0.5 + 0.5 * Math.sin(t * 0.31)); s[i] = v * Math.min(1, t / 3) * Math.min(1, (d - t) / 3) * (0.8 + 0.2 * Math.sin(t * 0.6)); } return s; },
  // wet drip (mechho bhut / pukurghat)
  drip: () => { const s = buf(1.0); for (let i = 0; i < s.length; i++) { const t = i / SR; s[i] = Math.sin(PI2 * (1800 - 1400 * Math.min(1, t * 9)) * t) * Math.exp(-t * 18) * 0.6; } return s; },
  // chain / metal scrape
  chain: () => { const s = buf(1.2); for (let i = 0; i < s.length; i++) { const t = i / SR; const g = (t * 11) % 1 < 0.22 ? 1 : 0.08; s[i] = (Math.sin(PI2 * 2600 * t) * 0.2 + rnd() * 0.25) * g * Math.exp(-((t * 11) % 1) * 9) * Math.min(1, (1.2 - t) * 6); } return s; },
};

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? Number(args[i + 1]) : d; };
const dur = opt('dur', undefined);
if (!args.length || args.includes('--list')) {
  console.log('presets: ' + Object.keys(P).join(', ') + '\ncustom: node tools/new_sfx.mjs custom NAME --freq 220 --dur 1 --decay 4 --noise 0.2 --sweep -100');
  process.exit(0);
}
if (args[0] === 'custom') {
  const name = args[1]; if (!name || name.startsWith('--') || !/^[a-z0-9_-]+$/i.test(name)) { console.error('give a name, e.g. custom mysound --freq 220'); process.exit(1); }
  const f0 = opt('freq', 220), d = opt('dur', 1), dec = opt('decay', 4), nz = opt('noise', 0.1), sweep = opt('sweep', 0);
  const s = buf(d); let ph = 0;
  for (let i = 0; i < s.length; i++) { const t = i / SR; ph += PI2 * Math.max(20, f0 + sweep * (t / d)) / SR; s[i] = (Math.sin(ph) * (1 - nz) + rnd() * nz) * env(t, 0.005, dec) * 0.8; }
  wav(name, s); process.exit(0);
}
const names = args[0] === 'all' ? Object.keys(P) : args.filter((a) => !a.startsWith('--') && isNaN(Number(a)));
for (const n of names) {
  if (!P[n]) { console.error(`unknown preset "${n}" (see --list)`); process.exit(1); }
  wav(n, P[n]({ dur }));
}
