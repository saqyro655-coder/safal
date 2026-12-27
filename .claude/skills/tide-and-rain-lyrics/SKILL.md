---
name: tide-and-rain-lyrics
description: Deterministic, code-rendered animated lyric video in a coastal golden-hour rain & pier aesthetic (different from glass-to-neon-lyrics and night-city-lyrics). Built for viral TikTok/Reels (9:16) and YouTube (16:9) loops. Use when the user runs /tide-and-rain-lyrics, or asks for a lyric video with a pier, sea, waves, sunset rain, or a seamless loop.
argument-hint: "[song or clip] [lyrics] [optional: 16:9, accent colour]"
---

# Tide & Rain Lyrics

Song + lyrics → a looping video: two people apart on a pier in a storm, the sky parts, they walk to each other, dance in golden rain, and the last frame runs into the first.

The look is finished code in `scripts/`. Don't rewrite it per song. Your job is the lyrics, the plan and the checks.

| File | Job |
|---|---|
| `align.py` | demucs vocals, MMS_FA word times → `timing.json`; librosa beats, bar starts, kicks → `beats.json` |
| `render.mjs` | `plan`, `check`, `sheet`, `stills`, `same`, `full` |
| `engine.js`, `couple.js`, `engine.html` | draw frame n from those files and `plan.json` |

## Inputs

- Song (`.mp3`, `.wav`, or a clip with sound)
- Lyrics: plain lines in the order they are sung
- Ratio: `9:16` (default) or `16:9` (`--wide`)
- Optional colours: `--accent '#f5a65b'` (warm amber), `--sea '#113946'` (sea teal)

## Rules

1. **Never guess lyric timings.** They come only from `align.py`. If it can't run, stop and say why. Leave out only words that aren't sung in the audio, and say which.
2. **Contrast and safe zones.** Lyrics are bold #ffffff with shadow `rgba(4,14,20,.85)`, blur 18, y 4, inside 16–38% of the height. People, pier and surf stay at 58–95%. No watermarks, logos or extra captions.
3. **Contact sheet first.** Show `contact_sheet.png` and wait for the user's yes before `full`.
4. **Ask before overwriting.** `--force` only after that.
5. **Disk-safe.** PNG frames are piped straight into ffmpeg.
6. Songs and videos are the user's: never commit or upload them.

## 1. Set up

```bash
SK=.claude/skills/tide-and-rain-lyrics/scripts
W=lyric-videos/<slug>; mkdir -p $W               # exists already? ask: reuse, new name or overwrite
echo 'lyric-videos/' >> "$(git rev-parse --git-path info/exclude)"
ffmpeg -i <song or clip> -vn $W/song.wav         # cut off any app jingle at the end
(cd $W && npm init -y && npm i three esbuild @fontsource/outfit)
python3 -m venv ~/.cache/g2n && ~/.cache/g2n/bin/pip install "torch==2.8.0" "torchaudio==2.8.0" demucs librosa soundfile uroman
```

Also needed: ffmpeg, Node 18+, Playwright with Chromium. The first run downloads models from `dl.fbaipublicfiles.com`.

## 2. Timing

Write `$W/lyrics.txt`, one sung line per row. A lone `|` asks for a new screen.

```bash
~/.cache/g2n/bin/python $SK/align.py $W/song.wav $W/lyrics.txt $W [--bpm 107]
```

Pass `--bpm` whenever it is known: librosa can lock on to 4/3 of the real tempo. Words marked `!` are doubtful; tell the user. A run of them usually means those words aren't sung in this audio.

## 3. Plan

```bash
node $SK/render.mjs $W plan [--wide] [--no-rain] [--carry] [--audio file.wav] [--accent HEX] [--sea HEX]
```

- The video ends on a whole number of bars, so the beat carries on when the platform loops it.
- Each scene changes on the beat nearest its mark:

| Part | Scene |
|---|---|
| 0–15% | **Hook:** storm dusk, wind-blown rain, ripples on the beat, a seam of light between the two of them |
| 15–40% | **Build:** the storm parts to an amber sky over emerald sine waves with gold glints; they walk toward each other |
| 40–65% | **Drop:** backlit downpour that turns to floating gold sparks, zoom 1.0 → 1.045 on kicks, they meet and dance, oversized words snap in |
| 65–85% | **Bridge:** from above; a foam ring bursts behind each word as it is sung |
| 85–100% | **Loop outro:** mist, then the storm closes back to the first frame |

`--no-rain` removes the falling rain, drops and drip rings; gold sparks then fill the whole drop, and there is no umbrella (set `"umbrella": true` in `plan.json` to keep it). `--carry` ends with a princess carry instead of the two standing apart. `--audio` uses another file for the sound (it must start at the same moment as `song.wav`). The arc plays once, so it suits clips of about 15–60 s; for a full song, offer the best section. If the chorus isn't at 40–65%, say so and suggest a better cut of the song. After editing `plan.json`, run `check`.

When a second voice overlaps the main line, add it to `plan.json` as a smaller line below: `"second": [{"text": "I love you", "start": 25.19, "end": 28.19}]`. Its times must be measured too, for example from lyrics highlighted in the user's clip. Stacked voices often confuse the aligner: keep word times only where separate repeats of the line agree, otherwise show the whole line at once.

## 4. Contact sheet, then stop

```bash
node $SK/render.mjs $W sheet                  # 6 evenly spaced stills → contact_sheet.png
node $SK/render.mjs $W stills 2.1,9.4         # any other moments → test_sheet.png
node $SK/render.mjs $W same                   # frames repeat exactly, and the loop has no seam
```

Look at the sheet and one still at full size, then show the user the sheet, the screens and the doubtful words, and **wait for their yes**.

## 5. Render

```bash
node $SK/render.mjs $W full [--slug name]     # in the background
```

- `<slug>_master.mp4`: 1080×1920 or 1920×1080, 30 fps, H.264 yuv420p, CRF 18, AAC 192k, −14 LUFS
- `<slug>_whatsapp.mp4`: 720p, two-pass, under 20 MB

Check both with `ffprobe`, decode them fully, compare the sound's start with `song.wav`, and look at frames around every scene change and the last second.
