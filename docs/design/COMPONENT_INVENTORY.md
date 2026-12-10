# Component decisions

| Component | Decision |
| --- | --- |
| Buttons, icon buttons, choice rows, chips | Shared Pressable primitives with labels, selected states and focused keyboard outlines. |
| Tab bar and page frame | Standard Expo Router navigation and safe-area insets, replacing the animated scoop. |
| Court, mini court and trajectories | SVG for deterministic markings, pressable elements for selection, accessible text independently from the illustration. |
| Stepper and time pickers | Bounded native buttons and segmented presets. No wheel-picker dependency. |
| Live timer | Tabular RN Text plus a state-driven progress indicator. |
| Empty and error states | Shared inset panels in-place. Modal stop confirmation uses a fully labelled accessible dialog. |
| Audio | Expo Speech for cues. Preserve synthesised web cues. |
| Legacy dashboard and welcome | Keep original files available. Retain welcome interaction on the optional entry point. |
