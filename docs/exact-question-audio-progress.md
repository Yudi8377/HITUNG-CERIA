# v121 — exact Arabic instruction recordings, not generic aliases

## Implemented

Ten new whole-utterance recordings use the already selected Arabic voice `voice-04`. These recordings match the current `q.speak.ar` text exactly (NFC plus whitespace normalization only). They cover:

- count objects; tap every object;
- compare groups; compare numbers; order groups;
- next image in pattern;
- first letter of displayed Latin word; build displayed Latin word; matching lowercase; matching uppercase.

`HCExactQuestionAudio.source(language,text)` returns a file only for its exact language/text key. Arithmetic with changing operands, number targets, shape names and stories have no aliases into these files. An extra word or another language does not match. Existing Indonesian whole-question clips, explicit/teacher clips, and learner progress remain unchanged.

The world and shared learning speech services select the new exact file before device TTS or generic guidance. Device-only diagnostics still bypass it. Existing explicit teacher/curated priority remains intact. The generic-guidance transcript is hidden for these exact recordings. All ten new assets plus their script are precached; cache identity is `v121-exact-ar-questions`.

For Latin exercises, current Arabic `q.speak` refers to the displayed Latin target; this is not a claim that the Arabic recording pronounces every Latin word visible elsewhere in the activity or that A–Z has become an Arabic-alphabet curriculum.

## Auditing correction

The previous curriculum audio audit sampled only Indonesian and English. It now loads the real Arabic localization and includes Arabic. Both the audit and release-readiness report explicitly list remaining Arabic gaps, rather than treating generic guidance or a matching OS locale as complete recorded question coverage.

Fixed-seed sample (400 questions per level, six levels):

| Locale/island | Exact recordings matched / sampled | Remaining distinct sampled texts |
| --- | ---: | ---: |
| id count | 2400 / 2400 | 0 |
| id compare | 2400 / 2400 | 0 |
| id add | 0 / 2400 | 204 |
| id sub | 0 / 2400 | 246 |
| id pattern | 2400 / 2400 | 0 |
| id shape | 2400 / 2400 | 0 |
| id letters | 22 / 2400 | 95 |
| id story | 0 / 2400 | 1814 |
| ar count | 1798 / 2400 | 10 |
| ar compare | 2400 / 2400 | 0 |
| ar add | 0 / 2400 | 209 |
| ar sub | 0 / 2400 | 251 |
| ar pattern | 2400 / 2400 | 0 |
| ar shape | 0 / 2400 | 7 |
| ar letters | 2400 / 2400 | 0 |
| ar story | 0 / 2400 | 891 |

This is sampled coverage of the intended spoken instruction, NOT exhaustive native-speaker or acoustic acceptance. The counts are reproducible by `node scripts/audit-curriculum-narration.js`; the generated detailed inventory is under `.cache/`, not shipped as a production corpus.

## Verification

- Exact-file unit test checks all media hashes, precache membership, both speech owners without native voices, wrong-language/partial-key rejection, intended spoken-text diagnostics, and 720 comparison/pattern/letter samples.
- Release gate tests require both completed and still-missing Arabic scopes to remain visible.
- Browser routing validates the real repeat controls choose either a declared exact file or visibly labelled guidance when there are no device voices. It never accepts a generic file as an exact transcript.
- Real media decoder expanded to 171 assets; real playback/cache test extended to play the ten new instructions online AND after service-worker offline reload with no TTS calls and a preserved progress marker.

## Not complete

No claim of full audio completion or commercial readiness. Dynamic id/ar operands, story text, shape/number targets, feedback and some Indonesian letters still require complete recordings when native device speech is unavailable. Generic guidance from v120 remains explicitly labelled for those gaps; it does not count as completion. Native pronunciation review and physical-device acceptance remain pending.
