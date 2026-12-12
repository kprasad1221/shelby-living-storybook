# A face that holds up in a turn

Start with a full orbit in a plain material. In Shelby's case, the hero view once hid an extra crown tip. The rear view made the problem obvious. Decide what is anatomy, what is pigment and what is an effect of the chosen lens before adding detail.

## Build from a continuous volume

1. In [form.py](../tools/sculpt/form.py), the positive Z direction points through the nose. Broad rounded masses support smaller sloping lobes. A smooth union rounds the joins. Change a single radius and keep the sole in place. Run `python tools/start_model.py` and refresh.
2. [build.py](../tools/sculpt/build.py) samples the field, extracts the mesh, packages the paint coordinates and eye surfaces, and saves the joy target. The draft build skips the traced lighting pass. For the full pass, run `bash tools/build_character.sh`. Save a previous model outside the generated folder before changing the field.
3. [bake_mantle.py](../tools/bake_mantle.py) packs a 3D pigment field into a sheet of slices. [mantle-material.js](../dist/study/mantle-material.js) samples it in the resting coordinates. If the body gets larger, update the bounds on both sides. Check for stretched color at the crest and the belly seam.

## Keep the features attached

The mouth is painted on a copy of the moving surface triangles. [face-pigment.js](../dist/study/face-pigment.js) uses the second UV chart to locate a point on the upper lip. Trace the original curved seam from corner to corner, then open the middle without moving the ends. Share the same deforming triangles across mouth, face and food contact. Check the mouth while the head compresses and turns.

Freeze the near and far eyes separately. The [eye code](../dist/study/eyes.js) and the [feature probe](../skills/build-expressive-threejs-pets/scripts/measure-feature.mjs) separate a change in apparent size from a change in visibility. First measure the iris alone, then render the surrounding surfaces into depth. A larger iris can still be less visible if the cheek moved forward. Watch a full blink before signing off.

## Review as pairs

Match the camera matrix, exposure, pose, model scale and contact line. Save a six-angle clay pass, a lit pass, and contact and release frames. Compare the silhouette at equal height while preserving aspect ratio. In the [early numeric study](../review/v7/fit.json), front overlap rose from 78.0% to 91.5% while profile overlap rose only from 74.7% to 78.8%. The second number tells us where to look next. Neither is a score for the current build.

A different GLB needs its own mesh names, chart, resting vertices and anchor locations. Start the replacement in [hero.js](../dist/study/hero.js), then revisit all contact points. Check [the software path](../dist/study/software.js) too. A change to a shader alone will miss visitors using that path.
