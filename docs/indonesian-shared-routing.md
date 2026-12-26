# v128 — shared Indonesian narration defects

The user's report on the public v127 app remains valid. Merely generating more files did not fix every path that selects or cancels speech. This revision addresses reproducible shared code defects, plus ten more whole recordings with the newly selected voice.

## Confirmed defects and corrections

1. **Math questions bypassed available recordings.** World subtraction used `3 dikurangi 1 sama dengan berapa?`, while the math page independently composed `tiga dikurangi satu. Berapa yang tersisa?`. The exact source resolver correctly refused to alias different text, but the math page consequently used OS speech. Indonesian arithmetic on the math page now uses the same exact numeric question key as the world page. All 20 already-covered positive additions/subtractions to five are exercised through the *real extracted math speech function*, with zero device TTS. Uncovered equations are not aliased to smaller ones. The real browser also exercises displayed `3 − 1 = ?`, wrong-answer feedback and correct-answer feedback.
2. **Vocabulary language/card changes did not cancel old audio.** The inline controller referenced mutable `bhs` from asynchronous fallback handlers. Changing languages could leave the previous recording playing or synthesize its old word using the new locale. Added a per-card epoch and captured language/mode; rendering, changing language/tab/category/search and page exit stop audio. Old media handlers are detached; captured late errors cannot resurrect playback or show a stale message.
3. **Native cancel did not remove delayed voice listeners.** Shared fallback now owns a per-host session with cleanup and public `stop()`. Replacement/cancellation cleans listeners/timers and invalidates late callbacks; duplicate errors notify only once. Partial voice lists (e.g. English loaded first) wait for the requested locale instead of prematurely failing or choosing a default. The cancellation hook is wired into vocabulary, letters, literacy and stories. Letters also stop on page exit. Existing Arabic file selection and other-language recordings are unchanged.
4. **Learning narration had a fixed 30-second cutoff.** It now uses the same text-length-scaled bounded watchdog as world speech (minimum 30 seconds, maximum 180). Long narration is not arbitrarily treated as failed after 30 seconds. Explicit cancellation still settles immediately.
5. **ASCII minus could reach Indonesian device speech literally.** Only numeric ASCII-minus expressions in Indonesian are normalized to `dikurangi`; word hyphens are not rewritten. Arabic preparation is untouched.
6. **Literacy fallback silently ignored unavailable voices.** The current request now reports the localized unavailable message rather than doing nothing; canceled requests cannot update the new card's status.

## Ten additional voice-05 recordings

Both home greetings now use voice-05. New files cover the profile greeting, all three shared math feedback phrases, and complete second-error utterances for numeric answers 0–5. They join v127's ten clips: **20 active voice-05 entries, 33 voice-03 entries**, 53 exact registry entries total. Old media is retained. All active selected media plus the three Indonesian guidance clips pass the 56-file post-encode loudness audit. Cache bumped to `v128-id-shared-routing`.

## Evidence and limits

- `npm test` PASS, including new shared-routing regression and vocabulary stale-card/partial-voice tests.
- Builder, exact media hashes/precache/voice counts, 11-language text and corpus preservation checks PASS.
- `test/indonesian-voice-browser-test.js` now covers actual math question/retry/correct branches as well as the actual story reader, unchanged Arabic, language switching and progress preservation; it is required by Android/Pages gates.
- Full online/offline browser results and publication status are reported separately in the PR when completed, never inferred from unit results.

This does not certify every clip's pronunciation. Many higher arithmetic/letter/story utterances and older dedicated module recordings still do not use the newly selected voice. Original story pages, teacher overrides and other accepted media were not indiscriminately rewritten. Full application-wide voice replacement remains incomplete; tests of routing/decoding are not native listening or physical-device acceptance.
