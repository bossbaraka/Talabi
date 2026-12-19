# ADR 0008 — Provider-neutral adapters and graceful degradation

- **Status:** Proposed (Phase 1; pending approval)
- **Date:** 2026-12-19
- **Context:** SMS, maps/routing, push, payments, hosting and observability coverage, licensing, price and legal/operational availability in Gaza are unknown. No vendor integration exists.
- **Problem:** Avoid coupling core business rules to unverified providers or presenting unavailable services as real.
- **Options considered:** (1) Direct vendor SDK calls from domain/application code; (2) provider ports with replaceable adapters and capability/failure contracts; (3) no external integration.
- **Decision:** Define provider ports where needed; do not select/activate a provider before coverage, reachability, pricing, licensing/terms, data processing, credentials, support and fallback are verified. Core behavior degrades to COD/text status/no ETA where appropriate. A provider outage cannot confirm delivery, payment, quote or dispatch.
- **Reason:** Provider availability is a primary operating constraint; adapters reduce vendor coupling and support graceful failure.
- **Trade-offs:** Adapter interfaces add code and can hide provider-specific capabilities unless surfaced honestly. A replaceable interface does not itself guarantee a working fallback.
- **Consequences:** No hard-coded SMS/map/payment vendor in Phase 1. Establish timeout/retry/idempotency and ambiguous-outcome behavior per adapter; keep provider secrets outside Git/frontend. Use actual coverage/device/provider testing before launch.
- **Migration implications:** No provider-specific data exists. Future adapter changes require contract tests and reconciliation for in-flight messages/payments; store provider references only as needed and protect them.
