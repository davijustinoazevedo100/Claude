"""Upbeat commercial soundtrack for the main Pomar spot (60 s, D major, 120 BPM, 30 bars of 2 s).

Everything is synthesized: plucked acoustic guitar (Karplus-Strong), light pop drums (kick, claps,
snaps, hats, shaker), bass, piano stabs, warm pad, glockenspiel hook doubled by a whistle,
risers, whooshes and an impact on the logo. Hits land on the animation cues exported by
`node tools/render.cjs cues tools/cues.json`. Shared instruments come from tools/music.py.

Usage: python3 tools/music_comercial.py tools/cues.json output/trilha-pomar.wav
"""
import json, os, sys, wave
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import music as M  # noqa: E402

SR, N, DUR = M.SR, M.N, M.DUR
BEAT = 0.5
BAR = 4 * BEAT
E8 = BEAT / 2
rng = np.random.default_rng(5)


def bar(n, beat=0.0):
    return (n - 1) * BAR + beat * BEAT


def tt(d):
    return np.arange(int(d * SR)) / SR


# ---------------------------------------------------------------- instruments
def guitar(m, vel=0.4, dur=1.4, bright=0.6, decay=0.9965):
    """Karplus-Strong plucked string, computed one period at a time and resampled to SR (exact pitch)."""
    f = M.mtof(m)
    L = max(2, int(round(SR / f)))
    sr2 = L * f
    n2 = int(dur * sr2)
    y = np.zeros(n2 + 1)
    exc = rng.uniform(-1, 1, L)
    k = max(1, int((1 - bright) * 7))
    if k > 1:
        exc = np.convolve(exc, np.ones(k) / k, 'same')
    y[1:L + 1] = exc - exc.mean()
    i = L + 1
    while i < n2 + 1:
        seg = min(L, n2 + 1 - i)
        y[i:i + seg] = decay * 0.5 * (y[i - L:i - L + seg] + y[i - L - 1:i - L - 1 + seg])
        i += seg
    out = np.interp(tt(dur) * sr2, np.arange(n2), y[1:n2 + 1])
    out[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return M.lowpass(out, 5200) * vel


def strum(notes, vel, down=True, gap=0.011, dur=1.2):
    seq = notes if down else notes[::-1][:4]
    out = np.zeros(int((dur + gap * len(seq) + 0.05) * SR))
    for k, m in enumerate(seq):
        g = guitar(m, vel * (0.8 + 0.2 * (k / len(seq) if down else 1 - k / len(seq))), dur, bright=0.7)
        o = int(k * gap * SR)
        out[o:o + len(g)] += g
    return out


def kick(vel=1.0):
    t = tt(0.45)
    f = 50 + 110 * np.exp(-t / 0.04)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.18)
    y[: int(0.004 * SR)] += M.highpass(rng.normal(0, 1, int(0.004 * SR)), 2000) * 0.4
    return np.tanh(y * 1.4) * vel


def clap(vel=1.0):
    t = tt(0.35)
    env = np.zeros_like(t)
    for o in (0, 0.011, 0.023):
        env += (t >= o) * np.exp(-np.maximum(t - o, 0) / 0.008)
    env += (t >= 0.03) * 0.5 * np.exp(-np.maximum(t - 0.03, 0) / 0.09)
    return M.bandpass(rng.normal(0, 1, len(t)), 900, 3600) * env * vel


def snap(vel=1.0):
    t = tt(0.12)
    y = M.bandpass(rng.normal(0, 1, len(t)), 1800, 5500) * np.exp(-t / 0.012) + 0.4 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t / 0.02)
    return y * vel


def hat(vel=1.0, open_=False):
    t = tt(0.32 if open_ else 0.08)
    return M.highpass(rng.normal(0, 1, len(t)), 7500) * np.exp(-t / (0.12 if open_ else 0.022)) * vel


def snare(vel=1.0):
    t = tt(0.2)
    return (M.bandpass(rng.normal(0, 1, len(t)), 1500, 7000) * np.exp(-t / 0.07) + 0.6 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.05)) * vel


def crash(vel=1.0):
    t = tt(2.4)
    y = M.highpass(rng.normal(0, 1, len(t)), 3500) * np.exp(-t / 0.75)
    for f in (3150, 4430, 5870, 7210):
        y += 0.15 * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t / 0.9)
    return y * vel


def boom(vel=1.0):
    t = tt(1.8)
    f = 42 + 30 * np.exp(-t / 0.15)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.55) * vel


def swept_noise(d, f0, f1, up=True):
    """noise through a band that sweeps from f0 to f1 (processed in short blocks)"""
    n = int(d * SR)
    x = rng.normal(0, 1, n)
    y = np.zeros(n)
    blk = 1024
    zi = None
    for s in range(0, n, blk):
        u = s / n
        fc = f0 * (f1 / f0) ** u
        sos = butter(2, [max(40, fc * 0.6), min(SR / 2 - 100, fc * 1.6)], 'band', fs=SR, output='sos')
        if zi is None:
            zi = np.zeros((sos.shape[0], 2))
        y[s:s + blk], zi = sosfilt(sos, x[s:s + blk], zi=zi)
    return y


def riser(d):
    t = tt(d)
    y = swept_noise(d, 300, 7000) * (t / d) ** 2.2
    return y / (np.max(np.abs(y)) + 1e-9)


def whoosh(d=0.7):
    t = tt(d)
    y = swept_noise(d, 500, 4500) * np.sin(np.pi * t / d) ** 2
    return y / (np.max(np.abs(y)) + 1e-9)


def glock(m, vel=0.5):
    return M.bell(m, vel, T=1.5)


def whistle(m, dur, vel=0.5):
    f = M.mtof(m)
    t = tt(dur + 0.25)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(1, t / 0.25)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    y = np.sin(ph) + 0.06 * np.sin(2 * ph) + 0.015 * M.lowpass(rng.normal(0, 1, len(t)), 3000)
    env = np.minimum(1, t / 0.03) * np.where(t < dur, 1.0, np.exp(-(t - dur) / 0.06))
    return y * env * vel


# ---------------------------------------------------------------- score
V = {  # pad, bass root, guitar chord (low to high)
    'D': ([57, 62, 66, 69], 38, [50, 57, 62, 66, 69, 74]),
    'A': ([57, 61, 64, 69], 45, [45, 52, 57, 61, 64, 69]),
    'Bm': ([54, 59, 62, 66], 47, [47, 54, 59, 62, 66, 71]),
    'G': ([55, 59, 62, 67], 43, [43, 50, 55, 59, 62, 67]),
}
PROG = {1: 'D', 2: 'D', 3: 'D', 4: 'A', 5: 'Bm', 6: 'G', 7: 'D', 8: 'A', 9: 'Bm', 10: 'G', 11: 'D', 12: 'A', 13: 'Bm', 14: 'G', 15: 'D',
        16: 'A', 17: 'Bm', 18: 'G', 19: 'D', 20: 'A', 21: 'Bm', 22: 'G', 23: 'D', 24: 'A', 25: 'G', 26: 'D', 27: 'D', 28: 'G', 29: 'D', 30: 'D'}
HOOK = {  # one bar each: (beat, beats, midi)
    'a': [(0, .5, 78), (.5, .5, 81), (1, 1, 86), (2, .5, 81), (2.5, .5, 78), (3, 1, 81)],
    'b': [(0, .5, 76), (.5, .5, 78), (1, 1, 81), (2, 1.5, 88), (3.5, .5, 85)],
    'c': [(0, .5, 86), (.5, .5, 85), (1, 1, 83), (2, 1, 78), (3, 1, 81)],
    'd': [(0, .5, 79), (.5, .5, 81), (1, 1, 83), (2, 2, 86)],
}
HOOK_BARS = {7: 'a', 8: 'b', 9: 'c', 10: 'd', 11: 'a', 12: 'b', 13: 'c', 14: 'd', 23: 'a', 24: 'b', 27: 'a', 28: 'd'}


def main(cues_path, out_path):
    cue = json.load(open(cues_path))
    ir = M.make_ir(T60=1.6, length=2.4)
    S = {k: M.Stem(send) for k, send in (('kick', 0.0), ('clap', 0.25), ('perc', 0.12), ('bass', 0.0), ('gtr', 0.18), ('keys', 0.25),
                                         ('pad', 0.3), ('glock', 0.35), ('lead', 0.3), ('pluck', 0.3), ('fx', 0.3))}
    hum = lambda: rng.normal(0, 0.004)
    kicks = []
    logo = cue['logoDone']

    def full(b):  # chorus-like bars
        return 11 <= b <= 19 or b in (23, 24, 27, 28)

    for b in range(1, 31):
        name = PROG[b]
        padv, root, ch = V[name]
        t0 = bar(b)
        # pad bed
        S['pad'].add(M.pad(padv, BAR + 0.2, att=1.5 if b == 1 else 0.25, rel=0.8), t0 - (0 if b == 1 else 0.05))
        if b in (29, 30):
            continue
        quiet = b == 26                                                   # the drop before the logo hit
        # drums
        if 3 <= b <= 28 and not quiet:
            steps = [0, 2] if (b <= 6 or 20 <= b <= 22) else [0, 1, 2, 3]
            if b == 25:
                steps = [0, 1, 2, 3]
            for st in steps:
                k = t0 + st * BEAT
                S['kick'].add(kick(0.9 if st in (0, 2) else 0.75), k); kicks.append(k)
            if b <= 6 or 20 <= b <= 21:
                for st in (1, 3): S['perc'].add(snap(0.7), t0 + st * BEAT + hum(), pan=-0.2)
            else:
                for st in (1, 3): S['clap'].add(clap(0.9), t0 + st * BEAT + hum())
            if b >= 6:
                for e in range(8):
                    S['perc'].add(hat(0.55 if e % 2 else 0.35, open_=full(b) and e % 2 == 1 and e in (3, 7)), t0 + e * E8 + hum(), pan=0.3)
            for s16 in range(16):
                S['perc'].add(M.shaker(0.35 if s16 % 4 == 2 else 0.2), t0 + s16 * E8 / 2 + hum(), pan=-0.35)
        # bass
        if 3 <= b <= 28 and not quiet:
            pat = [(0, 1.0, 0), (1.5, 0.5, 0), (2, 1.0, 0), (3.5, 0.5, 12)] if not full(b) else [(e * 0.5, 0.45, 12 if e in (3, 7) else 0) for e in range(8)]
            for beat, d, oct_ in pat:
                S['bass'].add(M.bass(root + oct_, d * BEAT, 0.7), t0 + beat * BEAT + 0.005)
        # guitar
        if b <= 28 and not quiet:
            if full(b):
                for e, down, v in ((0, True, .5), (2, True, .42), (3, False, .3), (5, False, .32), (6, True, .4), (7, False, .3)):
                    S['gtr'].add(strum(ch, v, down), t0 + e * E8 + hum(), pan=0.18)
            else:
                pick = [0, 3, 4, 5, 2, 4, 3, 5]
                for e in range(8):
                    if b <= 2 and e % 2:
                        continue
                    m = ch[pick[e]]
                    S['gtr'].add(guitar(m, 0.36 if e == 0 else 0.26, 1.3), t0 + e * E8 + hum(), pan=(m - 62) / 30)
        # piano off-beat stabs in the full sections
        if full(b):
            for e in (3, 7):
                for m in padv:
                    S['keys'].add(M.piano(m + 12, 0.32, hold=0.18), t0 + e * E8 + hum(), pan=0.1)
        # hook
        if b in HOOK_BARS:
            for beat, d, m in HOOK[HOOK_BARS[b]]:
                S['glock'].add(glock(m, 0.5 if full(b) else 0.38), t0 + beat * BEAT + hum(), pan=0.12)
                if full(b):
                    S['lead'].add(whistle(m, d * BEAT * 0.92, 0.42), t0 + beat * BEAT + 0.01, pan=-0.1)

    # cues
    S['glock'].add(glock(86, 0.4), cue['sunPop'])
    for t, m in zip(cue['sprouts'], (74, 76, 78, 81, 83, 86)):
        S['pluck'].add(M.marimba(m, 0.45), t, pan=(m - 80) / 14)
    for t, m in zip(cue['fruits'], (71, 74, 78, 81, 83, 81, 78, 74, 76, 78, 81, 83, 86)):
        S['pluck'].add(M.marimba(m, 0.28), t, pan=(m - 78) / 12)
    for t, m in zip(cue['drops'], (57, 64, 61, 69, 64)):
        S['pluck'].add(M.marimba(m, 0.55, muted=True), t, pan=0.25)
    S['pluck'].add(M.marimba(74, 0.4), cue['cratePop'])
    S['pluck'].add(M.marimba(50, 0.6, muted=True), cue['crateLand'], pan=-0.1)
    S['fx'].add(boom(0.25) + 0, cue['doorClose'])
    S['perc'].add(snare(0.5), cue['doorClose'])
    for t, m in zip([cue['hubPin']] + cue['pins'], (74, 78, 81, 86)):
        S['pluck'].add(M.marimba(m, 0.4), t, pan=(m - 80) / 12)
    for t, m in zip(cue['values'], (78, 81, 86)):
        for mm in (m, m - 12):
            S['glock'].add(glock(mm, 0.5), t, pan=0.1)
        S['clap'].add(clap(0.8), t)
    # transitions: whooshes and risers
    for t, d in ((cue['sunGo'] - 0.1, 0.9), (cue['wipeStart'] + 0.2, 0.9), (cue['iris'] - 0.05, 0.8), (cue['mapPan'] - 0.05, 0.9), (cue['truckExit'] + 0.3, 0.8), (cue['merge'] - 0.1, 0.9)):
        S['fx'].add(whoosh(d) * 0.8, t, pan=0.0)
    for end, d in ((cue['wipe'], 2.0), (cue['cover'], 0.85), (bar(26, 1), 3.0)):
        S['fx'].add(riser(d), end - d)
    for k in range(16):                                                # snare roll into the values
        S['perc'].add(snare(0.25 + 0.5 * k / 16), bar(22, 2) + k * E8 / 2)
    for k in range(12):                                                # and into the logo
        S['perc'].add(snare(0.2 + 0.6 * k / 12), bar(25, 2) + k * E8 / 2)
    # logo: impact on the beat where the original logo completes, then a sparkle and the final hit
    S['kick'].add(kick(1.0), logo); kicks.append(logo)
    S['fx'].add(boom(0.9), logo)
    S['fx'].add(crash(0.7), logo)
    for m in (62, 66, 69, 74):
        S['keys'].add(M.piano(m, 0.5), logo)
    for k, m in enumerate((86, 90, 93, 98)):
        S['glock'].add(glock(m, 0.42 - 0.06 * k), logo + 0.05 + k * 0.06, pan=-0.2 + 0.15 * k)
    S['gtr'].add(strum(V['D'][2], 0.55, True, dur=2.5), logo)
    end = bar(29)
    S['kick'].add(kick(1.0), end); kicks.append(end)
    S['fx'].add(crash(0.55), end)
    S['gtr'].add(strum(V['D'][2], 0.6, True, dur=3.5), end)
    for m in (50, 57, 62, 66, 69, 74):
        S['keys'].add(M.piano(m, 0.45), end + 0.01)
    S['glock'].add(glock(86, 0.45), end)
    S['lead'].add(whistle(86, 1.4, 0.4), end)

    # sidechain: pad, bass and guitar breathe with the kick
    t = np.arange(N) / SR
    duck = np.ones(N)
    for k in kicks:
        i = int(k * SR)
        seg = duck[i:i + int(0.4 * SR)]
        e = 1 - 0.35 * np.exp(-np.arange(len(seg)) / SR / 0.11)
        duck[i:i + len(seg)] = np.minimum(seg, e)
    for k, depth in (('pad', 1.0), ('bass', 0.7), ('gtr', 0.5)):
        S[k].x *= 1 - depth * (1 - duck)

    target = {'kick': -24.5, 'clap': -30.5, 'perc': -33, 'bass': -27.5, 'gtr': -25, 'keys': -30, 'pad': -31, 'glock': -26,
              'lead': -30, 'pluck': -31, 'fx': -29}
    dry, send = np.zeros((2, N)), np.zeros((2, N))
    for k, st in S.items():
        g = 10 ** (target[k] / 20) / M.rms(st.x)
        dry += st.x * g
        send += st.x * g * st.send
        print(f'{k:6s} {20 * np.log10(g):6.1f} dB')
    wl = fftconvolve(send[0] + 0.3 * send[1], ir[0])[:N]
    wr = fftconvolve(send[1] + 0.3 * send[0], ir[1])[:N]
    mix = M.highpass(dry + 0.5 * np.stack([wl, wr]), 35)
    mix *= np.clip((DUR - t) / 2.5, 0, 1) ** 1.4
    mix = mix[:, : int(DUR * SR)]
    mix *= 0.8 / np.max(np.abs(mix))
    mix = np.tanh(mix * 1.3) / np.tanh(1.3)                           # gentle glue / limiting
    pcm = np.clip(mix.T * 32767 + rng.uniform(-0.5, 0.5, mix.T.shape) + rng.uniform(-0.5, 0.5, mix.T.shape), -32768, 32767).astype('<i2')
    with wave.open(out_path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print('wrote', out_path)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
