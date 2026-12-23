# Follow-up: Indonesian text/voice consistency in Dunia 3D

## Audit of the last implementation

PR28's whole-only filter prevented stitching but still allowed exact Indonesian files from the old pinned v102 speech overlay when the device voice name did not match `natural|neural|online|google`. The release description explicitly identifies new Indonesian recordings in that overlay as robotic eSpeak NG. Whole-file playback was therefore not sufficient evidence of clear Indonesian speech. A voice name is also not quality certification.

A second reproducible inconsistency was in the home controller: changing world language updated the stored home language but not its closure variable `selected`. Returning through `App.openProfiles()` could mount Kabi and home/profile copy in the old language, while the world/audio settings retained the new one.

## Fix

- Indonesian `Audio3` narration retains teacher overrides, explicit recordings and curated full-sentence recordings. Other uncatalogued Indonesian utterances now go directly to a matching Indonesian device voice, regardless of its marketing name; the unreviewed v102 Indonesian overlay is no longer an automatic fallback in `Audio3`.
- If there is no matching Indonesian device voice, return unavailable rather than falling back to the old synthesizer or another language. This is an intentional reduction in uncatalogued offline coverage, not a claim that new voice recordings have been installed.
- Question-repeat narration now passes both the exact selected-language question text and the language explicitly, instead of relying on a generic text fallback plus implicit audio settings.
- Home language/profile views re-read the current saved choice before rendering, fixing stale-language Kabi copy on return from the world.
- Existing recording bytes, teacher recording storage and learner progress are untouched. Main learning modules using `HCLearningSpeech` are not changed. Pinned corpus remains byte-identical (6,427 entries).
- Cache version: `v115-world-id-voice`.

## Evidence

- Full npm test and deploy build pass.
- Regression verifies that even a basic `id-ID` voice does not trigger legacy Indonesian offline speech; a missing matching voice returns unavailable without calling that overlay.
- Existing curated media hashes/teacher priority/cancellation tests pass (155 checks).
- Browser test: 11 choices and 8 islands at 375/768/1440, plus latest-language return-to-home checks and 48 actual Indonesian repeat-button paths. Checks actual button calls against `q.speak.id`, explicit `language: id`, and visible `q.instruction.id`. All pass.
- Normal and opaque-offline-fixture speech browser suites pass, preserving math/hub/Huruf routing and all 88 island/language combinations.

## Limits

The user's exact audible device failure has not been captured. These findings establish two real code defects/risks, not that every possible pronunciation problem has been reproduced. Tests use mocked speech for routing and do not establish human-perceived naturalness. Device TTS quality varies; Indonesian matching-locale TTS may still sound synthetic. Existing teacher recordings are user content and are not deleted or presumed correct. Native listening on the actual affected device remains necessary before claiming audio acceptance.
