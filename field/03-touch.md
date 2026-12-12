# A hand she can lean into

Try a cheek stroke. Stop moving for two seconds, lift, wait for the peek and come back. The pause is a gesture. Keep the hand still enough to see her do her part.

## Attach a point, then orient the hand

[meadow.js](../dist/study/meadow.js) intersects the current posed mesh. At the start of contact, store the three vertex indices and barycentric weights. Use the same weights twice.

- On resting vertices, classify the contact as cheek, chin, nose, crown, tummy or back. Add a margin before changing zones at a boundary.
- On posed vertices, recompute the contact position and normal each frame. Transform both into world coordinates. Rebuild the anchor if the topology changes.

The point can be accurate while the wrist still flips. In [touch.js](../dist/study/touch.js), inspect orientation on its own. Construct a tangent frame, damp the approach and limit quaternion rotation per second. Let the wrist float outside the contact area. Start a surface dent from the undeformed positions each frame, integrate the return in small substeps and keep the underside planted.

## Design the pause and the exit

| Signal | Starting behavior in this experiment | Failure to check |
| --- | --- | --- |
| Short press | Crown yields, a brief upward peep follows | A single tap produces a repeated sound |
| Slow cheek stroke | Her weight builds as the hand slows | A stationary pointer looks disconnected |
| Long hold | One extra response after 2.05 seconds in the zone and a pause over 0.34 seconds | Holding indefinitely repeats the reward |
| Release | The hand lifts, a hopeful response may follow about a second later | Looking up while still under the hand |
| Return | Within 5.5 seconds of the last cheek interaction, the approach changes | Treating the player as a stranger |
| Belly | A slow glide is a rub. Two short reversals close together can earn a laugh | Straight travel triggers tickle |

These numbers belong to Shelby. For another character, choose two filmed gestures that should feel different. Record speed in body-scaled units, time stopped, distance, reversals and release. Move just one boundary. Replay slow, quick, cancelled, outside the canvas, after a meal and after a nap. Leave empty meadow available to orbit. Verify the same action with a keyboard and with reduced motion enabled.

**Experiment.** Change the 2.05-second hold threshold by half a second. Record both versions. Ask a fresh player when they realized she had leaned in. The threshold that feels clearest is a better starting point than the one with the most triggers.
