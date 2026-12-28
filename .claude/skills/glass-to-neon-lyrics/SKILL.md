---
name: glass-to-neon-lyrics
description: Make an emotional 16:9 lyric video that changes mood with the song, in the style of Arz Kiya Hai (Anuv Jain × Lost Stories) - a red glass Apple-Music-style lyrics card that shatters, full-screen clips with lyrics in the empty space, a key line with fire burning inside giant letters, and a pink neon ending in rain and water. Use when the user runs /glass-to-neon-lyrics, or attaches a song, its lyrics, cover art and clips or photos and asks for a lyric video, a glass-card or shattering-card lyric video, or a neon lyric ending.
argument-hint: "[song.mp3] [lyrics] [cover] [4-6 clips or photos + the mood for each part]"
---

# Glass to neon lyrics

Turn a song into a 1920×1080, 30 fps lyric video in four parts: **glass card → clips → key line → neon ending**.

The look lives in tested code beside this file. Don't rewrite it for each song: the user wants the same look every time. Your job is the part that needs judgement: reading the lyrics, matching clips to lines, and placing words in empty space. All of that goes into one file, `plan.json`.

| File in `scripts/` | Job |
|---|---|
| `align.py` | demucs vocals, torchaudio MMS_FA word timing, librosa beats → `words.json` |
| `engine.html`, `engine.js` | draws any frame on an HTML canvas from `plan.json` + `words.json` |
| `render.mjs` | checks the plan, makes stills and the contact sheet, renders and encodes |

## Rules for every run

- **Timings come only from forced alignment.** Never estimate one, type one in by hand or use a speech-to-text guess. If alignment can't run, stop and say what is missing.
- **Lyrics stay exactly as the user wrote them**: spelling, order, repeats, language. Showing a row in capitals is styling. Fixing a "typo" is not; ask.
- **Everything is drawn in code** from the user's own files. No stock footage and no image or video generators, even if such tools are connected.
- **Each clip has one place.** Never use it twice.
- **Two stops**: show the contact sheet and wait for a yes before the full render; ask before overwriting any file the user could care about.
- The song, clips and videos belong to the user. Don't commit them, publish them or send them to an outside service.

## 1. Collect and set up

Needed: song (or a clip of it), lyrics, cover art, 4–6 clips or photos, the mood for each part, song title and artists. Read title and artists from the audio tags (`ffprobe`) or the message. Ask once, in one message, for whatever is really missing. If the audio is a clip, use only the lyrics sung in it, and tell the user which lines you left out.

```bash
SK=.claude/skills/glass-to-neon-lyrics/scripts      # full path to this skill's scripts folder
W=lyric-videos/<song-slug>; mkdir -p $W/clips        # if $W exists, ask: reuse, new name or overwrite
git rev-parse --git-dir >/dev/null 2>&1 && echo 'lyric-videos/' >> "$(git rev-parse --git-path info/exclude)"

cp <song> $W/song.mp3; cp <cover> $W/cover.jpg       # keep the real extensions
(cd $W && npm init -y >/dev/null && npm i @fontsource/inter @fontsource/great-vibes)
touch $W/extra-fonts.css
python3 -m venv ~/.cache/g2n && ~/.cache/g2n/bin/pip install "torch==2.8.0" "torchaudio==2.8.0" demucs librosa soundfile uroman
```

- Also needed: `ffmpeg`, Node 18+, and Playwright with Chromium. Add `playwright` to the `npm i` only if `require('playwright')` fails.
- Keep the 2.8.0 pin: later torchaudio versions changed audio loading and saving. The first run downloads about 1.5 GB of models from `dl.fbaipublicfiles.com`. If the network blocks it, ask the user to allow that host. Don't switch to another way of timing.
- **Alphabets Inter can't draw** (Hindi, Punjabi, Urdu, Tamil…): add the matching font, then check that the letters join up in the stills. Great Vibes has Latin letters only, so a script-row word in Hindi is drawn in this font in red; tell the user.

  ```bash
  F=noto-sans-devanagari; (cd $W && npm i @fontsource/$F)
  sed "s/font-family: .*;/font-family: 'Extra Sans';/; s#url(\./files#url(/node_modules/@fontsource/$F/files#g" $W/node_modules/@fontsource/$F/800.css > $W/extra-fonts.css
  ```

## 2. Time every word

Save the lyrics to `$W/lyrics.txt`, one sung line per row, repeats written out as many times as they are sung. `[Chorus]`-style labels are skipped.

```bash
~/.cache/g2n/bin/python $SK/align.py $W/song.mp3 $W/lyrics.txt $W
```

It prints each line with its start time and marks doubtful words with `!`. Look at the output before going on:

- Many doubtful words in a row, or a line squeezed into a fraction of a second, means the lyrics don't match what is sung (a missing repeat, a verse outside the clip). Compare with the gaps, then ask the user which it is.
- One doubtful word is usually said differently from how it is spelled. Give its sound in a small JSON file (`{"24/7": "twenty four seven"}`) and rerun with `--pron`. The spelling on screen doesn't change.
- If a word stays doubtful, name it to the user and point them to it in the stills. Don't shift it by hand.

Word starts are when a word lights up. Word ends include the held note, measured from the vocal.

## 3. Prepare and look at the clips

```bash
# video: 30 fps frames, cropped to 16:9 and 10% oversized so the push-in stays sharp
mkdir -p $W/clips/hill && ffmpeg -v error -i <clip> -an -vf "fps=30,scale=2112:1188:force_original_aspect_ratio=increase:flags=lanczos,crop=2112:1188" -q:v 2 $W/clips/hill/%05d.jpg
ls $W/clips/hill | wc -l                             # this number is "frames" in the plan
# photo
ffmpeg -v error -i <photo> -vf "scale=2112:1188:force_original_aspect_ratio=increase:flags=lanczos,crop=2112:1188" -frames:v 1 -q:v 2 $W/clips/stars.jpg
```

For a vertical source, move the crop so no head is cut (`crop=2112:1188:0:<y>`). HDR phone clips need tone mapping, or the natural colours come out grey.

**Open the first, middle and last frame of every clip** and note: what it shows, the mood, how bright it is, where faces and people are, and where the empty space is. A person who walks can move into the text, so the box must be clear in all three.

## 4. Plan the song

Read the lyrics for meaning first: who speaks, what changes, which line hurts most. Then split on line boundaries:

| Part | Lines | Length |
|---|---|---|
| **card** | the opening, 3–6 lines | about 25–30% |
| **clips** | the story, one clip per idea | about 35–45% |
| **key** | the one line the song is about, ideally 1–4 words and near a drop or a pause | 2.5–6 s |
| **neon** | the release or goodbye, last 2–5 lines | about 20–25% |

- **Share out the clips**: 2–4 for the clips part, the brightest one (fire, sun, city lights) for inside the key line, and the rest for the neon ending, where they turn pink. If no clip is bright enough for the key line, use `"kind": "fire"`, which draws flames in code. The user's own words about mood win over your reading.
- Move each change of part to the nearest beat in `words.json`, as long as it stays between the last word before it and the first word after it.
- The key line needs at least 1 s after its last word starts, so the letters have time to grow; 1.5–2.5 s looks best. Pick another line if the singer runs straight on.
- A clip shorter than its slot plays at down to half speed, then runs forward and back. If a slot is over 3× the clip's length, say so and suggest a shorter section of the song or more clips.

**Tell the user the plan** in a short table (time, lines, clip, why it fits) and carry on. They can correct it at the contact sheet.

### plan.json

Numbers in `words` lists are the `i` values from `words.json`; numbers in `card.lines` are its `line` values. Times are seconds.

```json
{
  "title": "Song", "artists": "Artist × Artist", "cover": "cover.jpg", "audio": "song.mp3",
  "card": { "end": 18.2, "lines": [0, 1, 2, 3] },
  "shots": [
    { "src": "clips/stars.jpg", "kind": "still", "start": 18.2, "end": 26.0,
      "alive": ["stars", "shooting", "drift"], "sky": [0, 0, 1920, 760], "focus": [0.5, 0.4],
      "phrases": [
        { "box": [260, 120, 1400, 700], "align": "center",
          "rows": [ { "style": "small", "words": [22, 23] },
                    { "style": "big", "words": [24, 25] },
                    { "style": "script", "words": [26] } ] } ] },
    { "src": "clips/hill", "frames": 180, "start": 26.0, "end": 33.5, "in": "flash", "phrases": [] }
  ],
  "key": { "src": "clips/fire", "frames": 150, "start": 33.5, "end": 38.0, "in": "flash",
           "rows": [[40], [41, 42]] },
  "neon": { "start": 38.0, "end": 52.4, "in": "burn",
            "clips": [ { "src": "clips/city", "frames": 200, "start": 38.0 } ],
            "phrases": [[43, 44, 45], [46, 47, 48, 49]] }
}
```

- `box` is `[x, y, width, height]` on the 1920×1080 frame: the empty space, above the person or below the horizon and **never over a face**. Text is fitted inside it. Allow for the push-in, which grows the picture by 8% from `focus`.
- `rows`: small tracked caps, one big caps row, one word in red script. Keep rows in sung order, so the eye never jumps back; script can sit in the middle. The script word is the one that carries the feeling. Leave a row out when a phrase is short.
- One phrase is one line or half a line. The next phrase replaces it.
- `align`: `left`, `center`, `right`. `valign`: 0 top to 1 bottom. `"ink": "dark"` for bright skies. `scrim`: 0–0.5 soft shade behind the text (default 0.26). `scriptColor`: a brighter red such as `#ff4a52` when the clip itself is red.
- `alive` is for photos: `stars`, `shooting`, `drift`. `sky` is the area for stars; keep it off people and ground. `light` sets the drift colour, for example `rgba(255,220,150,.15)`.
- `in`: `flash`, `burn`, `fade` or `cut`. Flash for lift, burn for ache, fade (a soft dip) for quiet songs. The shatter covers the first change.
- `neon.phrases`: 1–5 words each. End a phrase where the singer breathes, so its last word has time to glow before the next one lands. `neon.end` equals the song's `duration`. With several neon clips, give each a `start`.

```bash
node $SK/render.mjs $W check
```

This fails if any word is missing, shown twice or outside its part, if a clip is used twice, or if there is a gap. Fix the plan until it passes.

## 5. Contact sheet, then stop

```bash
node $SK/render.mjs $W stills                 # picks the moments itself → contact-sheet.jpg
node $SK/render.mjs $W stills 24.5,31.2       # or your own times, which replace the sheet
```

Open the sheet, then every clip still at full size from `$W/stills/`. Check:

- no word on a face, also at the end of the shot after the push-in
- every word readable at phone size, with red script clear of a red or dark picture
- spelling matches the user's lyrics, with no empty boxes from a missing font
- the clip suits the line it sits under

Fix what you find first. Then show the user the contact sheet with the plan table and any doubtful words, and **wait for their yes**. Give a rough render time (about 6 frames a second on 4 cores: a minute of song takes around 5 minutes).

## 6. Render and deliver

```bash
node $SK/render.mjs $W full                   # add --force only after the user agrees to overwrite
```

Run it in the background; it prints progress. It writes:

- `video-1080p.mp4`: 1920×1080, 30 fps, the original audio with a short fade in and out
- `video-720p-whatsapp.mp4`: 720p, always under 20 MB

Before you call it done, check length and streams with `ffprobe`, and pull a few frames from the MP4 around the shatter, the key line and the last word. You can't hear it, so say that timing was checked against the alignment and ask the user to watch one line of each part with sound. Send both files the way this session sends files. On a cloud machine, remind them to download, because the folder doesn't last.

## The look

Fixed in `engine.js`, so don't re-specify it. Use this to judge stills and answer questions.

1. **Glass card**: slow wall of giant deep-red caps; a dark red frosted card in true perspective, swaying gently; each word fills dim to white exactly while it is sung; the next line waits blurred below; a shine crosses on every line change.
2. **Break**: thin light cracks spread over the last 0.9 s, then triangular shards fly at the camera with a red bloom into the first clip.
3. **Clips**: natural colours, 8% push-in, words arriving one by one, script writing itself on.
4. **Key line**: Inter 900 cut out of black, each word opening when sung, then growing out from inside its thickest stroke until the clip fills the frame.
5. **Neon**: pink duotone, darker below; words drop, land on their sung moment, bounce, flicker on, splash and mirror in a rippling floor; light rain and drops on the glass. After the last word the picture holds and fades out.
6. Grain and a soft vignette over everything.

If the user asks for a change of taste, put it in `"look"` in `plan.json` (`red`, `pink`, `tilt`, `wallSpeed`, `push`, `grain`, `vignette`, `floor`, `tint`, `neonLight`, and for the ending `natural` (true keeps the clip's own colours instead of one tint), `rain` (0 is a dry indoor floor, 1 is light, 4 is heavy), `wet` and `shade` (water and shadow colours as "r,g,b"); to end without neon at all, add `neon.plain`, a list of normal shots (same fields as `shots`) that replaces the glowing words; defaults are at the top of `engine.js`) so it affects this song only. Edit `engine.js` only when they want the style itself changed for good.
