# Pages run 50613788297: pinned audio corpus mismatch

The failed step was `Restore hash-pinned published narration overlay if configured`, not the application tests or Pages upload. The log reported `Offline corpus: 6431 texts; 3945 new recordings needed`, followed by `Incomplete speech audit` in `verify-offline-speech-pack.js`.

PR28 had added `time`, `timeUp`, and `levelFirst` to the legacy id/en I18N objects. The audio collector enumerates those objects. Four additional distinct utterances and changed insertion order made the current collector output incompatible with the immutable v102 overlay (6,427 entries).

Fix: retain the new UI strings in `HCWorldLocales.ui`, not in the legacy audio corpus source. The new world language controls and all 11 guidance routes are unchanged. No verification checks were removed; no archive hash, pinned release, or existing recordings were changed.

Evidence:
- Collector restored to 6,427 entries / 3,941 generated recordings.
- Corpus JSON SHA-256: `91acb2ed8e107e36d52ba875301672f2fca716491c05dce66b35cec4fa80a44d`.
- Independently running the collector with pinned-era I18N (`e5d36fa`) produces byte-identical corpus JSON.
- Added `test/pinned-audio-corpus-test.js` to npm test; checks the pinned release/hash, full corpus digest/count and continued id/en UI label interpolation. Runs before overlay restoration so UI/corpus drift fails early.
- Full npm test and deploy build pass locally.
- Full archive restoration could not run locally: the sandbox network returns EOF for GitHub release-asset downloads. The actual download/hash/media verification must pass in GitHub Actions before deployment is considered repaired.
