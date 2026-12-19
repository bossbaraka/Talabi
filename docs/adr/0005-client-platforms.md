# ADR 0005 — Web and driver client direction

- **Status:** Proposed (Phase 1; pending approval)
- **Date:** 2026-12-19
- **Context:** The repository has a small vanilla-JS Arabic RTL web prototype; there is no customer/business app or driver app. The product needs responsive web and may need reliable Android background location later.
- **Problem:** Choose a maintainable target without blindly replacing useful working UX or claiming unsupported native behavior.
- **Options considered:** (1) Continue modular vanilla JavaScript; (2) one Next.js web application for customer, merchant, company and restricted admin experiences; (3) separate web applications per role; for drivers, (a) responsive web/PWA or (b) native-capable Android/React Native client.
- **Decision:** Proposed target is one Next.js web application with role-scoped experiences and server-authorized API access. Preserve current prototype as UX reference until migration is approved. For driver operations, use a native-capable Android architecture (React Native candidate) only when requirements confirm OS-level location/background needs; no background GPS promise is made from a web app or simulator.
- **Reason:** Shared web design system and reduced duplicated shell/navigation; native-capable driver client supports the possibility of OS location services if field-validated.
- **Trade-offs:** Next.js migration adds toolchain/deployment/dependency cost and is not a prerequisite for Phase 2 API foundation. A shared web app must keep admin routes isolated by authorization, not client routing. React Native adds platform-specific testing and maintenance.
- **Consequences:** Phase 2 should not scaffold all clients preemptively. Phase 7 establishes production web UX after API contracts; Phase 8 separately approves/validates a driver app and real devices. Arabic RTL, WCAG, low-bandwidth and text-status behavior are requirements.
- **Migration implications:** Prototype localStorage is not production data. Preserve visual/interaction learnings; migrate routes only after contract and design approval. No framework switch occurs in Phase 1.
