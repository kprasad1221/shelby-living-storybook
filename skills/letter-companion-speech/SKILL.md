---
name: letter-companion-speech
description: Write brief in-character dialogue and place animated speech or dream bubbles beside a moving companion. Use when captions cover eyes, flicker across an orbit, trail a cancelled action, sound generic or repeat before a line was readable.
---

# Let the face finish the sentence

Watch a silent pass. Identify the moment that needs words. A paw already asks for attention. A little remark about the taste can tell us something the paw cannot.

## Write to the beat

Choose one physical detail from the character's world. Keep the approved lines and add alternatives in the same register. Pair one short thought with the event that earned it.

| Moment | Possible thought | Timing or ink |
| --- | --- | --- |
| Wet berry breaks | “Juice on my lip.” | Warm oval on contact |
| Tartness reaches the tail | “My squiggle felt it.” | Small lift on the last word |
| Sticky trace remains | “I saved a drop.” | Gold rim after the swallow |
| Feet begin a celebration | “My feet knew first!” | Slight bounce with the first step |
| Full belly, lids settled | “Good belly dream” | Scalloped cloud, no speaking tail |

Replace these examples for a different voice. Avoid announcing scores, describing every move or making a player feel guilty for leaving. Let a short portion have one complete thought. A longer taste may fit a second line.

## Compose on the rendered pose

1. Latch text and voice to an action ID and beat. Start once. Cancel old ink and pending audio when the owner changes. Keep body choices independent from word selection.
2. Measure the wrapped final text after fonts are ready. Reserve the whole footprint, including padding. Project the posed eyes, crown and cheek into the same CSS pixel space as the canvas and controls. Protect the food, hand and tray too. Recompute after an orbit, resize or change of pose.
3. Use [bubbles.mjs](scripts/bubbles.mjs). Feed the protected face rectangle and avoid list to `place`. Carry the previous side for stability. If no candidate fits, use a reserved caption strip. Slide within a clear region only. Snap across a blocked region. Point the single SVG contour toward the face. Keep the outline and pointer inside the reserved margin.
4. Wrap whole words with textContent. Keep their spaces. Use `words` to schedule their entrances and leave time to read the last one. Shorten the thought if time runs out. Reveal immediately with reduced motion. Make decorative ink pointer-transparent. Announce a whole line once through an accessible status element.
5. Track the words only after they are legible. Hiding them cancels future announcements and keeps an unread line available. Do not advance care, sounds or poses from a caption timer.

Run `node --test scripts/check.test.mjs` with Node 22+. Inspect a narrow screen, both profiles, zoomed text, a rolling head, the longest line and an interrupted nap. Return the cue list, placement rule and a case where the fallback was required.
