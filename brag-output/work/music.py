"""Soundtrack: 120 BPM, D minor -> F, 22 s, cut/event effects on the same grid."""
import numpy as np, wave, sys

SR, BPM, DUR = 48000, 120, 22.0
B = 60 / BPM
N = int(SR * DUR)
rng = np.random.default_rng(7)
music = np.zeros((N, 2)); fx = np.zeros((N, 2))

def hz(m): return 440 * 2 ** ((m - 69) / 12)
def env(n, a, d, sus=0.0, rel=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * (sus + (1 - sus) * np.exp(-t / d))
    if rel: e *= np.clip((n / SR - t) / rel, 0, 1)
    return e
def add(buf, t0, sig, gain=1.0, pan=0.0):
    i = int(t0 * SR); sig = sig[: max(0, N - i)]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(sig), 0] += sig * gain * l * 1.414
    buf[i:i + len(sig), 1] += sig * gain * r * 1.414
from scipy.signal import lfilter
def lp(x, k):  # one-pole lowpass
    return lfilter([k], [1, k - 1], x)

# chords per bar (2 s): Dm Bb F C | Dm Bb F C | Dm Bb F(outro) F
BARS = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]] * 2 + [[50, 53, 57], [46, 50, 53], [53, 57, 60], [53, 57, 60]]
BARS = BARS[:11]
for bi, ch in enumerate(BARS):
    t0 = bi * 2 * B
    n = int(2 * B * 2 * SR)
    t = np.arange(n) / SR
    # pad: detuned saws softened
    pad = sum(np.sin(2 * np.pi * hz(m + 12) * t * d) for m in ch for d in (0.997, 1.003))
    pad = lp(pad, 0.05) * env(n, 0.4, 9, 0.6, 0.3)
    add(music, t0, pad, 0.035, 0)
    # bass: root on beats 1 and the "and" of 2/3/4
    root = ch[0] - 12
    for k, off in enumerate([0, 1.5, 2.5, 3.5]):
        nn = int(0.45 * SR); tt = np.arange(nn) / SR
        f = hz(root)
        s = np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt)
        add(music, t0 + off * B, s * env(nn, 0.005, 0.18, 0, 0.05), 0.16)
    # bell arpeggio in 8ths from bar 2 onward
    if bi >= 1:
        arp = [ch[0] + 24, ch[1] + 24, ch[2] + 24, ch[1] + 24]
        for k in range(8):
            nn = int(0.6 * SR); tt = np.arange(nn) / SR
            f = hz(arp[k % 4])
            s = np.sin(2 * np.pi * f * tt + 0.8 * np.sin(2 * np.pi * f * 2 * tt) * np.exp(-tt * 8))
            add(music, t0 + k * B / 2, s * env(nn, 0.003, 0.22), 0.035, -0.35 if k % 2 else 0.35)

# drums: kick every beat from beat 2 (bar 1 sparse), hats on off-beats, outro thins out
for b in range(int(DUR / B)):
    t0 = b * B
    if t0 >= 21.0: break
    if b >= 2:
        nn = int(0.35 * SR); tt = np.arange(nn) / SR
        f = 45 + 90 * np.exp(-tt * 30)
        kick = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9)
        add(music, t0, kick, 0.42)
    if b >= 4:
        nn = int(0.05 * SR)
        hat = np.diff(rng.standard_normal(nn + 1)) * np.exp(-np.arange(nn) / SR * 70)
        add(music, t0 + B / 2, hat, 0.03, 0.25)
    if b >= 6 and b % 4 == 3:  # soft clap on beat 4
        nn = int(0.15 * SR)
        clap = lp(rng.standard_normal(nn), 0.35) * np.exp(-np.arange(nn) / SR * 25)
        add(music, t0, clap, 0.07, -0.1)

# --- effects, in key, on the grid
def swell(t_end, length=0.5, gain=0.05):
    nn = int(length * SR)
    s = lp(rng.standard_normal(nn), 0.08) * np.linspace(0, 1, nn) ** 2
    add(fx, t_end - length, s, gain)
for cut in (3, 7, 11, 15, 19):
    swell(cut)
def pluck(t0, m, gain, pan=0):
    nn = int(0.35 * SR); tt = np.arange(nn) / SR
    s = np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 14) + 0.3 * np.sin(4 * np.pi * hz(m) * tt) * np.exp(-tt * 25)
    add(fx, t0, s, gain, pan)
pluck(2.25, 74, 0.06)                    # RETRAIN badge lands (D5)
pluck(3.5, 69, 0.045); pluck(3.75, 74, 0.045)  # reveal check
pluck(9.0, 74, 0.06)                     # RETRAIN action
for tt_, m in ((11.75, 69), (12.25, 72)):  # gates pass: A, C
    pluck(tt_, m, 0.05, 0.2)
pluck(13.25, 77, 0.05, 0.2)              # gate 4 pass: F
# gate 3 fails: low muted thud on D
nn = int(0.5 * SR); tt = np.arange(nn) / SR
add(fx, 12.75, np.sin(2 * np.pi * hz(38) * tt) * np.exp(-tt * 7), 0.22)
add(fx, 13.5, np.sin(2 * np.pi * hz(38) * tt) * np.exp(-tt * 6), 0.16)   # REJECTED
for k in range(12):                       # soft typing ticks on 16ths
    nn = int(0.02 * SR)
    add(fx, 15.5 + k * B / 8, np.diff(rng.standard_normal(nn + 1)) * np.exp(-np.arange(nn) / SR * 300), 0.012, 0.3)
pluck(16.5, 69, 0.045); pluck(17.0, 74, 0.05)  # send / answer
pluck(19.0, 62, 0.05); pluck(19.0, 69, 0.04); pluck(19.0, 77, 0.035)  # outro chord F-ish

mix = music + fx
# gentle reverb-ish smear: a few tapped echoes, lowpassed
wet = np.zeros_like(mix)
for d, g in ((0.031, 0.25), (0.047, 0.2), (0.083, 0.15), (0.125, 0.1)):
    i = int(d * SR); wet[i:] += mix[:-i] * g
mix = mix + 0.35 * wet
# fade in first 30 ms, fade out last 1.2 s
fade = np.ones(N); fade[: int(0.03 * SR)] = np.linspace(0, 1, int(0.03 * SR))
fade[-int(1.2 * SR):] = np.linspace(1, 0, int(1.2 * SR)) ** 1.5
mix *= fade[:, None]
mix = np.tanh(mix * 1.4) / np.tanh(1.4)
mix *= 0.89 / np.max(np.abs(mix))
out = (mix * 32767).astype(np.int16)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print('ok', out.shape)
