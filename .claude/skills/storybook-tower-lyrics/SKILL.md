---
name: storybook-tower-lyrics
description: Make a warm 9:16 love-story lyric reel in the style of Banjaara Mai Tera (Banjaare) - up to 12 hand-painted storybook frames with a slow camera push, soft dissolves, small fireflies, dust, embers or petals, and the lyrics as a big bold crimson Devanagari word tower in the clean sky, each word blurring in the moment it is sung. Use when the user runs /storybook-tower-lyrics, or gives a song, its lyrics and frames V01-V12 (images or Google Flow clips) and asks for a storybook, banjara or word-tower lyric reel.
argument-hint: "[song.mp3, 30-60 s] [lyrics, Hinglish or Devanagari] [V01-V12 images or clips]"
---

# Storybook tower lyrics

Turn a 30–60 s song cut, its lyrics and the user's painted frames into a 1080×1920, 30 fps lyric reel. The look lives in tested code beside this file; don't rewrite it for each song. Your work is the lyrics, matching lines to pictures, and checking the stills.

| File in `scripts/` | Job |
|---|---|
| `align.py` | separates the vocals and times every word → `words.json` |
| `engine.html`, `engine.js` | draws any frame from `plan.json` + `words.json` |
| `render.mjs` | `plan` drafts, `check` tests, `stills` makes the contact sheet, `full` renders |

## Rules for every run

- **Needed: the song file, the lyrics and the frames.** If one is missing, ask for it in one short message and stop. Don't replace the frames with generated or stock pictures, and never spend the user's credits, unless they ask.
- **Word times come only from the alignment.** Never guess them or type them in. If it can't run, say what is missing.
- **Lyrics stay the user's words.** Writing Hinglish in Devanagari is only a change of script: same words, same order, same repeats. Tell the user if a spelling is uncertain.
- Ask before overwriting an earlier video. Don't commit or publish the song, frames or videos.
- **Show the contact sheet and wait for a yes before the full render**, unless the user already said to go straight to the finished video.

## 1. Set up

```bash
SK=.claude/skills/storybook-tower-lyrics/scripts      # full path to this skill's scripts folder
W=lyric-videos/<song-slug>; mkdir -p $W/frames $W/clips $W/fonts      # if $W exists, ask first
echo 'lyric-videos/' >> "$(git rev-parse --git-path info/exclude)"
cp <song> $W/song.mp3                                  # the name must start with "song."
(cd $W && npm init -y >/dev/null && npm i @fontsource/noto-serif-devanagari)
cp $W/node_modules/@fontsource/noto-serif-devanagari/files/*-{devanagari,latin}-900-normal.woff2 $W/fonts/
[ -x ~/.cache/g2n/bin/python ] || { python3 -m venv ~/.cache/g2n && ~/.cache/g2n/bin/pip install "torch==2.8.0" "torchaudio==2.8.0" demucs librosa soundfile uroman; }
```

Also needed: ffmpeg, Node 18+, Playwright with Chromium. The first alignment downloads about 1.5 GB of models from `dl.fbaipublicfiles.com`; if the network blocks it, ask the user to allow that host.

**Frames** → `$W/frames/V01.jpg … V12.jpg`, cropped to 9:16 (`scale=1188:2112:force_original_aspect_ratio=increase:flags=lanczos,crop=1188:2112`, `-q:v 2`). **Clips** → also a folder of 30 fps frames with the same id; the draft plan uses the clip instead of the picture:

```bash
mkdir -p $W/clips/V01 && ffmpeg -v error -i V01.mp4 -an -vf "fps=30,scale=1188:2112:force_original_aspect_ratio=increase:flags=lanczos,crop=1188:2112" -q:v 2 $W/clips/V01/%05d.jpg
```

Every id also needs a picture in `frames/` (use the clip's first frame). If uploads have other names, open them and match them to the story order; ask only if it is unclear. Look for a generator's watermark and tell the user if there is one.

## 2. Lyrics and timing

- `$W/lyrics.txt`: one sung line per row, exactly what is sung in this cut, repeats written out.
- `$W/display.txt`: the same rows in Devanagari, **word for word** (same number of words per row). Skip it if `lyrics.txt` is already in Devanagari. Haryanvi stays Haryanvi (`म्हारा`, `थारी`, `सै`); don't turn it into Hindi.

```bash
~/.cache/g2n/bin/python $SK/align.py $W/song.mp3 $W/lyrics.txt $W
```

It marks doubtful words with `!`. Many in a row means the lyrics don't match this cut (a missing repeat or a verse outside it): check, then ask. For one word sung differently from its spelling, use `--pron` (see the top of `align.py`).

## 3. Plan

```bash
node $SK/render.mjs $W plan
```

This drafts `plan.json`: lines shared over the pictures in order, light or dark ink picked from each picture, particles set for the story of V01–V12. **Then improve it by reading the lyrics and looking at every picture.** Keep the story order; move words between neighbouring shots so a line sits on the picture it fits.

```json
{ "src": "clips/V07", "frames": 240, "start": 24.3, "band": "dark", "fx": "fireflies",
  "focus": [0.5, 0.7], "box": [80, 250, 920, 560], "pull": true,
  "phrases": [ { "words": [40, 41, 42, 43] }, { "words": [44, 45, 46] } ] }
```

- `words`: the `i` values in `words.json`. One phrase is one tower: 2–7 words, broken where the singer breathes. The next tower replaces it. Add `"rows": [2, 2]` (words per row) when the automatic break splits a pair that belongs together or leaves a short word alone.
- `start`: a little before the first word (about 0.35 s). The change is a 0.7 s dissolve centred on it.
- `band`: `light` (deep crimson, for pale skies) or `dark` (brighter crimson, for night). `ink` sets one shot's colour.
- `box`: `[x, y, width, height]` for the tower on 1080×1920. Move or shrink it if a head or lantern is in the way; `phrases` can have their own.
- `fx`: `fireflies`, `dust`, `embers`, `petals` or `none`. They stay in the lower part, away from the words.
- `pull` makes the camera ease out instead of in (good for the last frame). `push`: 0.075 by default; use 0.03 for a clip that already moves. `focus` is the point the push goes to. `pan` in pixels gives a slow sideways drift.
- Changes to the whole look go in `"look"`; the defaults are at the top of `engine.js`.

## 4. Stills, then stop

```bash
node $SK/render.mjs $W stills            # one still per tower → contact-sheet.jpg
node $SK/render.mjs $W stills 12.4,30.1  # your own times → stills/sheet.jpg
```

Every run checks the plan first and stops if a word is missing, repeated or outside its shot. Lines with `?` are things to look at: low contrast or a busy lyric band. Open the sheet and look for: words over a face or a lantern, crimson that is hard to read at phone size, broken Devanagari joins, wrong spelling, a picture that doesn't suit its line. Fix, then show the user the sheet with any doubtful words, and wait for their yes.

## 5. Render and deliver

```bash
node $SK/render.mjs $W full              # --force only after the user agrees to overwrite
```

Run it in the background. It writes `video-1080x1920.mp4` and `video-whatsapp.mp4` (under 20 MB). Before sending: check both with `ffprobe`, compare the length with the song, and open a few frames from the MP4 around two dissolves and the last word. You can't hear it, so say the timing was checked against the alignment. Send both files.

If the user has no frames yet, give them the Google Flow prompts they already have, or write 12 in the same form: people in the lower 55%, and one plain band from 15% to 40% of the height, marked LIGHT or DARK.
