---
name: design-companion-interactions
description: Build responsive petting, held touch and feeding on a moving character. Use when clicks miss after deformation, repeated input restarts a pose, a cancelled offer earns progress, or several body regions and food flavors need independent levels.
---

# Let one gesture have one owner

Write the smallest action that should be rewarding. A first tap can meet a nose. A second can bring a recoil and a second bonk. The third can let the character crawl the last inch and settle into the palm. Keep that first instant of recognition at every level.

## Find the intended spot

Intersect the visible posed geometry. Save the triangle indices and barycentric weights. Evaluate [anchor](scripts/visit.mjs) on the bind vertices to classify the material point, then on the current deformed vertices for the moving attachment. In Three.js, include skinning and morphs with getVertexPosition, then localToWorld. Rebuild after a topology change. Keep eye caps protected. Leave missed hits free for orbiting.

Measure a hold in seconds and a stroke in body lengths. Allow a short boundary crossing before switching spots. Separate repeated taps from an unbroken rub. For a drag, use two proximity thresholds. The example arms above .54, forgets below .43 and accepts after .56 seconds in the band. Treat them as rehearsal values. Discard the latch on pointer loss.

## Route the response

| Group | First contact | Clearer answer | Full response |
| --- | --- | --- | --- |
| Nose | Sniff | Bonk and peek | Nuzzle with a held cheek |
| Crown | Yield | Nod with a crest ripple | Eyes close, then rise |
| Side, belly and back | Scoot | Tickle | Roll to one shoulder |
| Tail | Look back | Wave | Step and dance |
| Each flavor | Take the piece | Show the taste | Celebrate or settle |

Create one `visit()` per session. Route pointer and keyboard inputs through `begin`. Give food and pats distinct keys. For a pat call `accept` on deliberate contact. For food wait for the lip. A cancelled offer ends without acceptance. Let gestures replace an earlier owner and invalidate that owner's scheduled replies. Keep the gesture's level fixed while it plays.

If `begin` returns the same owner during a level-three finale, use the extra accent and leave the clock alone. Mark `cue.landed` when the decisive pose or landing is visible. Guard callbacks with `owns` and finish with `end`. Track animation visibility independently from care.

## Let the second answer leave a trace

Give each action a recognizable material. Try petals from a leaf, a point of light beside the nose or droplets from a berry. Use `petals(zone, level, secondsSinceContact, reduced)` for a timed arc. Multiply its offsets by the projected head radius, keep the eye line clear and draw under the speech layer. At the third level let the trail clear before the biggest movement. Dispose the effect with the gesture. In reduced motion, let the sustained pose and line carry the distinction.

## Rehearse it

Run `node --test scripts/check.test.mjs` with Node 22+. Then test a real pointer on a turned cheek, a release outside the canvas, seven taps on a jump and a change of target midair. Repeat from the keyboard and with reduced motion. Return the gesture map, acceptance points and one trace of an interrupted action.
