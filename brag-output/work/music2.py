"""84 s soundtrack: 120 BPM, D minor, arranged to the walkthrough's sections."""
import numpy as np, wave, sys
from scipy.signal import lfilter

SR, BPM, DUR = 48000, 120, 84.0
B = 60 / BPM
N = int(SR * DUR)
rng = np.random.default_rng(11)
music = np.zeros((N, 2)); fx = np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
lp = lambda x, k: lfilter([k], [1, k - 1], x)

def env(n, a, d, sus=0.0, rel=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * (sus + (1 - sus) * np.exp(-t / d))
    if rel: e *= np.clip((n / SR - t) / rel, 0, 1)
    return e
def add(buf, t0, sig, gain=1.0, pan=0.0):
    i = int(round(t0 * SR)); sig = sig[: max(0, N - i)]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(sig), 0] += sig * gain * l * 1.414
    buf[i:i + len(sig), 1] += sig * gain * r * 1.414

def section(t):
    if t < 4: return 'intro'
    if t < 9: return 'reveal'
    if 48 <= t < 54: return 'drop'
    if 72 <= t < 78: return 'build'
    if t >= 78: return 'outro'
    return 'full'

PROG = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]]
for bi in range(int(DUR / (4 * B))):
    t0 = bi * 4 * B
    ch = PROG[bi % 4] if t0 < 78 else [53, 57, 60]
    sec = section(t0)
    n = int(4 * B * 2 * SR); t = np.arange(n) / SR
    pad = sum(np.sin(2 * np.pi * hz(m + 12) * t * d) for m in ch for d in (0.997, 1.003))
    add(music, t0, lp(pad, 0.05) * env(n, 0.5, 9, 0.6, 0.4), 0.034 if sec != 'drop' else 0.045)
    if sec != 'intro':
        root = ch[0] - 12
        offs = [0, 2] if sec in ('drop', 'outro') else [0, 1.5, 2.5, 3.5]
        for off in offs:
            nn = int(0.45 * SR); tt = np.arange(nn) / SR; f = hz(root)
            add(music, t0 + off * B, (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt)) * env(nn, 0.005, 0.2, 0, 0.05), 0.15)
    arp = [ch[0] + 24, ch[1] + 24, ch[2] + 24, ch[1] + 24]
    steps = 8 if sec in ('full', 'build', 'reveal') else 4
    for k in range(steps):
        nn = int(0.6 * SR); tt = np.arange(nn) / SR; f = hz(arp[k % 4])
        s = np.sin(2 * np.pi * f * tt + 0.8 * np.sin(2 * np.pi * f * 2 * tt) * np.exp(-tt * 8))
        add(music, t0 + k * (4 * B / steps), s * env(nn, 0.003, 0.22), 0.03 if sec != 'intro' else 0.024, -0.35 if k % 2 else 0.35)

for b in range(int(DUR / B)):
    t0 = b * B; sec = section(t0)
    if sec in ('intro',) or t0 >= 82: continue
    kick_on = sec in ('full', 'build') or (sec == 'reveal' and t0 >= 5) or (sec in ('drop', 'outro') and b % 2 == 0)
    if kick_on:
        nn = int(0.35 * SR); tt = np.arange(nn) / SR
        f = 45 + 90 * np.exp(-tt * 30)
        add(music, t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9), 0.36)
    if sec in ('full', 'build'):
        nn = int(0.05 * SR)
        add(music, t0 + B / 2, np.diff(rng.standard_normal(nn + 1)) * np.exp(-np.arange(nn) / SR * 70), 0.026, 0.25)
        if b % 4 == 3:
            nn = int(0.15 * SR)
            add(music, t0, lp(rng.standard_normal(nn), 0.35) * np.exp(-np.arange(nn) / SR * 25), 0.06, -0.1)
    if sec == 'build':  # 16th hats rising
        for k in range(4):
            nn = int(0.03 * SR)
            add(music, t0 + k * B / 4, np.diff(rng.standard_normal(nn + 1)) * np.exp(-np.arange(nn) / SR * 120), 0.012 + 0.012 * (t0 - 72) / 6, -0.25)

def swell(t_end, length=0.5, gain=0.045):
    nn = int(length * SR)
    add(fx, t_end - length, lp(rng.standard_normal(nn), 0.08) * np.linspace(0, 1, nn) ** 2, gain)
for cut in (4, 9, 15, 19, 25, 32, 42, 48, 54, 58, 65, 72, 78):
    swell(cut)
def pluck(t0, m, gain, pan=0):
    nn = int(0.35 * SR); tt = np.arange(nn) / SR
    s = np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 14) + 0.3 * np.sin(4 * np.pi * hz(m) * tt) * np.exp(-tt * 25)
    add(fx, t0, s, gain, pan)
def click(t0):
    nn = int(0.03 * SR); tt = np.arange(nn) / SR
    add(fx, t0, (np.sin(2 * np.pi * 2200 * tt) * 0.4 + lp(rng.standard_normal(nn), 0.5)) * np.exp(-tt * 260), 0.05, 0.15)
def thud(t0, g):
    nn = int(0.5 * SR); tt = np.arange(nn) / SR
    add(fx, t0, np.sin(2 * np.pi * hz(38) * tt) * np.exp(-tt * 7), g)

pluck(2.5, 74, 0.055); pluck(4.5, 69, 0.04); pluck(4.75, 74, 0.04)
for i, m in enumerate([62, 65, 69, 72, 74]): pluck(10.25 + 0.75 * i, m, 0.035, 0.2)
for t_ in (27.25, 34.0, 59.5): click(t_)
pluck(27.5, 74, 0.04); pluck(36.5, 69, 0.04); pluck(37.75, 74, 0.045); pluck(60.75, 72, 0.04)
pluck(48.75, 69, 0.045, 0.2); pluck(49.25, 72, 0.045, 0.2); thud(49.75, 0.2); pluck(50.25, 77, 0.045, 0.2); thud(50.5, 0.15)
for k in range(6): pluck(72.5 + 0.25 * k, [62, 65, 69, 72, 74, 77][k], 0.03, -0.2 + 0.08 * k)
pluck(78.0, 62, 0.045); pluck(78.0, 69, 0.035); pluck(78.0, 77, 0.03)

mix = music + fx
wet = np.zeros_like(mix)
for d, g in ((0.031, 0.25), (0.047, 0.2), (0.083, 0.15), (0.125, 0.1), (0.19, 0.06)):
    i = int(d * SR); wet[i:] += mix[:-i] * g
mix = mix + 0.35 * wet
fade = np.ones(N); fade[: int(0.03 * SR)] = np.linspace(0, 1, int(0.03 * SR))
fade[-int(2.5 * SR):] = np.linspace(1, 0, int(2.5 * SR)) ** 1.5
mix *= fade[:, None]
mix = np.tanh(mix * 1.4) / np.tanh(1.4)
mix *= 0.89 / np.max(np.abs(mix))
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('ok')
