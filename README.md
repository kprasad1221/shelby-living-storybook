# Expressive 3D Companions

*From a script and moodboard to a living, interactive character.*

Build a 3D pet and the world it lives in. Start with a few lines of story and a handful of images. Sculpt the character with the included Python tools, then use Three.js to give it animated expressions, a voice and a way to respond to your touch.

[Pet Shelby at Valley Windworks](https://pet-shelby.shudoof.chatgpt.site) · [Download the workshop](https://github.com/kprasad1221/shelby-living-storybook/archive/refs/heads/cuddle-warriors.zip) · [Start with an illustration](field/01-reference.md) · [Record a teaser](field/08-film.md)

## Meet Shelby the Squishy Squiggle

Shelby is the first companion in the **Cuddle Warriors** series. At Valley Windworks, she has a picnic blanket, a basket of berries and a daisy she likes to check on.

Stroke her cheek, hold still and lift your hand. Wait for her to look up and ask for one more pat. When you come back, she meets you halfway.

## From story to interaction

| Start with | Build | Try it with Shelby |
| --- | --- | --- |
| A moodboard and character sheet | [A recognizable silhouette and a face that moves with it](field/02-form.md) | Orbit the blanket and watch her eyes in profile. |
| A place in the story | [A 3D world with depth, light and weather](field/06-world.md) | Wait for the wind to ripple through the grass and lift her nose. |
| A line of dialogue | [Animated behaviors and short-term memory](field/05-performance.md) | Watch what happens before and after “One more?” |
| A gesture | [Touch](field/03-touch.md) and [feeding](field/04-berries.md) | Try a slow tummy rub, then a tickle. Offer half a honey berry. |
| A description of her voice | [Character sounds and an environmental mix](field/07-sound.md) | Listen for the difference between settling into a palm and asking it to come back. |

This branch collects the character work behind the V12 picnic, from sculpting and eye contact to the timing of the last little taste of honey. The workshop runs locally with a generated model, procedural hills, a practice light rig and synthesized test tones. The public picnic above has the finished scenery, painted details, lighting and Daydream mix. Original paintings, recordings and personal playtests stay outside this branch.

## Try the code

Use Node 22 or newer and Python 3.11 or 3.12. These commands use a Bash shell. The first four commands alone run the gesture and feeding checks, without a model, sound files or a browser.

```sh
git clone --single-branch --branch cuddle-warriors https://github.com/kprasad1221/shelby-living-storybook.git cuddle-warriors
cd cuddle-warriors
npm ci --ignore-scripts
npm run vendor && npm test
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python tools/start_model.py
npm start
```

Open [the local picnic](http://127.0.0.1:8080/?seed=11) in a WebGL2 browser. On Windows you can use `py -3.12 -m venv .venv`, activate with `.venv\Scripts\Activate.ps1` in PowerShell and serve with `python -m http.server 8080 --bind 127.0.0.1 --directory dist/study`. Run the commands from the project root. Use the book for gestures, the music note for audio and the meadow to orbit. Try P, C or T for a pat, cheek or tickle. B brings a berry, H adds honey, Enter offers and Escape withdraws during approach.

**First experiment.** Make a local branch with `git switch -c my-companion`. Change the pause before a long cheek hold in [touch.js](dist/study/touch.js). Reload with the same seed. Compare a quick tap, an unbroken stroke and a return. Next, change the ending choices in that module or give the companion a new idle interest in [performance.js](dist/study/performance.js). The [contact guide](field/03-touch.md) explains what to keep stable.

## Four portable skills

Each folder contains a SKILL.md. Read one directly or copy the entire folder into a compatible agent's skills directory. Keep scripts and references with it. The complete branch supplies the example fixtures and cross-links.

| Use it when | Guide | Try it here |
| --- | --- | --- |
| A storyboard reads well but the interaction feels rushed | [Edit a character storyboard](skills/edit-shelby-storyboards/SKILL.md) | Compare the look, reach and swallow in [the teaser](field/08-film.md) |
| A sculpt looks right from only one angle | [Character review](skills/character-review/SKILL.md) | `python skills/character-review/check_example.py` |
| A hand or painted feature slides off the model | [Build expressive Three.js pets](skills/build-expressive-threejs-pets/SKILL.md) | [Measure a feature](skills/build-expressive-threejs-pets/scripts/measure-feature.mjs) |
| A gesture keeps repeating or a voice seems missing | [Playtest a companion](skills/companion-playtesting/README.md) | `npm test` runs the replay and checks the supplied reports |

## Eight field studies

1. [Turn a reference into an action](field/01-reference.md) · identify a gesture, a response and a fixed landmark.
2. [Sculpt the silhouette and register the face](field/02-form.md) · build a GLB and pigment volume from code.
3. [Give the hand a place to rest](field/03-touch.md) · track a moving surface, classify a pause and let go.
4. [Offer a berry](field/04-berries.md) · split, turn, glaze, withdraw, accept and finish.
5. [Vary a performance](field/05-performance.md) · author reactions, short memory and idle behavior.
6. [Build a meadow](field/06-world.md) · match the light and check the orbit. Includes an optional [Blender workflow](tools/windworks/README.md).
7. [Find a voice](field/07-sound.md) · try three Daydream prompts, mix by distance and verify playback.
8. [Cut a 3D teaser](field/08-film.md) · use the input script, frame list, audio passes and MP4 exporter.

## What was tested

[The Node replay](tools/check_companion.mjs) exercises interaction logic with stand-in contact points. [The saved visit](review/v12/audit.json) and [signal check](review/v12/signal.json) contain numeric evidence from the production study. Their thresholds and expected cues live in [example.json](skills/companion-playtesting/example.json). A decoded file can stay silent. A measurable signal can disappear in the mix. An available gesture can go undiscovered. Test each of those separately.

After installing Playwright and Chromium as described in [the recording study](field/08-film.md), compare the actual scene across views. Add `--mobile`, `--sw` or `--reduced` in separate runs. The `CHROME_PATH` environment variable can point to an installed Chromium executable.

```sh
python tools/review_companion.py captures/views --views hero,front,side,back,wide,edge,high --views-only
python tools/review_companion.py captures/phone --mobile --views hero,wide --views-only
python tools/review_companion.py captures/alternate --sw --views hero,side --views-only
```

## Credits and scope

A Pixel Rhythms Labs fan project. The finished picnic uses Three.js, Daydream sound and music, and Greg Zaal's forest lighting from Poly Haven. The local edition uses Three.js RoomEnvironment. The vendor script copies the Three.js license with its modules. [Meadow references and credits](tools/windworks/README.md) and the [optional model inspection script](skills/build-expressive-threejs-pets/scripts/review_glb.sh) credit the techniques and tools they rely on. The inspection script downloads pinned third-party utilities on first use.

This is a code, documentation and test collection. Bring character art and audio you have permission to use. No rights to third-party characters, names or media are granted here. The storybook on the default branch is a separate project. Use the branch link above when sharing the workshop.
