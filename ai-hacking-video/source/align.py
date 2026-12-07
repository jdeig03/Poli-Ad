import json,re,sys
from pocketsphinx import Decoder
txt=open(sys.argv[2]).read().split()
norm=lambda w: re.sub(r"[^a-z']","",w.lower())
# spoken forms for the aligner (CIA/FBI/AI as letters)
spoken={"cia":"c i a","fbi":"f b i","ai":"a i"}
toks=[]; owner=[]
for i,w in enumerate(txt):
    n=norm(w)
    for p in spoken.get(n,n).split(): toks.append(p); owner.append(i)
d=Decoder(samprate=16000,bestpath=False,loglevel="FATAL")
missing=[t for t in set(toks) if d.lookup_word(t) is None]
print("missing:",missing)
d.set_align_text(" ".join(toks))
data=open(sys.argv[1],'rb').read()[44:]
d.start_utt(); d.process_raw(data,full_utt=True); d.end_utt()
segs=[s for s in d.seg() if s.word not in ("<sil>","<s>","</s>","[NOISE]") and not s.word.startswith("+")]
print(len(segs),len(toks))
res=[None]*len(txt)
for k,s in enumerate(segs):
    if k>=len(owner): break
    i=owner[k]; st,en=s.start_frame/100,(s.end_frame+1)/100
    if res[i] is None: res[i]={"w":txt[i],"s":st,"e":en}
    else: res[i]["e"]=en
json.dump(res,open(sys.argv[3],"w"))
print(" ".join(f"{r['w']}@{r['s']:.2f}" for r in res if r))
