---
name: build-expressive-threejs-pets
description: Translate an illustrated character sheet and motion footage into a recognizable, touch-reactive Three.js pet. Use for sculpting a first 3D likeness, validating a model against its turnaround, registering eyes or a mouth to a curved surface, choreographing petting and feeding, or tuning expressive gesture thresholds.
---

# Build expressive Three.js pets

## Read the reference as an animator

Choose an approved three-quarter still for identity and a short shot for timing. Step through rest, anticipation, contact, and recovery. Identify what moves first, what stays planted, and what follows. Separate the reference pet’s input behavior from the illustrated character’s anatomy. Use the artist’s accepted shape, palette, eye spacing, silhouette and mouth construction.

Frame the initial 3D camera to match the still. Compare projected crown height, face width, eye centers, lip corners and body-to-ground contact as fractions of the character’s bounding box. Check a side view as well. Adjust the sculpture before adding detail. Sample paint from broad lit areas, then check how the renderer’s lights and tone mapping affect those colors.

## Review the model from fixed cameras

Keep the checkpoint and candidate in the same units, ground plane and forward axis. Run the bundled [GLB review script](scripts/review_glb.sh) with Node 22+ and Bash. It uses Emilio Domínguez’s pinned Three.js inspection tools, Three.js r186 and a Chrome-family browser. On x64 Linux it can fetch a checksum-verified Chrome for Testing if needed.

```sh
bash scripts/review_glb.sh character.glb review/ checkpoint.glb
```

Open the six-view sheet beside the approved turnaround. Trace the silhouette in front, profile and rear. Count appendages from above and behind, where overlap around the face clears. Check the eye spacing, lip seam and floor contact in three-quarter view. Shelby’s first textured model concealed a fifth crown tip in the hero shot. The rear view exposed it. After a local correction, check the seam and silhouette again at those same angles.

Use the registered difference image to locate changes. Judge each change against the drawing. Render the shipped material and lighting code at the intended camera in a second pass. Inspect its color maps and illumination with the companion scene doctor. A painted contact shadow used as an RGB color map needs the same sRGB tag as its painted albedo. Keep roughness and normal maps as data. Record which renderer actually produced each image. A headless WebGL sheet verifies the WebGL path. Measure device performance on the target hardware.

## Diagnose a feature that disappears in profile

Freeze the live pose, lens, camera, drawing-buffer size and rig orientation. Run the [visible-feature measurement](scripts/measure-feature.mjs) in the native Three.js review harness. Pass the meshes carrying one feature and the opaque meshes that could cover it. Measure the near iris and the far iris separately at the hero angle and in profile.

```js
import { measureFeature } from './measure-feature.mjs';

const measurement = measureFeature(THREE, renderer, camera, [nearIris], [mantle]);
console.table([measurement.projected, measurement.visible]);
```

Read width, height and pixel area from both passes. A large loss of area after adding the mantle identifies occlusion. A narrow projection with nearly full exposure directs attention to the surface angle, curvature or feature shape. Compare the same iris in front and three-quarter view against the reference drawing before accepting a wider profile. In Shelby’s study, enlarging the profile alone made the near iris nearly circular at the hero angle. Testing both angles revealed that tradeoff.

Use this diagnostic with opaque surface geometry and the rig’s current mesh transforms, skinning and morphs. Read the full-color render alongside the masks to check painted lids, transparency and material highlights.

## Register the face and the contact

Build the body with a grounded root. Give head and tail separate deformation weights or child pivots. Sample the surface for eyes, lip and contact points in the same local coordinate system used by the mesh. For a deforming buffer, retain the triangle indices and barycentric weights of each landmark and recompute its position from the posed vertices. Use two posed triangle edges to derive the tangent and normal that orient a face patch. Offset it slightly along the normal if two painted surfaces flicker. For a rigid head, parent the landmarks to its group. Test eye targeting and mouth placement at the extreme poses and the second camera angle.

Split a painted lip stripe at the mouth corners when the stripe forms part of the smile. Attach the aperture to those ends. Shape the closed and open mouth from the same landmarks. Keep predictable contact points on the moving hand or fruit. Use the current world matrices to compare fingertips with the crown or fruit with the lip in 3D; look from the side for penetration and gaps.

## Drive a gesture

Give pointer, keyboard, slider and direct taps a shared interaction state. Map a pointer to the canvas bounds, cast a ray from the camera against pickable meshes, and keep pointer capture while a stroke is active. Handle cancellation and switching interaction modes. Use a separate orbit gesture or orbit area where rotation and petting compete.

Sample continuous progress for approach and pressure. Fire authored reactions on threshold crossings. Latch a completed reaction until the gesture withdraws far enough to rearm; small reversals around a threshold should stay quiet. Animate elapsed seconds. For a soft body, pin the belly while the crown yields to touch. Lead a feeding reach with the face, then delay the body and tail according to the footage. Drive the tool, pet, speech, ink and sound from the same moment of contact.

## Rehearse the performance

For the early slider-based diary, check these positions on the first forward pass:

| Slider | Pet | Berry |
| --- | --- | --- |
| 39% | Beginning of stroke | Watching fruit |
| 40% | Peek toward the hand | Blink and lean toward fruit |
| 89% | Hold anticipation | Hold reach |
| 90% | Nuzzle into the hand | Start bite, then pass a wiggle toward the tail |

The 3D workshop uses time and distance instead. See [the gesture guide](../../field/03-touch.md). Choose timings from the target brief for other characters. Verify a fast jump to the last beat, a reversal at each mark, a mode switch during contact, and a second uninterrupted playthrough. Check that the silhouette reads with sound off, the hand or fruit meets the same spot from two camera angles, and direct input agrees with keyboard controls. In reduced motion preserve the expressions and state feedback.

## Check the whole visit

For sustained touch, feeding, environmental polish and missing sounds or poses, use the [companion playtest procedure](references/companion-playtesting.md). Rehearse a post-meal visit, a cancelled interaction and an uninterrupted return. Separate what was requested, what finished and what a person could recognize.
