# v120 — recorded guidance for missing id/ar device voices

## What changed

The user auditioned and selected Indonesian `voice-03` and Arabic `voice-04`. Ten whole-utterance MP3s are now bundled in `app/audio/guidance-id-ar-v1/` (about 600 KB total). They are additive; no existing recordings, teacher overrides, corpus pins or progress were removed.

- Arabic Kabi now uses a dedicated complete welcome recording. The displayed welcome matches the recorded text. Indonesian Kabi retains its existing complete recording.
- World question/repeat and first question hint steps may use caller-selected recorded guidance if no matching OS voice is installed or the OS synthesis fails.
- Existing explicit/curated recordings retain priority. A working matching OS voice still reads the complete variable question instead of generic guidance. Device-only diagnostic mode never plays a recording.
- Guidance and full-question reading are deliberately distinct: the variable instruction/equation remains visible; a separate localized text says this is guidance, not a complete reading, and displays the exact guidance transcript. No full-question manifest aliases point to an unrelated generic clip.
- Newly recorded files and the helper are precached. Cache identity is `v120-recorded-guidance`.

## Scope of the ten files

Indonesian: arithmetic guidance, Latin-letter/word activity guidance, story-problem guidance. Existing Indonesian count, comparison, pattern and shape recordings remain in use.

Arabic: exact home welcome; count/question guidance; comparison/ordering; arithmetic/story; pattern; shape; Latin-letter/word activities.

These recordings make the sampled home/world instruction paths usable without installed id/ar voices, but do NOT deliver the complete changing question, quantities, letters or story through audio. They do not cover all dynamic feedback, vocabulary, standalone math/hub narration or every navigation message. They are an explicit intermediate availability repair, not proof of complete accessible narration or commercial readiness. Native proofreading and actual-device acceptance remain unrecorded.

## Regression evidence

- `recorded-guidance-test.js`: checks media hashes and precache membership, 1,152 sampled world questions across two languages and six levels without OS voices, existing Indonesian welcome preserved, Arabic welcome present, exact native TTS retains priority, OS synthesis errors fall back, cancellation works, device-only mode remains isolated.
- Browser speech-routing suite now empties the actual voice list and exercises real Kabi controls in both locales and repeat buttons on all eight islands in each locale; when fallback is used its transcript must be shown. Runs against normal and legacy-overlay fixtures.
- Real-media decoder suite expanded from 151 to 161 files, including every new MP3; finite, non-silent sample checks are not language-recognition or pronunciation acceptance.

## Why not re-enable the old overlay

Silence resulted in part from disabling old id/ar synthesis without complete recorded replacement. That omission is not repaired by blindly restoring the unreviewed robotic overlay. The new files use the two user-selected voices and are explicitly scoped to what they actually say.
