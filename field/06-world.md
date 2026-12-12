# Put the picnic in the meadow

Hold a screenshot at the height of the character's eyes. Trace the direction of the light on the near cheek, the folds of the blanket, the basket handle and the tallest blade of grass. A shared direction does more for a believable picnic than more flowers placed at random.

## Build depth in three distances

| Distance | What needs to move | Where to start |
| --- | --- | --- |
| Touch | A berry, petal, daisy, butterfly and shadow must agree with Shelby's position | [Picnic models](../dist/study/picnic.js) and [nearby life](../dist/study/meadow-life.js) |
| Blanket edge | Individual leaves and seedheads need parallax and wind | [Live garden](../dist/study/garden.js) |
| Beyond reach | The terrain, haze and turbine silhouettes need a continuous horizon | [Procedural starter](../dist/study/meadow-backdrop.js) or [Blender panorama](../tools/windworks/README.md) |

Make a clump from a few shapes with tapered tips and a bend along the midrib. Place clumps in patches across a continuous height field. Let variation occur at two sizes, across the meadow and within each clump. Leave space around the face. Test bright flower heads at phone scale so they do not become competing eye highlights.

## Protect an orbit

The finished study renders a ring of cameras in Blender. A small set of plates is immediately available, then a muted video supplies finer changes in angle. Use the [adapter](../examples/windworks/meadow-backdrop.js) as an example of mapping a freely moving camera to a prerecorded ring. Keep an unbroken distant tint behind the plate. Feather the transition to the live grass. A lighting probe can illuminate the body without doubling as the visible background.

Use a flat horizon and a contrasting temporary seam color while debugging. Start at the home view and pan across the wrap point. Check near-vertical and grazing pitch at both zoom limits, then repeat with the berry tray open. Look for an exposed image edge, a displaced ground contact or a single stale frame after fast rotation. Repeat with a narrow window, reduced motion and the software fallback. A beautiful fixed view is only the first test.

**Try it.** Fix the camera and temporarily remove the flower heads. Adjust grass height, contrast and shadow softness until the blanket belongs to the field. Add back only the flowers that improve the silhouette. Then orbit.
