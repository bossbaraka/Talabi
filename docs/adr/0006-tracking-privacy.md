# ADR 0006 — Trip-scoped tracking, deferred until validated

- **Status:** Proposed (Phase 1; pending approval)
- **Date:** 2026-12-19
- **Context:** The prototype displays an SVG route simulation and collects no GPS. Live location and background tracking have privacy, device, battery, coverage and provider constraints in Gaza.
- **Problem:** Define whether tracking is part of the initial foundation and prevent simulated or off-trip location from being represented as real.
- **Options considered:** (1) Simulated map/GPS in production UI; (2) continuous driver location; (3) trip-only, grant-authorized sessions with no history by default; (4) text status only until device/provider validation.
- **Decision:** Do not implement or advertise real-time/background GPS in the initial foundation. Use textual fulfillment status. If Phase 8 is approved, collect location only during an authorized active trip session, with session epochs, expiry, validation, immediate revocation, bounded/ephemeral storage and no off-trip dispatch ranking. Historical route retention remains disabled until purpose, duration and access policy are approved.
- **Reason:** Avoid false reliability and unnecessary sensitive collection before field/device and legal validation.
- **Trade-offs:** Less precise customer tracking and ETA in initial pilot; active maps may be unavailable in low-connectivity or unsupported areas. Text status is more resilient.
- **Consequences:** No GPS routes, map tiles or background tracking in foundation or prototype claims. Future live location requires supported-device testing, provider/licensing validation, privacy notice, permission/session lifecycle and stale/revoked cache tests.
- **Migration implications:** No location history exists in the current app. If later enabled, use a separate session epoch and retention-aware store; never transform demo SVG progress into GPS history.
