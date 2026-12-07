# Redesign tasks

| Priority | Task | Implementation | Verification |
| --- | --- | --- | --- |
| P0 | Baseline audit | Complete | 14 reachable states captured. Browser-only baseline limitation documented. |
| P0 | Research, concept comparison and Court Journal foundations | Complete | Three concepts rendered. Shared tokens, controls and court reviewed in Chrome. |
| P0 | Six-step practice and live workflow | Complete for local workflow | Clock model tests and real-time Chrome run passed. Native device checks pending. |
| P1 | Dashboard, Training Hub, history and preferences | Complete for local workflow | Chrome navigation, empty and error states, session persistence and preferences passed. |
| P1 | Accessibility and motion | Implemented | Focus, large court targets, contrast, screen semantics and reduced-motion browser path checked. Native scaling and screen readers pending. |
| P1 | Build and visual evidence | Complete for available environment | Four widths, before/after, TypeScript, scoped lint, Expo Doctor and web/Android exports. Repo-wide legacy lint remains. |
| P2 | Native runtime verification | Blocked by available hardware | Verify Android app install, real audio, haptics, TalkBack, dynamic text and interruptions. |
| P2 | Authenticated catalogue and history | Blocked by missing frontend API integration | Connect the existing authoritative rule model and account-scoped history when a working endpoint and test account are available. |
