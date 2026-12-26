# Pasar Cerita narration focus — v130

User report: word-problem narration sounds quiet/buried.

Inspection: variable Indonesian story questions fall through to matching-locale device TTS when no exact whole recording or teacher override exists. TTS volume was already 1. Existing narration ducking left music at 0.008 and SFX at 0.08, which can mask quieter device voices. No claim that this reproduces the user's device acoustics.

Fix:
- Story reading requests `focus:true` on the existing Audio3 owner, from automatic/repeat reading and all hint routes.
- Focused owners target both generated background music and sound-effect buses to zero with a short 10 ms smoothing constant. Other question types keep their prior mix.
- Focus persists through asynchronous teacher/file/TTS selection and ends through the existing completion/error/cancel/watchdog lifecycle. Ordinary/learning handoffs release focus; stale callbacks cannot restore backing tracks underneath newer speech.
- Music enabled during narration remains silent until narration finishes. Disabled music stays off. Late WebAudio initialization applies the current focus state.
- Recorded playback volume explicitly 1; device TTS already 1. No unsafe gain boost, sentence substitution, recording reauthoring or saved-progress change.
- Cache version updated to v130-story-narration-focus. Arabic recordings and routing priority unchanged.

Validation:
- `npm test` PASS, including extended narration mix and game timing tests (recording focus, full volume, lifecycle restoration, handoff, second owner, late init; story read/repeat/hint option propagation).
- `node scripts/deploy.js` PASS (local release build).
- `test/story-audio-focus-browser-test.js` PASS: two widths 375/1440, four story levels (addition, subtraction, mixed), actual WebAudio gain nodes, held mock Indonesian device speech at volume=1, automatic/repeat/hint, full current question text with established number normalization, restoration and disabled-music preference.
- `test/world-language-controls-browser-test.js` PASS: eight islands, 11 languages, three widths, preserved selection/current question and Indonesian repeat routing.
- `git diff --check` PASS.
- New story browser gate added to both Pages and Android workflows.

Limits: browser speech is mocked to inspect routing and hold playback for real WebAudio measurements. These tests do not establish human listening acceptance, louder device TTS output, or successful public deployment. Public deployment must be checked separately.
