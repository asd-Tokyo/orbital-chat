from pathlib import Path
from collections import defaultdict,deque
import struct,bisect,math,json,subprocess,wave,hashlib
import numpy as np
SR=44100
def midi(path):
 d=path.read_bytes(); assert d[:4]==b'MThd'
 header=struct.unpack('>IHHH',d[4:14]);hlen,fmt,trks,tpb=header
 assert fmt in(0,1) and 0<tpb<32768
 p=8+hlen; notes=[];tempos=[(0,500000)]; stats=[]
 def readvar(d,p):
  v=0
  while True:
   z=d[p];p+=1;v=(v<<7)|(z&127)
   if z<128:return v,p
 for tr in range(trks):
  assert d[p:p+4]==b'MTrk'
  n=struct.unpack('>I',d[p+4:p+8])[0];a=d[p+8:p+8+n];p+=8+n
  t=0;j=0;last=None;active=defaultdict(deque);startcnt=len(notes)
  while j<len(a):
   delta,j=readvar(a,j);t+=delta
   status=a[j]
   if status>=128:
    j+=1
    if status<240:last=status
   else:
    assert last is not None;status=last
   if status==255:
    kind=a[j];j+=1;l,j=readvar(a,j);v=a[j:j+l];j+=l
    if kind==81:tempos.append((t,int.from_bytes(v,'big')))
    if kind==47:break
   elif status in(240,247):
    l,j=readvar(a,j);j+=l
   else:
    typ=status>>4;ch=status&15;l=1 if typ in(12,13) else 2
    v=a[j:j+l];j+=l
    if typ==9 and v[1]>0:active[(ch,v[0])].append((t,v[1]))
    elif typ in(8,9) and active[(ch,v[0])]:
     st,vel=active[(ch,v[0])].popleft();assert t>st
     notes.append((tr,ch,v[0],st,t,vel))
  assert all(not q for q in active.values()),f'Unclosed note track {tr}'
  stats.append((tr,len(notes)-startcnt,t))
 # map tempo changes in ticks to seconds; source note times preserved
 tempoDict=dict(tempos);ticks=sorted(tempoDict)
 seconds=[0.]
 for i in range(1,len(ticks)):seconds.append(seconds[-1]+(ticks[i]-ticks[i-1])*tempoDict[ticks[i-1]]/tpb/1e6)
 def sec(t):
  i=bisect.bisect_right(ticks,t)-1
  return seconds[i]+(t-ticks[i])*tempoDict[ticks[i]]/tpb/1e6
 return notes,[(t,tempoDict[t]) for t in ticks],sec,tpb,stats

# Synthesized damped strings: no samples/recordings, no additional notes.
# Each exact MIDI pitch and rhythm drives a soft, warm keyboard voice (mild stereo).
def render(n,tempo_scale):
 path=Path('source')/f'bach-invention-{n:02}.mid';notes,tempos,sec,tpb,stats=midi(path)
 music_end=max(sec(x[4]) for x in notes)*tempo_scale
 duration=music_end+1.25
 out=np.zeros((round(duration*SR),2),dtype=np.float64)
 tracks=sorted(set(x[0] for x in notes)); print(n,'note tracks',stats,'notes',len(notes),'tempo_us',tempos,'raw length',round(music_end/tempo_scale,2),'render',round(duration,2),flush=True)
 for tr,ch,pitch,start,end,velocity in notes:
  start_s=sec(start)*tempo_scale;dur=(sec(end)-sec(start))*tempo_scale
  rel=.14 if dur<.2 else .22
  st=round(start_s*SR);size=min(round((dur+rel)*SR),len(out)-st)
  t=np.arange(size)/SR; f=440*2**((pitch-69)/12.)
  # Damp higher partials faster than the fundamental, with very small piano-like inharmonicity.
  amp=np.array([1.,.31,.145,.075,.027,.012,.006])
  decay=np.array([1.15,.69,.43,.26,.18,.13,.10])*(1.25-(pitch-48)*.006)
  sound=np.zeros(size)
  for k,a,dt in zip(range(1,len(amp)+1),amp,decay):
   if k*f>SR*.43:break
   fq=f*k*math.sqrt(1+0.00012*k*k)
   sound+=a*np.sin(2*np.pi*fq*t + .08*k)*np.exp(-t/dt)
  # Performed note duration equals source MIDI; only after note-off is the soft acoustic release.
  attack=np.minimum(1,t/.008)*np.minimum(1,t/.008)
  envelope=attack*np.where(t<=dur,1,np.exp(-np.maximum(0,t-dur)*6.8/rel))
  gain=.125*(velocity/80)**.8
  # Gentle voice separation, no sharp left/right isolation.
  pan=-.16 if tr==tracks[0] else .16
  theta=(pan+1)*math.pi/4
  z=sound*envelope*gain
  out[st:st+size,0]+=z*math.cos(theta)
  out[st:st+size,1]+=z*math.sin(theta)
 # Subtle generated room reflections, no external IR or recorded audio.
 direct=out.copy()
 for ms,w in [(27,.046),(53,.035),(97,.021),(141,.014),(213,.007)]:
  k=round(SR*ms/1000);out[k:]+=w*direct[:-k,::-1]
 # Final release tail and fade-in 12ms/last .25s; original cadence preserved.
 fade=np.minimum(1,np.arange(len(out))/(SR*.012))*np.minimum(1,np.arange(len(out))[::-1]/(SR*.25))
 out*=fade[:,None]
 peak=float(np.max(np.abs(out)));out*=min(1,0.85/max(peak,1e-6))
 wav=Path(f'invention-{n}.wav')
 with wave.open(str(wav),'wb') as w:
  w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes())
 mp3=Path(f'invention-{n}.mp3')
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-af','loudnorm=I=-20:TP=-2:LRA=7,aresample=44100','-c:a','libmp3lame','-b:a','96k','-metadata',f'title=Invention No. {n} (BWV {771+n})','-metadata','artist=Johann Sebastian Bach','-metadata','comment=Synthetic performance from BGA 1853 score encoded by Mutopia Project',str(mp3)],check=True)
 wav.unlink()
 return {'number':n,'bwv':771+n,'notes':len(notes),'duration':duration,'source_midi_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'source_ly_sha256':hashlib.sha256(path.with_suffix('.ly').read_bytes()).hexdigest(),'tempo_scale':tempo_scale}
if __name__=='__main__':
 scales=[1.12,1.04,1.10,1.08,1.10,1.05]
 meta=[render(n,scales[n-1]) for n in range(1,7)]
 Path('render-metadata.json').write_text(json.dumps(meta,indent=2))
