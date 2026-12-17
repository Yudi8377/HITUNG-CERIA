# Offline speech research — not production approval

## Decision

Investigate models that generate MP3 **at build time**, not on the child's device.
No paid TTS service has been activated. Do not retry the rate-limited gTTS corpus
job as if it had succeeded. Models and datasets are not added to Git or APKs.
An MP3 is not proof of correct language, pronunciation, licensing, or device QA.

## Candidate coverage (repository metadata inspected)

| App language | Candidate | Evidence / unresolved gate |
|---|---|---|
| id | Piper id_ID-news_tts-medium | Release archive found; CPU synthesis probe prepared; voice license pending |
| en | Piper en_US-lessac-medium | Release archive found; voice license and local probe pending |
| ar | Piper ar_JO-kareem-medium | Already used by separate Arabic-story tooling; do not infer approval for all new phrases |
| zh | Piper zh_CN-huayan-medium | Release archive found; tone/number normalization and voice license pending |
| hi | Piper hi_IN-rohan-medium | Release archive found; voice license and numeral reading pending |
| es | Piper es_ES-sharvard-medium | Release archive found; voice license and local probe pending |
| fr | Piper fr_FR-siwis-medium | Release archive found; voice license and local probe pending |
| ja | Kokoro ONNX + Japanese frontend | Upstream has Japanese example, not proof this app corpus works; frontend/dictionary/model artifact licenses and local probe pending |
| ko | Mimic3 ko_KO/kss_low | Archive found; upstream voice LICENSE is CC0; low-quality label; conversion/frontend licenses, audio quality and local probe pending |
| pt | Piper pt_BR-faber-medium | Release archive found; Brazilian dialect; voice license and local probe pending |
| ru | Piper ru_RU-irina-medium | Release archive found; stress/number reading and voice license pending |

Do not treat the inference-engine license as the license for each voice.
Kokoro wrapper README identifies wrapper MIT/model Apache 2.0; this is a lead,
not a complete review of the exact model, voice, dictionary and frontend chain.
No candidate is marked ready for production by this document.

## Sources inspected

- Archive inventory: https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models
- Korean voice license: https://github.com/MycroftAI/mimic3-voices/blob/master/voices/ko_KO/kss_low/LICENSE
- Korean voice description: https://github.com/MycroftAI/mimic3-voices/blob/master/voices/ko_KO/kss_low/README.md
- Kokoro wrapper/license statement: https://github.com/thewh1teagle/kokoro-onnx
- Japanese example: https://github.com/thewh1teagle/kokoro-onnx/blob/main/examples/japanese.py
- Existing local Arabic generator: `tools/gen-story-ar-neural.py`

## Reproducible first probe

`local-speech-research.yml`, invoked via Android CI's `local_audio_research`
input, downloads only the Indonesian research model and verifies the archive's
GitHub release SHA256:
`634b0169fe41c368e9fafe128f30647f9e0301e852ce503cd78146db524f1f12`.
It synthesizes two static educational sentences on CPU, checks finite/non-silent
PCM, converts to MP3, checks decoding, and uploads an artifact with measured
timing and hashes. It does not publish an APK, change live assets, or send
learner text to a speech provider. Artifact audio remains research material
pending license and human pronunciation review.

## Remaining acceptance gates

1. Exact voice/model/frontend provenance, terms and attribution for all 11 languages.
2. Repeatable per-language synthesis tests including native-script words, numbers,
   long stories and the app's alphabet sounds; generated speech must not silently
   substitute another language.
3. Audit deterministic curriculum coverage; random question sampling is not an
   exhaustive coverage claim. Handle dynamic question narration explicitly.
4. Full corpus generation and decode/hash verification; playback/no-TTS/browser
   tests on actual bundled assets; stale or partial packs must fail release.
5. Human listening review and physical Samsung J7 Pro/tablet checks; separate
   iOS Safari/WebView checks and signed iOS packaging if requested.
6. Record final APK size, offline behavior and installation/signing/data-preservation
   strategy. Keep v101 installed until migration is validated.

## First executed result

GitHub Actions run https://github.com/Yudi8377/HITUNG-CERIA/actions/runs/49958959963
completed successfully. The local-probe job took 42 seconds in total (including
setup, download, synthesis, encode/decode and artifact upload; **not** a pure
inference benchmark). Archive verification and both Indonesian synthesis probes
passed. Audio and measured timings are in the run artifact
`local-id-feasibility-not-production-approved`.

The sandbox could not download that artifact because the artifact storage host
returned EOF; no listening review or exact generation timing is claimed here.
Production licensing, pronunciation and device checks remain pending.

## Follow-up license findings and chosen technical-preview route

Direct model-card inspection found **CC-BY-NC-SA** dataset restrictions for
Indonesian news_tts and Russian ruslan, and an **unknown** dataset license for
Chinese huayan. Those are not approved new generation sources for this project.
The earlier Indonesian success remains a research feasibility result only.

- https://huggingface.co/rhasspy/piper-voices/raw/main/id/id_ID/news_tts/medium/MODEL_CARD
- https://huggingface.co/rhasspy/piper-voices/raw/main/ru/ru_RU/ruslan/medium/MODEL_CARD
- https://huggingface.co/rhasspy/piper-voices/raw/main/zh/zh_CN/huayan/medium/MODEL_CARD

The technical-preview builder therefore selects eSpeak NG for new id/ar/ru
recordings (explicitly robotic), Kokoro ONNX for new en/es/fr/hi/ja/pt/zh, and
CC0 Mimic3 KSS for new Korean. It reuses existing historical recordings where
mapped; this does not certify their historical provenance. New model selection
and credits are in `local-audio-preview-notice.txt`. Full language jobs, full
file decode checks, exact-text/hash gates, child boot and no-device-TTS browser
playback tests must all succeed before the independent debug APK is published.
This is still not a production or native-speaker approval.
