"""Original score for the stock-ban explainer, synthesized from scratch (no samples, no licensing).
usage: python music4.py events.json sect.json out.wav
Style: warm lo-fi / documentary groove, 96 BPM with swing, D minor.
  Dm9 -> Bbmaj9 -> Gm9 -> A7(b9)   (a lyrical minor loop with a pull back home)
Instruments: FM electric piano (tine + bark), round sub bass, boom-bap kit with swung hats,
marimba hook, plucked counter-arp, airy pad, tape saturation, plate-style reverb, kick sidechain.
Arrangement follows the story: soft open, groove enters, drops out for "here's the catch",
comes back, then thins out for the closing question and rings out on an unresolved chord."""
import json, sys, wave, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
J = json.load(open(sys.argv[1])); DUR = J['dur'] + 1.5; N = int(DUR * SR)
SECT = json.load(open(sys.argv[2]))
rng = np.random.default_rng(7)
def filt(x, f, kind, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x, axis=-1)
lp = lambda x, f, o=2: filt(x, f, 'low', o)
hp = lambda x, f, o=2: filt(x, f, 'high', o)
bp = lambda x, lo, hi, o=2: filt(x, [lo, hi], 'band', o)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR

# buses: each is stereo; 'duck' buses get kick sidechain
BUS = {k: np.zeros((2, N)) for k in ('keys', 'bass', 'drums', 'lead', 'pad')}
SEND = np.zeros((2, N))
def put(bus, t, sig, g=1., pan=0., send=0.):
    i = int(round(t * SR))
    if i < 0: sig = sig[..., -i:]; i = 0
    if i >= N or sig.shape[-1] == 0: return
    s = sig[..., :N - i] * g
    if s.ndim == 1:
        l, r = np.sqrt(.5 - pan / 2) * 1.414, np.sqrt(.5 + pan / 2) * 1.414; s = np.stack([s * l, s * r])
    BUS[bus][:, i:i + s.shape[1]] += s
    if send: SEND[:, i:i + s.shape[1]] += s * send

# ---------------- instruments ----------------
C = {}
def cache(f):
    def w(*a):
        k = (f.__name__,) + a
        if k not in C: C[k] = f(*a)
        return C[k]
    return w

@cache
def epiano(m, dur, vel):
    """FM electric piano: 1:1 'bark' that mellows as it decays + 14:1 tine ping on the attack; stereo tremolo."""
    t = T(dur + .6); f = mid(m)
    idx = (1.2 + 1.6 * vel) * np.exp(-t * 2.2) + .25
    body = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
    tine = np.sin(2 * np.pi * f * 14.02 * t) * np.exp(-t * 22) * .18 * vel
    env = np.minimum(1, t / .004) * np.exp(-t * (.55 + m / 200)) * np.minimum(1, np.maximum(0, (dur + .6 - t) / .35))
    x = (body + tine) * env
    x = lp(x, 2600 + 1800 * vel)
    trem = .5 * np.sin(2 * np.pi * 4.6 * t)
    return np.stack([x * (1 + .22 * trem), x * (1 - .22 * trem)]) * vel

def chord(t, notes, dur, vel, g=1., send=.25, strum=.012):
    for k, m in enumerate(notes):
        v = vel * (1 - .06 * k) * rng.uniform(.92, 1.05)
        put('keys', t + k * strum + rng.uniform(0, .004), epiano(m, round(dur, 2), round(v, 2)), g * .28, send=send)

@cache
def sub(m, dur):
    t = T(dur); f = mid(m)
    x = np.sin(2 * np.pi * f * t) + .28 * np.sin(4 * np.pi * f * t) + .08 * np.sin(6 * np.pi * f * t)
    x = np.tanh(x * 1.6) / 1.2
    env = np.minimum(1, t / .006) * np.exp(-t * .9) * np.minimum(1, np.maximum(0, (dur - t) / .05))
    return lp(x * env, 900)

@cache
def kick(v=1.):
    t = T(.55)
    x = np.sin(2 * np.pi * (44 * t + 85 / 28 * (1 - np.exp(-t * 28)))) * np.exp(-t * 6.5)
    click = hp(rng.standard_normal(len(t)), 1800) * np.exp(-t * 300) * .2
    return np.tanh((x + click) * 1.5) * v

@cache
def snare(v=1.):
    t = T(.35)
    tone = (np.sin(2 * np.pi * 185 * t) * .7 + np.sin(2 * np.pi * 330 * t) * .3) * np.exp(-t * 28)
    nz = bp(rng.standard_normal(len(t)), 900, 5500) * (np.exp(-t * 22) * .8 + np.exp(-t * 60) * .5)
    return np.tanh((tone * .9 + nz) * 1.2) * v

@cache
def rim(v=1.):
    t = T(.12)
    return (np.sin(2 * np.pi * 1650 * t) * .6 + bp(rng.standard_normal(len(t)), 1500, 5000)) * np.exp(-t * 55) * v

@cache
def hat(v, open_=False):
    t = T(.35 if open_ else .07)
    x = hp(rng.standard_normal(len(t)), 7000, 3)
    x += hp(np.sign(np.sin(2 * np.pi * 3200 * t) + np.sin(2 * np.pi * 4730 * t)), 7000) * .2   # metallic edge
    return x * np.exp(-t * (9 if open_ else 70)) * v

@cache
def shaker(v):
    t = T(.09)
    return bp(rng.standard_normal(len(t)), 5000, 12000) * np.sin(np.pi * t / t[-1]) ** 2 * v

@cache
def marimba(m, v):
    t = T(1.4); f = mid(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 3.2) + .35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 14) \
        + .12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 30)
    return x * np.minimum(1, t / .002) * v

@cache
def pluck(m, v):  # soft synth pluck for the counter-arp
    t = T(.6); f = mid(m)
    saw = sum(np.sin(2 * np.pi * f * h * t) / h for h in range(1, 9))
    cut = 600 + 3400 * np.exp(-t * 12)
    y = np.zeros_like(saw); a = 0.0
    # one-pole sweep filter (vectorized in chunks)
    for s in range(0, len(t), 240):
        e = min(len(t), s + 240); al = 1 - np.exp(-2 * np.pi * cut[s] / SR)
        seg = saw[s:e]; out = np.empty_like(seg)
        for i, v_ in enumerate(seg): a += al * (v_ - a); out[i] = a
        y[s:e] = out
    return y * np.exp(-t * 6) * np.minimum(1, t / .003) * v

@cache
def pad(notes, dur):
    t = T(dur); s = np.zeros((2, len(t)))
    for m in notes:
        for k, d in enumerate((-.09, -.03, .03, .09)):
            f = mid(m) * (1 + d / 100); ph = rng.uniform(0, 6)
            saw = sum(np.sin(2 * np.pi * f * h * t + ph * h) / h for h in range(1, 7))
            s[k % 2] += saw
    s = lp(s, 1400, 2)
    env = np.minimum(1, t / 1.0) * np.minimum(1, np.maximum(0, (dur - t) / .8))
    return s * env / len(notes) / 4

@cache
def swell(dur):
    t = T(dur); x = t / t[-1]
    nz = bp(rng.standard_normal((2, len(t))), 2000, 10000) * x ** 3
    return nz

@cache
def impact():
    t = T(2.5)
    boom = np.sin(2 * np.pi * (38 * t + 40 / 6 * (1 - np.exp(-t * 6)))) * np.exp(-t * 2.2)
    return np.tanh(boom * 1.4)

@cache
def crackle():
    n = N; x = np.zeros(n); idx = rng.integers(0, n, int(DUR * 7)); x[idx] = rng.uniform(-1, 1, len(idx)) * rng.uniform(.2, 1, len(idx))
    x = bp(x, 1500, 9000); hiss = bp(rng.standard_normal(n), 3000, 9000) * .02
    return x * .5 + hiss

# ---------------- harmony / arrangement ----------------
BPM = 96; beat = 60 / BPM; bar = 4 * beat; s16 = beat / 4; SW = s16 * .2   # swing on odd 16ths
DOWN = SECT['down']; off = DOWN - bar
PROG = [  # bass, e-piano voicing, arp notes
    (38, [53, 57, 60, 64], [62, 65, 69, 72, 76, 72, 69, 65]),   # Dm9
    (34, [53, 57, 60, 62], [58, 62, 65, 69, 72, 69, 65, 62]),   # Bbmaj9
    (31, [53, 57, 58, 62], [55, 58, 62, 65, 69, 65, 62, 58]),   # Gm9
    (33, [55, 58, 61, 64], [57, 61, 64, 67, 70, 67, 64, 61]),   # A7(b9)
]
HOOK = {0: [(0, 81), (.5, 77), (1, 76), (1.5, 74), (2.5, 72), (3, 74)],
        1: [(0, 77), (.75, 76), (1.5, 74), (2.5, 69)],
        2: [(0, 74), (.5, 70), (1, 69), (1.5, 67), (3, 69)],
        3: [(0, 73), (1, 76), (2, 79), (3, 76)]}
def sec(t):
    for name, a, b in SECT['ranges']:
        if a <= t < b: return name
    return 'full'
q = lambda k: k * s16 + (SW if k % 2 else 0)
KICKS = []
b = 0; full_count = 0
while off + b * bar < J['dur']:
    t0 = off + b * bar; bass, voic, arp = PROG[b % 4]; s = sec(t0 + .05); ph = b % 4
    if s == 'end':
        chord(t0, [50] + PROG[2][1] + [69], 4.5, .55, 1.2, send=.5, strum=.05)  # Gm9/D - unresolved
        put('bass', t0, sub(38, 4.0), .55); put('pad', t0, pad((50, 57, 62, 65), 5.0), .7, send=.5)
        put('lead', t0 + beat, marimba(74, .5), .35, .2, send=.5); put('lead', t0 + beat * 2.5, marimba(69, .4), .3, -.2, send=.6)
        break
    if s == 'full': full_count += 1
    var = (full_count // 8) % 2 if s == 'full' else 0      # alternate 8-bar textures for motion
    # --- keys ---
    if s in ('intro', 'question', 'break'):
        chord(t0, voic, bar - .1, .42 if s != 'break' else .32, 1.0, send=.45, strum=.03)
    else:
        chord(t0, voic, beat * 1.4, .55, send=.25)
        chord(t0 + q(6), voic, beat * 1.1, .38, send=.25)
        chord(t0 + q(11), voic[1:], beat * 1.2, .32, send=.25)
    # --- pad (break / question / intro) ---
    if s in ('break', 'question', 'intro'):
        put('pad', t0, pad(tuple(v + 12 for v in voic[:3]), bar + .4), .55 if s == 'break' else .35, send=.6)
    # --- bass ---
    if s in ('build', 'full'):
        for k, d in [(0, 1.3), (6, .5), (8, .9), (14, .3)]:
            m = bass + (12 if k == 14 and ph == 3 else 0)
            put('bass', t0 + q(k), sub(m, round(d * beat, 3)), .62 if k == 0 else .5)
    elif s == 'break':
        put('bass', t0, sub(bass, bar * .95), .35)
    # --- drums ---
    if s == 'full':
        for k in (0, 7, 10):
            put('drums', t0 + q(k), kick(), .85 if k == 0 else .62); KICKS.append(t0 + q(k))
        if ph == 3: put('drums', t0 + q(15), kick(.6), .45); KICKS.append(t0 + q(15))
        for k in (4, 12): put('drums', t0 + q(k), snare(), .36, .05, send=.14)
        for k in range(16):
            if k % 2 == 0: put('drums', t0 + q(k), hat(1.0), .10 if k % 4 == 0 else .065, .25)
            elif rng.random() < .55: put('drums', t0 + q(k), hat(.5), .04, .25)
        if ph == 3: put('drums', t0 + q(14), hat(.8, True), .055, .3, send=.1)
        if var:
            for k in range(0, 16, 2): put('drums', t0 + q(k) + s16 * .5, shaker(1.), .035, -.35)
    elif s == 'build':
        put('drums', t0, kick(.8), .55); KICKS.append(t0)
        for k in (4, 12): put('drums', t0 + q(k), rim(), .16, -.15, send=.2)
        for k in range(0, 16, 2): put('drums', t0 + q(k), hat(.8), .055, .25)
    elif s == 'break':
        put('drums', t0, kick(.7), .45); put('drums', t0 + beat * .5, kick(.5), .3)   # heartbeat
        KICKS.append(t0)
        for k in range(0, 16, 4): put('drums', t0 + q(k) + s16 * 2, rim(.6), .07, .3, send=.3)  # tick-tock
    elif s == 'question':
        put('drums', t0, kick(.6), .35); KICKS.append(t0)
    # --- lead: marimba hook (sparse) and counter-arp (variation texture) ---
    if (s == 'full' and (b % 8) in (0, 1)) or s == 'intro' or (s == 'build' and b % 4 in (2, 3)) or s == 'question':
        g = .18 if s == 'full' else .14
        for bt, m in HOOK[ph]: put('lead', t0 + bt * beat + (SW if (bt * 4) % 2 else 0), marimba(m, 1.), g, .15, send=.4)
    if s == 'full' and var:
        for k in range(16):
            if k % 2 == 0 or k in (3, 11): put('lead', t0 + q(k), pluck(arp[k % 8] + 12, 1.), .055, -.4 if k % 4 < 2 else .4, send=.35)
    b += 1

# section accents: swells into big moments, sub impacts on re-entries
for t, d in SECT['swells']: put('pad', t - d, swell(round(d, 2)), .10)
for t in (SECT['ranges'][2][1], SECT['ranges'][4][1]): pass
for name, a, _ in SECT['ranges']:
    if name == 'full': put('bass', a + .06, impact(), .45)

# ---------------- mix ----------------
def sidechain(x, depth=.35, rel=.22):
    g = np.ones(N); tt = np.arange(int(rel * 1.6 * SR)) / SR; shape = 1 - depth * np.exp(-tt / (rel / 3)) * np.minimum(1, tt / .008 + .6)
    for k in KICKS:
        i = int(k * SR)
        if i < 0 or i >= N: continue
        e = min(N, i + len(shape)); g[i:e] = np.minimum(g[i:e], shape[:e - i])
    return x * g
keys = sidechain(BUS['keys'], .28); pad_ = sidechain(BUS['pad'], .4); lead = BUS['lead']
bass = sidechain(BUS['bass'], .45, .16); drums = BUS['drums']
keys = hp(keys, 120); keys = keys + np.stack([np.roll(keys[1], int(.011 * SR)), np.roll(keys[0], int(.007 * SR))]) * .18  # widen
mix = keys * 1.0 + pad_ * .9 + lead * 1.0 + bass * 1.0 + drums * 1.0
mix += crackle()[None, :] * .006

# plate-ish reverb
L = int(2.2 * SR); tt = np.arange(L) / SR
ir = rng.standard_normal((2, L)) * np.exp(-tt * 3.0); ir = lp(hp(ir, 250), 5500); ir[:, :int(.018 * SR)] = 0
for d, a in ((.021, .5), (.033, .4), (.047, .3)): ir[0, int(d * SR)] += a; ir[1, int((d + .004) * SR)] += a
rv = np.stack([fftconvolve(SEND[0], ir[0])[:N], fftconvolve(SEND[1], ir[1])[:N]])
rv *= np.sqrt(np.mean(SEND ** 2) / (np.mean(rv ** 2) + 1e-12)) * .8
mix += rv

# glue: slow RMS compressor, tape saturation, tone
env = np.sqrt(lp(np.mean(mix ** 2, 0), 4, 1) + 1e-9); lvl = 20 * np.log10(env)
thr = np.percentile(lvl, 70) - 2; gr = np.minimum(0, (thr - lvl) * (1 - 1 / 2.2)); mix *= 10 ** (gr / 20)
mix /= np.max(np.abs(mix)); mix = np.tanh(mix * 1.6) / np.tanh(1.6)
mix = lp(hp(mix, 32, 2), 15000, 2)
fade = np.ones(N); fl = int(1.2 * SR); fade[-fl:] = np.linspace(1, 0, fl) ** 2
mix *= fade; mix /= np.max(np.abs(mix)) / .89
with wave.open(sys.argv[3], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
print('ok', DUR)
import os
if os.environ.get('BUSDBG'):
    fq = np.fft.rfftfreq(8192, 1 / SR)
    for name, x in list(BUS.items()) + [('rv', rv), ('crk', crackle()[None, :] * .006)]:
        m = x.mean(0); fr = np.array([m[i:i + 8192] * np.hanning(8192) for i in range(0, len(m) - 8192, 8192)])
        S = (np.abs(np.fft.rfft(fr, axis=1)) ** 2).mean(0)
        print(name.ljust(6), ' '.join('%6.1f' % (10 * np.log10(S[(fq >= a) & (fq < b)].sum() + 1e-12)) for a, b in [(40, 120), (120, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000)]))
