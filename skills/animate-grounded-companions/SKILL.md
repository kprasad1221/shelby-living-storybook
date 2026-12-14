---
name: animate-grounded-companions
description: Translate a motion reference into grounded character animation. Use when a 3D pet rocks like a rigid toy, paws skate or hover, the head seesaws during a wiggle, eyelids split, or a nuzzle, rise, jump or dance needs believable weight.
---

# Give the wiggle somewhere to go

Start with a moment of contact. In a happy dance, watch which foot still carries the body when the other paw comes up. Preserve that support through the entire weight transfer.

## Read one reference at two speeds

Watch once at normal speed. Name the verb and target. Then step through the approach, first contact, hold, release and recovery. Mark the frames where the gaze changes target and a foot leaves or meets the ground. Separate camera travel from body travel using a landmark in the scene. Record what you could see, including any occluded sole. Use the supplied rig and the character's own proportions.

| Rehearsal | Lead | Follow | Hold steady |
| --- | --- | --- | --- |
| Crawl into a palm | Eyes find the waiting hand | Front pad reaches, cheek rests, hindquarters gather | Hand through contact |
| Rise to greet | Look up, press into rear pads | Chest lifts, wrists fold, crown trails | Rear soles and gaze during the smile |
| Dance | Shift onto the loaded foot | Free toe peels up, tail answers a beat late | Head through the fastest footwork |
| Hop | Crouch, then push off | Reach forward before landing, absorb through the chest | Support until takeoff and after landing |

## Build the pose

1. Measure the floor in world coordinates. Rotate the chest about the supporting hips. Counter-rotate the neck enough to keep the target in view. Move the whole root vertically only during actual flight. Use local bends for a soft character and joints for a rigid one.
2. Choose one source of head tilt per beat. During a faster wiggle, put the extra rhythm in the toes, shoulders and flexible tips. Check how lateral translation, yaw, head tilt and camera projection combine.
3. Compute the blink once. Send one filtered closure to both corneal surfaces and both painted lids on the same frame. Mirror the iris offset. Let the eyes lead the head. Suppress an incidental blink if the bite already owns it.
4. Sample [motion.mjs](scripts/motion.mjs) in seconds. Its 2.4-second dance gives the gaze a 90 ms lead and the tail a 140 ms lag. Adapt the offsets to the observed timing. Apply the result relative to the bind pose each frame.

## Prove the change

Run `node --test scripts/check.test.mjs` with Node 22+. The synthetic test exercises alternating paws and injects a split lid and lifted sole. For real evidence, pass `measure` final landmarks **after** deformation. Use a fixed camera, radians for pitch, one horizontal axis and signed floor distances for loaded feet. Mark flight with an empty planted list. Compare total travel as well as range. Five small reversals can hide inside a modest range.

Return a timed cue sheet, the changed pose and a matched-speed comparison. Include a side view and an interrupted recovery. State which judgments still need someone watching at normal speed.
