---
name: character-review
description: Review a 3D character against approved drawings and an earlier sculpt. Use for silhouette drift, lost landmarks, eye occlusion, contact during motion or changes that may be caused by lighting.
---

# Review a character across views

Collect the approved front and oblique drawings, the last accepted model and the candidate. Ask which features define the character. Record the revision, viewport, lens, camera distance, pose, exposure and ground plane.

1. Match the planted edge and projected height. Translate horizontally to align. Keep the aspect ratio. Annotate any drawing made from a different angle.
2. Look at the front, both profiles, rear, top and three-quarter views before changing a material. Use a flat clay render to trace each silhouette. Mark missing tips, merged contours and shifts in the lowest point.
3. Freeze geometry, exposure and the light probe. Compare paint boundaries, roughness, contact shadow and highlights one change at a time. A stronger shadow can conceal a floating sole.
4. Check the oblique eye twice. Compare the projected patch with visible pixels, then temporarily hide the cheek. A correctly placed eye can disappear behind the face.
5. Play one blink, nuzzle and reach at full speed. Step through contact, release and recovery. Check the eyelid seal, nose-to-lip gap and planted underside. Confirm that the hand lifts before the delayed peek.
6. Save the matched pair, a short turn and the smallest replayable failure. State the view that improved, a remaining risk and the revision to restore. Keep personal references in their approved location.

## Worked example

Run `python3 skills/character-review/check_example.py` at the project root for a four-view comparison. See [the data](../../review/v7/fit.json). We aligned silhouette masks by height and horizontal translation. The front improved considerably. The oblique view remained wider in the drawing. Its pose differs, so treat that gap as a reason to check the profile rather than a command to scale every axis.

Inspect the same geometry with and without the hand. Test the far eye with [a two-pass pixel measurement](../build-expressive-threejs-pets/scripts/measure-feature.mjs). A good global overlap can still hide a missing eye. Look at the front, rear and top for the number of crown tips. Freeze the orbit, release a stroke and check whether the belly rises during recovery.

Save the comparison as a table with one row per view, the two measured values, what you saw on screen, the proposed correction and what to preserve. Prefer a local change you can undo. Evaluate against the previous model and the approved character drawing separately.
