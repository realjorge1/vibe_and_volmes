"""The game's small sounds, made from the same sampled instruments as the beats.

    py scripts/sfx/make_sfx.py

Each sound is a tiny arrangement played by the GeneralUser GS SoundFont through
FluidSynth (see scripts/beats/fetch_tools.py), with some air and a little room
added here, then levelled so nothing jumps out. Output: assets/sfx/*.wav, short
44.1 kHz 16-bit files that play with no decoding delay.

Nobody has listened to these yet: the numbers say they're clean, not that
they're good. Judge them on a phone and change them here.
"""
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'beats'))
from beatlib.sfrender import render  # noqa: E402
from beatlib.dsp import SR, secs  # noqa: E402

OUT = os.path.abspath(os.path.join(HERE, '..', '..', 'assets', 'sfx'))
BPM = 120.0

# General MIDI programs.
GLOCK, VIBES, MARIMBA, CELESTA, EPIANO, HARP = 9, 11, 12, 8, 4, 46
STRINGS, BRASS, HORN, TRUMPET, TIMPANI, CHOIR, PAD, ORCHHIT = 48, 61, 60, 56, 47, 52, 89, 55
BASS = 33
REVCYM = 119


class N:
    """A note in beats, the shape the renderer expects."""

    def __init__(self, t, pitch, dur=0.5, vel=90):
        self.t, self.pitch, self.dur, self.vel = t, pitch, dur, vel


def part(notes, program, seconds, gain=0.5):
    return render(notes, 0, program, BPM, secs(seconds), tail_s=0.0, gain=gain)


def lowpass(x, hz):
    b, a = butter(2, hz / (SR / 2), 'low')
    return lfilter(b, a, x, axis=0)


def highpass(x, hz):
    b, a = butter(2, hz / (SR / 2), 'high')
    return lfilter(b, a, x, axis=0)


def room(x, wet=0.16, seconds=0.9, seed=3):
    """A small, soft room: decaying filtered noise, a little different each side."""
    n = secs(seconds)
    rng = np.random.default_rng(seed)
    env = np.exp(-np.linspace(0, 7.0, n))
    ir = rng.standard_normal((n, 2)) * env[:, None]
    ir = lowpass(ir, 5200)
    ir /= np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True))
    out = np.stack(
        [np.convolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)],
        axis=1,
    )
    return x + wet * out


def noise_swell(seconds, hz=2400, rise=0.8):
    """Air moving: filtered noise that rises and falls."""
    n = secs(seconds)
    rng = np.random.default_rng(11)
    x = highpass(lowpass(rng.standard_normal((n, 2)), hz), 300)
    peak = int(n * rise)
    env = np.concatenate([np.linspace(0, 1, peak) ** 2, np.linspace(1, 0, n - peak) ** 1.5])
    return x * env[:, None]


def sub_thump(seconds, hz=62.0, level=0.5):
    """A soft low note under a moment, felt more than heard."""
    n = secs(seconds)
    t = np.arange(n) / SR
    bend = hz * (1 + 0.5 * np.exp(-t * 26))
    x = np.sin(2 * np.pi * np.cumsum(bend) / SR) * np.exp(-t * 7.0) * level
    return np.stack([x, x], axis=1)


def mix(*parts, seconds):
    n = secs(seconds)
    out = np.zeros((n, 2))
    for p, gain in parts:
        m = min(len(p), n)
        out[:m] += p[:m] * gain
    return out


def finish(x, name, peak=0.82):
    """Level it, fade the very end so it can't click, write it."""
    x = x - np.mean(x, axis=0, keepdims=True)
    # Trim silence off the back, keep a short tail.
    level = np.max(np.abs(x), axis=1)
    last = np.max(np.nonzero(level > 10 ** (-60 / 20))[0]) if np.any(level > 0) else len(x) - 1
    x = x[: min(len(x), last + secs(0.03))]
    fade = min(secs(0.05), len(x))
    x[-fade:] *= np.linspace(1, 0, fade)[:, None]
    # No click at the front either.
    x[: 32] *= np.linspace(0, 1, 32)[:, None]
    x = x * (peak / max(1e-9, np.max(np.abs(x))))
    path = os.path.join(OUT, f'{name}.wav')
    sf.write(path, x, SR, subtype='PCM_16')
    rms = 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    print(f'{name:9s} {len(x) / SR:5.2f}s  {rms:6.1f} dB rms  {os.path.getsize(path) // 1024:4d} KB')


# Keys: everything sits around C major so sounds in a row don't argue.
def neutral():
    """A choice landed: one soft marimba note."""
    x = part([N(0, 72, 0.3, 84)], MARIMBA, 0.5)
    finish(room(x, 0.1), 'neutral', 0.55)


def good():
    """A win: a vibraphone rising a fifth, with a touch of celesta on top."""
    v = part([N(0, 72, 0.4, 88), N(0.22, 79, 0.9, 96)], VIBES, 1.0)
    c = part([N(0.22, 91, 0.6, 62)], CELESTA, 1.0)
    finish(room(mix((v, 1.0), (c, 0.5), seconds=1.0)), 'good', 0.72)


def great():
    """A real jump: three notes climbing, with harp underneath."""
    v = part([N(0, 72, 0.4, 90), N(0.2, 76, 0.4, 96), N(0.4, 84, 1.2, 108)], VIBES, 1.5)
    c = part([N(0.4, 96, 0.9, 74), N(0.4, 91, 0.9, 60)], GLOCK, 1.5)
    h = part([N(0.0, 60, 0.6, 62), N(0.05, 67, 0.6, 62), N(0.1, 72, 0.6, 62), N(0.4, 76, 1.0, 74)], HARP, 1.5)
    finish(room(mix((v, 1.0), (c, 0.42), (h, 0.55), seconds=1.5), 0.2), 'great', 0.8)


def bad():
    """A setback: two low, muted notes falling. Disappointed, not cruel."""
    e = part([N(0, 62, 0.5, 80), N(0.26, 58, 0.9, 74)], EPIANO, 1.0)
    b = part([N(0.26, 34, 0.8, 70)], BASS, 1.0)
    x = lowpass(mix((e, 1.0), (b, 0.55), seconds=1.0), 1800)
    finish(room(x, 0.12), 'bad', 0.62)


def advance():
    """A month turning: air moving past and one low, warm chord settling."""
    air = noise_swell(0.8, 3000, 0.42)
    pad = part([N(0.5, 48, 0.8, 60), N(0.5, 55, 0.8, 54), N(0.5, 64, 0.8, 50)], EPIANO, 1.1)
    x = mix((air, 0.05), (pad, 0.75), (np.roll(sub_thump(1.1), secs(0.25), axis=0), 0.28), seconds=1.1)
    finish(room(x, 0.14), 'advance', 0.58)


def locked():
    """Out of energy: a soft, closed knock."""
    m = part([N(0, 48, 0.2, 80)], MARIMBA, 0.4)
    x = lowpass(mix((m, 1.0), (sub_thump(0.4, 70, 0.5), 0.5), seconds=0.4), 1400)
    finish(x, 'locked', 0.55)


def level():
    """A new level: strings and horn opening up, four rising steps."""
    h = part([N(0, 60, 0.45, 86), N(0.25, 64, 0.45, 90), N(0.5, 67, 0.45, 96), N(0.75, 72, 1.8, 108)], HORN, 2.4)
    s = part([N(0.75, 60, 1.8, 76), N(0.75, 67, 1.8, 76), N(0.75, 76, 1.8, 76)], STRINGS, 2.4)
    g = part([N(0.75, 96, 1.0, 66), N(1.0, 91, 0.8, 54)], GLOCK, 2.4)
    finish(room(mix((h, 1.0), (s, 0.75), (g, 0.28), seconds=2.4), 0.22), 'level', 0.8)


def release():
    """Release night: the air rushes in, then a big warm hit that hangs."""
    air = noise_swell(1.05, 4200, 0.92)
    t0 = 1.85
    chord = [48, 55, 60, 64, 67, 72]
    b = part([N(t0, p, 2.6, 112) for p in chord], BRASS, 3.0)
    s = part([N(t0, p, 2.8, 96) for p in chord + [76, 79]], STRINGS, 3.0)
    t = part([N(t0, 36, 1.0, 110)], TIMPANI, 3.0)
    g = part([N(t0, 84, 1.6, 74), N(t0, 91, 1.6, 64)], GLOCK, 3.0)
    x = mix((air, 0.07), (b, 1.0), (s, 0.72), (t, 0.75), (g, 0.25), seconds=3.0)
    finish(room(x, 0.24, 1.3), 'release', 0.86)


def chart():
    """The numbers came in: a roll that lands on a bright stab."""
    roll = [N(i * 0.06, 41, 0.08, 40 + i * 3) for i in range(18)]
    t = part(roll + [N(1.1, 36, 0.8, 112)], TIMPANI, 2.0)
    b = part([N(1.1, p, 1.1, 108) for p in (55, 60, 64, 72)], BRASS, 2.0)
    g = part([N(1.1, 88, 0.8, 76)], GLOCK, 2.0)
    finish(room(mix((t, 0.9), (b, 1.0), (g, 0.3), seconds=2.0), 0.2), 'chart', 0.82)


def award():
    """Your name in the envelope: a short, proud fanfare."""
    tr = [N(0, 60, 0.3, 96), N(0.34, 60, 0.15, 90), N(0.5, 67, 0.5, 102), N(1.0, 72, 2.2, 116)]
    t = part(tr, TRUMPET, 3.4)
    b = part([N(1.0, p, 2.2, 104) for p in (48, 55, 64, 67)], BRASS, 3.4)
    s = part([N(1.0, p, 2.3, 92) for p in (60, 64, 67, 72, 76)], STRINGS, 3.4)
    p = part([N(1.0, 36, 1.0, 112), N(0.5, 43, 0.3, 80)], TIMPANI, 3.4)
    c = part([N(1.0, 84, 1.8, 84)], CHOIR, 3.4)
    g = part([N(1.0, 96, 1.2, 70), N(1.25, 91, 1.0, 58)], GLOCK, 3.4)
    x = mix((t, 0.85), (b, 1.0), (s, 0.7), (p, 0.8), (c, 0.35), (g, 0.22), seconds=3.4)
    finish(room(x, 0.26, 1.3), 'award', 0.86)


# ─── The reaction ladder ──────────────────────────────────────────────────────
# A result's size should be audible. A nudge ticks, a real move sounds, and a
# run of good calls climbs: root, third, fifth, octave. Break the run and the
# next good call is back at the root, so the ladder means something.

def tick():
    """The smallest acknowledgement: a short, quiet marimba tap."""
    x = part([N(0, 84, 0.16, 62)], MARIMBA, 0.3)
    finish(highpass(x, 400), 'tick', 0.34)


def _combo(step, pitch, sparkle):
    """One rung of the streak: a vibes note with a little more light each time."""
    v = part([N(0, pitch, 0.45, 88 + step * 5)], VIBES, 0.85)
    c = part([N(0.02, pitch + 12, 0.5, 44 + step * 12)], CELESTA, 0.85)
    x = mix((v, 1.0), (c, sparkle), seconds=0.85)
    finish(room(x, 0.1 + step * 0.03), f'combo{step + 1}', 0.6 + step * 0.06)


def combos():
    """Four rungs in C: 72, 76, 79, 84."""
    for i, pitch in enumerate((72, 76, 79, 84)):
        _combo(i, pitch, 0.22 + i * 0.16)


def coin():
    """Money in: two bright notes up, quick."""
    g = part([N(0, 84, 0.2, 86), N(0.1, 91, 0.5, 92)], GLOCK, 0.75)
    finish(room(g, 0.12), 'coin', 0.66)


def drain():
    """Money out: the same shape, inverted and dulled."""
    e = part([N(0, 67, 0.22, 76), N(0.1, 60, 0.6, 70)], EPIANO, 0.8)
    x = lowpass(mix((e, 1.0), (sub_thump(0.8, 58, 0.4), 0.35), seconds=0.8), 1500)
    finish(room(x, 0.1), 'drain', 0.56)


def riser():
    """Half a second of anticipation before something big lands."""
    air = noise_swell(0.55, 5200, 0.95)
    s = part([N(0, 48, 0.5, 48), N(0, 60, 0.5, 42)], STRINGS, 0.6)
    x = mix((air, 0.1), (s, 0.4), seconds=0.6)
    finish(x, 'riser', 0.46)


def heart():
    """Someone in your life: warm, close, no sparkle."""
    h = part([N(0, 60, 0.5, 72), N(0.14, 64, 0.5, 68), N(0.28, 67, 0.9, 76)], HARP, 1.1)
    finish(room(h, 0.18), 'heart', 0.56)


def shatter():
    """Something broke. Short, dry, over quickly."""
    n = noise_swell(0.3, 9000, 0.06)
    x = mix((highpass(n, 2200), 0.5), (sub_thump(0.4, 74, 0.55), 0.5), seconds=0.4)
    finish(x, 'shatter', 0.6)


def unlock():
    """Something opened up: a short harp run."""
    h = part([N(0, 67, 0.2, 70), N(0.07, 72, 0.2, 76), N(0.14, 76, 0.2, 82), N(0.21, 79, 0.7, 90)], HARP, 1.0)
    c = part([N(0.21, 91, 0.6, 56)], CELESTA, 1.0)
    finish(room(mix((h, 1.0), (c, 0.4), seconds=1.0), 0.16), 'unlock', 0.64)


ALL = (
    neutral, good, great, bad, advance, locked, level, release, chart, award,
    tick, combos, coin, drain, riser, heart, shatter, unlock,
)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    # With names on the command line, render only those (so a new sound can be
    # tried without touching the ones already judged on a phone).
    wanted = set(sys.argv[1:])
    for make in ALL:
        if not wanted or make.__name__ in wanted:
            make()
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024
    print(f'total {total} KB in {OUT}')
