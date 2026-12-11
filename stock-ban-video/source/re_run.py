import sys, time, torch, torchaudio
from pathlib import Path
from resemble_enhance.enhancer.inference import enhance, denoise
src, out, mode = sys.argv[1], sys.argv[2], sys.argv[3]
t0 = float(sys.argv[4]) if len(sys.argv) > 4 else 0; dur = float(sys.argv[5]) if len(sys.argv) > 5 else 0
lambd = float(sys.argv[6]) if len(sys.argv) > 6 else 0.9
torch.set_num_threads(4)
w, sr = torchaudio.load(src); w = w.mean(0)
if dur: w = w[int(t0 * sr):int((t0 + dur) * sr)]
run = Path('models/resemble/enhancer_stage2')
s = time.time()
if mode == 'denoise': y, nsr = denoise(w, sr, 'cpu', run_dir=run)
else: y, nsr = enhance(w, sr, 'cpu', nfe=64, solver='midpoint', lambd=lambd, tau=0.5, run_dir=run)
torchaudio.save(out, y[None].cpu(), nsr); print('ok', nsr, round(time.time() - s, 1), 's')
