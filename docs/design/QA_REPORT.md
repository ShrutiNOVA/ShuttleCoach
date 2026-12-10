# ShuttleCoach redesign verification

Feature milestone `6ac761e` on `feat/autonomous-ui-redesign`. Baseline `9b14887` with the original checkout's uncommitted mobile changes. The redesign branch lives in an isolated worktree.

## Visual comparisons

The baseline and redesign use the same 390 × 844 browser viewport where matched screenshots exist. The active comparison uses repetition 1 with a five-second active interval. The two summaries intentionally use their verified countdown configurations, five seconds on the baseline and three on the redesign.

- [Dashboard before and after](design-audit/compare-home.webp)
- [Movement picker before and after](design-audit/compare-movement.webp)
- [Live practice before and after](design-audit/compare-active.webp)
- [Summary before and after](design-audit/compare-summary.webp)
- [Baseline and redesigned captures](design-audit/)
- [Responsive dashboard and court captures](design-audit/responsive/)

The dashboard photo was re-centred after visual review so the player's face remained clear of the headline at narrow widths. The settings switch regained normal native proportions while keeping space around the control. Browser QA surfaced invalid SVG attributes on the progress ring and an Expo Image label that did not reach the actual web image. Both were corrected. The web document now has a page title. Session launches leave the normal tab bar behind so the timer and live controls can use the viewport.

## Practice workflow

- Chrome exercised all six setup steps, switching difficulty, the Easy pair rule, unavailable Medium centre nodes, independent opponent selections, local Drive eligibility, and back-navigation selection retention. Presets, stepper, duration estimate, countdown cancellation and restart were exercised.
- A real-time four-repetition run at 5 seconds active, 3 seconds recovery and 3 seconds ready showed 0:32, froze while paused, resumed, progressed through recovery and completed with 4/4 app-timed repetitions. Five deterministic tests cover phase progression, fractional pause, delayed ticks, early stop and local Drive cues.
- The browser flow exercised a simulated hidden-tab event and required an explicit resume. The stop dialog was dismissed once, then confirmed. History displayed both completed and stopped records. Reload preserved the session details and reduced-motion preference.
- Empty and malformed-storage states were exercised. The malformed record was left intact. History remained keyboard-accessible in the error state.

## Mobile layout and accessibility

| Screen or state | Visual review | Interaction and accessibility |
| --- | --- | --- |
| Home, weekly activity | Captured at 360, 390, 412 and 430 widths | Primary action and navigation verified. Axe passed on the home screen. |
| Difficulty and movement | Captured at 390, with court captures at all four widths | Selection, paired Easy positions, disabled Medium centre zones and 48-point marker targets verified. Axe passed on both screens. |
| Opponent targets, shots, timing, review | Captured at 390 | No horizontal overflow at all four widths. Selected states, validation and duration verified. |
| Countdown, active, recovery and pause | Captured at 390 | Countdown layout and cancellation checked at all four widths. Live controls, timer and phase cues verified in Chrome. |
| Stop, completion and history detail | Captured at 390 | Confirm, dismiss, complete, save, reload and local storage error behavior verified. |
| Training Hub and lesson | Captured at 390 | Tabs and lesson navigation verified in Chrome. |
| Profile and welcome | Captured at 390 | Preferences persisted across reload. Axe passed on Profile. Welcome entry, return and shuttle drag verified with standard and reduced motion. |

Chrome sizes were 360 × 800, 390 × 844, 412 × 915 and 430 × 932. Axe used WCAG 2 A/AA and 2.1 AA tags on Home, Profile, Difficulty and Movement. Ink on chalk measured 13.44:1, muted text on chalk 6.11:1 and the live readout 14.04:1. The lime action measured 11.76:1 with ink text. Court labels, check marks and disabled semantics supplement color. The full automated browser run used Chrome's reduced-motion setting. Native accessibility settings, on-device text scaling, screen readers and audio interruptions require device testing.

## Builds and performance

- Node 24.15 clean dependency install, TypeScript, scoped ESLint, five tests, Expo dependency check and Expo Doctor 20/20 passed. Production Expo exports passed for web and Android.
- The Android Hermes bundle is about 3.2 MB. The web entry is about 298 KB gzipped and the separately loaded practice route about 14 KB gzipped. The 1200 × 800 dashboard photo is about 182 KB. These are build measurements. Device frame rate, battery cost and cold-start latency require hardware measurements.
- The live clock uses a monotonic deadline and only changes displayed state when the phase or rendered second changes. Timer rendering and transitions run independently.
- Repository-wide lint still reports 163 errors and 17 warnings in retained legacy dashboard, navigation, welcome and theme files. The new routes, redesigned components and tests pass lint. The dependency audit still reports three moderate findings through Expo's fingerprinting stack. The automated force fix would downgrade Expo across major versions.

## Remaining verification and integration

- This environment has no Android emulator, connected Android device or Xcode simulator. Android export verifies bundling only. Native rendering, screen readers, phase haptics, speech and real lifecycle interruptions remain unverified.
- The frontend uses the existing local shot options with its documented Drive gate. The Java service has a stricter position-pair model, but the checkout has no connected frontend auth or catalogue endpoint and no rule-row export. Server-side pair validity cannot be guaranteed from the local catalogue. History and preferences are device-local. No account sync is represented in the UI.
- The original checkout's unpublished changes were preserved. The feature branch contains the redesign, and no backend or database files changed.

## Dashboard practice streak follow-up

[Previous dashboard without the streak card](design-audit/redesign/home.png) · [New streak card with test journal records](design-audit/redesign/home-practice-streak.png)

Chrome verified the card at 360, 390 and 603 pixels with dated journal fixtures. The original browser run verified flames for completed days and the current-day outline. A follow-up regression test verified that saved early stops also light the day, without increasing the completed-session goal. The browser clock advanced through local midnight and reset the count while preserving completed weekdays. The reduced-motion variant stayed still. The standard variant animated on entry. The 360-pixel dashboard passed the same axe WCAG A/AA scan. Calendar tests also passed with Asia/Kolkata and America/New_York timezones.

## Dashboard hero photo follow-up

Replaced the lunge photo with an original generated image of a male badminton player leaping for a jump smash. Exported as a 1200 × 800 JPEG. Verified the crop, headline and primary action at 360 and 603 pixels in Chrome. [Previous dashboard](design-audit/redesign/home.png) · [Updated mobile dashboard](design-audit/redesign/home-jump-smash.png) · [Badminton action photography reference](https://www.wyseactivehub.com/gallery)

## Brighter palette follow-up

Shared tokens now provide a mint dashboard, brighter green court, lime actions, cyan opponent targets, amber recovery and an apricot streak panel. Reviewed the dashboard, movement picker, opponent targets and live timer at 360 pixels in Chrome. Axe checks passed on Home, Movement and the live screen. Ink on mint is 13.23:1, ink on lime is 11.22:1 and timer text on deep teal is 12.80:1. [Before](design-audit/redesign/home-jump-smash.png) · [Dashboard after](design-audit/redesign/home-bright-palette.png) · [Live practice after](design-audit/redesign/active-bright-palette.png)

## Five-step setup and 3D court follow-up

Start practice now opens at player movement. Both selection steps use projected 3D court geometry with an elevated net, visible platform edge, highlighted floor zones and press feedback. The two sides have independent state. Saved practice records retain their difficulty labels when present.

[Previous player picker](design-audit/redesign/movement.png) · [3D player court](design-audit/redesign/player-court-3d.png) · [3D opponent court](design-audit/redesign/opponent-court-3d.png)

The full browser practice flow passed at four mobile sizes. Targeted checks covered touch hit areas in regular and coach views, selection springs, reduced motion, per-side bulk selection, back navigation, and Drive eligibility. The opponent step passed the browser axe scan. TypeScript, scoped ESLint, ten tests and the Android bundle export passed. Native haptic feedback still needs a device check.

## Live 3D practice follow-up

The live screen uses the same projected court as the pickers. Lime shows the footwork cue, cyan traces the called shot to the opponent target, and amber shows return to base. The animated cue is illustrative and does not change the clock, sequence or measured repetitions.

Chrome verified distinct Clear, Drop Shot, Smash, Net Shot and Drive paths, animated shuttle movement and pause, recovery, coach perspective, and the static reduced-motion fallback. The paused 360-pixel live screen passed axe and kept the primary controls in view. The Android bundle export passed. [Previous live court](design-audit/redesign/active-bright-palette.png) · [3D drop shot](design-audit/redesign/live-court-3d.png) · [3D recovery](design-audit/redesign/recovery-court-3d.png)

## Practice Debrief follow-up

[Before, 390 × 844](design-audit/debrief/before.png) · [After, 390 × 844](design-audit/debrief/after.png) · [Court coverage](design-audit/debrief/court.png) · [Shot distribution and reflection](design-audit/debrief/reflection.png) · [Early stop](design-audit/debrief/stopped.png)

- The same report is used after a session and in its history detail. The top-down court adapts the supplied court.svg design and uses regulation proportions, with live data replacing the SVG's sample counts. [BWF Laws, Diagram A](https://system.bwfbadminton.com/documents/folder_1_81/Statutes/CHAPTER-4---RULES-OF-THE-GAME/Section%204.1-%20Laws%20of%20Badminton%20-%2019052018A.pdf#page=2)
- **Time:** Whole elapsed phase seconds from the existing monotonic clock. Full elapsed phases and the partial current phase reconcile with the session total. Paused time is excluded from both. Legacy records without timing show an unavailable state.
- **Cues:** Practice logs the displayed active instruction once per repetition, independent of sound, using the active session, repetition and committed screen state. A skipped or future instruction is absent. Partial repetitions can contribute one cue. Percentages use recorded cue count as the denominator. Records without cues retain their planned shot list.
- **Reflection:** Pace is self-reported, stored under the session ID in the same on-device journal, and can be cleared or changed. Suggestions use bounded rules and leave the stored configuration available for review in Train again.
- **Verification:** 16 unit tests, TypeScript, scoped ESLint, web and Android bundle exports, and Chrome smoke at four mobile sizes passed. Targeted Chrome runs exercised paused/resumed completion, a zero-repetition stop, one-repetition single-shot replay, multiple issued shots and zones, historical fallbacks, feedback after reload, and replay. Axe passed on the 360-pixel debrief. The chart reveal and bars completed on viewport entry and static rendering was inspected with reduced motion.
- **Expo validation:** Expo Doctor passed 19/20 checks. Expo's current online package matrix lists six newer SDK-aligned versions for unchanged dependencies. The offline installed-matrix check reported them aligned. Android bundle export passed, with physical-device haptic and accessibility behavior still pending.
- **Future backend:** For account-synced debriefs, agree on optional phase timing, one presented cue per session/repetition, and editable self-reported pace. Carry cue IDs and stable timestamps across sync with owner checking and idempotency. Keep skipped cues distinct from a planned sequence. No endpoint or backend schema was added.
