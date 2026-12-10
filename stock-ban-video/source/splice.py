"""Remove first takes; keep second takes. Cuts land inside pauses with natural gap lengths + 25ms equal-power crossfades."""
import wave, json, numpy as np, sys
SR = 48000
w = wave.open(sys.argv[1]); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
# (end of last kept word before the retake, start of the kept second take, gap to leave in seconds)
CUTS = [(18.06, 26.66, .60), (31.85, 37.10, .55), (73.21, 77.18, .45), (81.75, 84.80, .55), (101.79, 104.55, .42), (106.22, 109.96, .55)]
START, END = 3.18, 135.35
keep = []; cur = START
for a, b, gap in CUTS:
    keep.append((cur, a + gap / 2)); cur = b - gap / 2
keep.append((cur, END))
xf = int(.025 * SR); out = x[int(keep[0][0] * SR):int(keep[0][1] * SR)].copy()
fo = np.cos(np.linspace(0, np.pi / 2, xf)); fi = np.sin(np.linspace(0, np.pi / 2, xf))
for s, e in keep[1:]:
    seg = x[int(s * SR) - xf:int(e * SR)]
    out[-xf:] = out[-xf:] * fo + seg[:xf] * fi; out = np.concatenate([out, seg[xf:]])
# edge fades
f = int(.03 * SR); out[:f] *= np.linspace(0, 1, f); out[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))
# map: new time -> old time (for reference)
m = []; t = 0
for s, e in keep: m.append({'new': round(t, 3), 'old': s, 'len': round(e - s, 3)}); t += e - s - (xf / SR if m[1:] else 0)
json.dump(m, open(sys.argv[3], 'w'))
o = wave.open(sys.argv[2], 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
print('kept %.2fs of %.2fs' % (len(out) / SR, len(x) / SR))
