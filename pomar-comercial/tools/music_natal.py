"""Christmas soundtrack: a calm, original arrangement of "Noite Feliz" (Silent Night,
Franz Gruber 1818, public domain) in C major, 3/4 at 78 BPM: 2 bars of intro + the 24-bar tune = 60 s.

Music box and a soft flute carry the tune over felt piano, warm pad and a light bass; sleigh bells
ride under the truck scene, and chimes, marimba and reverse swells land on the animation cues
exported with `PAGE=natal.html node tools/render.cjs cues tools/cues-natal.json`.
Instruments come from tools/music.py.

Usage: python3 tools/music_natal.py tools/cues-natal.json output/trilha-natal.wav
"""
import json, os, sys, wave
import numpy as np
from scipy.signal import fftconvolve

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import music as M  # noqa: E402

SR, N, DUR = M.SR, M.N, M.DUR
BEAT = 60 / 78
BAR = 3 * BEAT
rng = np.random.default_rng(21)


def bar(n, beat=0.0):
    return (n - 1) * BAR + beat * BEAT


def flute(m, dur, vel=0.5):
    f = M.mtof(m)
    n = int((dur + 0.5) * SR)
    t = np.arange(n) / SR
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 0.6)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    y = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph)
    y += 0.02 * M.lowpass(rng.normal(0, 1, n), 2500)                # breath
    env = np.minimum(1, t / 0.09) * (0.9 + 0.1 * np.exp(-t / 0.4))
    k0 = int(dur * SR)
    env[k0:] *= np.cos(np.linspace(0, np.pi / 2, n - k0)) ** 2
    return y * env * vel


def jingle(vel=0.5):
    n = int(0.4 * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for f, a, d in ((5200, 1, .09), (6900, .8, .07), (8100, .6, .06), (9600, .45, .05), (11300, .3, .04)):
        for _ in range(3):
            off = int(rng.uniform(0, 0.014) * SR)
            fk = f * rng.uniform(0.97, 1.03)
            y[off:] += a * np.sin(2 * np.pi * fk * t[: n - off]) * np.exp(-t[: n - off] / d)
    y = y / 8 + 0.5 * M.bandpass(rng.normal(0, 1, n), 6000, 12000) * np.exp(-t / 0.02)
    return y * vel


VOICE = {  # pad voicing, bass root, piano broken chord (6 eighths per 3/4 bar)
    'C': ([55, 60, 64, 67], 36, [48, 55, 64, 67, 72, 67]),
    'G': ([55, 59, 62, 67], 43, [43, 50, 59, 62, 67, 62]),
    'G7': ([55, 59, 65, 67], 43, [43, 50, 59, 65, 67, 65]),
    'F': ([53, 57, 60, 65], 41, [41, 48, 57, 60, 65, 60]),
    'Am': ([52, 57, 60, 64], 45, [45, 52, 60, 64, 69, 64]),
}
CHORDS = ['C', 'C'] + ['C'] * 4 + ['G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G', 'G7', 'C', 'Am', 'C', 'G7', 'C', 'C']
G5, A5, E5, D6, B5, C6, F6, E6, F5, D5, C5 = 79, 81, 76, 86, 83, 84, 89, 88, 77, 74, 72
TUNE = [  # (melody bar 1..24, beat, beats, midi)
    (1, 0, 1.5, G5), (1, 1.5, .5, A5), (1, 2, 1, G5), (2, 0, 3, E5),
    (3, 0, 1.5, G5), (3, 1.5, .5, A5), (3, 2, 1, G5), (4, 0, 3, E5),
    (5, 0, 2, D6), (5, 2, 1, D6), (6, 0, 3, B5), (7, 0, 2, C6), (7, 2, 1, C6), (8, 0, 3, G5),
    (9, 0, 2, A5), (9, 2, 1, A5), (10, 0, 1.5, C6), (10, 1.5, .5, B5), (10, 2, 1, A5),
    (11, 0, 1.5, G5), (11, 1.5, .5, A5), (11, 2, 1, G5), (12, 0, 3, E5),
    (13, 0, 2, A5), (13, 2, 1, A5), (14, 0, 1.5, C6), (14, 1.5, .5, B5), (14, 2, 1, A5),
    (15, 0, 1.5, G5), (15, 1.5, .5, A5), (15, 2, 1, G5), (16, 0, 3, E5),
    (17, 0, 2, D6), (17, 2, 1, D6), (18, 0, 1.5, F6), (18, 1.5, .5, D6), (18, 2, 1, B5), (19, 0, 3, C6), (20, 0, 3, E6),
    (21, 0, 1.5, C6), (21, 1.5, .5, G5), (21, 2, 1, E5), (22, 0, 1.5, G5), (22, 1.5, .5, F5), (22, 2, 1, D5), (23, 0, 6, C5),
]


def main(cues_path, out_path):
    cue = json.load(open(cues_path))
    ir = M.make_ir(T60=2.9, length=4.0)
    S = {k: M.Stem(send) for k, send in (('pad', 0.4), ('piano', 0.32), ('bass', 0.05), ('box', 0.5), ('flute', 0.4),
                                         ('pluck', 0.42), ('jingle', 0.3), ('swell', 0.25))}
    hum = lambda: rng.normal(0, 0.006)

    for b, name in enumerate(CHORDS, start=1):
        padv, root, arp = VOICE[name]
        t0, last = bar(b), b == len(CHORDS)
        S['pad'].add(M.pad(padv, (DUR - t0 + 0.2) if last else BAR + 0.25, att=2.4 if b == 1 else 1.0), t0 - (0 if b == 1 else 0.25))
        if b >= 3:
            S['bass'].add(M.bass(root, BAR - 0.05 if not last else 3.5, 0.6), t0 + 0.01)
        if 3 <= b <= 24:
            dense = 7 <= b <= 22
            dyn = 0.75 if b < 7 else 0.8 if b > 22 else 1.0
            for e in range(6):
                if not dense and e % 2:
                    continue
                m = arp[e]
                v = [0.44, 0.28, 0.33, 0.27, 0.3, 0.26][e] * dyn
                S['piano'].add(M.piano(m, v + rng.normal(0, 0.02)), t0 + e * BEAT / 2 + hum(), pan=(m - 60) / 40)

    # intro: a music box rocking gently on C
    for i, m in enumerate([84, 88, 91, 96, 91, 88, 84, 88, 91, 96, 91, 88]):
        S['box'].add(M.bell(m, 0.2 + 0.04 * (i % 3 == 0), T=2.2), i * BEAT / 2 + 0.05, pan=0.15)

    # the tune: music box + soft flute (piano doubles it an octave down in the middle)
    for mb, beat, beats, m in TUNE:
        t = bar(mb + 2, beat) + hum()
        d = beats * BEAT
        S['box'].add(M.bell(m, 0.42, T=min(3.4, 1.2 + d * 0.6)), t, pan=0.1)
        S['flute'].add(flute(m - 12, d * 0.96, 0.5), t + 0.02, pan=-0.12)
        if 9 <= mb <= 20:
            S['piano'].add(M.piano(m - 12, 0.3), t, pan=0.05)

    # lights, stars and the fruit tree
    for k, m in enumerate((84, 88, 91, 96, 100)):
        S['box'].add(M.bell(m, 0.3 - 0.03 * k, T=2.6), cue['lightsOn'] + k * 0.06, pan=-0.3 + 0.15 * k)
    for m in (84, 91, 100):
        S['box'].add(M.bell(m, 0.26, T=3.4), cue['star'], pan=0.2)
    for t, m in zip(cue['treeRows'], (72, 76, 79, 84, 88, 91)):
        S['pluck'].add(M.marimba(m, 0.36), t, pan=(m - 80) / 14)
    for k, m in enumerate((79, 84, 88, 91)):
        S['box'].add(M.bell(m, 0.22, T=2.4), cue['coneLights'] + k * 0.07, pan=0.25)
    for m in (84, 88, 91):
        S['box'].add(M.bell(m + 12, 0.2, T=3.0), cue['topStar'], pan=0.2)

    # sleigh bells while the truck drives
    for k in range(int((bar(19) - bar(15)) / (BEAT / 2))):
        t = bar(15) + k * BEAT / 2
        fade = min(1, k / 6) * min(1, (cue['truckStop'] - t) / 1.2) if t < cue['truckStop'] else 0
        if fade > 0:
            S['jingle'].add(jingle((0.6 if k % 2 == 0 else 0.35) * fade), t + hum(), pan=0.25)

    # dishes landing on the table
    for t, m in zip(cue['ceia'], (72, 76, 79, 81, 84, 79, 81, 84, 86, 88, 84, 91)):
        S['pluck'].add(M.marimba(m, 0.24), t, pan=(m - 80) / 14)

    # greeting card: chime when the original logo is complete, sparkle as "Feliz Natal" is written, final chord
    for k, m in enumerate((84, 88, 91, 96)):
        S['box'].add(M.bell(m, 0.3 - 0.04 * k, T=3.6), cue['logoDone'] + k * 0.08, pan=-0.2 + 0.15 * k)
    for k in range(7):
        S['box'].add(M.bell(96 + (k * 5) % 12, 0.1, T=1.6), cue['write'] + k * 0.22, pan=-0.4 + 0.12 * k)
    for k, m in enumerate((48, 55, 60, 64, 67, 72)):
        S['piano'].add(M.piano(m, 0.36 - 0.02 * k), bar(25) + k * 0.05, pan=(m - 60) / 30)
    S['box'].add(M.bell(96, 0.18, T=4.0), bar(25) + 0.4, pan=0.2)

    # reverse swells into the scene changes
    for hit, notes, length in ((cue['sw3'], [60, 64, 67, 72], 1.8), (cue['sw4'], [60, 65, 69, 72], 1.6),
                               (cue['sw5'], [55, 59, 62, 67], 1.6), (cue['sw6'], [60, 64, 67, 72, 76], 2.0)):
        S['swell'].add(M.reverse_swell(notes, length, ir), hit - length, pan=0.0)

    target = {'pad': -28, 'piano': -26, 'bass': -37, 'box': -24.5, 'flute': -28, 'pluck': -30, 'jingle': -35, 'swell': -31}
    dry, send = np.zeros((2, N)), np.zeros((2, N))
    for k, st in S.items():
        g = 10 ** (target[k] / 20) / M.rms(st.x)
        dry += st.x * g
        send += st.x * g * st.send
    wl = fftconvolve(send[0] + 0.35 * send[1], ir[0])[:N]
    wr = fftconvolve(send[1] + 0.35 * send[0], ir[1])[:N]
    mix = M.highpass(dry + 0.6 * np.stack([wl, wr]), 42)
    t = np.arange(N) / SR
    mix *= np.clip((DUR - t) / 2.2, 0, 1) ** 1.5
    mix = mix[:, : int(DUR * SR)]
    mix *= 0.89 / np.max(np.abs(mix))
    mix = np.tanh(mix * 1.05) / np.tanh(1.05)
    pcm = np.clip(mix.T * 32767 + rng.uniform(-0.5, 0.5, mix.T.shape) + rng.uniform(-0.5, 0.5, mix.T.shape), -32768, 32767).astype('<i2')
    with wave.open(out_path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print('wrote', out_path)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
