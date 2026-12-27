"""Speak a script in the owner's saved voice and, optionally, lay it on a video.

script.json: [{"text": "...", "style": "question|problem|solution|benefit", "at": 3.0}, ...]
"at" (seconds) is optional: without it a line follows the previous one after a natural pause.
"""
import argparse, json, os, re, subprocess, sys, tempfile, time
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent.parent / "voice"
HOME = Path(os.environ.get("MY_VOICE_HOME", Path.home() / ".cache/my-voice"))
SR = 24000
# Exact words of each reference recording: the model needs them to copy the delivery.
REF_TEXT = {
    "question": "الصفحة تاعها في المصحف شحال؟ وشحال فيها عدد الإطارات كاملين؟ وشحال تحتاج من يوم باش تكملها؟",
    "problem": "وعدم التنظيم، وما كاش خطة واضحة، وهذا يخليك كل مرة تقول نبدأ، ومن بعد تفشل.",
    "solution": "بصح الحمد لله لقينا الحل في هذا الكتاب المميز، المرشد المعين، في تسهيل حفظ القرآن الكريم، اللي فيه خطة مدروسة وبرنامج سهل ومنظم.",
    "benefit": "يعني يساعدك تحفظ خطوة بخطوة، برنامج الحفظ اليومي.",
}
STYLES = tuple(REF_TEXT)


def db(x):
    h = SR // 100
    return 20 * np.log10(np.sqrt((x[: len(x) // h * h].reshape(-1, h) ** 2).mean(1)) + 1e-9)


def trim(x):
    """Cut leading/trailing silence, breaths and stray low-level noise."""
    e = db(x)
    on = np.where(e > e.max() - 28)[0]
    a, b = max(0, on[0] - 4) * SR // 100, min(len(x), (on[-1] + 13) * SR // 100)
    y = x[a:b].copy()
    f, g = int(0.015 * SR), int(0.06 * SR)
    y[:f] *= np.linspace(0, 1, f)
    y[-g:] *= np.linspace(1, 0, g)
    return y


def drop_leak(x):
    """The model opens with ~0.4 s of noise, sometimes the tail of the reference's last word: start after that gap."""
    e = db(x); quiet = e < e.max() - 24; cut = run = 0
    for i, q in enumerate(quiet[:56]):
        run = run + 1 if q else 0
        if run >= 8: cut = i + 1
    return x[max(0, cut - 3) * SR // 100:]


def level(x):
    v = x[np.abs(x) > 0.02]
    return x * (0.08 / np.sqrt((v**2).mean())) if len(v) else x


def norm(t):
    t = re.sub(r"[\u064b-\u0652\u0640]", "", t)
    t = re.sub("[أإآٱ]", "ا", t).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub(r"[^\w]", "", t)


def cer(a, b):
    a, b = norm(a), norm(b)
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        q = [i]
        for j, y in enumerate(b, 1):
            q.append(min(p[j] + 1, q[-1] + 1, p[j - 1] + (x != y)))
        p = q
    return p[-1] / max(1, len(a))


def rise(x):
    """Semitones between the end of the line and its middle: > 0 means it goes up."""
    import librosa
    f = librosa.yin(x, fmin=80, fmax=350, sr=SR, hop_length=240)
    e = db(x)
    n = min(len(f), len(e))
    f = f[:n][e[:n] > e.max() - 18]
    return 12 * np.log2(np.median(f[-25:]) / np.median(f[-90:-30])) if len(f) > 95 else 0.0


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("script"); ap.add_argument("out", help=".mp3/.wav, or .mp4 with --video")
    ap.add_argument("--video"); ap.add_argument("--takes", type=int, default=2)
    ap.add_argument("--keep-audio", type=float, default=0.0, help="volume 0-1 for the video's own sound")
    a = ap.parse_args()
    lines = json.loads(Path(a.script).read_text())
    for l in lines:
        if l.setdefault("style", "question" if l["text"].rstrip().endswith("؟") else "solution") not in STYLES:
            sys.exit(f"unknown style {l['style']}: use one of {STYLES}")

    import librosa, soundfile as sf, torch, torchaudio
    from importlib.resources import files
    from f5_tts.infer.utils_infer import load_model, load_vocoder
    from f5_tts.model import DiT
    from faster_whisper import WhisperModel
    from habibi_tts.infer.utils_infer import infer_batch_process
    from omegaconf import OmegaConf
    from speechbrain.inference.speaker import EncoderClassifier
    torch.set_num_threads(os.cpu_count() or 4)
    arch = OmegaConf.load(str(files("f5_tts").joinpath("configs/F5TTS_v1_Base.yaml"))).model.arch
    voc = load_vocoder("vocos", is_local=True, local_path=str(HOME / "model/voc"), device="cpu")
    tts = load_model(DiT, arch, str(HOME / "model/alg/model.safetensors"), mel_spec_type="vocos",
                     vocab_file=str(HOME / "model/alg/vocab.txt"), device="cpu")
    asr = WhisperModel(str(HOME / "whisper"), device="cpu", compute_type="int8")
    spk = EncoderClassifier.from_hparams(source=str(HOME / "spk"), savedir=str(HOME / "spk-run"))
    emb = lambda w: spk.encode_batch(torch.tensor(librosa.resample(w, orig_sr=SR, target_sr=16000))[None].float()).squeeze().numpy()
    refs = {s: torchaudio.load(str(HERE / f"{s}.flac")) for s in STYLES}
    unit = lambda v: v / np.linalg.norm(v)
    me = unit(np.mean([unit(emb(r[0][0].numpy())) for r in refs.values()], axis=0))

    voiced = []
    for i, l in enumerate(lines):
        best = None
        for k in range(a.takes + (l["style"] == "question")):   # questions miss the rising end more often
            torch.manual_seed(100 * i + k + 1); t0 = time.time()
            w = next(infer_batch_process(refs[l["style"]], REF_TEXT[l["style"]] + " ", [l["text"]], tts, voc, progress=None,
                                         nfe_step=24, speed=l.get("speed", 0.88), device="cpu"))[0].astype("float32")
            w = drop_leak(w)
            w = trim(w)
            heard = " ".join(s.text for s in asr.transcribe(librosa.resample(w, orig_sr=SR, target_sr=16000), language="ar", beam_size=3)[0])
            v = emb(w); sim = float(v @ me / np.linalg.norm(v)); err = cer(l["text"], heard); up = rise(w)
            score = sim - 1.5 * err + (0.02 * np.clip(up, -5, 5) if l["text"].rstrip().endswith("؟") else 0)
            print(f"line {i+1} take {k+1}: {len(w)/SR:.1f}s sim {sim:.2f} err {err:.2f} rise {up:+.1f} ({time.time()-t0:.0f}s) {heard}", flush=True)
            if best is None or score > best[0]: best = (score, w, err)
        if best[2] > 0.2: print(f"WARNING line {i+1}: check the words, error {best[2]:.2f}")
        voiced.append(best[1])

    from unify import unify
    voiced = [level(x) for x in unify(voiced)]

    # Real pauses and breaths from the owner's own recording sit between the lines.
    ref = sf.read(HERE / "solution.flac")[0]; g = 0.08 / np.sqrt((ref[np.abs(ref) > 0.02] ** 2).mean())
    P = {n: sf.read(HERE / f"pause-{n}.flac")[0] * 0.8 * g for n in ("open", "short", "mid", "breath1", "breath2", "breath3")}
    out, xf = P["open"].copy(), int(0.03 * SR); ramp = np.linspace(0, np.pi / 2, xf)
    def add(p):
        nonlocal out
        out[-xf:] = out[-xf:] * np.cos(ramp) + p[:xf] * np.sin(ramp); out = np.concatenate([out, p[xf:]])
    for i, (l, w) in enumerate(zip(lines, voiced)):
        if i: add(P[f"breath{(i-1) % 3 + 1}"])
        if "at" in l:
            gap = int(l["at"] * SR) - len(out)
            if gap > xf: add(np.zeros(gap + xf))
            elif gap < -SR // 4: print(f"WARNING line {i+1} starts {-gap/SR:.1f}s late: shorten the lines before it")
        l["start"] = round(len(out) / SR, 2); add(w); l["end"] = round(len(out) / SR, 2)
    add(np.zeros(int(0.3 * SR)))
    print(json.dumps([{k: l[k] for k in ("start", "end", "text")} for l in lines], ensure_ascii=False))

    tmp = Path(tempfile.mkdtemp()); sf.write(tmp / "raw.wav", out, SR)
    fx = ("aresample=48000,highpass=f=75,equalizer=f=280:t=q:w=1:g=-1.5,equalizer=f=3500:t=q:w=1.2:g=1.5,"
          "acompressor=threshold=-20dB:ratio=1.5:attack=12:release=180")
    log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", tmp / "raw.wav", "-af", fx + ",ebur128", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    gain = -16 - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])
    run = lambda *c: subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, c)], check=True)
    run("-i", tmp / "raw.wav", "-af", f"{fx},volume={gain}dB,alimiter=limit=0.82:level=false", "-ar", 48000, tmp / "v.wav")
    if not a.video:
        run("-i", tmp / "v.wav", "-b:a", "320k", a.out) if a.out.endswith(".mp3") else run("-i", tmp / "v.wav", a.out)
        return
    probe = lambda *c: subprocess.run(["ffprobe", "-v", "error", *c, "-of", "csv=p=0", a.video], capture_output=True, text=True).stdout.strip()
    dur = float(probe("-show_entries", "format=duration"))
    if len(out) / SR > dur + 0.3: print(f"WARNING voice {len(out)/SR:.1f}s is longer than the video {dur:.1f}s: the end is cut")
    if a.keep_audio > 0 and probe("-select_streams", "a", "-show_entries", "stream=index"):
        mix = f"[0:a]volume={a.keep_audio},aresample=48000[b];[1:a]apad[v];[b][v]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.85:level=false[o]"
    else:
        mix = "[1:a]apad[o]"
    run("-i", a.video, "-i", tmp / "v.wav", "-filter_complex", mix, "-map", "0:v:0", "-map", "[o]", "-c:v", "copy",
        "-c:a", "aac", "-b:a", "192k", "-t", dur, "-movflags", "+faststart", a.out)


main()
