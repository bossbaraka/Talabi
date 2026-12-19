# ADR 0004 — Server-owned state machines and transactional outbox

- **Status:** Proposed (Phase 1; pending approval)
- **Date:** 2026-12-19
- **Context:** The current prototype mutates states in browser storage. A pure offer helper explicitly requires its caller to authorize and serialize decisions. Dispatch acceptance must be safe under concurrent company requests.
- **Problem:** Prevent arbitrary or lost status changes, duplicate requests, double awards and lost post-commit events.
- **Options considered:** (1) Client-driven status plus timers; (2) server commands with database transactions, expected versions and durable outbox; (3) synchronous external publication before/after database writes without outbox.
- **Decision:** Server commands enforce formal request/offer/task state machines, actor/organization/resource/grant authorization, expected aggregate version, required data and audited reason. Persist state, event/audit, idempotency receipt and outbox entry atomically when required. Enforce at most one active award/assignment with a database invariant and transaction locking. Outbox delivery is at-least-once; consumers deduplicate and preserve aggregate order. Server time is authoritative for expiry.
- **Reason:** The database is the durable authority; process/client timers and direct publish have crash/race windows.
- **Trade-offs:** Requires idempotent handlers, lease/retry operations, poison-event visibility, event versioning and operational monitoring. External delivery may remain ambiguous/duplicated where a provider has no idempotency API.
- **Consequences:** Clients cannot submit arbitrary target statuses. Offer acceptance and assignment must be integration/concurrency tested against PostgreSQL. Redis queues are not authoritative; a DB outbox worker is the initial proposal.
- **Migration implications:** No current persisted states exist. Existing browser values are demo-only and do not migrate. Future state changes require compatible command/event versions and safe backfills.
