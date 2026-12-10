# Project state

- Phase K. Court Journal redesign implemented in the isolated `shuttlecoach-redesign` worktree on `feat/autonomous-ui-redesign`.
- Last verified implementation commit `6ac761e`. Audit and direction checkpoint `a700d60`. The original `pr-ready` checkout retains its unpublished edits.
- Completed audit, public design research, three visual concepts, shared tokens and components, app-wide redesign, six-step setup, court, clock, local journal, visual refinement, and before/after comparisons.
- Verified with Chrome at four mobile sizes, five clock and local cue tests, TypeScript, scoped lint, Expo dependency validation, Expo Doctor 20/20, web export and Android bundle export. See [QA report](docs/design/QA_REPORT.md).
- Remaining native verification requires an Android test device or emulator. Authoritative catalogue and signed-in history require a running frontend API contract and test account. Repository-wide lint still reports retained legacy violations.
- Next incomplete task is an Android development-build smoke test for layout, TalkBack, text size, audio/haptics, backgrounding and navigation. Independently, implement catalogue and account history integration when its prerequisites exist.

- Dashboard follow-up added a practice streak using device-local journal records, Monday–Sunday markers and a rollover after a fully missed day. Four dedicated calendar tests cover duplicates, stopped sessions, rollover and local day semantics.

- Streak eligibility now uses saved practice days, including early stops. The weekly goal still counts completed sessions. Regression coverage includes consecutive December 7 and 8 records.

- The dashboard hero now uses an original jump-smash image, verified in Chrome at 360 and 603 pixels.

- Applied the brighter mint, court teal and lime palette throughout the shared theme. Opponent and recovery cues now use cyan and amber respectively.

- Practice now starts at player movement and takes five setup steps. A perspective-projected court with touch targets, motion and optional haptics is shared by both selection steps. New records omit the old difficulty label and historical records keep it.

- Live practice now shares the 3D court projection and shows illustrative, clock-synced footwork, shot flight and return-to-base guides.

- Practice Debrief is implemented on `feat/practice-debrief`. New local records include phase times and issued cues. History can reopen the report, edit optional pace feedback and replay the saved plan.

- The `feat/practice-debrief-upstream-sync` branch brings Practice Debrief commit `b5954c4` together with upstream `main` at `1872b8a`. The Expo app, assets and tests now run from `frontend/`. Verified all 16 unit tests, TypeScript, scoped lint, the full Chrome practice flow, four mobile viewport widths, and web and Android exports. Full lint reports the same 163 errors and 17 warnings in retained legacy files. Android device testing remains open.
