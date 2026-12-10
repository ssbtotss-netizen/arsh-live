# موسيقى أصلية للفيديو (مولّدة بالكامل هنا — بدون مقاطع مرخّصة) + مؤثرات صوتية على انتقالات الأقسام
import numpy as np, wave, json, sys
SR = 48000
CUTS = json.load(open('/tmp/film/cuts.json'))  # حدود الأقسام بالثواني
DUR = CUTS[-1]
BPM = 100.0; BEAT = 60 / BPM; BAR = BEAT * 4
N = int(DUR * SR) + SR
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

def add(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N: return
    s = sig[: N - i] * gain
    L[i:i + len(s)] += s * np.sqrt(0.5 * (1 - pan)); R[i:i + len(s)] += s * np.sqrt(0.5 * (1 + pan))

def env(n, a, d, sus=0.0, rel=0.0):
    e = np.ones(n)
    na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    if d > 0:
        nd = int(d * SR); seg = e[na:na + nd]; e[na:na + len(seg)] = np.exp(-np.arange(len(seg)) / (nd / 5)) * (1 - sus) + sus
        e[na + nd:] = sus
    return e

from scipy.signal import lfilter
def lp(x, fc):  # one-pole low-pass
    a = np.exp(-2 * np.pi * fc / SR); return lfilter([1 - a], [1, -a], x)

def kick():
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 45 + 95 * np.exp(-t * 28); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7.5) * 0.95 + np.sin(ph * 2) * np.exp(-t * 30) * 0.08

def clap():
    n = int(0.35 * SR); t = np.arange(n) / SR; x = rng.standard_normal(n)
    x = x - lp(x, 900); return x * (np.exp(-t * 18) * 0.5)

def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR); t = np.arange(n) / SR; x = rng.standard_normal(n)
    x = x - lp(x, 7000); return x * np.exp(-t * (14 if open_ else 70)) * 0.22

def saw(f, n, det=0.0):
    t = np.arange(n) / SR; ph = (t * f * (1 + det)) % 1.0; return 2 * ph - 1

NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
# التسلسل: Am – F – C – G
PROG = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [55, 60, 64]), (55, [55, 59, 62])]

def pad_chord(notes, dur):
    n = int(dur * SR); s = np.zeros(n)
    for m in notes:
        for d in (-0.004, 0.0, 0.005): s += saw(NOTE(m), n, d) * 0.12
    s = lp(lp(s, 1400), 1800)
    return s * env(n, 0.6, 0) * np.minimum(1, (n - np.arange(n)) / (0.4 * SR))

def bass(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = NOTE(m - 12)
    s = np.sin(2 * np.pi * f * t) * 0.6 + lp(saw(f, n), 400) * 0.35
    return s * env(n, 0.01, 0) * np.minimum(1, (n - np.arange(n)) / (0.05 * SR))

def pluck(m, dur=0.22):
    n = int(dur * SR); t = np.arange(n) / SR; f = NOTE(m)
    s = (saw(f, n) * 0.5 + np.sin(2 * np.pi * f * 2 * t) * 0.2); s = lp(s, 2600)
    return s * np.exp(-t * 14) * 0.25

def riser(dur):
    n = int(dur * SR); t = np.arange(n) / SR; x = rng.standard_normal(n); y = np.zeros(n); zi = np.zeros(1)
    for i in range(0, n, 1024):
        fc = 300 + 6000 * (t[i] / dur) ** 2; a = np.exp(-2 * np.pi * fc / SR)
        y[i:i + 1024], zi = lfilter([1 - a], [1, -a], x[i:i + 1024], zi=zi * 1)
    return (x - y) * (t / dur) ** 2 * 0.35

def whoosh(dur=0.7):
    n = int(dur * SR); t = np.arange(n) / SR; x = rng.standard_normal(n)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2; return lp(x, 2500) * e * 0.5

def impact():
    n = int(2.2 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * (38 + 60 * np.exp(-t * 6)) * t) * np.exp(-t * 2.2) * 0.9
    s += lp(rng.standard_normal(n), 1200) * np.exp(-t * 5) * 0.35; return s

def click():
    n = int(0.03 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 300) * 0.25

# الطاقة لكل قسم (0 هادئ – 3 كامل)
ENERGY = json.load(open('/tmp/film/energy.json'))
def energy_at(tt):
    for i in range(len(CUTS) - 1):
        if CUTS[i] <= tt < CUTS[i + 1]: return ENERGY[i]
    return 0

# الشبكة الموسيقية تبدأ من 0
nbars = int(DUR / BAR) + 1
for b in range(nbars):
    t0 = b * BAR; e = energy_at(t0 + 0.01)
    if t0 >= DUR - 0.5: break
    root, ch = PROG[b % 4]
    add(pad_chord(ch, BAR + 0.5), t0, 0.55 if e else 0.8)
    if e >= 1: add(bass(root, BAR), t0, 0.55)
    for k in range(4):
        tb = t0 + k * BEAT
        if e >= 2 or (e == 1 and k in (0, 2)): add(kick(), tb, 0.9)
        if e >= 2 and k in (1, 3): add(clap(), tb, 0.55, 0.1)
        if e >= 1:
            for h in range(2 if e < 3 else 4): add(hat(open_=(e >= 3 and h == 2)), tb + h * BEAT / (2 if e < 3 else 4), 0.5, -0.3)
    if e >= 2:
        arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12]
        for k in range(16): add(pluck(arp[k % 4] + (12 if k % 8 == 7 else 0)), t0 + k * BEAT / 4, 0.8, 0.35 if k % 2 else -0.35)

# الضغط الجانبي (sidechain) البسيط: نخفض الخلفية مع كل كيك
duck = np.ones(N)
for b in range(nbars * 4):
    tb = b * BEAT; e = energy_at(tb + 0.01)
    if e >= 2:
        i = int(tb * SR); n = int(0.25 * SR); seg = 1 - 0.35 * np.exp(-np.arange(n) / (0.08 * SR)); duck[i:i + n] = np.minimum(duck[i:i + n], seg[:len(duck[i:i + n])])
L *= duck; R *= duck

# المؤثرات: whoosh على كل انتقال + riser قبل الأقسام الكبيرة + impact في البداية والنهاية
for i, c in enumerate(CUTS[1:-1], 1):
    add(whoosh(0.8), c - 0.45, 0.55, 0.2 if i % 2 else -0.2)
    if ENERGY[i] >= 2 and ENERGY[i - 1] < ENERGY[i]: add(riser(2.4), c - 2.4, 0.6)
add(impact(), 0.15, 0.8); add(impact(), CUTS[-2], 0.9)
for tt in json.load(open('/tmp/film/clicks.json')): add(click(), tt, 0.7)

# fade in/out + mastering
fi = int(1.5 * SR); fo = int(4.0 * SR); end = int(DUR * SR)
for ch in (L, R):
    ch[:fi] *= np.linspace(0, 1, fi); ch[end - fo:end] *= np.linspace(1, 0, fo); ch[end:] = 0
mix = np.stack([L[:end], R[:end]], 1)
mix = np.tanh(mix * 1.15) ; mix /= np.max(np.abs(mix)) / 0.89
pcm = (mix * 32767).astype(np.int16)
with wave.open('/tmp/film/music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('music', DUR, 's')
