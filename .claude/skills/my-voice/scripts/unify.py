"""Give every line the same voice: one base pitch, one tone colour. Intonation inside each line stays."""
import numpy as np, parselmouth
from parselmouth.praat import call
from scipy.signal import istft, stft

SR = 24000
BASE_HZ = 182      # the owner's own median pitch, measured on their demo video
BANDS = [(100, 300), (300, 700), (700, 1500), (1500, 3000), (3000, 5500), (5500, 10000)]
CENTRES = [200, 500, 1100, 2250, 4250, 7750]
FREQS = np.fft.rfftfreq(1024, 1 / SR)


def median_pitch(x):
    f = parselmouth.Sound(x.astype(float), SR).to_pitch_ac(time_step=.01, pitch_floor=85, pitch_ceiling=350).selected_array["frequency"]
    v = 12 * np.log2(f[f > 0] / 100); m = np.median(v)
    return np.median(v[abs(v - m) < 9])          # semitones over 100 Hz, octave errors dropped


def fit(y, n):
    return np.pad(y, (0, max(0, n - len(y))))[:n]


def retune(x, target, keep):
    s = parselmouth.Sound(x.astype(float), SR); med = median_pitch(x)
    man = call(s, "To Manipulation", .01, 85, 350); old = call(man, "Extract pitch tier")
    new = call("Create PitchTier", "p", 0, s.duration)
    for i in range(1, call(old, "Get number of points") + 1):
        d = 12 * np.log2(call(old, "Get value at index", i) / 100) - med
        if abs(d) > 9: d -= 12 * np.sign(d)
        call(new, "Add point", call(old, "Get time from index", i), 100 * 2 ** ((target + keep * d) / 12))
    call([new, man], "Replace pitch tier")
    return fit(call(man, "Get resynthesis (overlap-add)").values[0], len(x))


def colour(x):
    S = np.abs(stft(x, SR, nperseg=1024)[2]) ** 2; e = S.sum(0); p = S[:, e > e.max() * .003].mean(1)
    v = np.array([10 * np.log10(p[(FREQS >= a) & (FREQS < b)].mean() + 1e-12) for a, b in BANDS])
    return v - v.mean()


def unify(lines, base_hz=BASE_HZ, keep=.75):
    lines = [retune(x, 12 * np.log2(base_hz / 100), keep) for x in lines]
    C = [colour(x) for x in lines]; avg = np.mean(C, 0); out = []
    for x, c in zip(lines, C):
        g = np.interp(np.log(FREQS + 1), np.log(np.array(CENTRES) + 1), np.clip(avg - c, -6, 6) * .9)
        S = stft(x, SR, nperseg=1024)[2]
        out.append(fit(istft(S * 10 ** (g / 20)[:, None], SR, nperseg=1024)[1], len(x)))
    return out
