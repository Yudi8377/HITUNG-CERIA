# Ongoing voice fault: collect runtime evidence, not another guessed fix

The user reports incorrect language after refreshing the deployed PR30 release. GitHub confirms PR30 merged as `893929729319493dbf4fa7132af4347b5bfe3cc9`; Pages run `51335007272` succeeded. Public `app/sw.js` reports `v115-world-id-voice`, and public `app/js/audio.js` contains the PR30 Indonesian fallback removal. This establishes deployment, not that the affected browser loaded those bytes or that speech is correct.

The remaining exact audible failure has not been reproduced. Default teacher overrides can still supersede curated audio, and a matching `id-ID` device voice is not a guarantee of correct or clear pronunciation. Do not claim either is the confirmed cause without evidence.

## Local diagnostic panel

Open Dunia 3D → Settings → **Periksa sumber suara** → **Periksa**.

The panel snapshots the last actual `Audio3` request and source, selected/document languages, current displayed instruction, and available Indonesian device voices. It provides three separate playback comparisons:

1. Known bundled Indonesian recording, bypassing local teacher overrides for this test only.
2. Device-only Indonesian sentence, bypassing recordings for this test only. An optional device voice selection is restricted to matching Indonesian locales.
3. Current question's ordinary narration path, preserving its default priorities.

Each test records the actual selected source, requested text/language, device voice metadata where used, and completed/unavailable/cancelled status. It never includes teacher blob contents or blob URLs, player profiles, progress, or credentials. Reports stay in panel memory and a read-only textarea; clipboard copy is explicitly requested by the user. No upload, analytics event, database write, or setting change is performed. Closing stops test playback and removes the voice-list listener.

Default narration priorities remain unchanged by this PR. The diagnostic comparison options do not delete, disable, or modify saved teacher recordings. No voice pack was installed or generated. Diagnostic UI is currently Indonesian and is an adult troubleshooting surface, not an 11-language child activity.

## Validation

- Full npm test pass; expanded natural narration checks pass (159 checks), covering source evidence, curated comparison bypass, forced device comparison, wrong-locale voice rejection, unchanged default teacher priority, cancellation and immutable diagnostic snapshots.
- Deploy build pass; immutable audio corpus test still passes (6,427 entries).
- World browser test passes at 375/768/1440, including recording/device comparisons, report provenance, absence of test player name in reports and unchanged settings. Existing 88 island/language combinations and 48 actual Indonesian repeat-button paths still pass.
- Cache version is `v116-voice-evidence` so the diagnostic addition can be distinguished from PR30.

## Next acceptance step

After deployment, reproduce one incorrect question and open the panel before starting other playback. Compare tests 1 and 2; copy the local report with test results and report which test sounds wrong, plus the actual audible words (or a short audio/video sample). Only then choose a voice/content repair supported by device evidence. Technical test success is not audio acceptance.
