import fs from 'fs';
fs.mkdirSync('public/sfx',{recursive:true});
const SR=44100;
function wav(name,samples){let pk=0;for(let i=0;i<samples.length;i++)pk=Math.max(pk,Math.abs(samples[i]));if(pk>0.9&&name!=='drone'&&name!=='pad'){const k=0.9/pk;for(let i=0;i<samples.length;i++)samples[i]*=k;} // never clip
const n=samples.length;const b=Buffer.alloc(44+n*2);
 b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
 b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 const fd=Math.min(n>>1,(SR*0.004)|0);for(let i=0;i<n;i++){const g=Math.min(1,i/fd,(n-1-i)/fd);b.writeInt16LE(Math.max(-1,Math.min(1,samples[i]*(name==='drone'||name==='pad'?1:g)))*32767|0,44+i*2);} fs.writeFileSync('public/sfx/'+name+'.wav',b);}
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647*2-1;};
// v51: NOISE-FREE RULE. White noise is what made the old videos hiss ("sha sha"). Every sound here is either a tone or noise that is low-passed
// below ~1 kHz, so nothing has energy in the 3-10 kHz "sss" region. `lp1` is a one-pole low-pass, `soft` fades the edges (no clicks).
const lp1=(a)=>{let y=0;return (x)=>{y+=a*(x-y);return y;};};
// tick: short soft blip
{const n=SR*0.07|0;const s=new Float32Array(n);for(let i=0;i<n;i++){const t=i/SR;s[i]=Math.sin(2*Math.PI*1400*t)*Math.exp(-t*60)*0.5;}wav('tick',s);}
// pop: pitch drop
{const n=SR*0.18|0;const s=new Float32Array(n);let ph=0;for(let i=0;i<n;i++){const t=i/SR;const f=520*Math.exp(-t*14)+120;ph+=2*Math.PI*f/SR;s[i]=Math.sin(ph)*Math.exp(-t*22)*0.7;}wav('pop',s);}
// stamp: soft thud + low click (noise only below ~600 Hz)
{const n=SR*0.5|0;const s=new Float32Array(n);let ph=0;const f1=lp1(0.08);for(let i=0;i<n;i++){const t=i/SR;const f=95*Math.exp(-t*6)+45;ph+=2*Math.PI*f/SR;s[i]=(Math.sin(ph)*0.6+Math.sin(2*ph*1.9)*0.35)*Math.exp(-t*9)+f1(rnd())*Math.exp(-t*90)*1.2;}wav('stamp',s);}
// printer: rapid soft mechanical ticks (tone clicks, no noise)
{const n=SR*1.3|0;const s=new Float32Array(n);for(let i=0;i<n;i++){const t=i/SR;const ph=(t*19)%1;const g=(Math.floor(t*19)%4===3)?0.5:1;const env=Math.min(1,t*20)*Math.min(1,(1.3-t)*12);s[i]=Math.sin(2*Math.PI*620*ph/19)*Math.exp(-ph*19*38)*2.2*g*env+Math.sin(2*Math.PI*310*t)*0.05*env;}wav('printer',s);}
// whoosh: soft airy swish = gliding tone + very low-passed air (no hiss)
{const n=SR*0.4|0;const s=new Float32Array(n);let ph=0;const f1=lp1(0.05),f2=lp1(0.07);for(let i=0;i<n;i++){const t=i/SR;const e=Math.sin(Math.PI*t/0.4)**2;ph+=2*Math.PI*(180+420*t/0.4)/SR;s[i]=(Math.sin(ph)*0.35+f2(f1(rnd()))*5)*e*0.9;}wav('whoosh',s);}
// pad: warm ambient, 66 s
{const dur=66;const n=SR*dur|0;const s=new Float32Array(n);const notes=[110,164.81,220,277.18];for(let i=0;i<n;i++){const t=i/SR;let v=0;notes.forEach((f,k)=>{v+=Math.sin(2*Math.PI*f*t+Math.sin(t*0.3+k))*0.12+Math.sin(2*Math.PI*f*1.003*t)*0.08;});const lfo=0.75+0.25*Math.sin(2*Math.PI*t/9);const fade=Math.min(1,t/3)*Math.min(1,(dur-t)/3);s[i]=v*lfo*fade*0.5;}wav('pad',s);}
// drone: dark horror background music, 24 s, loops without a click (every tone has a whole number of cycles in 24 s). Fully procedural, no copyright.
{const dur=24;const n=SR*dur|0;const s=new Float32Array(n);
 // phone speakers cannot play below ~150 Hz, so the low tones are doubled by 165/220/233 Hz so the drone is heard on a phone too
 // [frequency Hz (x24 = whole number), level, slow tremolo period in s (divides 24)]
 const tones=[[41.25,0.30,12],[55,0.32,8],[82.5,0.28,6],[58.25,0.2,12],[123.75,0.1,8],[165,0.2,8],[220,0.12,12],[233,0.05,6],[466,0.012,6]];
 for(let i=0;i<n;i++){const t=i/SR;let v=0;
  tones.forEach(([f,a,p],k)=>{const trem=0.65+0.35*Math.sin(2*Math.PI*t/p+k*1.3);v+=Math.sin(2*Math.PI*f*t+0.8*Math.sin(2*Math.PI*t/12+k))*a*trem;});
  s[i]=v*0.30;}
 wav('drone',s);}
