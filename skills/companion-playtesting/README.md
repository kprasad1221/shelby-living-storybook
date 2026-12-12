# Cuddle Warriors · testing a visit

A companion should be easy to understand when the player has never seen the controls. Try a first visit without hints. Save which gesture the player expected to work. Use the [playtesting procedure](SKILL.md) to turn that gesture into a test from approach through release.

## A runnable example

From this folder with Node 24, use the supplied numeric reports. No artwork, recordings or browser installation is required.

```sh
node scripts/check-visit.mjs example.json ../../review/v12/audit.json
node scripts/check-visit.mjs example.json ../../review/v12/signal.json
node scripts/check-visit.mjs --test
```

[Replay the interaction logic](../../README.md) to check a full set of feeding and touch cases with placeholder contact points. The browser exercise uses the real scene and requires its own media. Compare [the gesture code](../../dist/study/touch.js), [bite timing](../../dist/study/treats.js), [pose thresholds](../../dist/study/visit.js) and [the audio test](../../tools/audit_visit.py).

## Bring a different character

1. Copy [the expected set](example.json) and define your own names **before** collecting results. Keep retired sounds out. Adjust the minimum duration to match the movement. Document how each expression reaches its threshold.
2. Make the report an object with three maps. In `poses`, store the longest time above threshold in a single expression segment, in seconds. In `ledger`, store `{loaded, loop, started, finished}` per source. Count only natural finishes, excluding explicit stops. In `audible`, store a measured positive sample peak per source, after the source gain and pan, with the group enabled. If you have events but no meter, keep those readings missing.
3. Run the verifier. It checks ids and distinguishes a missing asset, failed decode, no start, cut before completion and missing signal. Extra sounds may be deliberate experiments. The checker flags unexpected names for review.
4. Go back into the scene. Can someone recognize a request for another stroke without a caption? Can they hear it in the full mix at their usual volume? Try a speaker and headphones. A passed report proves reachability in a scripted path. Only an unprompted playtest can tell you whether players discover that path.

For a quick failure demonstration, set one short sound’s `finished` count to zero in a copy of the report. A nonzero sample should still fail that test. The bundled self-test also models a stopped sound, an inaudible loop, a vanished asset and a one-frame expression.
