#!/usr/bin/env python3
"""tts.py <story.txt> <out.mp3> <out.srt> : free Bangla voice (Microsoft Edge TTS) + matching SRT.
Each sentence is spoken separately, so the SRT timing is exact. Sentence = split on । ? ! and newlines."""
import asyncio, re, subprocess, sys, os, tempfile
import edge_tts
VOICE = os.environ.get('TTS_VOICE', 'bn-BD-PradeepNeural')
RATE = os.environ.get('TTS_RATE', '-5%')
GAP = 0.45
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).decode())
def ts(x):
    h=int(x//3600); m=int(x%3600//60); s=x%60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s-int(s))*1000)):03d}'
def sentences(t):
    out=[]
    for para in re.split(r'\n+', t.strip()):
        for s in re.findall(r'[^।?!]+[।?!]?[”"’\']?', para):
            s=s.strip()
            if len(re.sub(r'[\s।?!”"’\']','',s))>1: out.append(s)
    return out
async def main(src, mp3, srt):
    sents = sentences(open(src, encoding='utf-8').read())
    tmp = tempfile.mkdtemp(); parts=[]; t=0.3; cues=[]
    for i,s in enumerate(sents,1):
        p=f'{tmp}/{i:03d}.mp3'
        for attempt in range(4):
            try:
                await edge_tts.Communicate(re.sub(r'[“”"]','',s), VOICE, rate=RATE).save(p); break
            except Exception as e:
                if attempt==3: raise
                await asyncio.sleep(2)
        d=dur(p); cues.append((t,t+d,s)); parts.append(p); t+=d+GAP
    sil=f'{tmp}/sil.mp3'
    subprocess.check_call(['ffmpeg','-y','-loglevel','error','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-t',str(GAP),'-q:a','9',sil])
    lead=f'{tmp}/lead.mp3'
    subprocess.check_call(['ffmpeg','-y','-loglevel','error','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-t','0.3','-q:a','9',lead])
    lst=f'{tmp}/list.txt'
    with open(lst,'w') as f:
        f.write(f"file '{lead}'\n")
        for p in parts: f.write(f"file '{p}'\nfile '{sil}'\n")
    subprocess.check_call(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',lst,'-ar','44100','-ac','1','-q:a','3',mp3])
    with open(srt,'w',encoding='utf-8') as f:
        for i,(a,b,s) in enumerate(cues,1): f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{s}\n\n')
    print(len(cues),'sentences', round(t,1),'s')
asyncio.run(main(*sys.argv[1:4]))
