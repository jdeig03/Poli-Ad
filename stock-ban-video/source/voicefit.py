"""Fit a linear-phase EQ so the processed voice matches a warm broadcast-mic (dynamic/large-diaphragm) tonal target."""
import sys, subprocess, numpy as np, wave
src, out = sys.argv[1], sys.argv[2]
bands=[(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,6000),(6000,8000),(8000,11000),(11000,16000)]
target=[-13.5,-5.5,-3.8,-5.2,-10.0,-14.0,-17.8,-21.0,-24.0,-26.0]
CAP=np.array([6,6,4,6,12,12,10,9,8,7.])
cent=[85,175,350,700,1400,2800,4900,6900,9400,13000]
def spec(p):
    w=wave.open(p); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768; x=x.reshape(-1,w.getnchannels()).mean(1)
    N=4096; fr=np.array([x[i:i+N]*np.hanning(N) for i in range(0,len(x)-N,N//2)]); e=(fr**2).sum(1); fr=fr[e>np.percentile(e,40)]
    S=(np.abs(np.fft.rfft(fr,axis=1))**2).mean(0); fq=np.fft.rfftfreq(N,1/48000); tot=S[(fq>=60)&(fq<16000)].sum()
    return np.array([10*np.log10(S[(fq>=a)&(fq<b)].sum()/tot) for a,b in bands])
def chain(g):
    ent=';'.join([f'entry(0,-20)',f'entry(40,-8)']+[f'entry({c},{v:.2f})' for c,v in zip(cent,g)]+[f'entry(16500,{g[-1]-4:.2f})',f'entry(20000,{g[-1]-10:.2f})'])
    return ("highpass=f=70:poles=2,"
            f"firequalizer=gain_entry='{ent}':delay=0.06:accuracy=3,"
            "acompressor=threshold=-21dB:ratio=3:attack=4:release=70:knee=4:makeup=3dB,"     # fast peak control (1176-ish)
            "acompressor=threshold=-27dB:ratio=2:attack=35:release=320:knee=6:makeup=2dB,"   # slow leveler (LA-2A-ish)
            "deesser=i=0.45:m=0.5:f=0.5:s=o,"
            "agate=mode=downward:threshold=0.008:ratio=1.6:range=0.35:attack=10:release=350:knee=4,"
            "alimiter=limit=0.8:attack=2:release=60:level=disabled")
g=np.zeros(len(cent)); base=spec(src); g=np.array(target)-base; g-=g[2]; g=np.minimum(g,CAP)
for it in range(7):
    subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-af',chain(g),'-ar','48000','-c:a','pcm_s16le','tmp_fit.wav'],check=True)
    s=spec('tmp_fit.wav'); err=np.array(target)-s; print(it,' '.join(f'{v:6.1f}' for v in s),' maxerr %.1f'%np.abs(err).max())
    g=g+err*.8; g-=g[2]; g=np.minimum(g,CAP)
print('gains',np.round(g,1).tolist())
open(out+'.chain.txt','w').write(chain(g))
