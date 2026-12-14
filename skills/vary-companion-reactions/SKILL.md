---
name: vary-companion-reactions
description: Make repeated pats, treats, dances and dialogue vary fairly. Use when players report that a companion keeps repeating, early options disappear after leveling up, or interruptions, hidden captions and slow frames consume unseen reactions.
---

# Count the part someone could see

Name the moment that distinguishes each take. A skip earns its place after the **second** hop and landing. A cheek lean earns it after the cheek settles. Make the choice once and let that moment finish.

## Compose a repertoire

1. Partition eligible moves by ritual and level. At the highest level keep the big ending. Reuse smaller gestures as brief openings under the hand or during a bite. For the first opening prefer a gesture missing from this visit. Give the opener its own clock and avoid adding a second blink or full head turn.
2. Keep opening, bite, flavor ending and line in different pools. Share a recent-choice family across related pools, such as crown and favorite dances. Commit what played independently. Muting text must leave the motion sequence intact.
3. Use [rotation.mjs](scripts/rotation.mjs) with a fixed seed for rehearsal. Pass stable option names. Change the key if eligibility changes. Prefer unseen rows via the prefer list. A single eligible choice can repeat.

```js
const moves = repertoire(70)                  // once per visit
const jump = moves.reserve('crown.3', ['spring','skip'], {family:'dance'})
// After each drawn frame, with time measured in seconds
moves.present(jump, now, {
  active: pageVisible && !reduced,
  visible: jump.name === 'skip' ? secondHopInView : firstHopInView,
  finish: landed
})
```

Render the chosen name. Keep the ticket until the gesture ends. Stop sending frames for a cancelled owner. A new reservation for that pool retries its unspent choice with fresh evidence. Use a separate ticket for a readable line. Pass active false while it is hidden. For an unseen ending keep the opening credit only if the opening really played.

The example needs three frames and 155 ms of visible time. A stall above 340 ms clears partial evidence. Tune both against the shortest legible window. Pause the simulation on a hidden tab. A long gap cannot establish a landing. Keep per-visit care separate from any persisted order.

## Prove both variety and legibility

Run `node --test scripts/check.test.mjs` with Node 22+. Try the same action seven times, alternating actions, a reload, reduced motion, hidden lines and an interruption before landing. Log proposed, recognizable, finished and next choice. Check full pools before repeats and the seam between refills. Compare the motion itself with words and particles off. Two names tracing the same path still feel identical.
