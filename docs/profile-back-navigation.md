# Profile screen back navigation — v131

User screenshots 4/5: profile picker needs an obvious way back to the learning trail.

The existing small `‹ Jalur Belajar` control was easy to overlook. The same control now explicitly says `← Kembali ke Jalur Belajar` in Indonesian, with dedicated labels for all eleven languages. It is a bordered, high-contrast, minimum-48px button that stays at the top of the profile scroll area. Arabic reverses the arrow. It does not require choosing or deleting a profile.

Return stops the previous guide, renders the current-language learning trail and moves keyboard focus to its heading. No player/progress reset or migration is introduced. Existing profile and trail controls retain their IDs and destinations. Cache updated to v131-profile-back.

Validation executed:
- Local release build (`node scripts/deploy.js`) PASS.
- Full `npm test` PASS.
- `test/profile-back-browser-test.js` PASS: 11 languages x widths 375/768/1440, visible label/button within viewport, at least 44px target, click and keyboard return, two round trips, focus destination, language retention and unchanged player list. Browser audio mocked; not an acoustic test.
- `git diff --check` PASS.
- New browser regression included in Android and Pages release workflows.

A local build is not public deployment. Changes remain subject to PR/release publication.
