"""Original documentary score for the stock-ban explainer, synthesized from scratch (no samples, no licensing).
usage: python music5.py events.json sect.json out.wav
Style: modern investigative documentary (pulsing low strings, analog arpeggio with echoes, felt piano,
high string swells, cinematic toms, booms and reverse swells). 96 BPM, D minor.
Harmony: Dm -> Bb(add9) -> Gm6 -> Asus4 -> A   (minor, unresolved pull; the Gm6's B-natural adds intrigue)
Arrangement: tense open -> pulse builds -> full drive at "here's the problem" -> drops to a ticking
heartbeat for "here's the catch" -> back in -> thins to piano + strings for the question -> unresolved end."""
import json, sys, wave, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
J = json.load(open(sys.argv[1])); DUR = J['dur'] + 2.0; N = int(DUR * SR)
SECT = json.load(open(sys.argv[2]))
rng = np.random.default_rng(31)
def filt(x, f, kind, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x, axis=-1)
lp = lambda x, f, o=2: filt(x, f, 'low', o)
hp = lambda x, f, o=2: filt(x, f, 'high', o)
bp = lambda x, lo, hi, o=2: filt(x, [lo, hi], 'band', o)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
BUS = {k: np.zeros((2, N)) for k in ('low', 'strings', 'arp', 'piano', 'perc', 'fx')}
SEND = np.zeros((2, N)); ECHO = np.zeros((2, N))
def put(bus, t, sig, g=1., pan=0., send=0., echo=0.):
    i = int(round(t * SR))
    if i < 0: sig = sig[..., -i:]; i = 0
    if i >= N or sig.shape[-1] == 0: return
    s = sig[..., :N - i] * g
    if s.ndim == 1:
        l, r = np.sqrt(.5 - pan / 2) * 1.414, np.sqrt(.5 + pan / 2) * 1.414; s = np.stack([s * l, s * r])
    n = s.shape[1]; BUS[bus][:, i:i + n] += s
    if send: SEND[:, i:i + n] += s * send
    if echo: ECHO[:, i:i + n] += s * echo
C = {}
def cache(f):
    def w(*a):
        k = (f.__name__,) + a
        if k not in C: C[k] = f(*a)
        return C[k]
    return w
def saw(f, t, vib=0., vrate=5., ph=0.):
    inst = f * (1 + vib * np.sin(2 * np.pi * vrate * t + ph))
    p = np.cumsum(inst) / SR + ph
    return 2 * (p % 1) - 1

# ---------------- instruments ----------------
@cache
def lowstr(m, v):
    """staccato cello/bass section: 3 detuned saws, bow noise, short envelope"""
    t = T(.42); f = mid(m)
    x = sum(saw(f * (1 + d), t, ph=rng.uniform()) for d in (-.004, 0, .005)) / 3
    x = lp(x, 900 + 900 * v, 2) + bp(rng.standard_normal(len(t)), 800, 3000) * .05 * np.exp(-t * 30)
    env = np.minimum(1, t / .012) * np.exp(-t * 7.5)
    return x * env * v

@cache
def hstrings(notes, dur, bright):
    """sustained violins/violas: ensemble of detuned saws with individual vibrato, slow swell"""
    t = T(dur); s = np.zeros((2, len(t)))
    for m in notes:
        for k in range(5):
            s[k % 2] += saw(mid(m) * (1 + rng.uniform(-.004, .004)), t, vib=.0035, vrate=rng.uniform(4.6, 5.8), ph=rng.uniform())
    s = lp(s, 2600 + 3800 * bright, 2); s = hp(s, 180)
    env = np.minimum(1, t / (dur * .45)) ** 1.5 * np.minimum(1, np.maximum(0, (dur - t) / (dur * .3)))
    return s * env / (len(notes) * 3)

@cache
def arp(m, v):
    """analog pulse pluck: square-ish wave through a decaying low-pass"""
    t = T(.35); f = mid(m)
    sq = np.sign(np.sin(2 * np.pi * f * t)) * .6 + saw(f * 1.003, t) * .4
    out = np.zeros_like(sq)
    for a, b in ((0, 1200), (1200, 4800), (4800, len(t))):  # crude envelope-swept filter in 3 stages
        seg = lp(sq, [4800, 2400, 1100][[0, 1200, 4800].index(a)], 2)[a:b]; out[a:b] = seg
    return out * np.exp(-t * 11) * np.minimum(1, t / .002) * v

@cache
def felt(m, v, dur=4.0):
    t = T(dur); f = mid(m); s = np.zeros(len(t))
    for h, a in [(1, 1), (2, .5), (3, .2), (4, .1), (5, .05), (6, .03)]:
        s += a * np.sin(2 * np.pi * f * h * (1 + .0008 * h * h) * t) * np.exp(-t * (.7 + h * .55))
    s *= np.minimum(1, t / .008)
    s += lp(rng.standard_normal(len(t)), 700) * np.exp(-t * 50) * .06  # felt thump
    return lp(s, 4500) * v

@cache
def drone(m, dur):
    t = T(dur); f = mid(m)
    x = np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 2 * f * t + .5 * np.sin(2 * np.pi * .13 * t))
    x += .15 * lp(saw(f, t), 400)
    return x * np.minimum(1, t / 1.5) * np.minimum(1, np.maximum(0, (dur - t) / 1.2)) * .5

@cache
def tom(f0, v):
    t = T(1.2)
    x = np.sin(2 * np.pi * (f0 * t + f0 * .8 / 12 * (1 - np.exp(-t * 12)))) * np.exp(-t * 4.5)
    x += lp(rng.standard_normal(len(t)), 1200) * np.exp(-t * 40) * .35   # skin
    return np.tanh(x * 1.5) * v

@cache
def boom():
    t = T(4.0)
    x = np.sin(2 * np.pi * (34 * t + 50 / 5 * (1 - np.exp(-t * 5)))) * np.exp(-t * 1.2)
    x += lp(rng.standard_normal(len(t)), 300) * np.exp(-t * 3) * .4
    # 'braam' layer: low brassy saw cluster
    b = sum(saw(mid(m), t, ph=rng.uniform()) for m in (26, 38, 45)) / 3
    x += lp(b, 600) * np.exp(-t * 1.0) * np.minimum(1, t / .03) * .5
    return np.tanh(x * 1.3)

@cache
def tick(hi):
    t = T(.04)
    return bp(rng.standard_normal(len(t)), 4000 if hi else 2200, 11000 if hi else 6000) * np.exp(-t * 170)

@cache
def heartbeat():
    t = T(.5)
    return np.sin(2 * np.pi * (45 * t + 30 / 20 * (1 - np.exp(-t * 20)))) * np.exp(-t * 9)

@cache
def revswell(dur):
    t = T(dur); x = t / t[-1]
    s = sum(np.sin(2 * np.pi * mid(m) * t) for m in (62, 69, 74, 81)) / 4
    nz = bp(rng.standard_normal((2, len(t))), 1500, 9000) * .5
    return (s[None] * .6 + nz) * x[None] ** 3

@cache
def shaker16(v):
    t = T(.06)
    return bp(rng.standard_normal(len(t)), 5000, 12000) * np.sin(np.pi * t / t[-1]) ** 2 * v

# ---------------- harmony / arrangement ----------------
BPM = 96; beat = 60 / BPM; bar = 4 * beat; s16 = beat / 4
DOWN = SECT['down']; off = DOWN - bar
PROG = [  # low root, string voicing, arp tones
    (38, (62, 65, 69, 74), (62, 65, 69, 74, 77, 74, 69, 65)),   # Dm
    (34, (62, 65, 70, 72), (58, 62, 65, 72, 74, 72, 65, 62)),   # Bb(add9)
    (31, (62, 64, 67, 70), (55, 58, 62, 64, 67, 64, 62, 58)),   # Gm6
    (33, (62, 64, 69, 73), (57, 62, 64, 69, 73, 69, 64, 61)),   # Asus4 -> A
]
ACC = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0]   # 3-3-2 pulse
MOTIF = [[(0, 81, .9), (1.5, 77, .6), (2, 76, .7)], [(0, 74, .8), (2, 72, .55)],
         [(0, 70, .8), (1.5, 74, .6), (2, 76, .7)], [(0, 76, .8), (1, 73, .6), (3, 69, .5)]]
def sec(t):
    for name, a, b in SECT['ranges']:
        if a <= t < b: return name
    return 'full'
b = 0; nfull = 0
while off + b * bar < J['dur']:
    t0 = off + b * bar; root, voic, ar = PROG[b % 4]; s = sec(t0 + .05); ph = b % 4
    if s == 'end':
        put('low', t0, drone(26, 6.0), .9)
        put('strings', t0, hstrings((62, 65, 69, 76), 6.0, .3), 1.0, send=.6)       # Dm(add9) high, unresolved 9th on top
        put('piano', t0, felt(74, .8, 5.0), .5, .15, send=.7); put('piano', t0 + beat * 1.5, felt(76, .5, 4.0), .4, -.15, send=.8)
        put('fx', t0, boom(), .35, send=.4)
        break
    if s == 'full': nfull += 1
    lift = s == 'full' and (nfull // 8) % 2 == 1          # every other 8-bar phrase gets the high string layer + 16th low pulse
    # --- drone + sustained strings ---
    put('low', t0, drone(26 if ph != 1 else 22, bar + 1.2), .7 if s != 'full' else .5)
    if s in ('intro', 'build', 'break', 'question') or lift:
        sv = voic if s != 'break' else (voic[0], voic[2])
        put('strings', t0, hstrings(sv, round(bar + 1.0, 2), .55 if lift else .25), .9 if s != 'break' else .6, send=.5)
    if s == 'full' and not lift:
        put('strings', t0, hstrings((voic[0] - 12, voic[2] - 12), round(bar + 1.0, 2), .2), .6, send=.4)
    # --- pulsing low strings ---
    if s in ('build', 'full'):
        for k in range(16):
            if s == 'build' and k % 2: continue
            if s == 'full' and not lift and k % 2 and not ACC[k]: continue
            m = root + (12 if (k in (6, 14) and s == 'full') else 0)
            put('low', t0 + k * s16, lowstr(m, 1.0 if ACC[k] else .6), .5 if s == 'full' else .4, pan=-.15 + .3 * (k % 2))
    # --- analog arpeggio with dotted-8th echoes ---
    if s == 'full' or (s == 'build' and b % 2):
        for k in range(16):
            if s == 'build' and k % 2: continue
            put('arp', t0 + k * s16, arp(ar[k % 8] + 12, 1.0 if ACC[k] else .55), .14, pan=.35 if k % 2 else -.35, echo=.6)
    # --- felt piano motif ---
    if s in ('intro', 'build', 'question', 'break') or (s == 'full' and not lift and b % 2 == 0):
        g = .3 if s in ('intro', 'question', 'break') else .2
        for bt, m, v in MOTIF[ph]:
            put('piano', t0 + bt * beat, felt(m, v), g, .15, send=.6, echo=.25)
        if s == 'question' or s == 'intro': put('piano', t0, felt(root + 24, .6), .18, -.2, send=.6)
    # --- percussion ---
    if s == 'full':
        put('perc', t0, tom(70, 1.), .55, send=.35)
        put('perc', t0 + 2.5 * beat, tom(70, .7), .38, send=.35)
        if ph == 3: [put('perc', t0 + (3 + i * .25) * beat, tom(95 - 8 * i, .55 + .1 * i), .3, -.2 + .13 * i, send=.4) for i in range(4)]
        if ph in (1, 3): put('perc', t0 + 2 * beat, tom(55, .9), .4, send=.5)
        if lift:
            for k in range(16): put('perc', t0 + k * s16, shaker16(1. if k % 4 == 2 else .5), .03, .4)
    if s in ('build', 'break', 'intro'):
        for k in range(8): put('perc', t0 + k * beat / 2, tick(k % 2 == 0), .1 if k % 2 == 0 else .06, .45)
    if s == 'break':
        put('perc', t0, heartbeat(), .55); put('perc', t0 + .32, heartbeat(), .35)
        put('perc', t0 + 2 * beat, heartbeat(), .4); put('perc', t0 + 2 * beat + .32, heartbeat(), .25)
    b += 1

# booms at the big re-entries, reverse swells into them
for t, d in SECT['swells']: put('fx', t - d, revswell(round(d, 2)), .16, send=.3)
for name, a, _ in SECT['ranges']:
    if name in ('full', 'break'): put('fx', a + .02, boom(), .5 if name == 'full' else .35, send=.4)

# ---------------- mix ----------------
mix = BUS['low'] * .95 + BUS['strings'] * .8 + BUS['arp'] * 1.0 + BUS['piano'] * 1.0 + BUS['perc'] * 1.0 + BUS['fx'] * 1.0
mix = hp(mix, 30)
# dotted-8th ping-pong echo
d = int(.75 * beat * SR); e = np.zeros((2, N)); src = lp(hp(ECHO, 300), 4500)
for k in range(1, 6):
    g = .42 ** k; sh = d * k
    if sh >= N: break
    e[k % 2, sh:] += src.mean(0)[:N - sh] * g
mix += e * .8; SEND += e * .3
# hall reverb (long, dark)
L = int(3.6 * SR); tt = np.arange(L) / SR
ir = rng.standard_normal((2, L)) * np.exp(-tt * 1.9); ir = lp(hp(ir, 200), 5000); ir[:, :int(.03 * SR)] = 0
for dd, a in ((.031, .4), (.047, .3), (.069, .25), (.091, .2)): ir[0, int(dd * SR)] += a; ir[1, int((dd + .006) * SR)] += a
rv = np.stack([fftconvolve(SEND[0], ir[0])[:N], fftconvolve(SEND[1], ir[1])[:N]])
rv *= np.sqrt(np.mean(SEND ** 2) / (np.mean(rv ** 2) + 1e-12)) * .9
mix += rv
# glue + gentle saturation
env = np.sqrt(lp(np.mean(mix ** 2, 0), 3, 1) + 1e-9); lvl = 20 * np.log10(env)
thr = np.percentile(lvl, 70) - 2; gr = np.minimum(0, (thr - lvl) * (1 - 1 / 2.0)); mix *= 10 ** (gr / 20)
mix /= np.max(np.abs(mix)); mix = np.tanh(mix * 1.4) / np.tanh(1.4)
mix = lp(mix, 15000, 2)
fade = np.ones(N); fl = int(1.5 * SR); fade[-fl:] = np.linspace(1, 0, fl) ** 2
mix *= fade; mix /= np.max(np.abs(mix)) / .89
with wave.open(sys.argv[3], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
import os
if os.environ.get('BUSDBG'):
    fq = np.fft.rfftfreq(8192, 1 / SR)
    for name, x in list(BUS.items()) + [('echo', e), ('rv', rv)]:
        m = x.mean(0); fr = np.array([m[i:i + 8192] * np.hanning(8192) for i in range(0, len(m) - 8192, 8192)])
        S = (np.abs(np.fft.rfft(fr, axis=1)) ** 2).mean(0)
        print(name.ljust(8), ' '.join('%6.1f' % (10 * np.log10(S[(fq >= a) & (fq < b_)].sum() + 1e-12)) for a, b_ in [(30, 120), (120, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000)]))
print('ok', DUR)
