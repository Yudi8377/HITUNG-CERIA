# Home language and Kabi follow-up

## Evidence and scope

- Public index source matched the local/main index during the audit. Direct interactive public navigation was blocked by the sandbox network (`ERR_CONNECTION_CLOSED`); interactive checks below used the built local app, not the live deployment.
- The previous home had a mascot image but no explicit Kabi playback controls. The 11-language chooser was present: an existing saved selection intentionally bypasses it. This reproduces the discoverability issue, not disappearance of the language data.
- Added Kabi listen/stop/status and an always-available 11-language chooser button on home views. Choosing a language requests its welcome narration; subsequent playback is explicit. Indonesian uses the existing welcome phrase. Other languages use existing translated welcome/trail text.
- Uses the existing curated-recording → offline recording → matching-language device TTS chain. No recordings were replaced or regenerated. Missing audio/voice produces localized feedback, not another-language fallback. Kabi is a local narrator, not a conversational AI service.
- Removed duplicate inline home service-worker registration. The existing updater now defers automatic reload during a world question or Kabi playback, resuming after stop/completion or a safe screen change. Manual update remains explicit. Cache version: `v113-kabi-guide`.
- No learner progress reset or storage migration.

## Validation

- `npm test`: pass; added `update-guard-test.js` also passes.
- `node scripts/deploy.js`: pass.
- `test/home-guide-browser-test.js`: pass at widths 375, 768, 1440. All 11 language selections, returning to chooser, saved Arabic after reload, stop/cancel, missing voice feedback, deferred update, no page errors or horizontal overflow. Run with a built app served on port 8080, or set `HC_TEST_URL`; Playwright Chromium required.
- Existing learning speech browser test passes in ordinary and offline-fixture modes: 11-locale math/hub and 88 island/language routing combinations; no appended automatic meaning in Huruf.
- Local audit at those widths: 11 chooser cards, Arabic trail and return, no JS errors or HTTP failures on tested home flows.

## Not established

These are technical/routing tests, not human listening or native-language review. Eleven complete natural/offline voice packs, every navigation flow, real Android sound, and interactive live-site behavior are not certified. Headless Chromium has no installed speech voices; this does not establish voice availability on the user's device. Actual audio depends on existing recording coverage and installed matching-language voices.
