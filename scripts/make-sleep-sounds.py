#!/usr/bin/env python3
"""Synthesise seamless, royalty-free sleep sounds for the app (needs numpy, ffmpeg).

Every sound is built as a periodic signal of L seconds, so it repeats with no seam.
  <out>/native/*.ogg  exactly L seconds (Android player loops the whole file)
  <out>/web/*.mp3     L + 1 seconds (the web player loops an inner L-second window)
"""
import subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

SR, L = 44100, 48
N = SR * L
F = np.fft.rfftfreq(N, 1 / SR)
T = np.arange(N) / SR


def noise(rng, shape):
    """Periodic noise with the given magnitude response shape(f)."""
    s = np.fft.rfft(rng.standard_normal(N)) * shape(np.maximum(F, 1e-3))
    s[0] = 0
    x = np.fft.irfft(s, N)
    return x / x.std()


def band(lo, hi, slope=0.0, order=2):
    return lambda f: (f / 1000) ** slope / np.sqrt((1 + (lo / f) ** (2 * order)) * (1 + (f / hi) ** (2 * order)))


def slow(rng, period, lo=0.0, hi=1.0):
    """Smooth periodic random control curve between lo and hi."""
    x = noise(rng, lambda f: np.exp(-(f * period) ** 2))
    return lo + (hi - lo) * (0.5 + 0.5 * np.tanh(x * 0.9))


def grains(rng, count, make):
    """Scatter short grains around the loop, wrapping past the end."""
    out = np.zeros(N)
    for _ in range(count):
        g = make(rng)
        i = rng.integers(N)
        k = min(len(g), N - i)
        out[i:i + k] += g[:k]
        out[:len(g) - k] += g[k:]
    return out


def drop(rng):
    d = rng.uniform(.004, .03)
    t = np.arange(int(d * 5 * SR)) / SR
    f = rng.uniform(900, 5200)
    return rng.pareto(2.5) * .25 * np.sin(2 * np.pi * f * t * (1 + 3 * t)) * np.exp(-t / d) * np.minimum(t / .0008, 1)


def stereo(fn, seed, width=.55):
    """Shared centre plus independent sides."""
    c, l, r = (fn(np.random.default_rng(seed + i)) for i in range(3))
    return np.stack([c * (1 - width) + l * width, c * (1 - width) + r * width])


def rain(rng):
    bed = noise(rng, band(350, 7500, -.35)) * slow(rng, 9, .8, 1)
    low = noise(rng, band(90, 420, -.3)) * .35
    return bed * .6 + low + grains(rng, 5200, drop) * 1.1


def river(rng):
    def bubble(r):
        d = r.uniform(.02, .07); t = np.arange(int(d * 5 * SR)) / SR
        f = r.uniform(320, 1500)
        return r.uniform(.1, .5) * np.sin(2 * np.pi * f * t * (1 + r.uniform(1, 5) * t)) * np.exp(-t / d) * np.minimum(t / .004, 1)
    return noise(rng, band(250, 2600, -.5)) * slow(rng, 2.5, .6, 1) * .55 + grains(rng, 4200, bubble)


def wind(rng):
    gust = slow(rng, 7, .15, 1)
    x = noise(rng, band(60, 380, -.5)) * (.35 + .65 * gust)
    x += noise(rng, band(350, 900, -.4, 3)) * gust ** 2 * .55
    x += noise(rng, lambda f: np.exp(-((f - 620) / 60) ** 2)) * gust ** 4 * .16
    return x


def fire(rng):
    def crack(r):
        d = r.uniform(.001, .009); n = int(d * 6 * SR); t = np.arange(n) / SR
        return min(r.pareto(1.8), 9) * .5 * r.standard_normal(n) * np.exp(-t / d)
    body = noise(rng, band(40, 260, -.5)) * slow(rng, 1.2, .5, 1)
    hiss = noise(rng, band(1500, 6000, -.3)) * slow(rng, 3, .02, .12)
    c = np.fft.irfft(np.fft.rfft(grains(rng, 620, crack)) * band(500, 6500)(np.maximum(F, 1e-3)), N)
    return body * .55 + hiss + c * 1.5


def fan(rng):
    hum = sum(a * np.sin(2 * np.pi * f * T + p) for f, a, p in ((58, .28, 0), (116, .2, 1), (174, .09, 2), (232, .05, 3)))
    return noise(rng, band(70, 900, -.55)) * (1 + .06 * np.sin(2 * np.pi * 9 * T)) * .8 + hum * .6


def brown(rng):
    return noise(rng, band(35, 9000, -1.0, 1))


def sea():
    # Four 12 s swells per loop, each with its own height
    rng = np.random.default_rng(70)
    env = np.zeros(N); foam = np.zeros(N)
    for k in range(4):
        amp = rng.uniform(.75, 1)
        p = ((T - k * 12 - rng.uniform(-1, 1)) % L)
        env += amp * np.where(p < 4.2, np.sin(np.pi / 2 * p / 4.2) ** 3, np.exp(-(p - 4.2) / 2.3))
        foam += amp * np.where(p < 3.9, np.clip((p - 2.4) / 1.5, 0, 1) ** 2, np.exp(-(p - 3.9) / 3.0))
    def one(r):
        return (noise(r, band(50, 420, -.5)) * (.22 + .8 * env) + noise(r, band(500, 5200, -.5)) * (.04 + .75 * foam))
    return stereo(one, 71)


def thunder():
    rng = np.random.default_rng(80)
    out = stereo(rain, 81) * .34
    out /= 1
    for start, amp in ((5, 1.0), (21, .6), (35, .85)):
        p = (T - start) % L
        e = np.minimum(p / .25, 1) * np.exp(-p / 3.2) * (.55 + .45 * slow(rng, .7))
        for ch in range(2):
            out[ch] += amp * 2.4 * e * noise(rng, band(28, 150, -.7))
        out += amp * .5 * np.minimum(p / .06, 1) * np.exp(-p / .8) * noise(rng, band(120, 700, -.6))
    return out


def crickets():
    out = np.zeros((2, N)); rng = np.random.default_rng(90)
    # chirp counts per loop are whole numbers, so every cricket is periodic
    for f, chirps, pan, amp in ((4150, 62, .2, 1), (4480, 53, .8, .8), (3890, 71, .55, .45), (4720, 44, .35, .3)):
        ph = (T * chirps / L + rng.random()) % 1 * (L / chirps)
        pulse = np.zeros(N)
        for j in range(4):
            q = (ph - j * .038) / .026
            pulse += np.where((q > 0) & (q < 1), np.sin(np.pi * np.clip(q, 0, 1)) ** 2, 0)
        s = amp * pulse * np.sin(2 * np.pi * round(f * L) / L * T) * slow(rng, 8, .45, 1)
        out[0] += s * np.sqrt(1 - pan); out[1] += s * np.sqrt(pan)
    air = stereo(lambda r: noise(r, band(120, 900, -.6)), 95)
    return out * .5 + air * .16


SOUNDS = {
    'rain': lambda: stereo(rain, 10), 'wind': lambda: stereo(wind, 20, .4), 'sea': sea,
    'thunder': thunder, 'river': lambda: stereo(river, 30), 'fire': lambda: stereo(fire, 40, .5),
    'crickets': crickets, 'fan': lambda: stereo(fan, 50, .35), 'brown': lambda: stereo(brown, 60, .5),
}
LEVEL = {'crickets': .055, 'thunder': .1, 'fire': .1}


def build(name, out):
    x = SOUNDS[name]()
    x = x / np.sqrt((x ** 2).mean()) * LEVEL.get(name, .13)
    x = np.tanh(x * 1.05) * .95  # soft limit peaks
    for sub, ext, sig, codec in (('native', 'ogg', x, ['-c:a', 'libvorbis', '-q:a', '4']),
                                 ('web', 'mp3', np.concatenate([x, x[:, :SR]], 1), ['-c:a', 'libmp3lame', '-b:a', '112k'])):
        p = out / sub / f'{name}.{ext}'
        p.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', *codec, str(p)],
                       input=sig.T.astype('<f4').tobytes(), check=True)
    d = np.abs(np.diff(x, axis=1)); seam = np.abs(x[:, 0] - x[:, -1]).max()
    return f'{name:9} rms {x.std():.3f} peak {np.abs(x).max():.2f} seam/typical {seam / np.percentile(d, 99.9):.2f}'


if __name__ == '__main__':
    out = Path(sys.argv[1])
    with ThreadPoolExecutor(3) as ex:
        for line in ex.map(lambda n: build(n, out), SOUNDS):
            print(line, flush=True)
