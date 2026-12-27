#!/usr/bin/env python3
"""Separate vocals, force-align the user's lyrics word by word, find beats.

usage: align.py song.mp3 lyrics.txt outdir [--bpm 107] [--downbeat 0-3] [--pron pron.json]

lyrics.txt  one sung line per row, exactly as the user wrote it. A row that is only
            a [Section label] is skipped. A lone | inside a row
            asks for a new screen there. Repeats must be written out as sung.
--bpm       the song's known tempo. Without it librosa may lock to 4/3 or 3/4 of the
            real tempo; the script prints how well the tempo fits so you can see it.
--downbeat  which of the first four beats is "one", if the estimate is wrong.
pron.json   optional {"24/7": "twenty four seven"}: how to SAY a word that has no letters.
            Only alignment uses it; the video always shows the user's spelling.
writes      outdir/timing.json, outdir/beats.json, outdir/vocals.wav, outdir/no_vocals.wav
"""
import argparse, json, os, re, subprocess, sys, unicodedata
from pathlib import Path
import librosa, numpy as np, soundfile as sf, torch, torchaudio
from torchaudio.pipelines import MMS_FA

ap = argparse.ArgumentParser()
ap.add_argument("song"); ap.add_argument("lyrics"); ap.add_argument("out")
ap.add_argument("--pron"); ap.add_argument("--bpm", type=float); ap.add_argument("--downbeat", type=int)
a = ap.parse_args()
out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
pron = json.loads(Path(a.pron).read_text("utf-8")) if a.pron else {}

# ---- lyrics -> words (display text is never altered) -------------------------------
lines, singers, cuts, who = [], [], [], None
for row in Path(a.lyrics).read_text("utf-8-sig").splitlines():
    row = row.strip()
    tag = re.fullmatch(r"\[(.*)\]", row)
    if tag: who = tag[1].strip().lower()
    elif row:
        ws = row.split(); cut = set(); keep = []
        for w in ws: cut.add(len(keep)) if w == "|" else keep.append(w)
        lines.append(keep); singers.append(who); cuts.append(cut)
if not lines:
    sys.exit("lyrics file has no sung lines")

_ur = None
def sound(w):
    """letters a-z and ' only, which is all the MMS_FA alphabet has"""
    global _ur
    s = pron.get(w, w)
    if any(c.isalpha() and "LATIN" not in unicodedata.name(c, "") for c in s):
        if _ur is None:
            import uroman; _ur = uroman.Uroman()
        s = _ur.romanize_string(s)
    s = unicodedata.normalize("NFKD", s).replace("\u2019", "'").lower()
    return re.sub(r"[^a-z']", "", s).strip("'")

words, silent = [], []
for li, ws in enumerate(lines):
    for wi, w in enumerate(ws):
        k = sound(w)
        if k: words.append(dict(i=len(words), w=w, line=li, singer=singers[li], cut=wi in cuts[li], _k=k))
        elif any(c.isalnum() for c in w): silent.append(w)
        elif words and words[-1]["line"] == li: words[-1]["w"] += " " + w   # lone dash, emoji
if silent:
    sys.exit(f"these words have no letters to align, add them to --pron: {sorted(set(silent))}")

# ---- vocals ------------------------------------------------------------------------
voc, inst = out / "vocals.wav", out / "no_vocals.wav"
if not voc.exists():
    mix = out / "mix.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.song, "-ar", "44100", "-ac", "2", str(mix)], check=True)
    subprocess.run([sys.executable, "-m", "demucs", "--two-stems", "vocals", "-n", "htdemucs", "--shifts", "0",
                    "-o", str(out / "stems"), str(mix)], check=True,
                   env={**os.environ, "HF_HUB_OFFLINE": "1"})     # straight to the original model host
    d = out / "stems" / "htdemucs" / "mix"
    (d / "vocals.wav").replace(voc); (d / "no_vocals.wav").replace(inst)

SR, HOP = MMS_FA.sample_rate, 320                       # one model frame = 20 ms
y, _ = librosa.load(voc, sr=SR, mono=True)
y = y / (np.abs(y).max() + 1e-9)
duration = len(y) / SR

# ---- emissions in 30 s windows with 2 s of context (a whole song needs too much RAM) --
model = MMS_FA.get_model(with_star=True).eval()
D = MMS_FA.get_dict(star="*")
C, L = 2 * SR, 30 * SR
n = int(np.ceil(len(y) / HOP))
pad = np.pad(y, (C, C + L))
em = []
with torch.inference_mode():
    for st in range(0, len(y), L):
        e, _ = model(torch.from_numpy(pad[st:st + L + 2 * C]).float()[None])
        em.append(e[0, C // HOP:(C + L) // HOP])
em = torch.cat(em)[:n]
em = torch.log_softmax(em, -1) if em.exp().sum(-1).max() > 2.5 else em

# ---- align; a star between lines soaks up ad-libs, breaths and instrumentals ---------
def align(em, ws, t0=0.0):
    tok, own, prev = [D["*"]], [-1], None
    for w in ws:
        if prev is not None and w["line"] != prev: tok.append(D["*"]); own.append(-1)
        prev = w["line"]
        for c in w["_k"]: tok.append(D[c]); own.append(w["i"])
    tok.append(D["*"]); own.append(-1)
    if len(tok) > len(em): return None
    ali, sc = torchaudio.functional.forced_align(em[None], torch.tensor([tok], dtype=torch.int32), blank=0)
    spans = torchaudio.functional.merge_tokens(ali[0], sc[0].exp())
    assert len(spans) == len(tok)
    out = {}
    for w in ws:
        sp = [s for s, o in zip(spans, own) if o == w["i"]]
        out[w["i"]] = dict(s=t0 + sp[0].start * HOP / SR, e=t0 + sp[-1].end * HOP / SR,
                           score=float(sum(s.score * (s.end - s.start) for s in sp) / sum(s.end - s.start for s in sp)))
    return out

got = align(em, words)
if got is None: sys.exit("more letters than audio: these lyrics are longer than this clip")
for w in words: w.update(got[w["i"]])

# Second look at lines with a doubtful word, heard alone. Long held notes can pull the next
# word early in the full pass; a doubtful word takes the new time if it scores better.
for li in sorted({w["line"] for w in words if w["score"] < 0.2}):
    ws = [w for w in words if w["line"] == li]
    before = [w["e"] for w in words if w["i"] < ws[0]["i"]]
    after = [w["s"] for w in words if w["i"] > ws[-1]["i"]]
    a0 = max(0.0, ws[0]["s"] - 0.4, before[-1] if before else 0.0)
    b0 = after[0] - 0.02 if after else duration
    seg = y[int(a0 * SR):int(b0 * SR)]
    if not 0.5 < len(seg) / SR < 40: continue
    with torch.inference_mode():
        e, _ = model(torch.from_numpy(seg / (np.abs(seg).max() + 1e-9)).float()[None])
    new = align(e[0], ws, a0)
    for w in ws if new else []:
        v, k = new[w["i"]], w["i"]
        lo = words[k - 1]["s"] if k else -1
        hi = words[k + 1]["s"] if k + 1 < len(words) else duration
        if w["score"] < 0.2 and v["score"] > w["score"] and lo < v["s"] < hi: w.update(v)

# The aligner marks where the last letter begins, not how long the note is held. Measure
# the hold from the vocal's loudness, up to the next word.
rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=HOP)[0]
rms = np.convolve(rms, np.ones(5) / 5, "same")
gate = max(0.012, 0.12 * float(np.percentile(rms, 95)))
for k, w in enumerate(words):
    lim = words[k + 1]["s"] if k + 1 < len(words) else duration
    f = int(w["e"] * SR / HOP)
    while f < len(rms) and f * HOP / SR < lim and rms[f] > gate: f += 1
    w["e"] = min(lim, max(w["e"], f * HOP / SR, w["s"] + 0.06))
    a0, b0 = int(w["s"] * SR / HOP), int(w["e"] * SR / HOP) + 1
    w["voiced"] = bool(rms[a0:b0].max() > gate)

# ---- beats from the instrumental --------------------------------------------------
b, bsr = librosa.load(inst if inst.exists() else a.song, sr=22050, mono=True)
onset = librosa.onset.onset_strength(y=b, sr=bsr)
ft = librosa.times_like(onset, sr=bsr)
tempo = float(np.atleast_1d(librosa.beat.beat_track(onset_envelope=onset, sr=bsr, start_bpm=a.bpm or 110)[0])[0])
def fit(bpm):                       # best steady grid at this tempo: (strength, first beat)
    p = 60 / bpm
    return max((float(np.interp(np.arange(o, duration, p), ft, onset).mean() / onset.mean()), o) for o in np.arange(0, p, 0.005))
near = np.arange((a.bpm or tempo) - 1.0, (a.bpm or tempo) + 1.01, 0.05)
bpm = float(max(near, key=lambda x: fit(x)[0])); strength, first = fit(bpm)
_, tracked = librosa.beat.beat_track(onset_envelope=onset, sr=bsr, bpm=bpm, tightness=300, units="time")
grid = np.arange(first, duration + 8, 60 / bpm)
if strength > 1.8: beats = grid     # produced to a click: the steady grid is truer than the tracker's frames
else:                               # played live: follow librosa's own beats, then carry on steadily
    beats = np.concatenate([tracked, tracked[-1] + 60 / bpm * np.arange(1, 14)])
print(f"tempo {bpm:.2f}, grid strength {strength:.2f} (other tempos: " + ", ".join(f"{x:.1f} -> {fit(x)[0]:.2f}" for x in (bpm * 3 / 4, bpm * 4 / 3, bpm / 2, bpm * 2)) + ")")
# "one" of the bar: kick and chord changes together. An estimate, so say how clear it is.
low = librosa.onset.onset_strength(y=b, sr=bsr, fmax=150, n_mels=16)
ch = librosa.feature.chroma_cqt(y=b, sr=bsr); inner = beats[beats < duration - 0.3]
idx = librosa.time_to_frames(inner, sr=bsr); sync = librosa.util.sync(ch, idx, aggregate=np.median)
nov = np.r_[0, np.linalg.norm(np.diff(sync, axis=1), axis=0)][-len(inner):]
kick = np.array([low[max(0, k - 2):k + 3].max() for k in idx])
sc = [float(np.mean(kick[p::4]) / kick.mean() + np.mean(nov[p::4]) / nov.mean()) for p in range(4)]
one = a.downbeat if a.downbeat is not None else int(np.argmax(sc))
print("bar start scores", np.round(sc, 2), "-> beat", one)

flag = [w["i"] for w in words if w["score"] < 0.1 or not w["voiced"]]
for w in words:
    w.pop("_k"); w["s"], w["e"], w["score"] = round(w["s"], 3), round(w["e"], 3), round(w["score"], 3)
json.dump(dict(duration=round(duration, 3), check=flag, words=words), open(out / "timing.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
# kicks: strong hits in the low band
kf = librosa.onset.onset_detect(onset_envelope=low, sr=bsr, units="frames", delta=0.12)
kicks = [round(float(t), 3) for t, f in zip(librosa.frames_to_time(kf, sr=bsr), kf) if low[f] > 1.2 * low.mean()]
json.dump(dict(tempo=round(bpm, 3), beats=[round(float(x), 3) for x in beats], downbeats=[round(float(x), 3) for x in beats[one::4]], kicks=kicks), open(out / "beats.json", "w"), indent=1)
print(len(kicks), "kicks")
last = -1
for w in words:
    if w["line"] != last: print(f"\n{w['s']:7.2f}  ", end=""); last = w["line"]
    print(("!" if w["i"] in flag else "") + f"{w['i']}:{w['w']}", end=" ")
print(f"\n\n{len(words)} words, {duration:.1f} s, {len(beats)} beats. Doubtful (marked !): {len(flag)}")
