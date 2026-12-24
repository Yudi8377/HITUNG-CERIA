# Indonesian Dunia 3D interaction audit (v117)

## Why the previous tests were insufficient

The previous suites checked locale routing, question fields, matching asset declarations and repeat buttons, but did not execute object-touch handlers while a previous utterance was still playing. A correct `id-ID` request can still sound chopped or inconsistent if the next handler immediately cancels it. The fixes below address reproducible code defects, not a claim that the user's exact recorded audio has been heard.

## Confirmed defects and corrections

| Path | Previous behavior | Correction |
| --- | --- | --- |
| Counting/tap-all | Visual touch helper spoke the object name; the same event immediately spoke a number and cancelled the name. | Visual animation has no speech side effect. Counting handler owns one number utterance. |
| Final tap-all count | Fixed 420 ms timer started praise while the last number could still be speaking. | Wait for speech completion (bounded at 8 s); block duplicate acceptance; navigation invalidates continuation. |
| Ordered groups | Fixed 350 ms timer could interrupt touch speech. | Speak that group's quantity once; wait for last accepted quantity before checking. |
| Choice letters | Started a letter recording, then immediately started answer feedback. | Choice feedback owns playback; no doomed extra recording. |
| Build letters | Used/already hidden letters could still start speech. | Only accepted new letters are pronounced. |
| Completed word build | Spoke the correct target even if the built letters were wrong; fixed 300 ms check cut the letter/word audio. | Finish last letter, validate the built word, pronounce the whole target only for a correct build, then feedback. |
| Initial question prompt | Delayed 260 ms instruction could interrupt a child's first touch or hint. | Skip delayed auto-prompt once the child has interacted. No automatic appended word narration after the question. |
| Repeat/hint/reset while accepting an answer | Could cancel final speech or invalidate accepted state. | Ignore those controls while acceptance/feedback is busy. |
| Indonesian shape text | Touch floating label and second-error answer could display raw `circle`, `square`, etc. | Use localized shape name in both places. |
| Unexpected foreign-language append | A completed word clip was forced to Indonesian even under another guidance locale. | Do not automatically append an Indonesian word recording under a different language; no fallback to Indonesian letter files for missing foreign helpers. |

Correct whole-word recordings are preserved. A currently generated Indonesian target with no dedicated word mapping uses the established Indonesian narration path rather than silently omitting all word feedback. No audio files, teacher recordings, stored progress or pinned audio corpus have been rewritten.

## Validation matrix

- New `world-interaction-speech-test.js` executes the production functions extracted by AST, with controllable unfinished speech: one call per touch, no 300/350/420 ms cutoffs, last count/letter/word ordering, wrong-build behavior, repeated touches, navigation, bounded hung-engine continuation, localized shape text and delayed initial prompt. Integrated into npm test.
- Expanded browser suite invokes the registered production pick callback against an actual rendered counter. Before the fix the event started a name and number; it must now request only `1`. The test-only callback hook is injected by the fixture; none is shipped.
- Existing browser suite: 11 languages x 8 islands at widths 375/768/1440; 48 actual Indonesian repeat-button paths, saved language transitions and diagnostics/privacy/preferences checks pass.
- New real-media decoder test: **115** currently reachable Indonesian assets decode with finite, non-silent samples: 60 curated clips, 26 letter clips, 29 mapped word clips reachable in current <=5-letter levels. Added to Android and Pages CI.
- Existing normal and opaque-offline-fixture learning speech browser tests pass, including 88 world combinations and unchanged math/hub/Huruf routing.
- Full npm test and deploy build pass. Immutable 6,427-entry pinned corpus remains byte-identical. No teacher-key collisions were found among the 772 static Indonesian corpus entries (not a proof for arbitrary user recordings).

## Not established

Media decoding and locale checks do not identify the spoken language, assess articulation or prove naturalness. No native/human listening acceptance was performed on all 115 clips. Rapid deliberate touches may still replace an earlier touch utterance by design; automatic same-event duplicates and fixed-delay interruptions have been removed. The 8-second bound can intentionally cut a hung/abnormally long interaction utterance so an accepted answer cannot trap the child.

Device-specific TTS pronunciation, teacher recording contents, browser/OS voice defects and the user's exact audible failure remain unverified without runtime/audio evidence. v116's local source-reporting panel remains available. A successful CI/deployment is not by itself certification that Indonesian voice quality is correct on the affected device.
