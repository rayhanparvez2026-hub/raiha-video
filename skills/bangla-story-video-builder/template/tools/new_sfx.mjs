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
// Ambient loops (drone, wind, crickets-bed) are for Video.tsx <Audio> beds at low volume (0.08 - 0.15).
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
  const fd = Math.min(n >> 1, Math.floor(SR * 0.004)); // 4 ms edge fade: no click at start / end
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s[i] * g * Math.min(1, i / fd, (n - 1 - i) / fd))) * 32767), 44 + i * 2);
  fs.writeFileSync(`public/sfx/${name}.wav`, b);
  console.log(`public/sfx/${name}.wav  (${(n / SR).toFixed(2)} s)`);
};
const buf = (sec) => new Float32Array(Math.floor(SR * sec));
const lowpass = (s, a) => { let y = 0; for (let i = 0; i < s.length; i++) { y += a * (s[i] - y); s[i] = y; } return s; };
const env = (t, atk, dec) => Math.min(1, t / atk) * Math.exp(-t * dec);
// v51 NOISE-FREE RULE: white / high noise is what made videos hiss ("sha sha"). Presets below are tones, or noise that is low-passed
// (`lpn`, below ~1 kHz). Never add raw rnd() to a sound; run `python3 tools/check_audio.py` after making any sound.
const lp1 = (a) => { let y = 0; return (x) => { y += a * (x - y); return y; }; };
const lpn = (hz) => { const f = lp1(1 - Math.exp(-PI2 * hz / SR)); const g = lp1(1 - Math.exp(-PI2 * hz / SR)); return () => g(f(rnd())); }; // 2-pole low-passed noise, ~unit/10 level
// resonant band-pass (state-variable): airy, tonal "hoooo", not hiss
const svf = () => { let lo = 0, bp = 0; return (x, fc, q) => { const F = 2 * Math.sin(Math.PI * fc / SR); lo += F * bp; const hi = x - lo - bp / q; bp += F * hi; return bp; }; };

const P = {
  // jhinjhi poka: bursts of high chirps, 5 s, loopable bed
  cricket: (o) => { const s = buf(o.dur ?? 5); for (let i = 0; i < s.length; i++) { const t = i / SR; const gate = (t * 7) % 1 < 0.55 ? 1 : 0; const trill = 0.5 + 0.5 * Math.sin(PI2 * 38 * t); s[i] = Math.sin(PI2 * 4300 * t) * gate * trill * 0.12 + Math.sin(PI2 * 5200 * t) * gate * trill * 0.05; } return s; },
  // shiyal-er dak: rising, wavering howl
  howl: () => { const s = buf(2.8); let ph = 0; for (let i = 0; i < s.length; i++) { const t = i / SR; const f = 380 + 260 * Math.sin(Math.PI * Math.min(1, t / 2.4)) + 14 * Math.sin(PI2 * 6 * t); ph += PI2 * f / SR; const a = Math.min(1, t / 0.25) * Math.min(1, (2.8 - t) / 0.5); s[i] = (Math.sin(ph) * 0.5 + Math.sin(ph * 2) * 0.22 + Math.sin(ph * 3) * 0.1) * a * 0.6; } return s; },
  // pencha-r dak: "hoo - hoo-hoo"
  hoot: () => { const s = buf(2.0); const hits = [0.1, 0.9, 1.35]; for (let i = 0; i < s.length; i++) { const t = i / SR; let v = 0; for (const h of hits) { const u = t - h; if (u > 0 && u < 0.4) v += Math.sin(PI2 * (330 - 40 * u) * u) * Math.sin(Math.PI * u / 0.4) ** 2; } s[i] = v * 0.7; } return s; },
  // dorja-r creak: squeaking sweep (tone only, softened)
  creak: () => { const s = buf(1.6); let ph = 0; for (let i = 0; i < s.length; i++) { const t = i / SR; const f = 140 + 120 * Math.sin(t * 5.2) + 60 * t; ph += PI2 * f / SR; const saw = ((ph / PI2) % 1) * 2 - 1; s[i] = saw * 0.35 * Math.sin(Math.PI * t / 1.6) * (0.6 + 0.4 * Math.sin(t * 40)); } return lowpass(lowpass(s, 0.2), 0.25).map((v) => v * 1.6); },
  // paye-r shobdo: two soft steps (thud + low scuff, no hiss)
  footstep: () => { const s = buf(1.2); const nz = lpn(500); for (const h of [0.05, 0.62]) { for (let i = 0; i < SR * 0.25; i++) { const t = i / SR; const k = Math.floor((h) * SR) + i; if (k < s.length) s[k] += (Math.sin(PI2 * (90 - 40 * t) * t) * 0.6 + Math.sin(PI2 * (190 - 50 * t) * t) * 0.5 + nz() * 3) * Math.exp(-t * 20); } } return lowpass(s, 0.25); },
  // bukh-er dhuk dhuk
  heartbeat: () => { const s = buf(1.6); for (const h of [0.05, 0.3, 0.85, 1.1]) { for (let i = 0; i < SR * 0.3; i++) { const t = i / SR; const k = Math.floor(h * SR) + i; if (k < s.length) s[k] += (Math.sin(PI2 * (60 - 20 * t) * t) * 0.7 + Math.sin(PI2 * (130 - 30 * t) * t) * 0.5) * Math.exp(-t * 16) * (h < 0.5 ? 1 : 0.9); } } return s; },
  // fusfus / murmur: a soft, low, breathy VOICE-like hum with syllable rhythm. Pitched (no hiss, no white noise); use only when a character is seen whispering or muttering
  whisper: () => { const s = buf(3.0); const f1 = svf(), f2 = svf(); const nz = lpn(900); let ph = 0; for (let i = 0; i < s.length; i++) { const t = i / SR; const f0 = 118 + 10 * Math.sin(PI2 * 4.3 * t) + 14 * Math.sin(PI2 * 0.7 * t); ph += PI2 * f0 / SR; const glottal = ((ph / PI2) % 1) * 2 - 1; const src = glottal * 0.5 + nz() * 2; const vow = 0.5 + 0.5 * Math.sin(PI2 * 0.9 * t); const a = f1(src, 420 + 260 * vow, 5), b = f2(src, 1000 + 500 * vow, 6); const syll = Math.max(0, Math.sin(PI2 * 3.1 * t) * Math.sin(PI2 * 0.9 * t + 1)); s[i] = (a * 0.9 + b * 0.35) * (0.25 + syll) * Math.sin(Math.PI * t / 3) * 0.9; } return lowpass(s, 0.3); },
  // ghonta: inharmonic bell partials
  bell: () => { const s = buf(3.5); const parts = [[520, 1], [1180, 0.6], [1730, 0.4], [2410, 0.25]]; for (let i = 0; i < s.length; i++) { const t = i / SR; let v = 0; for (const [f, g] of parts) v += Math.sin(PI2 * f * t) * g * Math.exp(-t * (1.3 + f / 1200)); s[i] = v * 0.35 * Math.min(1, t / 0.003); } return s; },
  // megh-er gorjon (deep rumble, nothing above ~600 Hz)
  thunder: () => { const s = buf(3.2); const nz = lpn(250); for (let i = 0; i < s.length; i++) { const t = i / SR; s[i] = nz() * (Math.exp(-t * 0.9) * 0.9 + 0.35 * Math.exp(-Math.abs(t - 1.2) * 3)) * Math.min(1, t / 0.05) * 9; } return lowpass(s, 0.12); },
  // sudden low hit (the skill forbids jump scares; kept for rare use): dissonant low cluster, no noise burst
  stinger: () => { const s = buf(1.4); for (let i = 0; i < s.length; i++) { const t = i / SR; const e = Math.exp(-t * 3.2) * Math.min(1, t / 0.01); let v = 0; for (const f of [116, 123, 233, 247]) v += Math.sin(PI2 * f * t) * 0.2; s[i] = v * e + Math.sin(PI2 * (70 - 20 * t) * t) * 0.8 * Math.exp(-t * 9); } return lowpass(s, 0.3); },
  // dorja-y thok thok (wood thud, low)
  knock: () => { const s = buf(1.4); const nz = lpn(600); for (const h of [0.05, 0.38, 0.72]) { for (let i = 0; i < SR * 0.2; i++) { const t = i / SR; const k = Math.floor(h * SR) + i; if (k < s.length) s[k] += (Math.sin(PI2 * 180 * t) * 0.7 + nz() * 2) * Math.exp(-t * 32); } } return lowpass(s, 0.2); },
  // batas: soft low "hooo" gust (resonant band 150-450 Hz, slowly moving; NOT white noise, no "sha")
  wind: (o) => { const d = o.dur ?? 6; const s = buf(d); const f = svf(); const nz = lpn(1200); for (let i = 0; i < s.length; i++) { const t = i / SR; const fc = 260 + 120 * Math.sin(PI2 * t / 3.1) + 60 * Math.sin(PI2 * t / 1.7); const v = f(nz() * 6, fc, 7); s[i] = v * (0.55 + 0.45 * Math.sin(PI2 * t / d * 2)) * 0.9 * Math.min(1, t / 0.5) * Math.min(1, (d - t) / 0.5); } return lowpass(s, 0.15); },
  // dark ambient bed: low unsettling drone, `--dur` seconds
  drone: (o) => { const d = o.dur ?? 66; const s = buf(d); for (let i = 0; i < s.length; i++) { const t = i / SR; let v = Math.sin(PI2 * 55 * t + Math.sin(t * 0.4)) * 0.3 + Math.sin(PI2 * 58.3 * t) * 0.2 + Math.sin(PI2 * 82.4 * t + Math.sin(t * 0.23) * 2) * 0.1 + Math.sin(PI2 * (220 + 6 * Math.sin(t * 0.17)) * t) * 0.025 * (0.5 + 0.5 * Math.sin(t * 0.31)); s[i] = v * Math.min(1, t / 3) * Math.min(1, (d - t) / 3) * (0.8 + 0.2 * Math.sin(t * 0.6)); } return s; },
  // wet drip (mechho bhut / pukurghat)
  drip: () => { const s = buf(1.0); for (let i = 0; i < s.length; i++) { const t = i / SR; s[i] = Math.sin(PI2 * (1800 - 1400 * Math.min(1, t * 9)) * t) * Math.exp(-t * 18) * 0.6; } return s; },
  // chain / metal clink: a few soft metallic tings (partials under 2 kHz, no noise)
  chain: () => { const s = buf(1.2); for (const h of [0.03, 0.2, 0.31, 0.52, 0.66, 0.9]) { const amp = 0.5 + 0.5 * Math.abs(Math.sin(h * 37)); for (let i = 0; i < SR * 0.25; i++) { const t = i / SR; const k = Math.floor(h * SR) + i; if (k < s.length) s[k] += (Math.sin(PI2 * 880 * t) * 0.5 + Math.sin(PI2 * 1390 * t) * 0.3 + Math.sin(PI2 * 1870 * t) * 0.15) * Math.exp(-t * 22) * amp * 0.5; } } return s; },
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
  const s = buf(d); let ph = 0; const cn = lpn(700);
  for (let i = 0; i < s.length; i++) { const t = i / SR; ph += PI2 * Math.max(20, f0 + sweep * (t / d)) / SR; s[i] = (Math.sin(ph) * (1 - nz) + cn() * nz * 4) * env(t, 0.005, dec) * 0.8; }
  lowpass(s, 0.3); wav(name, s); process.exit(0);
}
const names = args[0] === 'all' ? Object.keys(P).filter((k) => k !== 'drone') : // 'drone' is made by gen-sfx.mjs (24 s, loops without a click); `all` must not overwrite it
   args.filter((a) => !a.startsWith('--') && isNaN(Number(a)));
for (const n of names) {
  if (!P[n]) { console.error(`unknown preset "${n}" (see --list)`); process.exit(1); }
  wav(n, P[n]({ dur }));
}
