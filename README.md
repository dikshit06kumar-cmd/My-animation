# The Sea Got a Door

A 43-second vertical (1080×1920) story film about the Eastern Scheldt
storm surge barrier: after the 1953 flood the Dutch planned a wall across
the estuary, then built a dam made of doors instead.

Everything is code. The worlds are painted flat-colour models with ink
outlines built in three.js; the people are 2D cutouts with hand-drawn ink
lines standing inside them; the camera is driven from the frame number.

- `script.md` — the shot table, the rulebook check, the fact map
- `camera_plan.md` — per shot: path, travel, layers, in-world labels
- `sentence_times.json` — where every sentence starts and ends
- `src/timing.js` — the `CUTS` array everything else is built on
- `src/kit.js` — palette, toon shading, ink outlines, painted textures, props
- `src/char3.js` — the characters
- `src/worldsA.js`, `src/worldsB.js` — the eleven locations
- `src/scenery.js` — pillars, doors, deck, ships, rain
- `src/shots.js` — camera paths, light and fog per location
- `src/engine.js` — renderer, depth-of-field pass, frame evaluation
- `.github/workflows/render.yml` — builds the MP4 on GitHub's machines

## Adding your voice-over

1. Record the three chapters in one take, pausing about half a second at
   each full stop.
2. Get the file into this repository, at the top level, named
   `voiceover.m4a` (or `.wav` / `.mp3`). On the phone: Voice Memos → share
   → Save to Files, then add it to the project in the Files view.
3. Push, or run the `render` workflow from the Actions tab.

The workflow runs `node scripts/prepare_voiceover.mjs` first, which:

- finds every silence longer than **0.9 s** and replaces it with **0.3 s**
  (a kept pause never gets longer than it was), writing
  `out/voiceover_trimmed.wav`;
- finds the sentence breaks in the trimmed audio — the 10 longest gaps —
  and rewrites `sentence_times.json` with real starts and ends;
- falls back to sharing the measured total out by word count if it cannot
  find ten clear gaps, and says so in the file.

Then the picture is rendered against those times, so a cut lands on the
real end of a sentence rather than on an estimate.

Without a recording the film still renders, silent, on the estimated
timing (3.35 words per second). `sentence_times.json` says which it is in
its `source` field: `voiceover`, `proportional` or `estimated`.

## Rendering locally

```
npm install
node scripts/prepare_voiceover.mjs      # optional, needs ffmpeg
npm run render                          # out/full_silent.mp4
node scripts/make_pdf.mjs               # voiceover.pdf
```

Muxing the voice-over by hand:

```
npx remotion ffmpeg -y -i out/full_silent.mp4 -i out/voiceover_trimmed.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest out/final.mp4
```

## Known limits

- Models are procedural, not imported; nothing was downloaded.
- The barrier is built at 0.6 of full size so one 42 m door can be framed
  from 30 m away. Nothing on screen shows a ruler.
- The depth-of-field pass renders the scene twice per frame (colour, then
  a half-resolution depth pass). On a CPU-only runner that is the slow
  part; `--concurrency=2` keeps the tabs from thrashing.
- If a ground-floor opening of a lifted facade ever renders as a black
  patch, that is a known failure of the reference project, not of this
  one; report it if it appears.
