# Source-level reset: Indonesian and Arabic speech

## Re-audit findings

Earlier patches were incomplete: `Audio3` rejected the unreviewed Indonesian overlay, but `HCLearningSpeech` (home Kabi/math/hub) could still select legacy id/ar overlay speech. Arabic world narration still inserted Indonesian Latin word targets and Latin actor names into the Arabic utterance. Device TTS also received uppercase words and raw numeric expressions without an explicit spoken form. Finally, Kabi called `window.Audio3?.stopSpeak()` even though `Audio3` had only a global lexical binding, not the window property it attempted to use.

## Changes applied to source

1. Added shared `speech-text.js`, loaded before speech engines on every page consuming them. For id/ar device TTS only, integers 0–100 and basic math symbols get explicit spoken forms. Indonesian uppercase words are lowercased to reduce acronym/spelling behavior. Decimals, versions, embedded identifiers, zero-padded codes, and all other languages are retained. This is text preparation, not an acoustic pronunciation certificate.
2. Both narration services reject the old generated id/ar speech overlay; other nine language fallback routes retain their previous behavior. Explicit existing recordings, Indonesian curated/teacher clips, and known Arabic 1–10 number recordings remain available. Missing device voices return unavailable, never another-language synthesis. This reduces uncatalogued offline speech coverage; no new voice corpus is being claimed.
3. Exported the world audio owner and made world/learning playback mutually cancel. Stops do not call each other, preventing recursion; cancellation tests cover both directions.
4. Choosing a home language now immediately synchronizes the world language store and UI. No waiting for a later world-entry button to synchronize them.
5. Arabic stories map generated actor names into Arabic script and use count-neutral phrasing. Arabic Latin-letter activities display the existing Latin targets but their spoken instructions refer to the displayed word/letter rather than feeding Indonesian words or bare Latin IDs to Arabic TTS. Arabic error feedback uses Arabic letter names or references the displayed word. This remains Latin A–Z instruction with Arabic guidance, not an Arabic-alphabet curriculum.
6. Added foreign letter-name data to the world entry point for consistent fallback names. Recording lookup text and curriculum generation/corpus remain unchanged for Indonesian. No stored recordings, learner progress or pinned media were deleted or regenerated.
7. Cache version: `v118-id-ar-speech`.

## Evidence

- `id-ar-speech-test.js` added to npm test: 4,800 generated id/ar prompts; Arabic speech free of Latin actor/target tokens; explicit TTS forms; 0–100 words; unchanged non-target text; preserved curated/explicit Arabic media; no old id/ar overlay; two-way owner cancellation; missing-voice behavior.
- World browser suite passes at 375/768/1440, now including fresh Arabic→Indonesian home selection with stored/UI/document language agreement before world entry, plus existing world/interaction/diagnostic coverage.
- Real-media decoder suite expanded to 151 reachable files: 115 Indonesian plus 26 Arabic Latin-letter names and ten Arabic number files. All decode to finite non-silent samples. Decoding does not determine the spoken language or certify pronunciation.
- Full npm test, deploy build, and existing normal/opaque-offline-fixture learning speech browser suites pass during this change set. Immutable 6,427-entry pinned corpus remains byte-identical.

## Remaining acceptance boundary

No audio from the user's affected device has been supplied or heard. Tests demonstrate concrete source/content and ownership corrections; they do not prove that every bundled recording or OS voice sounds correct. Native review of Arabic phrasing and actual-device listening remain necessary for final audio acceptance. Teacher recordings remain user-controlled content. Do not mark the audible incident resolved merely because this change passes CI or is deployed.
