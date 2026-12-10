"""Cartoon-paper SFX for the stock-ban video. usage: python sfx3.py events.json out_fx.wav"""
import json, sys, wave, numpy as np
from scipy.signal import butter, sosfilt
SR = 48000; J = json.load(open(sys.argv[1])); DUR = J['dur']; N = int(DUR * SR); rng = np.random.default_rng(5)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
fx = np.zeros((2, N))
def put(t, s, g, pan=0.):
    i = int(t * SR); s = s / (np.max(np.abs(s)) + 1e-9) * g
    if i < 0: s = s[-i:]; i = 0
    s = s[:max(0, N - i)]
    fx[0, i:i+len(s)] += s * np.sqrt(.5 - pan/2) * 1.414; fx[1, i:i+len(s)] += s * np.sqrt(.5 + pan/2) * 1.414
T = lambda d: np.arange(int(d * SR)) / SR
def scribble(d, rate):
    t = T(max(.08, min(d, 1.2))); n = len(t)
    g = bp(rng.standard_normal(n) * (rng.random(n) > .94), 3500, 11000, 3) + bp(rng.standard_normal(n), 6000, 12000, 3) * .25
    return g * (.35 + .65 * np.abs(np.sin(2*np.pi*rate*t + rng.uniform(0, 6)))**2) * np.minimum(1, t/.015) * np.minimum(1, (t[-1]-t)/.04 + 1e-3)
def flip():
    t = T(.55); n = len(t)
    return bp(rng.standard_normal(n), 500, 6000) * np.sin(np.pi*t/.55)**1.5 * .8 + hp(rng.standard_normal(n)*(rng.random(n) > .985), 2500) * np.exp(-t*4) * 2
def pop():  # soft mouth-pop / bubble
    t = T(.12); f = 300 + 900 * np.exp(-t * 60)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t * 35)
def coin():  # two-tone ding
    t = T(.5); a = np.sin(2*np.pi*1975*t) * (t < .07) + np.sin(2*np.pi*2637*t) * (t >= .07)
    return (a + .3*np.sin(2*np.pi*5274*t)) * np.exp(-np.maximum(0, t - .07) * 9) * np.minimum(1, t/.003)
def steps():  # four soft paper-shoe taps
    out = np.zeros(int(.9 * SR))
    for k in range(4):
        t = T(.08); s = lp(rng.standard_normal(len(t)), 1800) * np.exp(-t * 70) + np.sin(2*np.pi*140*t) * np.exp(-t*50) * .6
        i = int(k * .21 * SR); out[i:i+len(s)] += s * (1 - .15 * k)
    return out
def boing():
    t = T(.6); f = 180 + 60 * np.sin(2*np.pi*14*t) * np.exp(-t*4)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t * 5) * np.minimum(1, t/.004)
def thud(f0):
    t = T(.6)
    return np.sin(2*np.pi*(f0*t + 60/25*(1-np.exp(-t*25)))) * np.exp(-t*9) + lp(rng.standard_normal(len(t)), 1500) * np.exp(-t*35) * .5
def stamp():
    t = T(.5); return thud(90)[:len(t)] + bp(rng.standard_normal(len(t)), 800, 4000) * np.exp(-t*45) * .7
def gavel():  # wooden knock + room
    t = T(.7); n = len(t); s = sum(np.sin(2*np.pi*f*t) * np.exp(-t*d) for f, d in ((420, 30), (1130, 45), (2300, 70)))
    return s + bp(rng.standard_normal(n), 600, 5000) * np.exp(-t*80) * 1.5 + np.pad(thud(70), (0, n))[:n] * .5
def clap():  # small crowd of claps
    out = np.zeros(int(1.4 * SR))
    for _ in range(40):
        t = T(.05); s = bp(rng.standard_normal(len(t)), 900, 5000) * np.exp(-t*90)
        i = int(rng.uniform(0, 1.25) * SR); out[i:i+len(s)] += s * rng.uniform(.4, 1)
    return out * np.minimum(1, np.linspace(3, 0, len(out)))
def click():
    t = T(.04); return bp(rng.standard_normal(len(t)), 2500, 9000) * np.exp(-t*200) + np.sin(2*np.pi*1800*t)*np.exp(-t*150)*.5
def tick():
    out = np.zeros(int(1.0 * SR))
    for k in range(4): s = click(); i = int(k*.25*SR); out[i:i+len(s)] += s * (.8 if k % 2 else 1)
    return out
def count(d):  # rolling counter ticks
    d = max(.4, min(d, 1.0)); out = np.zeros(int(d * SR) + 4000); k = 0; tt = 0
    while tt < d: s = click(); i = int(tt*SR); out[i:i+len(s)] += s; tt += .035 + .06 * (tt/d)**2; k += 1
    return out
def grow(d):  # rising whoosh + tone
    t = T(max(.3, min(d, 1.4))); n = len(t); x = t / t[-1]
    return bp(rng.standard_normal(n), 1200, 7000) * x**2 * .6 + np.sin(2*np.pi*np.cumsum(300 + 500*x)/SR) * x**2 * .25
for key, e in J['ev'].items():
    k = e['kind']; t0 = e['t0']; d = e['t1'] - t0; pan = rng.uniform(-.3, .3)
    if k == 'draw': put(t0, scribble(d, 5), .022, pan)       # very faint: no visible pencil
    elif k == 'write': put(t0, scribble(d, 9), .018, pan)
    elif k == 'flip': put(t0, flip(), .28)
    elif k == 'pop': put(t0, pop(), .20, pan)
    elif k == 'coin': put(t0, coin(), .14, pan)
    elif k == 'steps': put(t0, steps(), .16, pan)
    elif k == 'boing': put(t0, boing(), .18)
    elif k == 'stamp': put(t0, stamp(), .42)
    elif k == 'gavel': put(t0, gavel(), .45)
    elif k == 'clap': put(t0, clap(), .20)
    elif k == 'click': put(t0, click(), .18, pan)
    elif k == 'tick': put(t0, tick(), .16)
    elif k == 'count': put(t0, count(d), .14)
    elif k == 'grow': put(t0, grow(d), .20)
for s in J['cards']: put(s, lp(rng.standard_normal(int(.3*SR)), 900) * np.exp(-T(.3)*40), .10, .3)
fx = np.clip(fx, -1, 1)
with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((fx.T*32767).astype(np.int16).tobytes())
