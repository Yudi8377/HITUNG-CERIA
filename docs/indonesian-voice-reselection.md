# Indonesian voice reselection — v127

The user reported unsuitable Indonesian across question reading, praise/errors, menus, letters and stories, despite prior routing and level tests. A new Indonesian voice pair was auditioned using examples from each category; the user selected **voice-05**. This replaces the prior assumption that voice-03 was still acceptable everywhere. Audition selection is not human review of every generated recording.

## Ten newly generated whole recordings

| Area | Exact recorded scope |
|---|---|
| Home/Kabi | Mau belajar apa hari ini? |
| Reported subtraction | Tiga dikurangi satu sama dengan berapa? |
| All four randomized short world praises | Hebat! / Keren sekali! / Bagus! / Sempurna! |
| First incorrect world answer | Coba lagi ya. |
| Letter question | Apel. Huruf apa di awal kata apel? |
| Story cover | Danau Toba title plus its existing moral |
| First story page | Full existing first page of Danau Toba |

The new files are additive in `app/audio/questions-id-v2/`. Original v1, curated and story media are not deleted or overwritten. The active exact registry has **53 entries: 10 voice-05 and 43 voice-03**. Every row records its actual voice; the manifest explicitly describes a mixed transition instead of relabelling old audio as new. Fixed transcript definitions are in `scripts/indonesian-voice-v2.js`; changing lesson text cannot silently make an old recording claim to read new text.

## Wiring
- Both question/learning speech owners continue to resolve the exact selected registry before old curated recordings.
- The actual story reader now imports the registry and checks the full Indonesian page text before legacy story media. Its preloader makes the same choice. Uncovered pages retain their own original clip, not another page's recording. Arabic and all other-language paths are unchanged.
- New files are precached; cache version `v127-id-voice-reselection`.
- New media is levelled and post-encode measured with the existing loudness tool; the active audit now covers **56 Indonesian files** including the three guidance clips. Arabic is excluded.

## Validation
- `npm test` PASS, including every active exact row in both speech owners, voice counts, story transcript/source agreement, all 11 languages in the real reader DOM, progress and original corpus invariants.
- `node scripts/deploy.js` PASS.
- `PYTHONPATH=.cache/audio-tools python3 tools/normalize-indonesian-audio.py --check` PASS.
- New `test/indonesian-voice-browser-test.js` PASS in Chromium: actual reader plays new cover/page1, preserves old page2 and accepted Arabic, supports switching/reopening and stops on navigation without device TTS. It is required by Android and Pages workflows.
- Full existing online/offline narration, 11-language routing and media-decoding browser checks are reported in the PR execution evidence when complete. Do not claim they passed before they finish.

## Explicit unfinished scope
This batch is **not** complete voice replacement. Remaining greetings, most questions, numeric second-error feedback, math-page feedback, other letters and the rest of Danau Toba/other stories have not all been regenerated with voice-05. Some still use voice-03, older curated recordings, original story recordings or locale-matched device speech. The original learner report remains open at application-wide scope. Technical tests and an accepted audition are not certification of native pronunciation or physical-speaker quality.
