"""Every sound on the site, written as code. Nothing is sampled or borrowed.
python3 world-src/sound/make.py [name ...]   needs numpy, scipy and ffmpeg. Writes ../../sound/*.mp3 and sprite.json
Loops are drawn on a circle: notes that ring past the end carry on at the start, and the reverb wraps too, so there is no seam to hear."""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, sosfiltfilt
SR = 44100; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../sound'); TAU = 2 * np.pi; R = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12); n_ = lambda s: int(round(s * SR)); tt = lambda s: np.arange(n_(s)) / SR; db = lambda d: 10 ** (d / 20)
def band(x, lo, hi, order=2, kind='band'): return sosfilt(butter(order, [lo, hi] if kind == 'band' else (lo or hi), kind, fs=SR, output='sos'), x, axis=0)
low = lambda x, f, o=2: band(x, None, f, o, 'low'); high = lambda x, f, o=2: band(x, f, None, o, 'high')
noise = lambda s: R.standard_normal(n_(s)); fade = lambda x, a=.004, b=.01: x * np.minimum(1, np.minimum((np.arange(len(x)) + 1) / (a * SR), (len(x) - np.arange(len(x))) / (b * SR)))
def circ(x, f): # filter or shape a loop without making a seam: run it on three copies and keep the middle
    L = len(x); return f(np.concatenate([x, x, x]))[L:2 * L]

# ---- instruments
def pluck(f, dur, bright=.5, decay=.996, buzz=0.): # a struck double string (santoor), or with buzz, a sitar-like one
    out = 0
    for det, g in ((1, .55), (1.0024, .45)):
        N = SR / (f * det); c = float(np.clip(.5 * (150 / f) ** .8, .04, .5)); k = int(N - c); fr = N - c - k; ex = np.zeros(n_(dur)); b = low(R.uniform(-1, 1, k), 1200 + 9000 * bright, 1); ex[:k] = b - b.mean(); a = np.zeros(k + 3); a[0] = 1; g2 = 10 ** (-3 / (f * det * (1.1 + 260 * (decay - .99)))); a[k] -= g2 * (1 - c) * (1 - fr); a[k + 1] -= g2 * ((1 - c) * fr + c * (1 - fr)); a[k + 2] -= g2 * c * fr; out = out + g * lfilter([1], a, ex)
    if buzz: out = out + buzz * high(np.tanh(out * 5) * .25, 1800)
    return fade(out / (np.abs(out).max() + 1e-9), .001, .08)
def flute(notes, dur): # bansuri: breathy, slides between notes. notes = [(start, midi, length)]
    N = n_(dur); f = np.zeros(N); a = np.zeros(N); last = None
    for s, m, l in notes:
        i, j = n_(s), min(N, n_(s + l)); t = np.arange(j - i) / SR; g = min(.11, l * .3); start = last if last is not None and s - prev < .12 else m - .6; p = m + (start - m) * np.exp(-t / (g * .35)); p = p + .16 * np.sin(TAU * 5.1 * t) * np.clip((t - .28) / .5, 0, 1); f[i:j] = hz(p); e = np.minimum(1, t / .07) * np.minimum(1, (l - t) / .12) * (.86 + .14 * np.sin(np.pi * np.clip(t / l, 0, 1))); a[i:j] = np.maximum(a[i:j], np.clip(e, 0, 1)); last, prev = m, s + l
    f[f == 0] = 300; a = sosfiltfilt(butter(1, 18, 'low', fs=SR, output='sos'), a); ph = np.cumsum(TAU * f / SR); x = np.sin(ph) + .28 * np.sin(2 * ph) * a + .1 * np.sin(3 * ph) * a ** 2 + .03 * np.sin(4 * ph); br = band(R.standard_normal(N), 900, 5200) * .12; return (x * .6 + br * (1 + .5 * np.sin(ph))) * a
def pad(midis, dur, dark=900, w=.5): # warm stereo pad
    t = tt(dur); out = np.zeros((len(t), 2))
    for m in midis:
        for c in (0, 1):
            for d in (-.06, .05):
                f = hz(m + d + (.03 if c else -.03)); ph = R.uniform(0, TAU)
                for h in range(1, 8):
                    if f * h < 6000: out[:, c] += np.sin(TAU * f * h * t + ph * h) / h ** 1.25 / (1 + (f * h / dark) ** 2) * (1 + .25 * np.sin(TAU * (.13 + .05 * h) * t + ph))
    e = np.minimum(1, t / (dur * .28)) * np.minimum(1, (dur - t) / (dur * .34)); return out / len(midis) * (np.sin(e * np.pi / 2) ** 2)[:, None] * w
def keys(f, dur, g=1.): t = tt(dur); return fade(np.sin(TAU * f * t + 1.1 * np.exp(-t * 5) * np.sin(TAU * f * 2 * t) + .35 * np.exp(-t * 18) * np.sin(TAU * f * 9 * t)) * np.exp(-t * 1.7) * g, .003, .1)
def bell(f, dur, inh=(1, 2.01, 2.83, 4.1, 5.43), dec=2.2): t = tt(dur); return fade(sum(np.sin(TAU * f * k * t + i) * np.exp(-t * dec * (1 + i * .7)) / (1 + i * .9) for i, k in enumerate(inh)), .001, .1)
def ge(f=82, dur=.55): t = tt(dur); p = f * (1 + .42 * np.exp(-((t - .05) / .09) ** 2) * (t > .0) - .12 * np.exp(-t * 30)); return fade(np.sin(np.cumsum(TAU * p / SR)) * np.exp(-t * 7.5) + low(noise(dur), 900) * np.exp(-t * 130) * .9, .001, .05) # bass drum of the tabla, with its rising "ghe"
def na(f=293.7, dur=.5, ring=1.): t = tt(dur); return fade(sum(a * np.sin(TAU * f * k * t + k) * np.exp(-t * d / ring) for k, a, d in ((1, .25, 16), (2, 1, 9), (3, .7, 11), (4, .28, 17), (5.02, .14, 24))) * .5 + high(noise(dur), 2500) * np.exp(-t * 230) * .5, .0005, .05)
def ti(dur=.12): t = tt(dur); return fade(band(noise(dur), 900, 3800) * np.exp(-t * 60) * .9 + np.sin(TAU * 520 * t) * np.exp(-t * 70) * .25, .0005, .02)
def shaker(dur=.09, g=1.): t = tt(dur); return band(noise(dur), 5200, 11000) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2 * g
def ring(dur=.7): f = R.uniform(2600, 5200); return bell(f, dur, (1, 1.47, 2.09, 2.56), 7) # one little truck chain

# ---- a loop to place sounds on
class Loop:
    def __init__(s, dur): s.L = n_(dur); s.d = dur; s.x = np.zeros((s.L, 2)); s.wet = np.zeros((s.L, 2))
    def put(s, at, x, g=1., pan=0., wet=.2):
        if x.ndim == 1: a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.25
        i = (n_(at) + np.arange(len(x))) % s.L; np.add.at(s.x, i, x * g); np.add.at(s.wet, i, x * g * wet) if wet else None
    def bed(s, x, g=1.): s.x += (x[:, None] if x.ndim == 1 else x) * g
    def hiss(s, lo, hi, mod=None): # endless noise: made in the frequency domain, so its end meets its start
        f = np.fft.rfftfreq(s.L, 1 / SR); m = 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 4) / np.sqrt(1 + (f / hi) ** 4); o = np.stack([np.fft.irfft(m * np.exp(1j * R.uniform(0, TAU, len(f))), s.L) for _ in (0, 1)], 1); o /= o.std(); return o if mod is None else o * mod[:, None]
    def wave(s, *parts): t = np.arange(s.L) / s.L; return sum(a * np.sin(TAU * (k * t + p)) for k, a, p in parts) # slow movement that repeats with the loop
    def done(s, size=2.2, dark=3800):
        t = tt(size); ir = np.stack([low(R.standard_normal(len(t)), dark, 1) for _ in (0, 1)], 1) * np.exp(-t * 6.9 / size)[:, None] * np.minimum(1, t / .012)[:, None]; ir = high(ir, 180, 1); ir /= np.sqrt((ir ** 2).sum(0)); r = np.zeros((s.L, 2)); np.add.at(r, np.arange(len(ir)) % s.L, ir); return s.x + np.fft.irfft(np.fft.rfft(s.wet, axis=0) * np.fft.rfft(r, axis=0), s.L, axis=0)

# ---- music: 84 beats a minute, D Dorian with a Kafi-like colour, eight-beat keherwa groove
BEAT = 60 / 84; BAR = 4 * BEAT
CH = [([50, 57, 62, 65, 69, 76], 38), ([50, 57, 60, 65, 69, 72], 38), ([53, 57, 60, 64, 69, 72], 41), ([55, 59, 62, 67, 69, 74], 43), ([50, 57, 62, 65, 69, 76], 38), ([48, 55, 60, 64, 67, 74], 36), ([53, 57, 60, 64, 67, 72], 41), ([45, 57, 60, 64, 67, 71], 45)]
def island():
    s = Loop(BAR * 32)
    for b in range(32):
        c, root = CH[b % 8]; sec = b // 8; T = b * BAR; s.put(T - .25, pad(c[:5], BAR + 1.5, [900, 1250, 1500, 800][sec]), .17, wet=.5)
        for k, (at, l) in enumerate(((0, 1.4), (1.5, .45), (2.5, 1.3))): # bass
            if sec != 3 or k == 0: t = tt(l * BEAT); f = hz(root + (7 if k == 1 else 0)); s.put(T + at * BEAT, fade(np.tanh(1.4 * np.sin(TAU * f * t) + .3 * np.sin(TAU * 2 * f * t)) * np.exp(-t * 1.5), .008, .06), .17, wet=.03)
        pat = [(0, 2), (.5, 3), (1, 4), (1.75, 3), (2.5, 5), (3, 3), (3.5, 4)] if b % 2 == 0 else [(0, 1), (.75, 3), (1.5, 4), (2, 2), (2.75, 5), (3.25, 3)]
        for i, (at, d) in enumerate(pat): s.put(T + at * BEAT + R.uniform(-.006, .009), keys(hz(c[d]), 1.6), .10 * R.uniform(.75, 1.05), pan=-.45 + .15 * i, wet=.4); s.put(T + at * BEAT + .004, pluck(hz(c[d] + 12), 1.1, .5, .994), .035, pan=.45 - .15 * i, wet=.5)
        # keherwa: dha ge na ti | na ka dhi na
        full = sec in (1, 2); g = [.55, .85, 1, .4][sec]; e = BEAT / 2
        for k, st in enumerate(('dha', 'ge', 'na', 'ti', 'na', 'ka', 'dhi', 'na')):
            h = T + k * e + R.uniform(-.005, .007) + (.018 if k % 2 else 0); v = g * R.uniform(.82, 1.04)
            if st in ('dha', 'dhi'): s.put(h, ge(80 if st == 'dha' else 88), .25 * v, .12, .07); s.put(h, na(293.7, ring=1.3), .10 * v, -.16, .2)
            elif st == 'ge' and full: s.put(h, ge(92, .4), .13 * v, .12, .06)
            elif st == 'na': s.put(h, na(293.7), .11 * v, -.16, .22)
            elif full: s.put(h, ti(), .075 * v, -.05, .15)
        if b % 4 == 3 and sec != 3: # a small fill on the way round
            for k, v in enumerate((.5, .6, .7, .9)): s.put(T + BAR - BEAT + k * BEAT / 4, na(293.7 if k % 2 == 0 else 330, .3), .08 * v, -.16, .25)
        for k in range(8): s.put(T + k * e + .02 * (k % 2), shaker(g=1 if k % 2 else .5), [.008 + .002 * (b % 8), .026, .026, .006][sec], .5, .12)
    q = lambda seq, at: [(at + a * BEAT, m, l * BEAT) for a, m, l in seq]
    A = [(0, 69, 1.5), (1.5, 72, .5), (2, 74, 2.6), (5, 72, .5), (5.5, 69, 1), (6.5, 67, .5), (7, 69, 1), (8, 65, 1.5), (9.5, 67, .5), (10, 69, 2.2), (13, 67, .5), (13.5, 64, .5), (14, 62, 1.9), (16, 65, 1), (17, 67, 1), (18, 69, 1.4), (19.5, 72, .5), (20, 67, 2.7), (23, 64, .5), (23.5, 65, .5), (24, 69, 1), (25, 67, .5), (25.5, 65, .5), (26, 64, 1.5), (28, 62, 3.4)]
    s.put(BAR * 8, flute(q(A, 0), BAR * 8 + .5), .17, .18, .55); C = [(0, 74, 2.8), (4, 72, 1), (5, 69, 2.5), (16, 69, 1), (17, 72, 1), (18, 74, 1), (19, 77, 2.2), (22, 74, 1.6), (28, 69, 3.2)]; s.put(BAR * 24, flute(q(C, 0), BAR * 8 + .5), .145, -.1, .75)
    B = [(0, 74), (.5, 77), (1, 76), (1.5, 74), (2.5, 72), (3, 74), (5, 69), (5.5, 72), (6, 74), (7, 72), (7.25, 69), (8, 72), (8.5, 69), (9, 67), (10, 69), (11, 65), (12, 67), (12.5, 69), (13, 71), (14, 74), (16, 81), (16.5, 77), (17, 76), (17.5, 74), (18.5, 72), (19, 74), (20, 76), (20.5, 74), (21, 72), (22, 67), (24, 69), (24.5, 72), (25, 69), (25.5, 67), (26, 65), (27, 64), (28, 62), (28.75, 64), (29.5, 69), (31, 72), (31.5, 69)]
    for a, m in B: s.put(BAR * 16 + a * BEAT, pluck(hz(m), 1.9, .62, .9965, .22), .15, .3, .4); s.put(BAR * 16 + a * BEAT + .045, pluck(hz(m - 12), 1.4, .4, .995), .05, .3, .3)
    for b, m in ((0, 86), (3, 81), (5, 79), (24, 81), (27, 83), (30, 88)): s.put(b * BAR + BEAT * 2, pluck(hz(m), 2.6, .8, .998), .055, -.4, .8)
    x = s.done(2.8, 5200); return x + .55 * circ(x, lambda y: high(y, 2200, 1)) - .3 * circ(x, lambda y: band(y, 170, 420, 1)), 'music', 80
def portal(): # the fantasy layer: a drone, distant voices and glass
    s = Loop(BAR * 12); L = s.L; t = np.arange(L) / SR
    for m, g in ((38, .16), (45, .12), (50, .08), (57, .04)): f = round(hz(m) * s.d) / s.d; s.bed(np.stack([np.sin(TAU * f * t + c) * (1 + .3 * np.sin(TAU * (2 + m % 3) * t / s.d + c)) for c in (0, 1.1)], 1), g)
    for b, c in enumerate(([62, 65, 69, 76], [60, 65, 70, 74], [58, 65, 69, 74], [57, 64, 69, 73])): # a darker cousin of the island's chords
        x = pad([m for m in c], BAR * 3 + 3.5, 1500, 1.); x = band(x, 450, 1150, 1) * 1.4 + band(x, 2300, 3200, 1) * .9; s.put(b * BAR * 3 - 1, x, .42, wet=1.)
    for i, (at, m) in enumerate(((1, 86), (2.5, 81), (3.5, 89), (7, 88), (10, 82), (11, 86), (13.5, 89), (17, 81), (19, 93), (20, 88), (24, 82), (25.5, 86), (28, 94), (31, 89), (34, 85), (36.5, 88), (38, 81), (40, 93), (44, 85), (46, 86))): s.put(at * BEAT, bell(hz(m), 3.4, dec=1.5), .035, [-.7, .6, -.3, .8, .1][i % 5], 1.)
    s.bed(s.hiss(300, 900, 1 + .6 * s.wave((3, 1, 0), (5, .4, .3))), .012); return s.done(4.5, 5200), 'bed', 72

# ---- places
def sea():
    s = Loop(24.); w = np.clip(.5 + .5 * s.wave((3, .7, 0), (4, .45, .37), (7, .2, .1)), 0, 1); s.bed(s.hiss(120, 620, .35 + .75 * w ** 2), .09); s.bed(s.hiss(1500, 5200, np.roll(w, n_(.5)) ** 4), .035)
    for at, n, f, p in ((1.3, 3, 3100, -.6), (4.8, 2, 2600, .5), (8.1, 5, 3700, .2), (11.7, 2, 2900, -.8), (14.2, 3, 3300, .7), (18.9, 4, 3600, -.3), (21.6, 2, 2500, .3)): # birds
        for k in range(n): d = .09; t = tt(d); s.put(at + k * .15 + R.uniform(0, .02), np.sin(np.cumsum(TAU * (f + 900 * np.sin(np.pi * t / d * 1.4) + k * 60) / SR)) * np.sin(np.pi * t / d) ** 2, .014, p, 1.2)
    return s.done(1.8), 'bed', 64
def night():
    s = Loop(16.); w = np.clip(.5 + .5 * s.wave((2, .7, 0), (3, .45, .37)), 0, 1); s.bed(s.hiss(120, 560, .3 + .6 * w ** 2), .06); t = np.arange(s.L) / SR
    for f, rate, g, p, ph in ((4380, 14, .014, -.6, 0), (4710, 11, .011, .65, .4), (3950, 17, .007, .1, .7)): am = np.clip(np.sin(TAU * rate * t), 0, 1) ** 2 * np.clip(s.wave((8, 1, ph), (5, .4, ph)), 0, 1); x = np.sin(TAU * round(f * 16) / 16 * t) * am; a = (p + 1) * np.pi / 4; s.bed(np.stack([x * np.cos(a), x * np.sin(a)], 1), g * 1.3)
    for at, m, p in ((3.2, 64, .4), (9.7, 62, -.5)): # a far owl
        for k, d in enumerate((.18, .5)): t2 = tt(d); s.put(at + k * .42, np.sin(TAU * hz(m) * t2) * np.sin(np.pi * t2 / d), .012, p, 1.5)
    return s.done(2.4), 'bed', 56
def uptime(): # a server room with a heartbeat
    s = Loop(BEAT * 24); t = np.arange(s.L) / SR
    for f, g in ((73.4, .06), (110, .035), (146.8, .03), (220.2, .012), (293.7, .01)): f = round(f * s.d) / s.d; s.bed(np.stack([np.sin(TAU * f * t), np.sin(TAU * f * t + .8)], 1) * (1 + .12 * s.wave((5, 1, 0)))[:, None], g)
    s.bed(s.hiss(350, 1500), .02)
    for b in range(0, 24, 4): s.put(b * BEAT, keys(hz(86), .5), .05, -.3, .6); s.put(b * BEAT + .16, keys(hz(81), .5), .03, -.3, .6)
    for i in range(34): s.put(R.uniform(0, s.d), np.sin(TAU * R.choice([1174.7, 1568, 1760, 2349.3]) * tt(.035)) * np.hanning(n_(.035)), .012, R.uniform(-.9, .9), .5)
    return s.done(1.2), 'bed', 56
def safeops(): # a calm factory yard
    s = Loop(BEAT * 24); s.bed(s.hiss(60, 240, 1 + .25 * s.wave((24, 1, 0))), .05); s.bed(s.hiss(800, 2600, np.clip(s.wave((6, 1, .2)), 0, 1) ** 3), .016)
    for b, f, p in ((0, 620, -.5), (3, 540, .4), (8, 660, -.2), (11.5, 480, .6), (16, 620, -.5), (19, 540, .4), (21, 720, .1)): s.put(b * BEAT, bell(f, 1.4, (1, 1.52, 2.43, 3.31), 6), .045, p, .9)
    for b in (5, 14): # an air brake, and a lift moving
        t = tt(.7); s.put(b * BEAT, high(noise(.7), 2500) * np.exp(-t * 6), .025, .5, .5); t = tt(1.8); s.put((b + 1) * BEAT, np.sin(np.cumsum(TAU * (96 + 22 * np.sin(np.pi * t / 1.8)) / SR)) * np.sin(np.pi * t / 1.8) * (1 + .4 * np.sin(TAU * 19 * t)), .035, .2, .5)
    return s.done(1.6), 'bed', 56
def skycast(): # a hilltop: turning cups, a radar ping, thin wind
    s = Loop(20.); w = .5 + .5 * np.clip(s.wave((2, .6, 0), (3, .5, .4), (7, .2, .2)), -1, 1); s.bed(s.hiss(260, 800, .3 + w), .03); s.bed(s.hiss(900, 1500, w ** 3), .012)
    for at in (0, 5, 10, 15): s.put(at, bell(1174.7, 2.6, (1, 2, 3.01), 1.9), .04, -.4, 1.2); s.put(at + .55, bell(1174.7, 2., (1, 2), 2.4), .013, .5, 1.4)
    for k in range(60): s.put(k / 3 + .02 * np.sin(k), shaker(.05), .012 * (.5 + .5 * w[int(k / 60 * s.L)]), .6, .2)
    return s.done(2.6), 'bed', 56
def budgify(): # a fairground: a crowd, coins, a dholak over the hill
    s = Loop(BEAT * 24)
    for v in range(16): # voices without words: a buzz through moving vowels
        f0 = R.uniform(105, 230); at = R.uniform(0, s.d)
        for k in range(R.integers(4, 9)): d = R.uniform(.12, .3); t = tt(d); f = f0 * R.uniform(.88, 1.2) * (1 + .06 * np.sin(np.pi * t / d)); b = np.sum([np.sin(h * np.cumsum(TAU * f / SR)) / h for h in range(1, 14)], 0); F = R.choice([420, 560, 700]); x = band(b, F * .8, F * 1.25, 1) + .4 * band(b, F * 2.1, F * 2.7, 1); s.put(at, x * np.hanning(len(x)), .03, R.uniform(-.8, .8), .9); at += d + R.uniform(.02, .12)
    for b in range(0, 24, 2): s.put(b * BEAT, ge(96, .35), .05, .45, .8); s.put((b + .75) * BEAT, na(330, .25), .02, .45, .8); s.put((b + 1.5) * BEAT, na(330, .25), .025, .45, .8)
    for at in (1.6, 1.68, 6.9, 10.2, 10.27, 10.36, 15.4): s.put(at, bell(R.uniform(3000, 4300), .6, (1, 1.6, 2.4), 8), .022, -.4, .5)
    for i, m in enumerate((74, 76, 77, 81, 79, 77, 76, 72, 74, 69, 72, 74)): s.put((i * 2 + .5) * BEAT, keys(hz(m + 12), .9), .017, -.55, 1.) # a far carousel
    return s.done(1.5), 'bed', 64
def wind(): s = Loop(18.); w = np.clip(.5 + .5 * s.wave((2, .55, 0), (3, .5, .3), (5, .3, .7)), 0, 1); s.bed(s.hiss(110, 420, .35 + .8 * w), .09); s.bed(s.hiss(520, 760, w ** 2), .05); s.bed(s.hiss(1400, 3800, w ** 3), .012); return s.done(1.2), 'bed', 56
def rain():
    s = Loop(14.); s.bed(s.hiss(900, 7000, 1 + .12 * s.wave((3, 1, 0), (5, .6, .4))), .045); s.bed(s.hiss(250, 700), .02)
    for i in range(420): f = R.uniform(900, 4200); d = R.uniform(.012, .04); t = tt(d); s.put(R.uniform(0, s.d), np.sin(np.cumsum(TAU * f * (1 + 2.2 * t) / SR)) * np.exp(-t * 130), R.uniform(.006, .035), R.uniform(-1, 1), .25)
    return s.done(.9, 6500), 'bed', 64
def engine(): # one second of a small diesel at idle. The site plays it faster as the truck speeds up
    s = Loop(1.2); f0 = 25.; t = np.arange(s.L) / SR; cyc = (t * f0) % 1; x = sum(np.sin(TAU * f0 * h * t + h * h * .7) * a for h, a in ((1, .5), (2, 1), (3, .42), (4, .7), (5, .2), (6, .34), (8, .2), (10, .24), (12, .2), (16, .16), (20, .12), (26, .08), (34, .05))); x = np.tanh(x * .9); knock = s.hiss(700, 2600)[:, 0] * np.exp(-cyc * 9) * (1 + .3 * ((t * f0).astype(int) % 4 == 0)); x = x * (1 + .06 * s.wave((5, 1, 0), (9, .6, .3))) + knock * .3; x = circ(x, lambda y: high(low(y, 3200, 1), 85, 1)); s.bed(np.stack([x, np.roll(x, 14)], 1), .2); return s.done(.3), 'bed', 56
def turbo(): s = Loop(3.); t = np.arange(s.L) / SR; s.bed(s.hiss(500, 2400, 1 + .1 * s.wave((6, 1, 0))), .07); s.bed(s.hiss(3500, 8000), .015); s.bed(np.sin(TAU * 880 * t + 2 * np.sin(TAU * 4 * t)) * (1 + .3 * np.sin(TAU * 2 * t)), .008); return s.done(.5), 'bed', 48
def chains():
    s = Loop(4.)
    for i in range(64): s.put(R.uniform(0, 4), ring(.5), R.uniform(.01, .045), R.uniform(-.7, .7), .15)
    return s.done(.6), 'bed', 56

# ---- one-shots, all in one file
def shot(dur): return Loop(dur + 6)
def cut(s, dur, size=1.4): x = s.done(size)[:n_(dur)]; return x * np.minimum(1, (len(x) - np.arange(len(x))) / (SR * min(.3, dur * .4)))[:, None]
def fx():
    o = {}
    s = shot(1); s.put(0, keys(hz(81), .12), .16, 0, .15); o['tick'] = cut(s, .25, .4)
    s = shot(1); [s.put(i * .05, pluck(hz(m), .9, .6), .13, -.2 + i * .2, .35) for i, m in enumerate((62, 69, 74))]; o['open'] = cut(s, 1.1)
    s = shot(1); [s.put(i * .05, pluck(hz(m), .7, .4), .1, .2 - i * .2, .3) for i, m in enumerate((74, 69, 62))]; o['close'] = cut(s, .9)
    s = shot(1); t = tt(.22); s.put(0, band(noise(.22), 1200, 5200) * np.sin(np.pi * t / .22) ** 1.5, .05, 0, .2); s.put(.09, keys(hz(74), .5), .11, -.2, .4); s.put(.16, keys(hz(81), .5), .11, .2, .4); o['map'] = cut(s, .9)
    s = shot(1); s.put(0, keys(hz(86), .3), .11, 0, .3); s.put(.06, keys(hz(81), .25), .05, 0, .3); o['pin'] = cut(s, .5)
    s = shot(2); d = .62; t = tt(d); k = t / d; ph = np.cumsum(TAU * (180 + 1500 * k ** 2.4) / SR); s.put(0, (np.sin(ph) + .4 * np.sin(2.01 * ph)) * k ** 1.6 * np.minimum(1, (1 - k) * 12), .1, 0, .6); s.put(0, band(noise(d), 700, 5200) * k ** 2.2 * np.minimum(1, (1 - k) * 12), .07, 0, .6); [s.put(.6 + i * .055, bell(hz(m), 1.7, dec=2.4), .06, -.6 + i * .3, 1.) for i, m in enumerate((74, 77, 81, 84, 88))]; s.put(.6, ge(60, .7), .2, 0, .2); o['teleport'] = cut(s, 2.4, 2.4)
    s = shot(1); d = .75; t = tt(d); k = t / d; s.put(0, band(noise(d), 350, 3600) * np.sin(np.pi * k ** .55) ** 1.4, .12, 0, .2); s.put(0, np.sin(np.cumsum(TAU * (90 + 190 * k) / SR)) * np.sin(np.pi * k ** .6), .13, 0, .1); [s.put(R.uniform(0, .3), ring(), .035, R.uniform(-.6, .6), .2) for _ in range(6)]; o['boost'] = cut(s, 1.)
    s = shot(1); t = tt(.35); s.put(0, np.sin(np.cumsum(TAU * (120 * np.exp(-t * 9) + 46) / SR)) * np.exp(-t * 15), .34, 0, .08); s.put(0, low(noise(.35), 1400) * np.exp(-t * 34), .22, 0, .1); [s.put(.02 + R.uniform(0, .12), ring(), .035, R.uniform(-.5, .5), .2) for _ in range(5)]; o['bump'] = cut(s, .7, .5)
    s = shot(1); t = tt(.16); s.put(0, np.sin(np.cumsum(TAU * (330 * np.exp(-t * 14) + 120) / SR)) * np.exp(-t * 34), .22, 0, .12); s.put(0, band(noise(.16), 600, 2600) * np.exp(-t * 70), .1, 0, .1); o['cone'] = cut(s, .35, .4)
    s = shot(1); t = tt(.3); s.put(0, sum(np.sin(TAU * f * t + f) * np.exp(-t * q) for f, q in ((182, 22), (297, 30), (512, 44), (830, 60))), .12, 0, .15); s.put(0, band(noise(.3), 400, 3000) * np.exp(-t * 48), .12, 0, .1); o['crate'] = cut(s, .5, .4)
    s = shot(2); [s.put(i * .09, pluck(hz(m), 1.8, .7, .997, .15), .12, -.4 + i * .25, .6) for i, m in enumerate((62, 69, 74, 77))]; o['arrive'] = cut(s, 1.9, 2)
    s = shot(1); [s.put(i * .17, keys(hz(m), .4), .12, 0, .3) for i, m in enumerate((77, 72))]; o['fail'] = cut(s, .8)
    s = shot(1); [s.put(i * .11, keys(hz(m), .7), .12, 0, .4) for i, m in enumerate((69, 74, 81))]; o['good'] = cut(s, 1.2)
    s = shot(5); d = 4.6; t = tt(d); s.put(0, low(noise(d), 160, 2) * (np.exp(-t * 1.1) * np.minimum(1, t / .05)) * (1 + .6 * np.sin(TAU * 1.7 * t) * np.sin(TAU * .6 * t)), 1.1, -.2, .4); s.put(.02, low(noise(.6), 900) * np.exp(-tt(.6) * 7), .16, .2, .6); o['thunder'] = cut(s, 4.8, 3)
    return o

# ---- the opening: the noise follows the name. depth() is the same curve gate.js uses to move it
T0, T1 = .20, 1.50 # the name leans in until T0, then falls away and lands at T1
def depth(t): # 0 = close, 1 = in its place; a little below 0 while it leans in
    t = np.asarray(t, float); u = np.clip((t - T0) / (T1 - T0), 0, 1); lean = -.09 * np.sin(np.pi / 2 * np.clip(t / T0, 0, 1)) ** 2; k = 1 - (1 - u ** 1.75) ** 3.4; return lean + (1 - lean) * k
def whoosh():
    s = Loop(9.); d = 1.75; t = tt(d); v = np.gradient(depth(t), 1 / SR); sp = np.clip(v, 0, None); sp = low(sp / sp.max(), 14, 1); sp /= sp.max(); pre = np.clip(t / T0, 0, 1) ** 2 * (t < T0 + .12) * np.clip((T0 + .12 - t) / .12, 0, 1)
    for c, (o, w) in enumerate(((.9, -1), (1.1, 1))): # two moving bands of air, one per ear, brightest when the name moves fastest
        x = np.zeros(len(t)); H = 1024; N = noise(d + .1); win = np.hanning(H)
        for i in range(0, len(t) - H, H // 4): f = (240 + 3000 * sp[i + H // 2] ** .8) * o; X = np.fft.rfft(N[i:i + H] * win); q = np.fft.rfftfreq(H, 1 / SR); x[i:i + H] += np.fft.irfft(X * np.exp(-(np.log((q + 1) / f) / .62) ** 2)) * win / 1.5
        x *= sp ** 1.15 + .12 * pre; st = np.zeros((len(x), 2)); st[:, c] = x; st[:, 1 - c] = x * .35; s.put(0, st, .75, wet=.35)
    s.put(0, np.sin(np.cumsum(TAU * (150 - 105 * np.clip(depth(t), 0, 1)) / SR)) * (sp * .8 + .2 * pre), .3, 0, .05) # the weight falling away
    t = tt(1.1); L = T1 - .16; s.put(L, np.sin(np.cumsum(TAU * (58 * np.exp(-t * 6) + 41) / SR)) * np.exp(-t * 5), .3, 0, .1) # it lands
    for i, (m, p) in enumerate(((50, -.3), (62, .2), (69, -.5), (74, .45), (77, -.15), (81, .6), (88, 0))): s.put(L + i * .052, pluck(hz(m), 2.6, .66, .9975, .12 if m < 80 else 0), .115, p, .8) # the site's own chord, the first one of the music
    x = s.done(3.2, 5000)[:n_(4.2)]; return x * np.minimum(1, (len(x) - np.arange(len(x))) / (SR * 1.4))[:, None]

# ---- levels, checks and files
def loud(x): # rough loudness: the ear's midrange, in dB
    y = high(x, 120, 1); y = y + .6 * high(x, 1800, 1); return 10 * np.log10((y ** 2).mean() + 1e-12)
MARK = .05 # every one-shot file starts with a click that is never played. The page finds it, so each browser's decoder delay cancels out
def mark(x): head = np.zeros((n_(.2), 2)); head[n_(MARK):n_(MARK) + 40] = .9; return np.concatenate([head, x])
def save(name, x, kbps, loop): # loops carry one spare second, so a player can loop inside the file and never touch its ends
    y = np.concatenate([x, x[:SR]]) if loop else x; y = np.clip(y, -1, 1); p = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-joint_stereo', '1', '-map_metadata', '-1', f'{OUT}/{name}.mp3'], input=y.astype('<f4').tobytes()); assert p.returncode == 0
LOOPS = dict(island=(island, -23), portal=(portal, -25), sea=(sea, -31), night=(night, -33), uptime=(uptime, -30), safeops=(safeops, -31), skycast=(skycast, -31), budgify=(budgify, -30), wind=(wind, -29), rain=(rain, -28), engine=(engine, -27), turbo=(turbo, -28), chains=(chains, -31))
if __name__ == '__main__':
    want = sys.argv[1:]; J = f'{HERE}/levels.json'; info = json.load(open(J)) if os.path.exists(J) else {'loops': {}, 'fx': {}}; os.makedirs(OUT, exist_ok=True)
    for name, (f, target) in LOOPS.items():
        if want and name not in want: continue
        R = np.random.default_rng(sum(map(ord, name))); x, kind, kb = f(); x = high(np.concatenate([x, x, x]), 28, 1)[len(x):2 * len(x)]; x *= db(target - loud(x)); pk = np.abs(x).max()
        if pk > .7: x = np.tanh(x / .7 * .9) * .7 / np.tanh(.9 * pk / .7) if pk > 1.2 else x * .7 / pk
        seam = np.abs(x[0] - x[-1]).max() / (np.abs(np.diff(x, axis=0)).max() + 1e-9); save(name, x, kb, True); info['loops'][name] = round(len(x) / SR, 5); print(f'{name:9} {len(x)/SR:6.2f}s  loudness {loud(x):6.1f}  peak {np.abs(x).max():.2f}  seam {seam:.2f} of the biggest normal step  {os.path.getsize(f"{OUT}/{name}.mp3")/1e3:.0f} KB', flush=True)
    if not want or 'fx' in want:
        R = np.random.default_rng(5); o = fx(); at = 0; parts = []; info['fx'] = {}
        for k, x in o.items(): x = x * min(1, .75 / np.abs(x).max()); info['fx'][k] = [round(at, 4), round(len(x) / SR, 4)]; parts += [x, np.zeros((n_(.3), 2))]; at += len(x) / SR + .3; print(f'  {k:9} {len(x)/SR:.2f}s  peak {np.abs(x).max():.2f}')
        save('fx', mark(np.concatenate(parts)), 80, False); print('fx', os.path.getsize(f'{OUT}/fx.mp3') // 1000, 'KB')
    if not want or 'whoosh' in want: R = np.random.default_rng(11); x = whoosh(); x *= .62 / np.abs(x).max(); info['whoosh'] = round(len(x) / SR, 4); save('whoosh', mark(x), 96, False); print('whoosh', os.path.getsize(f'{OUT}/whoosh.mp3') // 1000, 'KB')
    json.dump(info, open(J, 'w'), indent=1)
