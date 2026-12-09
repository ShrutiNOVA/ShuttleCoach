# Motion inventory

| ID | Trigger and behavior | Timing | Implementation and reduced motion |
| --- | --- | --- | --- |
| PRESS | Press a control and release, immediate tonal response | Immediate, reverses on release | Pressable styling, unchanged for reduced motion |
| STEP | New setup section enters from 6 points below, opacity .75 to 1 | 150 ms ease-out | RN Animated native transform/opacity. Stop on unmount. Skip when system or local reduced motion is on. |
| STREAK | Flames for recorded practice days flicker when Home gains focus | Four cycles of 380 ms up and 550 ms down | RN Animated transform. Inactive days and reduced motion use static markers. Stops when Home loses focus. |
| COURT | Zone presses compress and spring the visible pad within its fixed hit target | Spring at speed 28 and bounciness 10 | RN Animated transform. The app and system reduced-motion settings skip the spring. Haptics follow the practice preference on supported devices. |
| PHASE | Countdown, movement and recovery readouts update from actual timer | Immediate | Text and SVG progress derived from the clock. Same behavior with reduced motion. |
| LIVE-COURT | Move from base, illustrate the called shot, or show return to base | Once per phase, up to 2.45 seconds | Native Animated transforms use elapsed time from the practice clock. Pausing freezes the guide. Reduced motion keeps static paths and markers. |
| DEBRIEF | Hero and recommendation reveal, court-view transition, and once-per-section chart drawing | 200 ms reveal and 460 ms chart draw | React Native Animated. Charts start on viewport entry. All content remains visible without animation in reduced motion. |
| WELCOME | Return the shuttle to centre after a drag | Interruptible spring with speed 18 and bounciness 6 | RN Animated spring on gesture release. Reduced motion resets immediately. Stop on unmount. |

Scoop nav, floating hero, mascot bounce and repeating spotlight effects were excluded from the redesigned path because they compete with instructions. The redesigned mini-game uses React Native PanResponder and Animated. Skia, Lottie and shared-element transitions add integration overhead for this purpose.

Browser verification covered step navigation with reduced motion, the clock-driven phase changes, and shuttle drag/reset in both motion modes. Native motion and device performance remain pending.
