import json,sys,numpy as np
from scipy.signal import butter,sosfilt
SR=48000
J=json.load(open(sys.argv[1])); DUR=J['dur']
N=int(DUR*SR); L=np.zeros(N); R=np.zeros(N)
rng=np.random.default_rng(7)
def env(n,a,r,shape=4):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4))*np.exp(-np.maximum(0,t-a)*shape/max(r,1e-3)); return e
def bp(x,lo,hi): return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f): return sosfilt(butter(2,f,'low',fs=SR,output='sos'),x)
def hp(x,f): return sosfilt(butter(2,f,'high',fs=SR,output='sos'),x)
def add(t,sig,g=1,pan=0):
    i=int(t*SR); 
    if i>=N: return
    s=sig[:N-i]*g; L[i:i+len(s)]+=s*(1-max(0,pan)); R[i:i+len(s)]+=s*(1+min(0,pan))
def sweep(f0,f1,d):
    n=int(d*SR); f=np.geomspace(f0,f1,n); return np.sin(2*np.pi*np.cumsum(f)/SR)
def noise(d): return rng.standard_normal(int(d*SR))
S={}
def snd(type,d):
    if type=='hit':
        n=int(1.4*SR); t=np.arange(n)/SR; sub=np.sin(2*np.pi*(45+60*np.exp(-t*20))*t)*np.exp(-t*3)
        return sub*1.0+lp(noise(1.4),1800)*np.exp(-t*18)*.5
    if type=='impact' or type=='impact_s' or type=='slam' or type=='boom':
        dd={'impact':1.6,'impact_s':.5,'slam':2.0,'boom':2.6}[type]; n=int(dd*SR); t=np.arange(n)/SR
        f0={'impact':55,'impact_s':90,'slam':48,'boom':38}[type]
        body=np.sin(2*np.pi*(f0+120*np.exp(-t*25))*t)*np.exp(-t*(2.2 if type!='impact_s' else 9))
        crack=bp(noise(dd),300,5000)*np.exp(-t*(25 if type!='boom' else 6))*(.6 if type!='boom' else .25)
        s=body+crack
        if type=='slam': s+=bp(noise(dd),2000,9000)*np.exp(-t*12)*.35
        return s
    if type=='zap':
        dd=max(.3,d); s=sweep(300,2400,dd)*.25+bp(noise(dd),1500,7000)*.35; n=len(s); s*=np.linspace(.2,1,n)**2; return s
    if type in('whoosh','riser','rise_tone','riser_down','swell','rev'):
        dd=max(.3,d); n=int(dd*SR); t=np.linspace(0,1,n)
        if type=='whoosh': x=noise(dd); s=np.concatenate([bp(x[:n//2],400,3000),bp(x[n//2:],800,6000)]); return s*np.sin(np.pi*t)**2*.7
        if type=='riser': return (bp(noise(dd),500,6000)*.4+sweep(80,900,dd)*.25)*t**2
        if type=='rise_tone': return sweep(220,880,dd)*np.sin(np.pi*t)*.35+sweep(330,1320,dd)*np.sin(np.pi*t)*.15
        if type=='riser_down': return lp(noise(dd),2000)*(1-t)**2*.5
        if type=='swell': return (np.sin(2*np.pi*146.8*np.arange(n)/SR)+np.sin(2*np.pi*220*np.arange(n)/SR)*.6)*np.sin(np.pi*t)*.2
        if type=='rev':
            tt=np.arange(n)/SR; f=55+25*t+4*np.sin(tt*14); return lp(np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)),600)*.18*np.minimum(1,t*4)
    if type=='down':
        dd=max(.4,d); n=int(dd*SR); t=np.linspace(0,1,n); return sweep(900,90,dd)*(1-t)*.35
    if type in('unlock','clunk','tick','step','pop','blip','drawer'):
        if type=='unlock':
            a=bp(noise(.06),1500,6000)*env(int(.06*SR),.001,.03); b=np.sin(2*np.pi*1400*np.arange(int(.12*SR))/SR)*env(int(.12*SR),.002,.08)*.5
            out=np.zeros(int(.25*SR)); out[:len(a)]+=a; out[int(.07*SR):int(.07*SR)+len(b)]+=b; return out
        if type=='clunk': n=int(.25*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*140*t)*np.exp(-t*30)+bp(noise(.25),200,2500)*np.exp(-t*40)*.6)
        if type=='tick': n=int(.05*SR); return bp(noise(.05),2500,9000)*env(n,.0005,.012)
        if type=='step': n=int(.2*SR); t=np.arange(n)/SR; return lp(noise(.2),700)*np.exp(-t*35)*1.2
        if type=='pop': n=int(.18*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(700+500*np.exp(-t*40))*t)*np.exp(-t*28)*.6
        if type=='blip': n=int(.35*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*1760*t)*(t<.08)+np.sin(2*np.pi*1320*t)*((t>.12)&(t<.2)))*.25
        if type=='drawer': n=int(.6*SR); t=np.arange(n)/SR; return bp(noise(.6),300,3000)*np.sin(np.pi*t/.6)*.4+np.sin(2*np.pi*120*t)*np.exp(-np.maximum(0,t-.5)*40)*(t>.5)*.6
    if type=='chime':
        n=int(1.6*SR); t=np.arange(n)/SR; return sum(np.sin(2*np.pi*f*t)*np.exp(-t*k)*a for f,k,a in [(1046.5,3,.3),(1568,3.5,.2),(2093,4,.12),(1318.5,3,.18)])
    if type=='shimmer':
        n=int(1.4*SR); t=np.arange(n)/SR; return sum(np.sin(2*np.pi*f*t+np.sin(t*9)*2)*np.sin(np.pi*t/1.4)*.08 for f in (1760,2217,2637,3520))
    if type=='glitch':
        n=int(.22*SR); x=np.sign(noise(.22))*(rng.random(n)>.6); s=bp(x,800,8000); s*=np.repeat(rng.random(12)>.4,n//12+1)[:n]; return s*.45
    if type=='shatter':
        n=int(1.2*SR); t=np.arange(n)/SR; s=hp(noise(1.2),3000)*np.exp(-t*5)*.6
        for k in range(18): i=int(rng.random()*n*.7); m=int(.08*SR); s[i:i+m]+=np.sin(2*np.pi*(3000+rng.random()*4000)*np.arange(m)/SR)*np.exp(-np.arange(m)/SR*40)[:len(s[i:i+m])]*.25
        return s
    if type=='stamp': n=int(.9*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(70+80*np.exp(-t*30))*t)*np.exp(-t*7)+lp(noise(.9),2500)*np.exp(-t*30)*.8
    if type=='buzz': dd=max(.3,d); n=int(dd*SR); t=np.arange(n)/SR; return lp(np.sign(np.sin(2*np.pi*110*t)),1800)*.22*np.sin(np.pi*t/dd)
    if type=='clang': n=int(1.8*SR); t=np.arange(n)/SR; return sum(np.sin(2*np.pi*f*t)*np.exp(-t*k)*a for f,k,a in [(220,4,.4),(587,5,.25),(1243,7,.18),(2711,9,.1)])+bp(noise(1.8),1000,6000)*np.exp(-t*30)*.5
    raise Exception(type)
for e in J['ev']:
    s=snd(e['type'],e['d']); s=s/ (np.max(np.abs(s))+1e-9)
    pan=(rng.random()-.5)*.5 if e['type'] in ('tick','unlock','clunk','step','pop') else 0
    add(e['t'],s*.5*e['g'],pan=pan)
sfx=np.stack([L,R],1)
# --- ambient bed: Dm9 pad with slow filter motion + pulse ---
t=np.arange(N)/SR
pad=np.zeros(N)
for f,a in [(73.42,.5),(110,.35),(146.83,.3),(174.61,.18),(220,.16),(261.63,.1),(329.63,.07)]:
    for det in (-.6,.6):
        pad+=a*np.sin(2*np.pi*(f+det)*t+np.sin(t*.3+f)*.5)
pad*= .55+.45*np.sin(2*np.pi*t/16)**2
pad=lp(pad,900)
pulse=np.zeros(N); bpm=96; beat=60/bpm
for k in range(int(DUR/beat)):
    i=int(k*beat*SR); m=int(.35*SR); tt=np.arange(m)/SR; s=np.sin(2*np.pi*(52+40*np.exp(-tt*30))*tt)*np.exp(-tt*12)*(1 if k%4==0 else .55)
    pulse[i:i+m]+=s[:len(pulse[i:i+m])]
hat=np.zeros(N)
for k in range(int(DUR/(beat/2))):
    if k%2==1:
        i=int(k*beat/2*SR); m=int(.04*SR); s=hp(rng.standard_normal(m),7000)*np.exp(-np.arange(m)/SR*90); hat[i:i+m]+=s[:len(hat[i:i+m])]*.18
bed=pad/np.max(np.abs(pad))*.5+pulse*.35+hat
# intro/outro fades; drop the pulse during the denial & question for contrast
fade=np.minimum(1,t/1.5)*np.minimum(1,(DUR-t)/2.5)
bed*=fade
np.save(sys.argv[2]+'_sfx.npy',sfx.astype(np.float32)); np.save(sys.argv[2]+'_bed.npy',bed.astype(np.float32))
import wave
def wav(path,x):
    x=np.clip(x,-1,1); x=(x*32767).astype(np.int16)
    with wave.open(path,'wb') as w: w.setnchannels(x.shape[1] if x.ndim>1 else 1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(x.tobytes())
wav(sys.argv[2]+'_sfx.wav',sfx/ max(1,np.max(np.abs(sfx))))
wav(sys.argv[2]+'_bed.wav',np.stack([bed,bed],1)/max(1,np.max(np.abs(bed))))
print('done',N/SR)
