# ADR 0009 — REST and conditional polling before live transport

- **Status:** Proposed (Phase 1; pending approval)
- **Date:** 2026-12-19
- **Context:** The previous architecture proposal specified Socket.IO, SSE and polling concurrently. No real-time workflow or production API exists, and low-bandwidth/reconnect behavior matters.
- **Problem:** Select a minimal, authorization-safe transport for customer/company status and avoid maintaining several unverified protocols at launch.
- **Options considered:** (1) REST with conditional polling; (2) SSE; (3) WebSockets/Socket.IO; (4) multiple transports from day one.
- **Decision:** Start with authenticated REST snapshots and conditional polling (ETag/version, adaptive backoff, visibility pause, reconnect resync). Add SSE or another live transport only when a measured latency need exists and subscription authorization, resume, revocation, proxy compatibility and client recovery are specified and tested.
- **Reason:** REST snapshots are simple to authorize, cache safely and resync over intermittent connections; no current workload justifies a live transport.
- **Trade-offs:** Higher update latency and polling traffic than push streaming. Poll interval must balance freshness, battery, bandwidth and load based on pilot measurements.
- **Consequences:** API semantics use versions and idempotent commands independent of transport. No access token in query strings; every snapshot/stream rechecks access. Transport failure never changes authoritative state.
- **Migration implications:** Existing prototype uses local state, not a transport contract. Later SSE/WebSocket can be additive if event IDs, authorization and fallback maintain the same API resource semantics.
