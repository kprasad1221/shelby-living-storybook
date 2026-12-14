---
name: direct-companion-idles
description: Direct quiet behavior from visit history. Use when a companion feels vacant between touches, should follow a butterfly or inspect a flower, needs a short interruptible nap, or should greet the same target differently after care.
---

# Make the same flower mean something different

Choose a small event the player can let pass. Rehearse it at a fresh start, after food, after a patient touch and after both. Keep the flower, camera, clock and target identical. Decide what an observer should see with captions hidden.

## Give attention a target

| History | Lead | Body and exit |
| --- | --- | --- |
| First quiet pause | Notice a beetle on the flower | Raise the brow, lean closer, hesitate, return |
| Comfortable after food and touch | Look at the petals | Make a smaller, slower nose dip, close the lids briefly, breathe out |
| A butterfly crosses | Find the moving point with the eyes | Turn the neck once, let the body catch up, search where it disappeared |
| Full belly | Lower into the support | Tuck the feet, slow the breath, wake within five seconds or on input |

Use a world-space point for each interest. When a visitor disappears behind a leaf, keep the last visible point for a beat. Allow a missed event. Rotate eligible visitors and poses only after deciding whether the character is ready for one.

## Carry a small amount forward

Use [attention.mjs](scripts/attention.mjs) as an example of a single visit. Advance it in visible seconds. Feed only accepted portions. Accumulate warmth from steady contact quality and duration. Let company grow during unprompted time. Keep a remembered fact, such as the last offered side, separate from the intensity of a feeling.

In the example, one whole fruit adds .34 fullness. A second crosses .57. Use a lower exit threshold of .49 so a digesting character does not flicker between two moods. Choose and hold a single idle on entry. Interrupt immediately on a new action. Discard delayed lines, sounds and obsolete gaze targets. Consume the opportunity for a nap once, including on early wake. Reset care explicitly at a new visit. Keep absence neutral.

## Test what changed

Run `node --test scripts/check.test.mjs` with Node 22+. Give the same final quiet window to a time-matched control, touch alone, food alone and both orders. Compare equal portions. Repeat with words hidden, after a tab pause and at several frame rates.

Record the first target, head height, time to settle and exit on interruption. The example checks selected intentions. Capture the final pose separately. Report any difference that disappears when the seed, camera or probe timing is held fixed.
