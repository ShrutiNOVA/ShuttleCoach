# Reference research

The following observations are based on public product copy, screenshots and documentation. The third-party mobile apps were not installed or exercised.

| Reference and evidence | Principle for ShuttleCoach | Exclusions and feasibility |
| --- | --- | --- |
| [Nike Run Club](https://www.nike.com/nrc-app), app images and Guided Runs description | A clear entry point, coaching delivered at the moment of movement, sport-specific lead imagery | No achievement or social layer. Existing speech integration and a single primary action are sufficient. |
| [Apple Fitness+](https://www.apple.com/apple-fitness-plus/), workout imagery and [playback and audio controls](https://support.apple.com/guide/fitness-plus/customize-experience-a-workout-meditation-apd12f665e17/1.0/ios/1.0) | Let one large timer and one actionable instruction lead during training. Give playback controls distinct labels. | Leave out sensor metrics, comparative scores and video controls. React Native text and a lightweight SVG indicator suffice. |
| [Gentler Streak](https://docs.gentler.app/), Activity Path and workout-summary documentation | Use supportive language and a compact summary of what the player actually logged. | No readiness estimate, swipe-only access or proprietary glass treatment. A plain scroll layout and local session records suffice. |
| [BWF Shuttle Time](https://shuttletime.bwfbadminton.com/), badminton lesson resources | Use badminton-specific terms and diagrams. Keep the net, base and movement directions legible. | No suggestion that the app teaches or verifies every technical movement. |
| Local AeroCourt Stitch references, outside the repository under `design-references` | The light planning and dark training separation is useful. The paused and recovery concepts show why phase text must be explicit. | Avoid copying the generated layouts and their unsupported analytics. |

## Public reference captures

The following captures show public reference pages at 412 × 915. The Nike and Apple pages showed regional prompts. The substantive observations above use their published imagery and supporting documentation.

- [Nike Run Club page](design-audit/references/nike-run-club.jpg)
- [Apple Fitness+ page](design-audit/references/apple-fitness.jpg)
- [Gentler Streak documentation](design-audit/references/gentler-streak.jpg)

## Implementation references

- [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [Expo Speech](https://docs.expo.dev/versions/v58.0.0/sdk/speech/) and [Expo Router](https://docs.expo.dev/router/introduction/) anchor compatibility.
- [React Native AccessibilityInfo](https://reactnative.dev/docs/accessibilityinfo), [Pressable](https://reactnative.dev/docs/pressable) and [Animated](https://reactnative.dev/docs/animated) support platform settings, immediate feedback and interruptible transitions.
- React Native Paper offers batteries-included controls. React Native Reusables offers copy-in primitives with a styling stack. The existing Expo UI, RN primitives and SVG cover this set of screens with less integration cost and a more consistent cross-platform appearance.

## Practice streak

The dashboard uses a compact seven-day row and a separate consecutive-day count. A flame appears only for a day with a saved practice session, with a muted dot for the remaining days and an outline for today. The activity calendar and restrained use of a flame for daily continuity informed the layout. [Apple Fitness activity history](https://support.apple.com/en-gb/guide/iphone/iph4c34a8a95/27/ios/27) · [Duolingo streak design](https://blog.duolingo.com/streak-milestone-design-animation/)
