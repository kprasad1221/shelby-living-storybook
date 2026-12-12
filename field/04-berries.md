# Offer a berry without stealing the bite

The player brings the berry close. Shelby watches, leans and closes the last gap. Keep the fruit visible until her mouth has a reason to close. A little ring helps the first attempt. Once it fills, the fruit and her body carry the explanation.

## One bite, one owner

[The feeding interaction](../dist/study/treats.js) uses ready → offer → chew → ready or done. Give a piece its own identity and track what remains. Gate further input while she chews. A click on Offer and a drag to the lip enter the same transition. A release after a successful dwell must not create a second offer.

For a drag, the example arms at a proximity above 0.54, disarms below 0.43, and accepts after 0.56 seconds inside the zone. In between those thresholds the previous state wins. A near miss can recover without a jump. During approach let Escape withdraw the berry. On cancellation retain its honey, flavor and portion count. Check the counter only when the lip accepts a piece.

[cut.js](../dist/study/cut.js) builds the fruit and its split surfaces. Preserve the chosen cut axis when rotating. Start both sections at their positions in the intact fruit and separate them continuously. Look from the side for inverted caps, pieces crossing each other or a cut that changes with camera yaw. Keep unoffered pieces grounded on the napkin.

| Choice | Before contact | At the end |
| --- | --- | --- |
| Fresh | A measured look and reach | A small satisfied release |
| Sour | She inspects the green berry | Nose reacts, then curiosity returns |
| Favorite | Recognition arrives early | A proud little lift |
| Honey | Watch the drizzle | A smaller second taste of the same bite |
| Halves | Follow the selected half | Pause for the other piece |
| Quarters | Keep intermediate bites short | Save the large reaction for the last one |

**Test the whole matrix.** Three flavors × two glaze states × three portion sizes give 18 meals and 42 bites if each meal finishes. [The replay](../tools/check_companion.mjs) also covers turning, splitting, orbiting and withdrawing. Add cases for release during chew and switching back to petting. Watch at least one real hand attempt at the widest view. A scripted counter cannot tell you whether the lip was easy to find.
