# Application audit

Baseline is the original dirty `pr-ready` checkout with Expo SDK 58, React Native 0.88, Expo Router custom tabs and separate Java Spring Boot and PostgreSQL source. `design-audit/baseline/` contains 390 × 844 Chrome evidence. A development hydration diagnostic covered the welcome button. To inspect downstream screens, the browser harness dismissed the diagnostic overlay. This was a test-only adjustment.

| Screen / route | Purpose and primary action | Secondary controls and components | Finding, preservation and priority |
| --- | --- | --- | --- |
| Welcome, root gate and /welcome | Get started | Tilt and drag shuttle, animated backdrop | Preserve the mini-game entry. Stabilise app navigation and give motion an accessible alternative. High. |
| Home, / | Start a practice | Top bar, hero, sticky action, training targets, sessions carousel, challenge and guides | Sample activity, XP, streak and coach claims appear as real. Replace with actual local data and clear library links. High. |
| Difficulty, /practice step 1 | Choose L0, L1 or L2 | Step navigation, sound and animated mascot | Long heading, duplicated level labels and implicit selection. Use a single row per level and explicit selected state. High. |
| Movement, /practice step 2 | Select player destinations | Perspective tiles, net and base | All 6 bypasses L0 and L1 limits. Preserve the IDs and improve hit area, orientation and validation. High. |
| Targets, /practice step 3 | Select opponent targets | Separate target court | Independent mapping must persist and be used in live cues. Distinguish the sides visually and by text. High. |
| Shots, /practice step 4 | Choose shots | Emoji cards | Existing local catalogue only gates Drive with a middle zone. The local options include a Drive constraint in the model, but the baseline rendered every option. Database pair-rule rows are absent from the repo checkout. High. |
| Timing, /practice step 5 | Set repetitions, active and recovery | Stepper and presets | Precision is useful. Reduce label density, retain ranges and presets. High. |
| Review, /practice step 6 | Review and start | Countdown presets and session calculation | Preserve formula and setup selections. Prioritise readable totals and actionable fields. High. |
| Countdown, /practice | Prepare at base | Cancel, first zone and shot | Preserve audible numbers, keep play state separate from motion. High. |
| Active, recovery and pause, /practice | Follow cue, pause/resume | Sound, stop, phase and court | Too many icon-only controls. Existing timer effects restart under several transitions. Prioritise current instruction and remaining time. High. |
| Completion, /practice | Review and return home | Completion audio and summary stats | Keep app-timed repetition counts. Replace unsupported achievement or physical-performance claims. High. |
| Training Hub, /training-hub | Discover footwork material | Static feature cards and home action | Useful drill content is buried in technical copy. Add actionable lesson entry using the existing material. Medium. |
| Profile, /profile | Manage training preferences | Switches, goals, perspective and mini-game | Local toggles are disconnected from practice. Fake player identity, streak and accuracy. Preserve controls with real behavior where supported. Medium. |
| History | Find completed sessions | Dashboard sample carousel only | No connected history route or persistent frontend history adapter exists. Surface local timed sessions with explicit data scope. High. |

## Architecture and dependencies

The working copy's practice route owns setup, elapsed ticks and audio effects. Profile is local React state. The frontend has no Supabase auth client, API requests or wired backend history. The Java backend contains practice DTOs, repositories and services, including server-side position-pair rule validation. The checkout has no controllers for these services and no verified live catalogue access. Leave backend contracts and data untouched. Expo Speech supplies voice cues. Synthesised tones in the working copy are web-only. There is no frontend test suite.

The existing UI is split across older AeroColors tokens, hard-coded dashboard colors, multiple court renderers and Expo scaffold components. The dashboard smash asset is HTML saved as JPG. The guide image shows tennis equipment. Retain unused baseline assets for original branch compatibility and omit them from the redesigned rendering path.
