"""Original music bed + sketch-style SFX, synthesized from scratch (no samples, no licensing).
usage: python music.py events2.json out_prefix
Music: 96 BPM, D minor, Dm-Bb-F-C. Pluck ostinato (Karplus-Strong), soft keys, lo-fi drums, sub bass.
Arrangement follows the story: drums enter after the hook, break down for China's denial, rebuild, soften for the question."""
import json, sys, wave, numpy as np
from scipy.signal import butter, sosfilt
SR = 48000
J = json.load(open(sys.argv[1])); DUR = J['dur']; EV = J['ev']
N = int(DUR * SR)
rng = np.random.default_rng(11)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def put(buf, t, sig, g=1.0, pan=0.0):
    i = int(t * SR)
    if i < 0: sig = sig[-i:]; i = 0
    if i >= N: return
    s = sig[:N - i] * g
    buf[0, i:i + len(s)] += s * np.sqrt(.5 - pan / 2) * 1.414
    buf[1, i:i + len(s)] += s * np.sqrt(.5 + pan / 2) * 1.414
mid = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- instruments ----------------
def ks_pluck(f, dur=.9, bright=.5):
    n = int(dur * SR); p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p); buf = lp(buf, 2000 + bright * 6000)
    out = np.zeros(n); b = buf.copy()
    for i in range(n):
        out[i] = b[i % p]; b[i % p] = .5 * (b[i % p] + b[(i + 1) % p]) * .996
    return out * np.exp(-np.arange(n) / SR * 2.2)
PL = {}
def pluck(m):
    if m not in PL: PL[m] = ks_pluck(mid(m))
    return PL[m]
def keys(ms, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ms:
        f = mid(m)
        for h, a in [(1, 1), (2, .35), (3, .12), (4, .05)]:
            s += a * np.sin(2 * np.pi * f * h * t + .3 * np.sin(2 * np.pi * 5 * t)) * np.exp(-t * (1.1 + h * .6))
    s *= (1 - np.exp(-t * 200)) * (1 + .15 * np.sin(2 * np.pi * 4.5 * t))
    return s / len(ms)
def pad(ms, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ms:
        for d in (-.08, .08): s += np.sin(2 * np.pi * mid(m) * (1 + d / 100) * t) + .3 * np.sin(4 * np.pi * mid(m) * (1 + d / 100) * t)
    env = np.minimum(1, t / .6) * np.minimum(1, (dur - t) / .6)
    return lp(s, 1400) * env / len(ms) / 2
def kick():
    n = int(.45 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (46 * t + 70 / 22 * (1 - np.exp(-t * 22)))) * np.exp(-t * 7) + lp(rng.standard_normal(n), 3000) * np.exp(-t * 120) * .3
def snare():
    n = int(.35 * SR); t = np.arange(n) / SR
    return bp(rng.standard_normal(n), 900, 7000) * np.exp(-t * 16) * .7 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * .5
def hat(open_=False):
    n = int((.25 if open_ else .06) * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 7500) * np.exp(-t * (14 if open_ else 70))
def shaker():
    n = int(.12 * SR); t = np.arange(n) / SR
    return bp(rng.standard_normal(n), 4000, 11000) * np.sin(np.pi * t / .12) ** 2
def sub(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = mid(m)
    return (np.sin(2 * np.pi * f * t) + .15 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / .01) * np.exp(-t * 1.3) * np.minimum(1, (dur - t) / .03)
def riser(dur):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    return bp(rng.standard_normal(n), 800, 9000) * t ** 2.5 * .6 + np.sin(2 * np.pi * np.cumsum(200 + 900 * t ** 2) / SR) * t ** 3 * .15

# ---------------- arrangement ----------------
BPM = 96; beat = 60 / BPM; bar = beat * 4
HOOK = next(w for w in [J.get('hook')] if w) if J.get('hook') else 2.32
DOWN = 2.32  # first full-band downbeat right after the hook
off = DOWN - bar  # bar 0 starts just before t=0 (pickup)
CH = [(50, [62, 65, 69]), (46, [62, 65, 70]), (41, [60, 65, 69]), (48, [60, 64, 67])]  # Dm Bb F C (root midi for bass, chord tones)
ARP = [0, 1, 2, 1, 2, 3, 2, 1]
mus = np.zeros((2, N)); drm = np.zeros((2, N))
def section(t):
    if t < DOWN: return 'intro'
    if 42.3 <= t < 47.3: return 'break'
    if 52.3 <= t < 54.8: return 'question'
    if t >= 62.3: return 'end'
    return 'full'
b = 0
while off + b * bar < DUR:
    t0 = off + b * bar; root, ch = CH[b % 4]; sec = section(t0 + .01)
    if sec == 'end':
        put(mus, t0, pad(ch + [root + 12], 3.5), .9); put(mus, t0, keys(ch, 3.5), .7); put(mus, t0, sub(root - 12, 3), .8); put(drm, t0, kick(), .8)
        break
    # pad always
    put(mus, t0, pad(ch, bar + .3), .55)
    # pluck ostinato (8ths), up an octave in the second half
    for k in range(8):
        tt = t0 + k * beat / 2
        if tt < 0: continue
        tones = ch + [ch[0] + 12]; m = tones[ARP[k]] + (12 if sec == 'full' and b % 8 >= 4 else 0)
        put(mus, tt, pluck(m), .32 * (1 if k % 2 == 0 else .7), pan=(-.35 if k % 2 else .35))
    if sec in ('full', 'question'):
        put(mus, t0, keys(ch, bar), .55, pan=-.1)
        put(mus, t0 + beat * 2.5, keys(ch, bar / 2), .3, pan=.1)
    if sec == 'full':
        for k, bt in enumerate([0, 1.5, 2]):
            put(mus, t0 + bt * beat, sub(root - 12, beat * (1.4 if bt else 1.5)), .75)
        for bt in (0, 1.75, 2.5): put(drm, t0 + bt * beat, kick(), .9 if bt == 0 else .7)
        for bt in (1, 3): put(drm, t0 + bt * beat, snare(), .55)
        for k in range(8): put(drm, t0 + k * beat / 2 + (0.03 if k % 2 else 0), hat(k == 7), .22 if k % 2 else .3, pan=.25)
        for k in range(16): put(drm, t0 + k * beat / 4, shaker(), .06 + .05 * (k % 4 == 2), pan=-.3)
    if sec == 'question':
        put(drm, t0, kick(), .6)
    b += 1
# transitions in the arrangement
put(mus, DOWN - 1.6, riser(1.6), .35)            # hook -> groove
put(mus, 47.32 - 2.0, riser(2.0), .4)            # breakdown -> back in
# glock sparkle on chapter turns
def glock(m):
    n = int(1.2 * SR); t = np.arange(n) / SR; f = mid(m)
    return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.exp(-t * 3.5)
music = mus + drm
# gentle glue: soft saturation + high cut for warmth
music = np.tanh(music * .6) / .6
music = np.stack([lp(music[0], 12000), lp(music[1], 12000)])

# ---------------- SFX: pencil, marker, paper ----------------
fx = np.zeros((2, N))
def scribble(dur, lo, hi, rate):
    """graphite on paper: fine crackle of tiny grains + a thin high hiss, gently pulsing with each pencil stroke"""
    n = int(max(.08, min(dur, 1.4)) * SR); t = np.arange(n) / SR
    grains = rng.standard_normal(n) * (rng.random(n) > .93)          # sparse grain clicks = paper tooth
    grains = bp(grains, 3500, 11000, 3)
    hiss = bp(rng.standard_normal(n), 6000, 12000, 3) * .25
    strokes = .35 + .65 * np.abs(np.sin(2 * np.pi * rate * t + rng.uniform(0, 6))) ** 2
    env = np.minimum(1, t / .015) * np.minimum(1, (n / SR - t) / .04)
    return (grains + hiss) * strokes * env
def flip():
    n = int(.55 * SR); t = np.arange(n) / SR
    w = bp(rng.standard_normal(n), 500, 6000) * np.sin(np.pi * t / .55) ** 1.5
    crk = hp(rng.standard_normal(n) * (rng.random(n) > .985), 2500) * np.exp(-t * 4) * 2
    return w * .8 + crk
def drop():
    n = int(.3 * SR); t = np.arange(n) / SR
    return lp(rng.standard_normal(n), 900) * np.exp(-t * 40) * 1.2 + bp(rng.standard_normal(n), 2000, 8000) * np.exp(-t * 25) * .35
def thud(f0=70):
    n = int(.6 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (f0 * t + 60 / 25 * (1 - np.exp(-t * 25)))) * np.exp(-t * 9) + lp(rng.standard_normal(n), 1500) * np.exp(-t * 35) * .5
def swish(dur=.3):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    return bp(rng.standard_normal(n), 1500, 7000) * np.sin(np.pi * t) ** 2
def norm(s): return s / (np.max(np.abs(s)) + 1e-9)
for key, e in EV.items():
    d = e['t1'] - e['t0']; pan = rng.uniform(-.3, .3)
    if e['kind'] == 'draw': put(fx, e['t0'], norm(scribble(d, 0, 0, 5)), .035, pan)
    elif e['kind'] == 'write': put(fx, e['t0'], norm(scribble(d, 0, 0, 9)), .03, pan)
    elif e['kind'] == 'marker': put(fx, e['t0'], norm(swish(.3)), .12)
    elif e['kind'] == 'flip': put(fx, e['t0'], norm(flip()), .30)
    elif e['kind'] == 'grow': put(fx, e['t0'], norm(riser(d)), .25)
for s in J['cards']: put(fx, s, norm(drop()), .22, .2)
W = {w: None for w in ()}
for t, g in J.get('hits', []): put(fx, t, norm(thud()), g)

def save(path, x):
    x = np.clip(x, -1, 1); y = (x.T * 32767).astype(np.int16)
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
save(sys.argv[2] + '_music.wav', music / max(1, np.max(np.abs(music))) * .9)
save(sys.argv[2] + '_fx.wav', fx / max(1, np.max(np.abs(fx))) * .9)
print('ok', N / SR)
