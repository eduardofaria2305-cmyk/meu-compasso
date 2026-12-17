"""Trilha original sintetizada + efeitos sincronizados.  uso: python3 audio.py v1.sfx.json saida.wav"""
import json, sys
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 44100
cfg = json.load(open(sys.argv[1]))
DUR = cfg['dur']; music = cfg.get('music') or {}
BPM = music.get('bpm', 120); DROP = music.get('drop', 0.0)
BEAT = 60 / BPM; BAR = BEAT * 4
N = int(SR * (DUR + 0.5))
rng = np.random.default_rng(7)

def t_arr(d): return np.arange(int(SR * d)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def add(buf, sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= len(buf) or i + len(sig) <= 0: return
    if i < 0: sig = sig[-i:]; i = 0
    sig = sig[:len(buf) - i]
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(sig), 0] += sig * gain * l * 1.414
    buf[i:i + len(sig), 1] += sig * gain * r * 1.414
def midi(m): return 440 * 2 ** ((m - 69) / 12)

mus = np.zeros((N, 2)); fx = np.zeros((N, 2))

# --- instrumentos ---
def kick():
    t = t_arr(.45); f = 48 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7.5) + 0.25 * np.exp(-t * 200) * rng.standard_normal(len(t)) * 0.3
def clap():
    t = t_arr(.25); n = bp(rng.standard_normal(len(t)), 900, 4000)
    env = np.exp(-t * 22) * (1 + 0.6 * (np.sin(t * 2 * np.pi * 90) > 0) * (t < .03))
    return n * env * 0.8
def hat(open_=False):
    t = t_arr(.25 if open_ else .06); n = hp(rng.standard_normal(len(t)), 7000)
    return n * np.exp(-t * (14 if open_ else 70)) * 0.5
def pluck(f, d=.45):
    t = t_arr(d)
    s = sum((0.6 ** k) * np.sin(2 * np.pi * f * (k + 1) * t) * np.exp(-t * (6 + 5 * k)) for k in range(5))
    return s * (1 - np.exp(-t * 400))
def pad(fs, d):
    t = t_arr(d); s = np.zeros(len(t))
    for f in fs:
        for det in (-0.12, 0, 0.11):
            ff = f * 2 ** (det / 12)
            s += sum(np.sin(2 * np.pi * ff * k * t + rng.uniform(0, 6)) / k ** 1.4 for k in range(1, 6))
    env = np.minimum(1, t / .35) * np.minimum(1, (d - t) / .4)
    return lp(s, 1600) * env * 0.05
def bass(f, d):
    t = t_arr(d); s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
    return lp(s, 400) * np.minimum(1, t / .01) * np.exp(-t * 2.2) * np.minimum(1, (d - t) / .03)

# progressão (I–vi–IV–V em Dó): acordes em MIDI
prog = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]]
roots = [36, 33, 29, 31]
nbars = int(np.ceil(DUR / BAR)) + 1
for b in range(nbars):
    t0 = b * BAR; ch = prog[b % 4]
    if t0 > DUR: break
    add(mus, pad([midi(m) for m in ch[:3]], BAR + .3), t0, 1.0)
    # arpejo em colcheias (antes do drop mais suave)
    arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[3] + 12, ch[2] + 12]
    for i, m in enumerate(arp):
        tt = t0 + i * BEAT / 2
        if tt > DUR: break
        g = 0.12 if tt >= DROP else 0.07
        add(mus, pluck(midi(m)), tt, g, pan=0.35 if i % 2 else -0.35)
    for q in range(4):
        tt = t0 + q * BEAT
        if tt > DUR - .3: break
        if tt >= DROP:
            add(mus, kick(), tt, 0.9)
            if q in (1, 3): add(mus, clap(), tt, 0.35, pan=.05)
            add(mus, hat(), tt + BEAT / 2, 0.22, pan=.4)
            add(mus, hat(), tt + BEAT * .75, 0.10, pan=.4)
            add(mus, bass(midi(roots[b % 4] + (12 if q == 2 else 0)), BEAT * .9), tt + BEAT / 2, 0.55)
        else:
            add(mus, hat(), tt + BEAT / 2, 0.09, pan=.4)

# riser antes do drop
if DROP > 1:
    d = 1.6; t = t_arr(d); n = rng.standard_normal(len(t))
    sweep = np.concatenate([bp(n[i:i + 2205], 300 + 6000 * (i / len(t)) ** 2, 800 + 9000 * (i / len(t)) ** 2) for i in range(0, len(t), 2205)])[:len(t)]
    add(mus, sweep * (t / d) ** 2 * 0.5, DROP - d)

# --- efeitos ---
def whoosh(d=.55, lo=300, hi=5000):
    t = t_arr(d); n = rng.standard_normal(len(t)); out = np.zeros(len(t)); step = 1102
    for i in range(0, len(t), step):
        x = i / len(t); c = lo + (hi - lo) * np.sin(np.pi * x) ** 2
        out[i:i + step] = bp(n[i:i + step], max(80, c * .6), min(SR / 2 - 100, c * 1.4))
    return out * np.sin(np.pi * t / d) ** 2 * 0.55
def pop():
    t = t_arr(.12); f = 900 * np.exp(-t * 18) + 300
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 35) * 0.6
def tick():
    t = t_arr(.05); return np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 120) * 0.35
def tap():
    t = t_arr(.07); return (np.sin(2 * np.pi * 1400 * t) * 0.5 + hp(rng.standard_normal(len(t)), 3000) * .4) * np.exp(-t * 90) * 0.6
def key():
    t = t_arr(.05); return hp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 140) * 0.45
def bell(f, d=1.2):
    t = t_arr(d); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + .2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)) * np.exp(-t * 4.5) * (1 - np.exp(-t * 800))
def success():
    s = np.zeros(int(SR * 1.4)); a = bell(midi(84)); b = bell(midi(88)); c = bell(midi(91))
    for i, x in enumerate((a, b, c)):
        o = int(SR * .09 * i); n = min(len(x), len(s) - o); s[o:o + n] += x[:n] * .3
    return s
def chime():
    s = np.zeros(int(SR * 2));
    for i, m in enumerate([72, 76, 79, 84]):
        b = bell(midi(m), 1.5); o = int(SR * .08 * i); n = min(len(b), len(s) - o); s[o:o + n] += b[:n] * .22
    return s
def notify():
    s = np.zeros(int(SR * 1.2)); a = bell(midi(86), .8); b = bell(midi(93), 1)
    s[:len(a)] += a * .35; o = int(SR * .14); n = min(len(b), len(s) - o); s[o:o + n] += b[:n] * .35
    return s
def boom():
    t = t_arr(1.4); f = 40 + 60 * np.exp(-t * 6)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.5) * .9 + lp(rng.standard_normal(len(t)), 400) * np.exp(-t * 6) * .3
def paper():
    t = t_arr(.22); return bp(rng.standard_normal(len(t)), 1500, 7000) * np.sin(np.pi * t / .22) ** 2 * .35
SFXMAP = {'whoosh': lambda: whoosh(), 'swish': lambda: whoosh(.3, 800, 6000) * .7, 'pop': pop, 'tick': tick, 'tap': tap, 'key': key,
          'success': success, 'chime': chime, 'notify': notify, 'boom': boom, 'paper': paper}
GAIN = {'whoosh': .55, 'swish': .5, 'pop': .5, 'tick': .5, 'tap': .7, 'key': .6, 'success': .8, 'chime': .7, 'notify': .8, 'boom': .8, 'paper': .6}
for at, k in cfg['sfx']:
    if k in SFXMAP:
        add(fx, SFXMAP[k](), at - (0.12 if k in ('whoosh',) else 0), GAIN[k], pan=rng.uniform(-.2, .2))

# narração opcional (3º argumento): a música abaixa enquanto a voz fala
voice = None
if len(sys.argv) > 3:
    vsr, vx = wavfile.read(sys.argv[3]); vx = vx.astype(np.float64) / 32768
    voice = np.zeros(N); voice[:min(N, len(vx))] = vx[:N]
if voice is not None:
    env = np.abs(voice)
    def smooth(x, w):
        c = np.cumsum(np.concatenate([np.zeros(w // 2 + 1), x, np.zeros(w // 2)]))
        return (c[w:] - c[:-w])[:len(x)] / w
    env = smooth(env, int(SR * .25))
    env = smooth((env > 0.01).astype(float), int(SR * .3))
    duck = 1 - 0.78 * np.clip(env, 0, 1)
    mus *= duck[:, None]; fx *= (1 - 0.55 * np.clip(env, 0, 1))[:, None]
mix = mus * 0.55 + fx * 0.9
if voice is not None:
    mix += np.stack([voice, voice], 1) * 1.15
# fade final
fo = int(SR * 1.2); end = int(SR * DUR)
mix[end - fo:end] *= np.linspace(1, 0, fo)[:, None]; mix[end:] = 0
mix = mix[:end]
mix = np.tanh(mix * 1.1)
mix /= np.max(np.abs(mix)) / 0.89
wavfile.write(sys.argv[2], SR, (mix * 32767).astype(np.int16))
print('ok', sys.argv[2], round(DUR, 2), 's')
