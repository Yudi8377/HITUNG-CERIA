# Audio v102 technical preview delivery

- Source: `8b6e574` (final packaging run 49973584175).
- Build: https://github.com/Yudi8377/HITUNG-CERIA/actions/runs/49973584175 — success.
- Eleven per-language synthesis/decode jobs: source run 49971765624 — all passed.
- Package: `id.hitungceria.app.audio102`; launcher `HC Anak Audio v102`.
- APK: https://github.com/Yudi8377/HITUNG-CERIA/releases/download/child-local-audio-49973584175/Hitung-Ceria-Anak-v102-Local-Audio-Preview.apk
- Size: 462,898,853 bytes (about 463 MB decimal).
- SHA256: `8f5b969d4312a8055c4e8e11dc00a430e3dedf566bdaa89e877bb0e8f52fca94`.
- Audio overlay archive: 189,054,719 bytes; pinned in `audio-release.json`.
- Audit: release asset `Audio-v102-AUDIT.json`; 6,427 language/text entries,
  3,941 new recordings plus existing reusable recordings.

## Passed automated gates

- Full main test suite, including speech-pack integrity and cancellation tests.
- 192,000 independently seeded dynamic id/en prompt resolution checks.
- Eleven locale generation jobs, every mapped asset decode-checked.
- Exact corpus/manifest/text hash and binary hash validation.
- Child boot and teacher/dashboard/report route exclusion.
- Sample generated and reused clips in all eleven locales decoded to non-silent
  PCM and played on user tap without `speechSynthesis`, in Chromium and WebKit.
- A dynamic numeric/operator sequence played through one user-activated audio
  element, also without device TTS.
- Actual APK payload matched the build webDir; teacher/admin routes absent.

## Install / accept safely

Keep v101 installed. This independently debug-signed app coexists; it does not
import old learner progress. Provide ample storage for both installer and app.
On Samsung J7 Pro, open `HC Anak Audio v102`, disable networking, select each
language, and deliberately tap the speaker in vocabulary (nouns and verbs),
alphabet, numbers and story pages. Switch page/language while audio plays to
check cancellation. Check dynamic numeracy prompts and operators too.

The iPhone/iPad entry is the web app, not an iOS installer. Browser audio is
cached on use; it is not a promise of a complete offline iOS install. Linux
WebKit is useful engine evidence, not a substitute for physical iOS testing.

No production pronunciation/device approval is claimed. Some new id/ar/ru
voices and English curriculum-word clips are robotic; sequential words are less
fluid than full narration. Existing audio provenance is not newly certified.
Teacher/parent previews remain separate; live school/family backend provisioning
and real report publication are not activated by this release.
