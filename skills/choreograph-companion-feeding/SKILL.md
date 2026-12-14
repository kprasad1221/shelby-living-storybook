---
name: choreograph-companion-feeding
description: Animate feeding a pet with visible contact, portions, flavor, honey and lingering traces. Use when food vanishes early, every bite looks alike, a double nibble counts twice, or a character ignores the next piece.
---

# Give the last inch to the character

Watch an approved eating clip from the side. Mark when the eye finds the food, the lip reaches it, the first bite closes, the cheek fills and attention leaves the mouth. Preserve the order when adapting the timings.

## Keep one piece alive

Use [bites.mjs](scripts/bites.mjs) for a small independent plate and mouth clock. Start with `plate({flavor:'fresh',pieces:2,honey:true})`. Keep the object returned from `offer()`. Refuse another while busy. A withdrawal releases the offer and preserves its portion and glaze. Keep a withdrawn piece distinct from the retry so a stale release cannot accept it.

Move the target to the posed lip plus an outward normal offset. Stop the food short. Let the front pad reach while the heel bears weight. Keep the eyes on the food until contact. Call `contact(piece)` once at the lip. Pass only a positive returned fraction to fullness. Drive `bite(style,age)` from seconds since that instant.

| Style | Whole piece in the example | Readable difference |
| --- | --- | --- |
| Pluck | 270 ms | Quick closure, then look up |
| Nibble | 568 ms | Keep 53% visible between closures, reopen both lids, take the rest |
| Tuck | 419 ms | Hold the near cheek full after the piece disappears |

Share that clock between size, mouth, eyelids and cheek. Move the lip attachment every frame. Compress the fruit along the bite axis. Preserve its cut orientation. Multiply by the piece's original size. Use the smaller timing for cut pieces. Let a delayed ripple reach the tail after the swallow. Call `finish(piece)` after the response, then watch the next piece.

## Separate flavor from technique

Use the same three techniques with every flavor. Let fresh lift the chin, sour gather the cheeks and flick the crest, favorite anticipate a little dance. Honey adds a slower release and a warm trace. Attach the trace to a lip triangle separately from the fruit. The example fades it between 82 and 100 seconds. Cap the number of marks. Give the player a quiet exit from a full-belly rest.

Run `node --test scripts/check.test.mjs` with Node 22+. Check 18 meals, 42 accepted pieces, two nibbles per single dose, withdrawals, reentry and a turned head. Compare a whole with four quarters. Return a timed contact sequence and the checks for duplicate consumption and visual continuity.
