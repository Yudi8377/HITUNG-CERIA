# Child core + optional content packs

## Measured baseline, not estimates

Actual published v102 APK SHA256
`8f5b969d4312a8055c4e8e11dc00a430e3dedf566bdaa89e877bb0e8f52fca94`
was downloaded and inspected as a ZIP in run 49976545938. Total 462,898,853 bytes.
Compressed-entry contributions (decimal MB, rounded):

| Category | MB |
|---|---:|
| New local narration | 196.6 |
| Existing narration/audio | 128.6 |
| 3D illustration images | 47.9 |
| Other web assets | 37.6 |
| Printable materials | 35.0 |
| Fonts | 7.8 |
| Native and other | 6.2 |
| Web code/data | 1.2 |

ZIP overhead accounts for the remaining difference. Audio is about 70.3% of
installer size. Fonts and the code are not the primary cause. MP3s are already
compressed; another ZIP layer will not meaningfully solve this. Source-tree
measurements are tracked separately and must not be represented as APK sizes.
Detailed audit was attached to the existing release as
`Hitung-Ceria-v102-SIZE-AUDIT.json` without replacing the installer.

## Proposed partition

- Core: profile/progress, basic numeracy, basic letters, selected basic vocabulary,
  shared game engine and only the Indonesian assets those lessons actually need.
- Separate language packs for English, Arabic and each other supported language;
  do not bundle eleven language audio sets by default.
- Separate story packs by language, printable/PDF packs for companions, and
  optional coloring/theme packs. Keep small shared code in the core where useful.
- Developer-prepared school packs specify approved selections, instructions and
  scenes. School requests do not directly inject executable code into child apps.

Do not merely hide menu cards while retaining all assets. A real lite build must
trace each module's assets, handle hardcoded paths, restrict unsupported language
choices and present an explicit not-installed state instead of silent failures.
Do not delete legacy audio merely because it is not in the new narration
manifest: some activities still reference the original audio paths directly.

## Implemented foundation vs unfinished implementation

Implemented: repeatable source/APK size auditor; data-only content-manifest
validator and rejection tests for paths, executable files, duplicate paths,
invalid hashes, unknown languages and excessive declared size. This is NOT a
signed package downloader, an entitlement system, or a completed lite APK.

Remaining gates before installing optional packs:

1. Per-module dependency inventory and a measured Indonesian core build.
2. Public-key signature verification in addition to every file's SHA256, trusted
   developer publishing, app compatibility and school authorization checks.
3. Staged downloads, storage quota checks, actual-byte limits and safe extraction;
   never execute package JS/HTML/SVG. JSON must use schema-driven safe rendering.
4. Atomic activation; keep old content on failed/interrupted update; rollback and
   removal must never delete learner progress. App-private storage on Android,
   explicitly tested storage/quota behavior on the web/iOS.
5. Parent/teacher-gated installation, optional local-file import for low-bandwidth
   schools, and cancellation/resume/offline/integrity regression tests.
6. A sustainable signing/update strategy that preserves installed learner data.

No specific lite APK target size is claimed before the core dependency build is
measured. No unsupported content-injection/install button is exposed to children.

## Footer change

Optional home information/settings, language summary, exercise hints and the
floating refresh/version panel are collapsed behind a small accessible summary.
They can be reopened and close after six idle seconds or an outside tap. Keyboard
focus inside a panel prevents closure; Escape closes and returns focus. Exercise
controls such as Listen, Next, Save and Erase are deliberately not hidden.
The shared web source is also used by subsequent APK builds; an already installed
v102 APK does not receive this UI change automatically.
