# A 3D teaser in 59.67 seconds

**One more?** Keep the first request, the waiting and the return in a single shot. The player learns what holding still means. Later, after the last piece of fruit, the same hand and the same words have a history.

In a storybook, the turn of a page can cover a jump forward. Here a berry changes flavor while hovering near the same spot. Save the time on repeated setup. Keep the reach, first contact and swallow at their original speed.

## The edit

These are output times. [The edit list](../cuts.json) gives exact input frames, with an exclusive out point at 18 frames per second.

| Time | Viewer sees | Keep the shot until |
| --- | --- | --- |
| 0:00 | Crown, cheek, release, return | “There you are.” |
| 0:11 | A slow contact turns into a tickle | The giggle travels through her |
| 0:14 | Fresh berry becomes a favorite | She recognizes the new color |
| 0:18 | The visitor brings it closer | She takes the last step and lifts |
| 0:24 | A drizzle, a split, two tastes | Her second little taste of honey |
| 0:36 | An empty hand returns | “You stayed.” |
| 0:39 | Flower inspection | Her nose settles by the daisy |
| 0:43 | A butterfly crosses the crown | It reappears |
| 0:47 | A breeze | She lifts into it |
| 0:50 | A tiny petal | The sneeze resolves |
| 0:54 | Drowsiness | The invitation has time to read |

The 127-second visit also includes a nose boop, chin and back pats, fresh and sour bites, and all four quarters. That version is a reference for the available choices. The short version makes one invitation. In the finished teaser a paper panel comes in over the nap. The workshop encoder leaves that space open for your own title and address.

## Capture the working scene

Use the root setup first. Install FFmpeg with libx264 and AAC. Install Python Playwright and its Chromium package. Use a fresh output directory after a game or input change. The script resumes existing JPEGs and will not invalidate them automatically.

```sh
python -m pip install playwright
python -m playwright install chromium
python tools/review_companion.py captures/marks --golden --fps 18 --probe --sound
python tools/review_companion.py captures/fx --golden --fps 18 --probe --sound --bedless
python tools/mix_visit.py
python tools/review_companion.py captures/proof --golden --fps 18 --skip 18
python tools/review_companion.py captures/frames --golden --fps 18
python tools/cut.py
```

The rehearsal file `captures/marks/events.json` records looks, audio decisions and state changes. Confirm the intended sequence before rendering all 2,286 frames. Full capture needs a few GB of free disk and can be slow on a software GPU. If needed, add `--start 64 --end 127` to render only the latter half. Each pass still evaluates the inputs from the beginning.

[golden.js](../golden.js) drives the real scene with planned camera poses, pointer strokes, berry controls and built-in gesture examples. It hides top tools, adds a small cue over selected buttons and lets the lower controls disappear for the last quiet stretch. The recorder freezes the game clock between frames. It trades antialiasing, shadow map size and foliage refresh for predictable capture cost. Use a real unscripted test separately to evaluate discoverability and device performance.

## Hear and verify the cut

The two audio passes use the same input clock. One omits the four beds, turbine and bird. [The mix](../tools/mix_visit.py) verifies equal event histories, subtracts the close track to recover the continuous background, then cuts close sounds at the same sample times as the video. It eases down the bed during replies and brings in quieter valley sound near the end. The code assumes this particular 127-second visit and final nap. Revisit that fade if you change the duration.

[The encoder](../tools/cut.py) makes `captures/visit.mp4` and `captures/teaser.mp4`. It uses H.264, stereo AAC, 4:2:0 pixels and fast start. Play the edit muted, at phone size, then on speakers. Check the last frame of every shot. Compare before and after a cut for accidental berry jumps, a missing expression or a broken musical phrase. Test the share address separately.
