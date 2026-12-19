# Talabi — Phase 2 Engineering Foundation Progress Report

- **Status:** Implementation substantially in place; database-backed acceptance remains unverified.
- **Phase:** 2 — Engineering Foundation.
- **Date:** 2026-12-19 (UTC).
- **Branch:** `arena/e44c30af-talabi`.
- **Decision boundary:** Phase 2 only. This report does not approve or begin Phase 3. Architecture and business requirements remain proposals unless explicitly implemented and verified below.

## 1. Phase summary

Added a reproducible Node/npm workspace foundation for the existing NestJS API and a Next.js Arabic RTL web shell; centralized API configuration, validation, HTTP hardening, safe error responses and health endpoints; PostgreSQL connection/readiness and migration/role-bootstrap scaffolding; an explicitly opt-in demo ranking route; baseline unit/integration tests, lint/format/type/build/dependency-audit scripts and GitHub Actions CI; and developer setup documentation.

The failing disabled-demo-route test was caused by the NestJS test application not receiving its intended configuration through the module graph. `AppModule.register(config)` now passes a dynamic configuration module into `createApplication`; the test suite and direct API smoke test both verify that the route is not exposed by default. No authentication, production authorization, full tenant isolation, persistent business workflow, worker/outbox, provider integration, financial ledger or production readiness is claimed.

## 2. Implemented in this phase

- Root npm workspaces and lockfile, with Node version requirement, scripts, formatting/lint configuration and ignored generated artifacts.
- NestJS API config validation with safe defaults, PostgreSQL URL/TLS validation and explicit nonproduction demo-endpoint flag (off by default; rejected in production).
- API HTTP setup including Helmet/security headers, bounded JSON parsing, request IDs, strict DTO validation, sanitized Problem Details errors and liveness/readiness separation.
- PostgreSQL pool/readiness module, migration scaffold for foundation schemas, separated local runtime/migration/bootstrap role setup, and a database integration test for least-privilege runtime access.
- Demo ranking endpoint is registered only when explicitly enabled; it remains a development/test fixture, not a production dispatch service.
- Next.js Arabic RTL landing page and proxy routes to the API; production builds require a configured HTTP(S) API origin.
- GitHub Actions workflow for formatting, lint, typecheck, audit, unit/database tests, migration on a PostgreSQL service and production build.
- README setup guidance and `.env.example`; no secret values are committed.

## 3. Verification performed and actual results

| Check | Result |
|---|---|
| `git diff --check` | **PASS** |
| `npm run format:check` | **PASS** |
| `npm run lint` | **PASS** |
| `npm run typecheck` | **PASS** (API and web) |
| `npm test` | **PASS**: 17/17 unit tests; API TypeScript build passed. The PostgreSQL least-privilege integration test was **SKIPPED** because `DATABASE_URL` is not configured. |
| `TALABI_API_ORIGIN=https://api.example.test npm run build` | **PASS**: API and optimized Next.js production build. The web build correctly fails without a production API origin. |
| `npm audit --audit-level=high` | **PASS**: 0 vulnerabilities reported. |
| `npm install` | **PASS**: lockfile/workspace resolved; 0 vulnerabilities reported. |
| API runtime smoke test | **PASS**: `/health/live` returned 200; readiness returned expected 503 with `postgres: not_configured`; demo route returned a sanitized 400 for an invalid request in the running development instance; a separate test verified the disabled-flag 404 behavior. |
| Web/proxy smoke test | **PASS**: landing page 200, API liveness proxy 200, prototype path 200; readiness proxy correctly returned 503 without a database. |
| PostgreSQL migration/role integration | **BLOCKED / NOT RUN**: no `DATABASE_URL` and Docker/Compose is unavailable in this environment. CI defines a PostGIS PostgreSQL service, but that remote workflow has not run here. |

## 4. Security review and limitations

**Implemented controls:** configuration schema checks; demo endpoint disabled by default and forbidden in production; explicit Nest configuration injection; DTO validation and bounded JSON parsing; Helmet/security headers; redacted errors/request logging; PostgreSQL role provisioning and a test intended to assert restricted runtime grants; exact-origin CORS configuration; production web API-origin validation; dependency audit and CI gates.

**Not implemented or not verified:** authentication/session security, server-side actor/resource authorization, tenant isolation/RLS, real business APIs, rate limiting/abuse controls, persistent audit/outbox, production secrets management, PostgreSQL grants and migrations against a live database, backup/restore, penetration testing, and provider/legal review. The local role bootstrap and migration scaffolding must not be treated as validated least privilege until the database integration workflow is executed. The demo ranking service accepts synthetic caller-provided data and must remain unavailable in production.

This is an engineering foundation review, not a penetration test or production security sign-off.

## 5. Outstanding issues and future risk

1. Execute the migrations, role-bootstrap script and database integration test against PostgreSQL/PostGIS (locally with Docker or through CI); inspect actual grants and schema state. Define rollback/recovery policy before operating migrations against persistent environments.
2. Resolve any migration/runtime issues found there and confirm clean-checkout `npm ci` and CI execution end to end.
3. Continue to treat API readiness as unavailable until a configured PostgreSQL instance passes its real connectivity check.
4. Do not use the demo endpoint, local prototype storage or synthetic rankings for real user/customer/company data or as a dispatch/authorization contract.
5. Authentication, organization membership, authorization and tenant isolation are still absent; no real personal or business data should be served through this foundation.
6. Existing product decisions in Phase 1 (pricing, COD custody, cancellation, proof, geography, privacy/retention, provider viability) remain open. No implementation here settles them.
7. Full end-to-end/browser/accessibility, concurrency, multi-tenant, network degradation, recovery, provider, backup/restore and production readiness tests have not been run or built.

## 6. Acceptance status

| Phase 2 acceptance criterion | Result |
|---|---|
| Reproducible install/build and CI quality gates (format/lint/types/unit/relevant integration/security checks) | **PARTIAL** — local install/build and automated gates pass; DB integration is skipped locally; CI workflow is authored but not executed in this environment. |
| Executable backend/frontend structure, centralized config/validation/errors/redacted logs, health/readiness semantics | **PASS** for the foundation behaviors described above; not production identity or business workflows. |
| Versioned migrations and least-privilege local roles; DB startup/migration and rollback/recovery tested | **PARTIAL / BLOCKED** — migration and role scaffolding/tests exist; actual DB execution and rollback/recovery verification require PostgreSQL/Docker or CI. |
| Redis/background work only where justified; worker/outbox failure and recovery verified before claiming durability | **NOT IMPLEMENTED / NOT CLAIMED** — no background processing or durable outbox is introduced. |
| Baseline can run from a clean checkout; secrets are not committed; build artifacts are ignored | **PARTIAL** — `npm ci` succeeded from the lockfile in this checkout and build artifacts are ignored; a fresh clone and automated secret scan were not run. |

### Phase decision

**Phase 2 remains in progress pending PostgreSQL/migration/role verification and end-to-end CI confirmation.** Continue only within the already approved Phase 2 scope. Stop before Phase 3 and wait for the user's exact approval instruction; no later-phase work is authorized by this report.
