# Dunia 3D: language controls and narration audit

## Findings

The previous implementation had 11 question-guidance routes but not a fully localized world interface. `TX` fell back to Indonesian for island/level labels that contained only id/en. The home language button was outside the world HUD; world language choices were buried in adult settings. Changing settings while playing regenerated the current and remaining questions, resetting the current interaction. Level-selection labels were not refreshed when language changed there.

The legacy offline speech engine can compose a sentence from individual word clips. Without a suitable natural-labelled device voice, the world could use this composition, with inconsistent voice/intonation between words. Legacy teacher recordings are keyed only by text, so a recording for a shared numeric string could also be replayed for another language.

## Changes

- Visible native-name 11-language selector in the world HUD: id/en/ar/zh/hi/es/fr/ja/ko/pt/ru. Available on maps, levels and questions, including Pulau Angka, Bukit Banding, Gua Tambah, Sungai Kurang, Hutan Pola, Kota Bentuk, Pulau Huruf and Pasar Cerita.
- Localized all eight island titles/descriptions and 48 level labels. Added compact translated activity labels retaining numeric ranges/pattern tokens; these are not word-for-word translations of every original level title. Added localized child play tools, key map statistics, results and locked-level feedback.
- Language change refreshes map/level labels or the existing question guidance and controls. It preserves question identity, answer, scene objects, taps, correct/wrong counts and learner storage. It no longer replaces the question set. The selected language is synchronized with the home selection.
- World narration requests `wholeOnly` offline playback: exact whole clips or matching-language full-utterance device TTS, never stitched word clips. Existing curated Indonesian recordings are unchanged. Other modules retain their previous offline sequencing behavior.
- Existing Indonesian teacher recordings remain intact and prioritized for Indonesian. Untagged recordings are not reused in other languages for ambiguous shared text such as numbers. The existing teacher recorder records Indonesian phrases; it is not an 11-language recording manager.
- Cache version `v114-world-language`; world locale code included in precache.

## Validation

- Full `npm test`: pass, including new world locale test: 11 x 48 labels and 1,584 sampled question-guidance prompts; whole-only mode rejects a sentence requiring word stitching.
- Natural narration tests: 155 checks pass, including retained teacher priority, rejection of cross-language teacher number override, curated media hashes and cancellation.
- Public deploy build: pass.
- New browser test: 88 island/language combinations at widths 375, 768 and 1440; visible selector and all 11 options, selected-language instruction, narration routing, no page errors/horizontal overflow, current-question identity/taps/score preserved across a language change. Added to Android and Pages CI.
- Existing math/hub/world speech browser tests: normal and opaque offline-fixture modes pass (before the final UI-copy-only additions); they include 88 world combinations and explicit meaning without automatic duplicate translation in Huruf.

## Boundaries

This is not installation of 11 operating-system TTS voice packs. A website cannot silently install those packs. Full-utterance audio for an uncatalogued prompt needs a matching-language voice on the device; absent voices produce localized unavailable feedback. Whole-only mode intentionally refuses the old word-composition fallback, so some previously robotic offline utterances will now be unavailable rather than misleadingly mixed.

No new voice corpus was generated and no pinned audio overlay was changed. Technical tests do not establish natural voice quality on Android or native-speaker acceptance. Nine added-language translations are draft and need native review. Pulau Huruf remains a Latin A–Z activity; guidance language does not turn it into a native-script curriculum. Adult/admin settings are not a fully translated 11-language product surface. Interactive live-site/device listening remains unverified in this sandbox.
