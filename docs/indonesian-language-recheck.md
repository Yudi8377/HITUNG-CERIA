# Language recheck — v126-id-language-lifecycle

The user again rejected the audible result. Treat this as an unresolved quality report, not something disproved by tests.

## Found and corrected
1. PR40/v125 had passed Android CI but was still OPEN when this recheck began. The public deployment did not yet include the level/praise repair. Do not tell the learner to retest an unpublished fix.
2. The shared math pages use `Hebat! Jawabanmu benar!`, `Belum tepat. Coba lagi!` and `Selesai! Kamu hebat!`, not the shorter world-game praise keys. They were therefore still using device speech. Added three exact selected-voice whole recordings plus the word-building success sentence.
3. Second world-game errors use `Hampir benar! <answer>`. Added six exact whole recordings for numeric answers 0–5, including the reported subtraction-to-five flow. Kept the exact existing screen text and answer semantics. No word-fragment stitching or result aliases.
4. Audio3 formerly looked up OS voices immediately, whereas the learning owner waits for late voices. Audio3 now waits up to 1.2 seconds for a matching locale; never chooses a wrong-language default. It avoids repeating the wait after a known unavailable language and checks installed voices again on subsequent calls. Cancellation removes the listener and prevents late resurrection.
5. A hung MP3 or TTS could retain world narration ownership/duck indefinitely. Added bounded settlement/cancellation with 30 seconds minimum, scaled for long text up to 180 seconds. Also handle Audio constructor failure. Stale end callbacks cannot restore/corrupt the next utterance.
6. The recorded-guidance helper embedded pre-normalization byte/hash metadata. The builder now synchronizes it to the actual manifest and a regression test checks hashes in both places. Arabic media and routing behavior are unchanged.

## Level/routing checks
- 50 selected Indonesian whole recordings, plus 3 Indonesian guidance clips, have finite post-encode loudness measurements and hashes. `tools/normalize-indonesian-audio.py --check` validates all 53.
- Every selected row is exercised in both narration owners without OS voices; teacher/explicit override priority and Arabic isolation retained.
- Added deterministic delayed-voice/cancellation/hung-engine lifecycle tests. Existing music/SFX duck lifecycle regression retained.
- `npm test` and `node scripts/deploy.js` pass locally.
- Browser evidence must be reported separately from technical/unit evidence. No test substitutes for native listening or physical-device acceptance.

## Comprehensive inventory, not a completion claim
`node scripts/audit-world-narration.js` checks **52,800 same-language questions**: 11 languages × 8 world islands × 6 levels × 100 deterministic samples. It verifies question text and additive source existence; it does not count the disallowed old Indonesian/Arabic token pack as completed selected narration. Full ephemeral detail is in `.cache/world-narration-audit.json`.

Indonesian results (600 samples per island):

| Island | Selected whole clip | Other curated whole clip | Needs device voice / optional scoped guidance |
|---|---:|---:|---:|
| Count | 356 | 244 | 0 |
| Compare | 0 | 600 | 0 |
| Addition | 139 | 0 | 461 |
| Subtraction | 245 | 0 | 355 |
| Pattern | 0 | 600 | 0 |
| Shapes | 0 | 600 | 0 |
| Letters | 0 | 4 | 596 |
| Stories | 0 | 0 | 600 |

These are sampled routing counts, not percentages of every possible sentence or pronunciation grades. For languages other than Indonesian/Arabic, the pre-existing generated whole-file overlay may also cover the device/guidance category; this audit deliberately inventories the additive packs only.

## Still unresolved
Higher/different arithmetic questions, most dynamic letter prompts, variable stories, second-error numeric answers above five and nonnumeric answers are NOT all recorded in the selected voice. Some flows still use older curated Indonesian recordings or locale-matched device speech. No claim of complete voice uniformity, perfect pronunciation, physical-device acceptance or commercial readiness is justified. Existing accepted Arabic, other-language recordings, immutable original corpus, teacher recordings and learner progress are preserved. This is an incremental remediation of confirmed defects, not all-language acoustic certification.
