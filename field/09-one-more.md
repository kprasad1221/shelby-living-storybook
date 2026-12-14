# One more?

A player offers a berry. Pip takes two nibbles, closes both eyes and leaves a little red dot below the mouth. The player taps the leaves before the celebration lands. On the next offer, what should Pip remember?

**One piece was eaten. The interrupted ending still has a turn.** The next mouthful can begin differently, and a line the player hid can still be waiting. Keeping those four decisions separate is the heart of this study.

[Play with Shelby](https://pet-shelby.shudoof.chatgpt.site) · [Read the score](../examples/one-more/score.mjs) · [Inspect the Three.js scene](../examples/one-more/scene.mjs) · [Replay the tests](../examples/one-more/score.test.mjs)

## Run the exercise

From the workshop root, use Node 22+, Python 3 and a WebGL2 browser. The first command runs all the new logic checks without a model, browser or dependency install.

```sh
npm run test:skills
npm ci --ignore-scripts
npm run vendor
npm run one-more
```

Open [Pip in the clover](http://127.0.0.1:8081/examples/one-more/). On Windows, replace the last command with `py -3 -m http.server 8081 --bind 127.0.0.1`. The server must start at the repository root so the scene can import all six skill folders. This example makes every shape in code. It runs silently. The original Shelby workshop remains available via `npm start`.

## Practice with Pip

| Try this | Look for | Change one thing |
| --- | --- | --- |
| Pat the leaves seven times, pausing between replies | Four openings rotate across the levels. Different endings follow the third pat. | Move the first look in [motion.mjs](../skills/animate-grounded-companions/scripts/motion.mjs) 90 ms later and compare. |
| Tap during the lift, then change to the nose | The first tap adds a tail accent. The nose takes over immediately. | Log the owner ID in [visit.mjs](../skills/design-companion-interactions/scripts/visit.mjs). |
| Withdraw a berry, then give three in succession | The withdrawal costs nothing. Watch the order of pluck, nibble and cheek tuck. | Lengthen the half-piece pause in [bites.mjs](../skills/choreograph-companion-feeding/scripts/bites.mjs). |
| Interrupt an ending with another target before its peak | The next visit to that ritual keeps the missed ending available. | Change only the visible landmark in [score.mjs](../examples/one-more/score.mjs). |
| Hide speech, reset and repeat the same inputs | The poses retain their order. Unread lines have their own queue. | Try a longer line and watch the fallback strip on a narrow screen. |
| Reset, wait five seconds, then compare with a berry and two leaf pats followed by quiet | An inspection becomes a softer sniff. Two whole berries can lead into a short dream. | Change one entry threshold in [attention.mjs](../skills/direct-companion-idles/scripts/attention.mjs). |

## Read the score in seconds

Use these as starting values for Pip. Keep the transitions tied to contact if you change the duration of the approach.

| Window | What can move | What can count |
| --- | --- | --- |
| Offer through 1.05 s | Fruit approaches from below the eyes. The muzzle closes the last gap. | Withdrawal is still available. |
| At the lip | Latch a flavor and a piece. Start the mouth clock. | Commit the portion and the level exactly once. |
| First 0.61 s after contact | A blink, paw or leaf can answer. The second nibble holds a little fruit in view. | Observe the bite and opening independently. |
| From 0.83 s at level three | Give the ending the body. Let the feet push off or stay rooted. | Observe the defining action. A hop still needs its landing. |
| After release | Let the tail settle and the crumb stay on the lip. | Hand control to quiet attention. A new gesture can interrupt. |

## Carry it back to a character of your own

The hosted Shelby picnic inspired these techniques. Pip uses three controls, a whole berry, a fixed camera and a deterministic visit. The older [touch](03-touch.md), [portion](04-berries.md) and [performance](05-performance.md) studies cover moving contact, split fruit and ambient actions in the larger workshop.

1. Choose a new verb and an anchor. A ceramic rabbit might align its ears to a bell. Keep its feet and rigid shell intact. Change the character's motion in the score and the model bindings in the scene.
2. Give it a short response, a stronger recognition beat and an ending with a visible landmark. Name a missed ending precisely enough that a test can detect it.
3. Run the frame update in this order. Accept the input, sample the pose, update world transforms, render, place the balloon, then record which parts were visible. Use one clock. Freeze it when the page is hidden.
4. Record a silent front view, a side view and a narrow layout. Compare what the player actually sees with what the controller selected. A logic test can verify ordering. It cannot tell you whether a little reach feels affectionate.
