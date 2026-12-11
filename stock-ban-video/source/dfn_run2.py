import sys, types
m = types.ModuleType('torchaudio.backend'); mc = types.ModuleType('torchaudio.backend.common')
class AudioMetaData: pass
mc.AudioMetaData = AudioMetaData; m.common = mc
sys.modules['torchaudio.backend'] = m; sys.modules['torchaudio.backend.common'] = mc
import torch, soundfile as sf, numpy as np
from df.enhance import init_df, enhance
model, st, _ = init_df(model_base_dir=sys.argv[3], post_filter=False)
x, sr = sf.read(sys.argv[1], dtype='float32'); assert sr == st.sr(), (sr, st.sr())
lim = float(sys.argv[4]) if len(sys.argv) > 4 else None
y = enhance(model, st, torch.from_numpy(x)[None], atten_lim_db=lim)
sf.write(sys.argv[2], y[0].numpy(), sr); print('ok', sr)
