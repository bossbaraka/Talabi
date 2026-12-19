# ADR 0002 — PostgreSQL source of truth and tenant isolation

- **Status:** Proposed (Phase 1; pending approval)
- **Date:** 2026-12-19
- **Context:** No application database or schema exists. The local Compose file proposes PostgreSQL/PostGIS and Redis. The product has independent companies/merchants and customer-owned resources shared only through explicit fulfillment grants.
- **Problem:** Select durable persistence and establish a tenant boundary that remains safe across API, workers, support/admin, connection pools and shared fulfillment resources.
- **Options considered:** (1) PostgreSQL shared database with tenant-scoped keys/RLS; (2) one database/schema per organization; (3) application filters without database policy; (4) other primary data store.
- **Decision:** PostgreSQL is the proposed durable source of truth. Tenant-owned rows use composite tenant keys/FKs and least-privilege queries; force RLS on applicable tenant-scoped tables. Runtime roles are neither table owner nor `BYPASSRLS`; migration and privileged operational roles are separate. Set trusted actor/tenant context transaction-locally. Shared customer-owned fulfillment data uses owner/grant-aware policies, not a blanket company-tenant policy. Use PostGIS only after approved coverage semantics require spatial queries.
- **Reason:** Relational constraints and transactions support financial integrity, idempotency and single-winner award invariants. RLS adds defense in depth beyond API authorization.
- **Trade-offs:** RLS policies, connection pooling, cross-domain grants, support access and worker processing add complexity. Database-per-tenant has stronger physical separation but increases provisioning/operations. RLS alone does not make incorrect policies safe.
- **Consequences:** Phase 2/3 must test actual runtime roles, absent/mismatched tenant context, pooled connection reuse, multi-tenant queries, grant revocation, workers, support/admin and migrations. No application-level filter is treated as the sole isolation boundary. Redis, if later introduced, is non-authoritative.
- **Migration implications:** No existing production data must be migrated. Adopt forward-only reviewed migrations and expand/contract changes after deployment. Validate RLS and PostGIS behavior in a real PostgreSQL integration environment before a release.
