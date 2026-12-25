# v122 — Indonesian-only selected-voice replacements

The user reported the Arabic issue resolved and asked to focus on Indonesian. No Arabic media, localization, manifest or exact-question dictionary is modified in this change.

## Source and playback changes

Ten new whole-utterance recordings use the previously auditioned Indonesian voice `voice-03`:

- Mau belajar apa hari ini?
- Siapa yang mau bermain?
- Eight count questions for bebek, apel, bola, bintang, ikan, wortel, kue and balon.

The old Indonesian curated pack used another voice, and its priority meant simply adding these files after it would never change what the user heard. Both world Audio3 and shared learning/Kabi speech now check the dedicated Indonesian replacement dictionary BEFORE the old curated pack. Teacher and explicitly requested recordings still have priority. Unrelated existing recordings are not replaced; originals are retained in the repo. Arabic never matches this dictionary.

Exact transcript/language lookup only. These are not generic instructions, aliases for changing arithmetic or new word-fragment composition. The built-in Indonesian diagnostics sample now uses the same new welcome recording as the default route instead of demonstrating the superseded recording.

Ten files and their helper are precached; cache identity `v122-id-selected-voice`. The new manifest records sizes/hashes and does not assert unperformed human pronunciation or physical-device review. Existing Arabic media/registry are unchanged.

## Validation

- New regression test loads BOTH old curated and new Indonesian dictionaries, proving all ten new files actually win in BOTH speech owners without native TTS. It checks exact keys, hashes/precache, teacher/explicit priority, preservation of unrelated Indonesian files, device-only isolation and all ten unchanged Arabic exact routes.
- Browser routing exercises actual Indonesian Kabi and World repeat controls with an empty device voice list and explicitly requires the new replacement file for the initial count question.
- Real decoder includes all 181 relevant files, including the ten new replacements AND their retained originals.
- Real playback/offline suite expects these replacements for the ten affected transcripts, then plays them again after service-worker offline reload with no device synthesis calls and unchanged progress marker.

## Scope not completed by these replacements

This does not finish all Indonesian audio. Arithmetic/story questions and some letter prompts still lack complete selected-voice recordings. Other existing Indonesian instructions/feedback retain their earlier recordings. Do not state that every Indonesian utterance has been replaced or acoustically accepted merely because these ten sources have changed and tests pass.
