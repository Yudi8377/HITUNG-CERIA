# v123 — complete question recordings for Dunia 3D addition to five

## Precise scope

Ten new whole-sentence recordings use the selected Indonesian voice `voice-03`. They cover every ordered positive-operand pair in the existing Dunia 3D `Q.add(5)` generator:

- 1 + 1, 1 + 2, 1 + 3, 1 + 4
- 2 + 1, 2 + 2, 2 + 3
- 3 + 1, 3 + 2
- 4 + 1

This completes the **question-reading audio for Gua Tambah / Tambah sampai 5**, without restricting or rewriting the curriculum. It does not complete that level's every feedback message, other addition levels, standalone mathematics-page text, subtraction, stories or letters.

Each file contains its entire question, e.g. “Satu ditambah dua sama dengan berapa?” No number-word splicing, generic guidance alias, answer-only clip or substitution based on the sum is used. Commuted operand orders have separate recordings. The original numeric `q.speak.id` key remains stable; the manifest separately records the actual spoken words. Playback diagnostics now report that actual transcript.

The Indonesian exact-recording pack now has 20 entries: ten prior welcome/count recordings plus these ten additions. Existing teacher/explicit priority and device-only isolation remain intact. Existing Arabic recordings, manifests, exact registry and localization are unchanged. New files/helper are precached under `v123-id-add-to-five`; no progress reset or old-media deletion.

## Proof of bounded completeness

The regression test drives the real curriculum generator with each of its ten possible operand pairs, then checks operands, answer, equation, exact recording path and playback with NO installed device voices. The test also requires distinct files for both operand orders and rejects uncovered examples such as `4 ditambah 2`, subtraction, and missing-addend prompts instead of disguising them as covered.

The general curriculum audio audit now also loads the selected Indonesian recording dictionary; previously it counted only the older Indonesian curated pack and Arabic exact registry. This makes the aggregate coverage reflect the ten actual additions while leaving higher-level gaps visible. Fixed-seed aggregate sample: 531/2400 addition-island questions have recordings; 194 distinct sampled addition prompts still lack exact recordings. The subtraction island's mixed-addition level also legitimately matches 27 sampled questions, not every subtraction question.

## Validation

- Full npm test and deploy build.
- Exact-key/hash/precache and real-generator exhaustive tests for all ten pairs in both speech owners.
- Real browser repeat controls now require the selected Indonesian recording for the initial addition level with an empty native-voice list.
- Real decoder expanded to 191 assets, including all ten additions.
- Real playback/cache suite extended to play all ten additions online and again after service-worker offline reload without TTS, preserving a progress marker.

Native pronunciation and physical-device acceptance of these new recordings are not inferred from these tests. This is a bounded instruction-audio completion, not a claim that all Indonesian narration or the commercial release is complete.
