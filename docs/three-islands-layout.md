# Three-island screenshot corrections (v129)

Scope: Bukit Banding, Hutan Pola, Kota Bentuk screenshots supplied by the user.

- Game screen state on the document hides announcements during active play, including banners inserted later. No announcement acknowledgement or saved learner data is changed.
- Comparison objects use separated horizontal groups and vertically spaced rows on a shared depth plane, preventing front ducks from obscuring rear rows. Group numbers use dark ink.
- Pattern spacing measures actual sprite/geometry widths. Missing-slot question mark is placed ahead of the tile bevel, with dark contrast. Object answer choices use the same local image assets, accessible names and emoji fallback.
- Triangle geometry points upward, matching its answer icon. Other shapes and answer semantics retained.
- Ten exact Indonesian prompts for quantity/numeric comparison, next-pattern question and all seven shape names use the previously selected voice-05. All ten normalized, registered and included in offline core. Registry now 63 exact prompts, 30 voice-05 and 33 retained voice-03. Arabic recordings untouched.
- Comparison appearance animation respects the fitted per-object scale rather than undoing layout scaling.

Validation executed:

- `npm test`: PASS.
- `node scripts/deploy.js`: PASS (local release build, not evidence of public deployment).
- `test/three-islands-browser-test.js`: PASS, widths 375/768/1440. Real level startup in all three islands; announcement hidden, object answer artwork, slot glyph depth, comparison payload/depth/scale, upward triangle geometry and no page errors.
- `test/world-language-controls-browser-test.js`: PASS, eight islands, 11 languages, three widths, existing selection/progress behavior.
- `test/world-id-media-browser-test.js`: PASS, 234 real assets decode non-silent finite samples.
- `test/indonesian-selected-voice-test.js`: PASS, 63 exact prompts, priority, hashes and Arabic preservation.
- Normalization: 66 Indonesian files audited at -16 LUFS +/-1.5, decoded true peak <= -1 dBTP. Retained recordings not reauthored.
- `git diff --check`: PASS.

These are functional/media tests, not human pronunciation acceptance or a physical-device certification. Publication status must be checked separately; a local build alone is not live deployment.
