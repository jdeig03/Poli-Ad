"""Original 'investigative documentary' music bed, synthesized from scratch (no samples).
usage: python music2.py events2.json out_prefix   -> out_prefix_music.wav
Idea: D pedal underneath, harmony drifting Dm(add9) -> Eb/D (phrygian half-step tension) -> Bbmaj7#11 -> A7sus(b9).
A muted, ticking 16th-note ostinato in a 3-3-2 accent pattern keeps the ear leaning forward; sparse felt-piano
motif, clock ticks, half-time drums, convolution reverb for depth. Arrangement follows the story beats."""
import json, sys, wave, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000
J = json.load(open(sys.argv[1])); DUR = J['dur']; N = int(DUR * SR)
rng = np.random.default_rng(23)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
dry = np.zeros((2, N)); wet = np.zeros((2, N))  # wet = send to reverb
def put(t, sig, g=1., pan=0., send=0.):
    i = int(t * SR)
    if i < 0: sig = sig[-i:]; i = 0
    if i >= N: return
    s = sig[:N - i] * g; l, r = np.sqrt(.5 - pan / 2) * 1.414, np.sqrt(.5 + pan / 2) * 1.414
    dry[0, i:i + len(s)] += s * l; dry[1, i:i + len(s)] += s * r
    if send: wet[0, i:i + len(s)] += s * l * send; wet[1, i:i + len(s)] += s * r * send

# ---------------- instruments ----------------
CACHE = {}
def ks(m, dur, bright, decay):
    key = (m, dur, bright, decay)
    if key in CACHE: return CACHE[key]
    n = int(dur * SR); p = max(2, int(SR / mid(m))); b = lp(rng.uniform(-1, 1, p), 800 + bright * 7000).copy(); out = np.zeros(n)
    for i in range(n): out[i] = b[i % p]; b[i % p] = .5 * (b[i % p] + b[(i + 1) % p]) * decay
    out *= np.exp(-np.arange(n) / SR * 3)
    CACHE[key] = out; return out
def muted(m): return ks(m, .32, .25, .985) * np.exp(-np.arange(int(.32 * SR)) / SR * 9)        # palm-muted ticking pluck
def felt(m, dur=3.0):  # felt piano: soft attack, low-passed, slight detune
    n = int(dur * SR); t = np.arange(n) / SR; f = mid(m); s = np.zeros(n)
    for h, a in [(1, 1), (2, .45), (3, .18), (4, .08), (5, .04)]:
        s += a * np.sin(2 * np.pi * f * h * (1 + .0007 * h) * t) * np.exp(-t * (.9 + h * .7))
    s *= np.minimum(1, t / .012); s += lp(rng.standard_normal(n), 900) * np.exp(-t * 60) * .08  # hammer felt thump
    return lp(s, 3200)
def pad(ms, dur, cutoff=900):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ms:
        for d in (-.12, 0, .12):
            ph = rng.uniform(0, 6); f = mid(m) * (1 + d / 100)
            s += np.sign(np.sin(2 * np.pi * f * t + ph)) * .25 + np.sin(2 * np.pi * f * t + ph)  # soft square+sine
    lfo = .5 + .5 * np.sin(2 * np.pi * t / dur * .9 - 1.2)
    s = lp(s, cutoff) * .6 + lp(s, cutoff * 2.2) * .4 * lfo
    env = np.minimum(1, t / 1.2) * np.minimum(1, (dur - t) / .9)
    return s * env / len(ms) / 3
def drone(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = mid(m)
    s = np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2 * t + .4 * np.sin(2 * np.pi * .21 * t)) + .2 * np.sin(2 * np.pi * f * 3.01 * t)
    return lp(s, 500) * np.minimum(1, t / 1.5) * np.minimum(1, (dur - t) / 1.0) * .5
def kick():
    n = int(.6 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (40 * t + 55 / 18 * (1 - np.exp(-t * 18)))) * np.exp(-t * 5.5) + lp(rng.standard_normal(n), 2500) * np.exp(-t * 150) * .25
def rim():
    n = int(.18 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1700 * t) * .5 + bp(rng.standard_normal(n), 1500, 6000)) * np.exp(-t * 45)
def snap():  # half-time backbeat: dark clap
    n = int(.4 * SR); t = np.arange(n) / SR; x = bp(rng.standard_normal(n), 700, 4500)
    env = sum(np.exp(-np.maximum(0, t - d) * 60) * (t >= d) for d in (0, .011, .023)) + np.exp(-t * 12) * .5
    return x * env * .5
def tick(hi=True):
    n = int(.03 * SR); t = np.arange(n) / SR
    return bp(rng.standard_normal(n), 5000 if hi else 2500, 12000 if hi else 6000) * np.exp(-t * 180)
def subp(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = mid(m)
    return np.sin(2 * np.pi * f * t) * np.minimum(1, t / .015) * np.exp(-t * 1.6) * np.minimum(1, (dur - t) / .04)
def swell(dur):  # reversed bell / air swell into a section
    n = int(dur * SR); t = np.linspace(0, 1, n)
    s = sum(np.sin(2 * np.pi * mid(m) * np.arange(n) / SR) for m in (74, 81, 87)) / 3
    return (s * .5 + bp(rng.standard_normal(n), 1500, 8000) * .4) * t ** 3

# ---------------- harmony / rhythm ----------------
BPM = 96; beat = 60 / BPM; bar = 4 * beat; s16 = beat / 4
DOWN = 2.32; off = DOWN - bar
CHORDS = [  # (bass, pad voicing, ostinato cell)
    (38, [62, 65, 69, 76], [74, 69, 65, 69, 76, 69, 65, 69]),   # Dm(add9) over D
    (38, [63, 67, 70, 74], [75, 70, 67, 70, 74, 70, 67, 70]),   # Eb/D  (b2 tension)
    (34, [58, 62, 65, 69, 76], [74, 69, 65, 69, 76, 69, 64, 69]),  # Bbmaj7#11
    (33, [57, 62, 64, 67, 70], [74, 70, 67, 70, 73, 70, 67, 64]),  # A7sus(b9)-ish, pulls home
]
ACC = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0]  # 3-3-2 / 3-3-2 accents
MOTIF = [(0, 69), (1.5, 70), (2, 69), (3, 65)]  # felt-piano answer: A Bb A F (half-step sigh)
def sec(t):
    if t < DOWN: return 'intro'
    if 42.3 <= t < 47.3: return 'break'
    if 52.3 <= t < 54.8: return 'question'
    if t >= 62.3: return 'end'
    if t < 12.3: return 'build'
    return 'full'
b = 0
while off + b * bar < DUR:
    t0 = off + b * bar; bass, voic, cell = CHORDS[b % 4]; s = sec(t0 + .05)
    if s == 'end':  # unresolved ending: D pedal with the Eb half-step hanging over it
        put(t0, drone(26, 3.7), .9, send=.3); put(t0, pad([62, 63, 69, 74], 3.7, 700), 1.0, send=.6)
        put(t0, felt(74, 3.6), .5, .2, send=.7); put(t0 + beat * 1.5, felt(75, 3.0), .35, -.2, send=.8); put(t0, kick(), .8, send=.15)
        break
    put(t0, drone(26, bar + 1.0), .55, send=.2)
    put(t0, pad(voic, bar + .8, 700 if s in ('intro', 'break', 'question') else 1000), .85, send=.5)
    # ticking ostinato (16ths, accent 3-3-2); sparser in intro/break
    for k in range(16):
        tt = t0 + k * s16 + (.012 if k % 2 else 0)
        if tt < 0: continue
        if s in ('intro', 'break', 'question') and not ACC[k]: continue
        m = cell[k % 8] + (0 if s != 'full' or (b // 4) % 2 == 0 else 12 * (k % 4 == 0))
        put(tt, muted(m), (.42 if ACC[k] else .2), pan=(.4 if k % 2 else -.4), send=.25)
    # felt-piano motif every other bar (not in break)
    if s in ('build', 'full', 'question', 'intro') and b % 2 == 1:
        for bt, m in MOTIF: put(t0 + bt * beat, felt(m + (12 if s == 'question' else 0)), .42, -.15, send=.6)
    # clock ticks
    if s != 'question':
        for k in range(8): put(t0 + k * beat / 2, tick(k % 2 == 0), .14 if k % 2 == 0 else .08, .55)
    # half-time drums + sub
    if s == 'full':
        put(t0, kick(), .95, send=.1); put(t0 + 2.75 * beat, kick(), .6, send=.1)
        put(t0 + 2 * beat, snap(), .5, send=.45)
        put(t0 + 3.5 * beat, rim(), .18, .3, send=.3)
        put(t0, subp(bass, bar * .9), .7)
    elif s == 'build':
        put(t0, kick(), .75, send=.1); put(t0 + 2 * beat, rim(), .22, -.2, send=.4)
        put(t0, subp(bass, bar * .9), .5)
    elif s == 'question':
        put(t0, kick(), .5, send=.2)
    b += 1
put(DOWN - 1.8, swell(1.8), .35, send=.5)          # into the story
put(47.32 - 2.2, swell(2.2), .4, send=.5)          # out of the denial breakdown
put(54.82 - 1.5, swell(1.5), .25, send=.5)         # into the final question options

# ---------------- reverb + master ----------------
L = int(2.6 * SR); tt = np.arange(L) / SR
ir = np.stack([rng.standard_normal(L), rng.standard_normal(L)]) * np.exp(-tt * 2.4)
ir = np.stack([lp(hp(ir[0], 200), 6000), lp(hp(ir[1], 200), 6000)]); ir[:, :int(.02 * SR)] = 0  # predelay
rv = np.stack([fftconvolve(wet[0], ir[0])[:N], fftconvolve(wet[1], ir[1])[:N]])
rv *= np.sqrt(np.mean(wet ** 2) / (np.mean(rv ** 2) + 1e-12)) * .9
mix = dry + rv
mix = np.tanh(mix * .5) / .5
mix = np.stack([lp(hp(mix[0], 30), 13000), lp(hp(mix[1], 30), 13000)])
mix /= np.max(np.abs(mix)) / .9
with wave.open(sys.argv[2] + '_music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
print('ok')
