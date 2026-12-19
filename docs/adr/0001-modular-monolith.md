# ADR 0001 — NestJS modular monolith

- **Status:** Proposed (Phase 1; pending approval)
- **Date:** 2026-12-19
- **Context:** The repository has a small NestJS/TypeScript API scaffold and no production services. The product spans multiple operational domains but has no current scale evidence requiring distributed services.
- **Problem:** Choose a backend shape that supports strong domain boundaries and independent testing without creating unnecessary operational work.
- **Options considered:** (1) NestJS modular monolith with domain/application/infrastructure/presentation boundaries; (2) microservices by bounded context; (3) serverless functions or a rewrite in another stack.
- **Decision:** Retain NestJS and TypeScript as the candidate backend and organize it as a modular monolith. Keep domain policies independent of NestJS, PostgreSQL, Redis and vendors. Modules expose application ports and versioned commands/events; database adapters own persistence. API and worker may run as separate processes from the same codebase when needed.
- **Reason:** Preserves the current scaffold, enables a single transactional boundary for request/offer/outbox invariants, and avoids distributed-systems overhead before it is justified.
- **Trade-offs:** A monolith requires disciplined module boundaries and can become coupled if modules share writable models. One release can affect multiple domains. Horizontal scaling initially scales the whole API process.
- **Consequences:** Explicit context ownership, public application interfaces, dependency-direction tests and separate worker entry point when justified. No direct ORM/entity imports across contexts. Do not introduce microservices without measured isolation/scaling needs and a documented ADR.
- **Migration implications:** Keep the current API as a scaffold/reference. Establish module structure and test boundaries in Phase 2; no source migration is performed in Phase 1. A later service extraction requires versioned contracts and data ownership plan.
