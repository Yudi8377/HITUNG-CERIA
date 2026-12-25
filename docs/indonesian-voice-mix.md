# Indonesian feedback / foreground mix correction (v125)

## Report and diagnosis
The learner reported that praise after `3 dikurangi 1 sama dengan berapa?` sounded non-Indonesian and that the question sounded behind the mix. Routing tests had passed but did not establish acoustic quality. The question and feedback came from different voice packs. Initial ffmpeg measurements found the original subtraction clip at **-36.27 LUFS / -17.54 dBTP**, versus the previous `Bagus!` clip at **-18.35 LUFS / -4.81 dBTP**. This is a substantial level mismatch, not evidence of a wrong locale by itself.

## Changes
- All four random correct-answer praise variants (`Hebat!`, `Keren sekali!`, `Bagus!`, `Sempurna!`) now use new whole recordings with the same selected Indonesian voice as the questions.
- First retry, three spoken result messages, the count hint and voice-enabled confirmation also use that voice: ten new files, bringing the exact selected registry to 40.
- Levelled all 40 selected Indonesian recordings plus the three Indonesian fallback-guidance recordings. The post-encode measured target is -16 LUFS with 1.5 LU tolerance and maximum decoded true peak -1 dBTP. The audit contains file hashes and measurements; this is technical level evidence, not pronunciation certification. Very short phrases and MP3 encoding require post-encode measurement/limiting, not merely setting the HTML volume to 1.
- Both speech owners duck music from 0.075 to 0.008 and SFX bus from 0.32 to 0.08 while narration owns the foreground. Completion, errors, cancellation and owner handoff release the duck; stale callbacks cannot release the new owner's duck. Disabled music remains disabled. Music started mid-narration stays ducked.
- New clips are precached; cache bumped to v125-id-voice-mix. Teacher and explicit recording overrides retain priority. No progress reset or storage migration.
- Arabic media and Arabic exact-source registry unchanged. Existing eleven-language routes retained.

## Checks
- `npm test` (including selected exact routing in both owners, all four praise entries, retry/results, accepted Arabic, hashes/precache, timing, navigation and progress guards).
- `node test/narration-mix-test.js` (both owners, end/error/cancel/handoff, stale callbacks, music off and start during speech).
- `PYTHONPATH=.cache/audio-tools python3 tools/normalize-indonesian-audio.py --check` (43 files; ffmpeg/imageio-ffmpeg required).
- `node scripts/deploy.js` builds web/APK input without changing pinned original corpus.
- Browser media decode, learning-page routing and real MP3 online/service-worker offline playback are recorded separately in the execution report; never equate these with a human listening review.

## Remaining boundaries
This patch does **not** claim complete voice unification across the entire application. Second wrong answers combine `Hampir benar!` with a changing answer and still depend on existing language-matched dynamic speech. Higher arithmetic, variable stories, names and letters also have outstanding selected-voice coverage. Older accepted recordings outside the additive selected/guidance packs were deliberately not mass-rewritten. Teacher override recordings can have their own level/voice. Hardware volume, speakers and operating-system speech engines still need physical-device acceptance. Commercial/full-narration approval remains HOLD.
