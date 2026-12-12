---
name: companion-playtesting
description: Test whether an interactive 3D companion visibly responds to sustained touch, offers, interruptions and quiet time. Use when a pet feels repetitive, sounds disappear, contact drifts, or an orbit reveals a scene edge.
---

# Playtest a companion in its world

Use this procedure when the build has many expressions and sounds but ordinary play seems to reveal only a few.

## Reconstruct one visit

Watch a short playtest without directing the player. Note the first place they pause, switch tools or start repeating themselves. Write the sequence in plain language. Keep the successful moment between actions, such as the animal following an empty hand after the last piece. Preserve that sequence as a regression test before adding a new action.

| Start | Choice | Visible response | Exit test |
| --- | --- | --- | --- |
| Stroke a cheek | Pause, then lift | Lean into the palm, peek, ask for another stroke | Return before the look passes. Check for recognition. |
| Touch the belly | Glide slowly, then reverse twice | Relax first. Let the laugh travel through the tail. | Move in one direction. Expect no laugh. |
| Offer a piece | Hold just outside the lip, briefly retreat, re-enter | Track, reach, close the gap and take one bite | Stay down through chewing and release. Exactly one piece disappears. |
| Wait after feeding | Stop giving input | Reorient, notice a moving object, settle | Interrupt the idle with touch. Check for late sound and stale captions. |

## Preserve body and camera

1. Match lens, aspect, pose time, viewing angle and light across revisions. Compare front, profile and three-quarter silhouettes to the approved sheet. Protect eye count, mouth ends, contact pad and negative space under the chin. Record whether a change is a runtime adjustment or a replacement asset.
2. Transform every registered surface before caching its resting coordinates. Pick a deformed triangle, store barycentric weights and use its resting coordinates for touch zones. Reconstruct its current point after animation to place the hand and food. Transport the finger direction along changing normals. Limit angular speed across folds.
3. Project the lip to CSS pixels each frame. Scale tolerances by the shorter viewport edge and set a minimum for touch. Let a current stroke survive a brief edge miss. Keep new misses available for orbit. Set distinct entry and exit thresholds. Reset dwell on exit and latch consumption before pointer-up.
4. Test minimum and maximum zoom at low and high pitch, a reverse orbit and a narrow viewport. Inspect the outer ground at the true far limit. Mask in world space before depth of field, carry premultiplied alpha through blur and prevent transparent edges from writing occluding depth. Scatter plants outside the actual cloth footprint. Keep nested rendering passes active in screenshot tests.

## Make a response legible

Give each action an owner and an elapsed clock. Vary compatible endings without immediate repeats. Save a change of meaning for a change of intent. A steady hand may get a deeper nuzzle once. Avoid repeated vocal rewards while the pointer is down. Run a short input, a long hold, a return, a post-meal visit and an interruption with the same seed. Then try a second seed and compare the order.

Let a single bubble follow a meaning change. Keep ink away from the eyes, lip and controls. Preserve an accessible description and a quiet option. Make examples invoke the same contact path as play. Test a full belly before scheduling idle actions. If sleep can arrive earlier than the last scene, retime the scene or reserve enough wakeful time.

## Prove what played

- Separate active, retired and audition-only material. Map each active sound and look to an ordinary input. Check the simplest uninterrupted visit and repeat with a mode switch, mute, tab hide and cancelled pointer.
- Record decode, request, suppression reason, scheduled time, start, explicit stop and natural end per owner. A stopped Web Audio source can also emit an ended event. Flag cuts first. Check looping layers for a start and nonzero output. Keep the clock for playback independent from the scene clock.
- Measure signal on the real route in a test build. Tap after the source gain and panner, verify the bus is open, then check the mix separately. Run a pass without screenshots. GPU readback can block the main thread long enough to miss a short sample. Use an audio-thread meter when exact peaks matter.
- Record a meaningful pose threshold and time spent above it. Test normal and reduced motion. Count visual peaks separately from scheduled cues. Listen at everyday volume, then isolate voice and contact, then audition in the full environment. A successful meter reading cannot establish perceived balance or emotional recognition.
- Save the test, short reproducible inputs, observed failures, corrected outcome and open questions. Keep private footage out of a shared source example. Share reusable code and measurements only where authorized.

## Repeat the checks

Read [the example and report format](README.md). Run [the verifier](scripts/check-visit.mjs) with the project's expected looks and audio files. Record missing evidence, skipped cues and actual interruptions separately. Confirm the fix with the same input and timing before changing the expected set.
