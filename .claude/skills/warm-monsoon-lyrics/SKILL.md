---
name: warm-monsoon-lyrics
description: Make a 30 fps lyric video in the "Warm Monsoon Glass" look, built for Raindance (Dave & Tems, 107 BPM) - fogged glass that rain clears, a couple swaying in silhouette on a wet street, amber and coral bokeh, ripples on every beat, a rain freeze on the climax line, bold sans for Dave and italic serif for Tems. Use when the user runs /warm-monsoon-lyrics, or asks for a monsoon, rainy glass or rain-dance lyric video, or a two-singer lyric video with a cool and a warm mood.
argument-hint: "[song or clip] [lyrics with who sings what] [optional: 16:9]"
---

# Warm Monsoon Glass lyrics

Song + lyrics → 1080×1920 (or 1920×1080) master and a 720p WhatsApp copy under 20 MB. Pipeline: demucs → torchaudio MMS_FA word alignment → librosa beats → `<canvas>` in headless Chrome → ffmpeg.

The look is finished code in `scripts/`. Don't rewrite it per song. Your job is the lyrics, who sings what, and checking.

| File | Job |
|---|---|
| `align.py` | vocals, word times, beats, bar starts → `words.json` |
| `render.mjs` | `plan`, `check`, `stills`, `same`, `full` |
| `engine.js`, `couple.js`, `engine.html` | draw frame n from `plan.json` + `words.json` |

## Rules

- **Word times come only from forced alignment.** Never estimate, shift or type one. If it can't run, stop and say why.
- **Lyrics stay as the user gave them.** Leave out only words that aren't sung in the audio, and say which.
- **No logos, watermarks or extra graphics.** No stock footage or image generators.
- **Two stops:** the contact sheet needs the user's yes before `full`; ask before overwriting any file (`--force` only after that).
- Songs and videos are the user's: never commit or upload them.

## 1. Set up

```bash
SK=.claude/skills/warm-monsoon-lyrics/scripts
W=lyric-videos/<song-slug>; mkdir -p $W          # exists already? ask: reuse, new name or overwrite
echo 'lyric-videos/' >> "$(git rev-parse --git-path info/exclude)"
ffmpeg -i <song or clip> -vn $W/song.wav         # cut off any app jingle at the end
(cd $W && npm init -y && npm i three esbuild @fontsource/poppins @fontsource/fraunces)
python3 -m venv ~/.cache/g2n && ~/.cache/g2n/bin/pip install "torch==2.8.0" "torchaudio==2.8.0" demucs librosa soundfile uroman
```

Also needed: ffmpeg, Node 18+, Playwright with Chromium. The first run downloads models from `dl.fbaipublicfiles.com`.

## 2. Lyrics and timing

`$W/lyrics.txt`: one sung line per row, with the singer above. A lone `|` asks for a new screen.

```
[Dave]
And let me tell you | why I'ma bless ya
[Tems]
It's the way | my mind's falling away
```

If you're not sure who sings a line, measure the pitch of `vocals.wav` with `librosa.pyin` (Dave sits near 130 Hz, Tems near 300 Hz) and tell the user. For other artists, use `[Dave]` for the cool, bold voice and `[Tems]` for the warm one.

```bash
~/.cache/g2n/bin/python $SK/align.py $W/song.wav $W/lyrics.txt $W --bpm 107
```

- **Always pass `--bpm` when it is known.** Without it librosa heard Raindance at 143.6, which is 4/3 too fast.
- Words marked `!` are doubtful: tell the user. A run of them, or a last line with scores near 0, usually means those words aren't sung in this audio.
- Bar starts are an estimate. If the freeze releases on the wrong beat, rerun with `--downbeat 0` to `3`.

## 3. Plan

```bash
node $SK/render.mjs $W plan [--climax LINE] [--wide] [--audio file.wav]
```

Writes `plan.json`: screens of at most 5 words, and the 0.8 s rain freeze that ends on the first bar start inside the climax line (default: the last line; numbers are the `line` values in `words.json`). `--audio` uses another file for the sound, such as one with a soft ending; it must start at the same moment as `song.wav`. Edit the file for taste, then run `check`.

## 4. Contact sheet, then stop

```bash
node $SK/render.mjs $W stills                 # 8 stills or fewer → contact-sheet.jpg
node $SK/render.mjs $W stills 4.2,17.0        # or your own times; this replaces the sheet
node $SK/render.mjs $W same                   # proves frames come out identical in any order
```

Look at the sheet and one still at full size: words inside the 15–40% band, couple and reflections below 45%, spelling right. Show the user the sheet, the screens and the doubtful words, and **wait for their yes**.

## 5. Render

```bash
node $SK/render.mjs $W full                   # in the background; about 1–2 frames a second on 4 cores
```

Writes `video-1080p-master.mp4` and `video-720p-whatsapp.mp4`, sound at −14 LUFS. Check both with `ffprobe`, decode them fully, compare the sound's start with `song.wav`, and look at frames around the fog, a singer change, the freeze and the last word.

## The look (fixed in `engine.js`)

- Sky #0D1F28 → #1B3B48, ground #091116, lamp and bokeh #FFB454, highlight #E87A90, 35 mm grain at 5%.
- 0–2 s: fogged glass; running drops wipe it clear.
- Depth: two skylines, bokeh, street lamp with a rain cone, couple. Each pans and zooms by its own distance. The couple sways once a bar (half-time).
- Every beat drops ripples in the lower third; the first beat of a bar adds one round their feet.
- Dave: cooler, 12% tighter, joined hands. Tems: amber and coral bloom, big slow orbs, arms round each other.
- Climax: rain hangs in the air for 0.8 s with a backlight rim, and falls again on the bar start.
- Dave's words: Poppins Bold #FFFFFF, pop from 0.94. Tems' words: Fraunces Bold Italic #FFF8F0, float up 14 px. Both have the double dark shadow.
