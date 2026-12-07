# Decisions

- Work in a dedicated clean worktree to isolate the original uncommitted changes. Use existing local audio behavior and original mini-game design as inputs.
- Retain the framework, native gesture dependencies, model IDs, practice timing options and backend source. Adopt the installed Expo Speech and React Native SVG versions for redesigned views.
- Treat authenticated practice history and database catalogue integration as dependencies that need published API access. Local history describes the current device, with no mock achievements or account identity.
- Keep the physical-position accuracy of a diagram ahead of photorealistic visuals for the interactive court. Use actual DOM/native controls rather than coordinate hit testing.
- Land on the dashboard so Start practice is a single action. Preserve the welcome mini-game as an optional Profile entry with drag interaction and reduced-motion support.
- Use Expo SDK 58-compatible package updates. Expo Doctor passed after refreshing SDK-matched versions. Use local AsyncStorage for the versioned journal and serialize writes. An invalid stored payload displays an error while leaving the payload available for recovery.
- Use an original generated badminton photograph for the hero. The checked-in delivery image is a 1200 × 800 JPEG. The source has no embedded product copy. Keep headings and button labels as live text.
