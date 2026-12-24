# Language re-audit after v118

## Concrete omissions in the earlier fix

The previous audit did not cover every speech service. `HCKosakataAudio.speak` still preferred the old generated overlay before a matching device voice. It is used by vocabulary, literacy, letters' explicit meaning control, and story fallback. Flashcard independently preferred that overlay even when a dedicated card recording existed. These are source selection defects, not evidence that an OS setting caused the user's incident.

## v119 changes

- Vocabulary helper rejects old id/ar overlay playback and prepares its device-TTS text via the same helper as the other services. The helper is now imported by all four consuming pages. The other nine languages retain their existing source policy.
- Flashcard plays its dedicated selected-language/selected-card recording directly, without overlay or synthetic replacement. Navigation and language changes cancel the old audio; stale failures cannot overwrite current-card feedback. Failure is visible, not a silent retry with another audio element.
- Updated the release report: it incorrectly said missing Indonesian clips could still use the legacy engine. Matching device speech or unavailable is the actual behavior, not full offline coverage.
- No media regeneration or deletion, no progress reset, no weakening of immutable corpus or commercial-release gates.

## Source review coverage

| Surface/service | Source path reviewed | Evidence/limit |
| --- | --- | --- |
| Home, Dunia 3D, math, hub | Audio3 / HCLearningSpeech | Existing id/ar generation, ownership, 11-language routing tests retained |
| Vocabulary, literacy, A–Z explicit meaning, story fallback | HCKosakataAudio | New browser checks on all four pages with an intentionally available old overlay; id/ar must use matching device language instead |
| Flashcard | Inline dedicated card player | New browser id/ar path priority and navigation-cancel checks; every dedicated id/ar card recording path checked |
| Story narration | cerita-player -> explicit story recording / vocabulary fallback | Existing source policy retained; this is not acceptance of the acoustic contents of every story |
| Generic offline service | offline-speech.js | All production playback callers searched; it remains available for the other nine languages, with id/ar callers gated outside it |
| Letter recordings | huruf-audio.js | Explicit recording paths retained, not acoustically recertified |

## Validation

Full npm test and deploy build pass locally. Browser routing suite passes both with normal manifest and a fixture that offers an old overlay for every text. New assertions reproduce the missed paths; they would fail with v118. Existing world and real-media suites remain required in deployment CI.

## Commercial boundary

This patch must not be represented as completion of the user's full acceptance request. The repository release report still returns `commercialReady:false`: native language/acoustic acceptance, full narration coverage, actual Android upgrade/offline checks, commercial rights, school pilot and production operational evidence remain open. A decodable MP3 and a matching locale do not prove correct content. A deployment of these corrections is an incremental repair, not commercial certification.
