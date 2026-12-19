# Talabi Phase 0 — Repository Audit and Engineering Baseline

- **Status:** Complete for the checked-out snapshot; findings only, pending review.
- **Audit date:** 2026-12-19 (UTC).
- **Repository / branch:** `bossbaraka/Talabi`, `arena/e44c30af-talabi`.
- **Audited commit:** `c3cf6dad258c5c653766cef7d6a2ceda7b815d29` (`Merge Talabati delivery marketplace and SaaS prototype (#1)`).
**Scope boundary:** This phase inspects and verifies the repository. It does not implement application features, migrations, architecture changes, or Phase 1 specifications. The only file added for this phase is this audit report.

## 1. Executive assessment

Talabi is a small, runnable Arabic RTL browser prototype plus a minimal NestJS/TypeScript API scaffold. It contains a few useful, pure fulfillment functions and a detailed, explicitly proposed architecture document. It is **not** yet a persistent marketplace, SaaS product, authenticated service, or production logistics system.

The current prototype's most useful assets are the existing Arabic request/operations flows (for product discovery and later UX preservation), the dependency-light NestJS entry point, the tested dispatch-ranking and offer-decision functions, integer-minor-unit promotion arithmetic, local PostGIS/Redis Compose configuration, and the architecture proposal's privacy, tenant-isolation, lifecycle, tracking and outbox considerations. Keep these as reference material; do not treat browser flows or proposal diagrams as deployed capabilities.

**Recommendation:** preserve the web prototype as a product/UX reference until replacement paths are approved; retain and expand the pure domain functions only after their contracts and invariants are specified; treat the existing API as a minimal scaffold. Before production features, approve a coherent Phase 1 domain/security/data model and testable contracts. The existing architecture proposal is valuable input, not an approved or executable architecture.

## 2. Repository and engineering baseline

### Repository shape

- `public/`: single-page Arabic RTL prototype (`index.html`, `style.css`, `app.js`, `commercial.js`) and two WebP illustrations. Visual review shows red delivery-brand accents and warm urban/store scenes; the red/ivory direction is a reasonable candidate to retain for Phase 1 design review, not an approved identity. No image licensing/attribution metadata was found in the repository.
- `apps/api/src/`: NestJS bootstrap, one health route, one stateless demo-ranking route, and two pure fulfillment domain modules.
- `apps/api/test/`: three Node test files covering promotion arithmetic, selected dispatch/offer cases, liveness, and ranking input validation.
- `compose.yaml`: local PostgreSQL/PostGIS 16 and Redis 7.4 services.
- `docs/architecture.md`: 184-line Phase 1 proposal with C4 sketches, a logical ERD, lifecycle, API sketch, tracking guidance, ADR summaries, and an added marketplace boundary.
- Root: npm manifest/lockfile, strict TypeScript config, README, and `.gitignore`.
- No checked-in Next.js, mobile, worker, database schema/migration, ORM, CI workflow, OpenAPI contract, design-token system, or production deployment configuration was found.

### Git and dependency facts

- The initial worktree was clean. The visible repository history contains one grafted commit, the merge commit above; earlier commit ancestry and change-by-change history are not available in this checkout, so this audit cannot establish the original evolution of individual files.
- `package.json` defines `build`, `start`, and `test`; no lint, format, typecheck-only, integration, e2e, or security-check script is defined. `build` is strict TypeScript compilation of `apps/api/src/**/*.ts` only.
- Runtime dependencies are NestJS 11 (`common`, `core`, `platform-express`), `reflect-metadata`, and `rxjs`; dev dependencies are TypeScript 5 and Node 22 typings. No database, Redis, auth, queue, UI framework, or validation library is installed.
- Verified environment: Node `v22.22.3`, npm `10.9.8`; Docker/Compose is not installed in this environment.
- Commands actually run:
  - `npm ci` — succeeded; installed 100 packages and reported 0 vulnerabilities.
  - `npm test` — succeeded; strict TypeScript build and 9 Node tests passed (0 failed, 0 skipped).
  - `npm audit --omit=dev` — succeeded; reported 0 production dependency vulnerabilities.
  - `npm ls --depth=0` — dependency tree resolved as expected.
- The Docker services, PostGIS extension, Redis health checks, and any DB connectivity were **not** run or verified because Docker is unavailable. `npm audit --omit=dev` is not a full independent security review and does not establish runtime security.

## 3. Existing feature inventory and implementation status

| Capability | Status | Evidence / boundary |
|---|---|---|
| Arabic RTL web experience and responsive CSS | **Implemented, prototype only** | `public/index.html` and `public/style.css`; the interface includes customer/store request mode, company directory, order follow-up, local operations, and a business-plan/promotion view. No framework/build pipeline or comprehensive accessibility review. |
| Local customer/store delivery request | **Implemented, browser-local simulation** | `public/app.js`; saves order text, coordinates, COD amount, promotion snapshot, and state in `localStorage`. No server persistence, customer identity, provider pricing, or reliable shared workflow. |
| Company directory and service area | **Implemented, browser-local simulation** | Adds local company profiles; the API controller fabricates a rectangular coverage box of ±0.1° around a submitted hub. No company account, real zone geometry, hours, eligibility source, or capacity persistence. |
| Company ranking | **Implemented, limited pure logic** | `rankCompanies` filters availability, coverage, capacity and exclusions; ranks by Haversine distance to supplied hubs, then load and ID. Inputs are caller-supplied; this is not spatial search, road distance, price, ETA, durable dispatch, or proof of real company eligibility. |
| Offer acceptance / decline | **Implemented, pure decision helper only** | `decideOffer` handles company mismatch, pending status, deadline and an already-awarded flag. Its own comment requires caller authorization and serialization. No endpoint or transaction uses it; no persistence, cross-offer arbitration, or concurrency guarantee exists. |
| Offer progression / expiration | **Simulated in browser** | Prototype uses a local two-minute deadline and a one-second browser timer to advance offers. It is not authoritative, does not work reliably with closed/suspended clients, and has no background job or server deadline. |
| Driver assignment, trip status, tracking | **Simulated in browser** | A name string is assigned locally; controls mutate local state. SVG is explicitly a non-geographic route simulation; no GPS is collected. It is not driver authentication, trip authorization, proof of delivery, or live/background tracking. |
| Cash collection / settlement | **Simulated, not financial records** | Local confirmation dialogs and a mutable `settledAt` timestamp. No collection evidence, immutable ledger, company/driver balances, platform commission, settlement, reconciliation, or adjustment model. |
| Promotion/coupon quote | **Implemented as browser utility, not authoritative** | `public/commercial.js` performs integer-agorot discount arithmetic and checks local plan/offer data. Orders, limits, plan, expiry date and usage are client-controlled; no atomic redemption or server entitlement/billing. The quote is not a delivery-price engine. |
| Merchant-company inquiry | **Implemented, browser-local simulation** | A text form stores inquiries in localStorage; there is no tenant-scoped inbox, delivery, consent, or access boundary. |
| Health liveness | **Implemented and tested** | `GET /health/live` returns `{status:"ok"}`; no readiness, dependency state, database or Redis check. |
| Authentication, sessions, account recovery, RBAC, memberships | **Missing** | No auth modules, identity provider, credential/session store, roles, organization model, or authenticated route. |
| Tenant isolation / organization ownership | **Missing** | No tenant IDs, database, ownership model, RLS, or auth context. The prototype is one shared browser namespace, not isolated accounts. |
| Persistent delivery/company/store/driver data | **Missing** | No schema, migrations, repository, database client, persistence adapter, or data API. |
| Pricing / quote confirmation / cancellation policy | **Missing** | No real delivery fee/service catalog, contractual policy, server-side quote or cancellation eligibility/rules. A form's COD amount is not a delivery-price quote. |
| Dispatch offers, assignment, exception handling | **Documented and partly modeled; not operational** | The pure helper and browser simulation exist. No durable offer state, scheduler, transaction/lock, grant, ownership/permission check, or operational audit trail. |
| Tracking, GPS privacy and map provider | **Documented proposal only; GPS absent** | Architecture text proposes trip-scoped ephemeral tracking/provider adapters; app displays only an SVG simulation. No adapter, map, OS background location, location table, or device test. |
| Notifications / support / complaints / ratings | **Missing** | No notification, push, SMS, ticket, complaint, or rating implementation. |
| Subscription/billing and platform admin | **Prototype UI only / otherwise missing** | Plan selection is local, explicitly non-charging test behavior. No entitlement enforcement, billing provider, admin auth or administrative service. |
| CI/CD, observability, backup/restore, deployment | **Missing / unverified** | No workflow, deployment manifest, migration gate, operational runbook, telemetry configuration, backup test, or restore evidence found. |

## 4. Architecture and domain analysis

### What exists in code

- The backend is a small NestJS application with a single `AppModule`, inline liveness controller, `DemoController`, and static serving of `public/` from the compiled API process.
- The only API besides liveness is `POST /demo/rank`. It accepts coordinates and up to 100 caller-supplied company candidates, validates selected primitive bounds, derives synthetic rectangular zones from each hub, and returns candidate IDs. It has no persistence or authentication and should remain explicitly demo-only until superseded.
- `dispatch.ts` is framework-independent, a positive foundation for pure-domain tests. It currently assumes valid zone bounds and does not validate company IDs, hubs as a whole, zone geometry, duplicate IDs, or dateline-crossing boxes. The sort is deterministic after distance and load.
- `offer.ts` is also framework-independent. Atomicity, authorization, request ownership, deadline source, aggregate version and durable state are explicitly caller responsibilities and are not implemented here.
- Browser state has no defined server contract. Status values (`queued`, `offered`, `accepted`, `assigned`, `moving`, `delivered`, `unmatched`, `cancelled`, `exception`) do not directly match the proposal's uppercase order lifecycle (`RECEIVED` through `DELIVERY_EXCEPTION`). There is no documented mapping, version, actor rule or transition event in the application.
- Existing business objects are ad hoc JSON. Order and company records have no tenant, user, branch, resource owner, idempotency receipt, immutable event history, or database identity constraints. COD/promotion fields are local object values, and settlement is a mutable timestamp.

### Proposal-to-code discrepancy and unresolved contradictions

`docs/architecture.md` correctly labels itself “proposed, pending approval.” Its diagrams, schema vocabulary, API table, RLS/outbox choices, event transports and provider ideas are not implementation evidence. In particular:

1. The first ERD centers `DELIVERY_ORDER` as the object receiving offers and assignments. ADR 008 later establishes a separate Fulfillment-owned `delivery_request` and explicit grant boundary for standalone and store-originated deliveries. These ownership, references, and transaction boundaries need one approved model.
2. Earlier API text says `/offers/{id}/decision` is for an “offered driver”; ADR 008 makes company-level offer acceptance authoritative (`/company-offers/{id}/decision`), with a company assigning its own driver. The recipient and actor contract must be resolved.
3. The initial lifecycle mixes commerce preparation states (merchant acceptance/preparation/ready) with fulfillment execution states (pickup/en-route). A standalone customer delivery has no merchant preparation stage. Model commerce and fulfillment state separately or define an explicit context-specific mapping; do not apply one universal order state machine by assumption.
4. The ADR 008 additions say partnerships may affect rates/dispatch priority but specify neither those pricing/priority policies nor who is responsible for quotes. Business policy is an unresolved product decision, not an engineering default.
5. The proposal assumes a wide transport surface (Socket.IO, SSE, polling, Redis pub/sub, BullMQ, a separate worker, PostGIS, React Native, Next.js, MapLibre, SMS/JWT, telemetry vendors) without measured load or verified Gaza provider availability. It also describes Redis/BullMQ before such dependencies are selected. Reassess each component against a minimal launch slice, operational capabilities, provider/legal verification, and failure behavior in Phase 1; no vendor integrations are committed by this audit.
6. RLS with forced policies, transaction-local tenant context and multiple privileged operational paths is a substantial security and operational choice. It may be appropriate, but it must be reconciled with service roles, migrations, admin/support access, event workers, pooling and tests before a schema or production role is created.
7. The document's “Verification and rollout gates” condense phases differently from the requested 0–12 roadmap. Maintain one canonical phase plan and consistently number gates after approval.
8. Several values remain proposals rather than approved requirements: 72-hour idempotency receipt window, location cadence/freshness, ETA latency targets, retention, operating zones, concurrency/3G/2G profiles, verification method and cancellation/refund behavior.

### Data model / bounded-context assessment

- **Implemented schema:** none. No SQL, migration engine, ERD generated from schema, seed data, or database test exists.
- **Proposal only:** global user and tenant/membership concepts; branches/products/orders; events/offers/assignments; tracking sessions; payment/outbox/audit/subscription concepts; later company profile/zones, store partnership, delivery request, fulfillment grant, driver assignment.
- **Recommended direction for Phase 1 review:** distinguish Ordering/merchant commerce from Fulfillment/dispatch, with explicit cross-context references and narrowly scoped delivery grants. Identity owns users, sessions, organizations and membership grants; company and merchant profiles/branches have tenant-scoped ownership; Driver is a company-scoped identity/role/resource rather than a free-form name. Financial ledger is separate from fulfillment status. Audit, idempotency, and outbox records have explicit retention/ownership rules. Define relationship cardinality, deletion/retention, tenant keys, currency units and access matrices before migration design.
- Avoid treating a proposed logical ERD as complete. It does not yet settle company versus store tenancy, standalone versus store-order lifecycle, customer address separation, support/admin access, quote snapshots, financial postings, offer/grant expiry and revocation, or privacy retention.

## 5. Security, privacy and operational gap analysis

### Critical blockers to any real-user launch

- **No identity/authentication:** all prototype controls are available without account verification; demo API is unauthenticated.
- **No authorization/tenant boundary:** no server-side role checks, organization membership or resource ownership. Any persistent multi-tenant implementation would currently have no protection model.
- **Browser-local sensitive data:** address landmarks/descriptions, coordinates, order/COD details and business records can remain in `localStorage` for the browser profile. No logout/account separation, purge policy, encryption, or authenticated cache controls exist. Do not put real customer data into the prototype.
- **Client authority over business/financial state:** order creation, promo calculations, offer acceptance/expiry, delivery completion, cash collection, settlement, plan and status are controlled locally; no server invariant prevents tampering, duplicates or conflicting actions.
- **No reliable duplicate prevention or concurrency controls:** no idempotency receipts, persistence constraints, transactions, locks, expected versions or conflict protocol.
- **No privacy grants / GPS implementation:** the prototype does not collect GPS, which is safer than falsely claiming it does; the proposal's future access/revocation requirements have no executable enforcement.

### Additional security and resilience gaps

- No centralized request DTO validation/pipe, API rate limit, documented payload/body-size limits, error contract, security-header policy, or structured redacted logging policy was found. The ranking endpoint has basic inline checks and a company-count cap, but this is not a general request-validation strategy.
- No CORS, CSRF or session controls are configured. They are not currently needed for a real login flow because none exists, but need an explicit design before introducing credentials/cookies or cross-origin clients.
- Startup failure logs the raw error object; a safe production logging and secret-redaction policy is not established.
- Local Compose binds database and Redis ports to loopback, and the database password is required from `.env`; this is a useful local-only boundary. However, the PostgreSQL bootstrap user is also the only configured account and no least-privilege runtime/migration role split exists. Compose configuration was not executable in this environment.
- No secrets were found in the tracked files. `.env` is ignored. No file-upload code exists, so upload safety is not yet applicable.
- No dependency policy, license inventory, lockfile review beyond npm audit, SAST/secret scanning, vulnerability response procedure, backup encryption, key management, incident response, privacy notice/terms, data retention policy, or Palestinian legal/provider review is present.
- UI code uses DOM construction and `textContent` for user-provided text in the reviewed rendering paths, avoiding direct HTML interpolation in those paths; this is a positive local observation, not a complete XSS/security assessment.

## 6. Technical debt and implementation risks (prioritized)

| Priority | Debt / risk | Why it matters | Recommended disposition |
|---|---|---|---|
| P0 | No identity, ownership or tenant isolation | Any real stored business/customer record would be exposed to unauthorized access. | Resolve actor/organization/resource access matrix and trust boundaries before production business APIs. |
| P0 | Browser is authoritative for orders, dispatch, tracking status and money | State can be forged, lost, duplicated or diverge across users/devices. | Treat prototype as UX-only; establish server-authoritative aggregates, commands and durable persistence. |
| P0 | No persisted data model, migrations or transaction tests | Cannot guarantee constraints, history, recovery or safe deployments. | Approve data/domain model, migration tooling and DB test strategy before persistent feature work. |
| P0 | Dispatch award/offer concurrency only described or pure-function tested | Two companies could appear to win; helper has no transaction. | Define unique/locking invariant and execute race tests against the chosen database. |
| P0 | COD settlement represented by mutable local timestamp | Cannot reconcile collected cash, liability, commission, driver earnings or correction. | Separate immutable ledger/postings from fulfillment lifecycle before financial implementation. |
| P1 | Conflicting proposal domain/API ownership | Implementation against inconsistent contracts creates data migration and access-control churn. | Resolve ordering versus fulfillment boundaries, offer actor and context-specific lifecycle in approved Phase 1. |
| P1 | Browser prototype is a single script and one-line markup/style artifacts | UI behavior, state, DOM, validation and accessibility are difficult to reason about or regression-test. | Preserve as reference; choose migration/reuse path only after UX and frontend architecture review. |
| P1 | No automated lint, formatting, API contract, DB, e2e, security or CI gate | Current green tests cover only a small fraction of critical risks. | Establish phase-appropriate quality gates before feature implementation. |
| P1 | No provider availability/operational verification | SMS, maps/routing, push, payments and hosting may be unreachable, unlicensed or uneconomic in Gaza. | Provider adapters and text-only/COD-first degradation; verify actual coverage, cost, legal terms and credentials before selection. |
| P1 | Existing geographic ranking uses synthetic axis-aligned degree boxes and straight-line distance | Does not represent actual service zones, road routes, ETA or robust geometry at boundaries. | Define zone semantics and eligibility; use PostGIS only when required; label approximate ranking and do not imply travel time. |
| P2 | No Arabic/English message catalog, timezone policy in code, font asset strategy, or tested RTL/accessibility baseline | Locale/contrast/focus/keyboard/number rendering may vary; proposal alone does not verify WCAG. | Add design-system and accessibility acceptance tests in Phase 1/7. |
| P2 | Prototype persists unbounded business/order state in localStorage under one key | Browser quota, corruption, shared-device exposure and schema evolution can break recovery. | No production reliance; if a controlled offline queue is later approved, scope by account/tenant and test durability/conflicts. |
| P2 | No licensing/terms/privacy and operational support readiness artifacts | Commercial launch and collection/retention of addresses/phones have legal and customer-trust implications. | Assign owner and verify local requirements/provider terms before pilot. |

## 7. Migration and preservation strategy

1. **No destructive work in Phase 0.** No application code, assets, configuration, schema or existing prototype functionality was removed or changed.
2. **Prototype data is not a migration source.** Browser-local orders/companies/inquiries are demo-only and have no identity, reliable ownership or verified provenance. Do not import it into future production records. If a business pilot ever needs to preserve a known data set, first define owner, consent, integrity checks, export, mapping and rollback separately.
3. **Preserve useful domain ideas, not assumptions.** Carry forward pure ranking/offer logic only after product contracts are approved; add boundary tests and compare behavior against authoritative database commands. Do not expose demo inputs as actual company/company-zone records.
4. **Schema must start with forward-only, reviewed migrations.** No schema currently exists, so there is no existing database data to migrate in this checkout. Establish baseline schema, separate runtime and migration privileges, test both upgrade and rollback/recovery policy, and use expand/contract changes once deployed data exists. Never reset production volumes or silently drop/rename records.
5. **UI modernization is a deliberate product decision.** Keep present screens accessible as a reference while deciding whether to incrementally modularize vanilla JS or build a supported web app. Do not introduce Next.js, React Native, or other frameworks in the audit stage.
6. **Reconcile documentation before implementation.** Treat `docs/architecture.md` as a proposal; settle its context/API/lifecycle conflicts in the approved Phase 1 specification and ADRs. Update the proposal only as a deliberate, reviewable architecture change.

## 8. Recommended target architecture (proposal for Phase 1 review)

This is a recommendation, not an approval or an implementation commitment.

- **Shape:** begin with a modular monolith and one relational source of truth. Keep domain/application policies independent of NestJS, storage and providers; adapters implement ports. Add separate worker processes only when durable asynchronous workload/operational isolation warrants them. Avoid microservices.
- **Backend:** retain NestJS/TypeScript as the current low-migration-cost candidate. Define bounded contexts and command/event contracts first. Use server-side validation, problem-details error contract, authenticated actor context, explicit authorization policies, idempotency for retried commands, and aggregate version checks.
- **Data:** PostgreSQL is the proposed source of truth; use PostGIS only for justified operational zone queries. Design tenant-scoped composite references and indexes. Evaluate RLS (including pooled-connection tenant context, runtime/migration/admin roles and background workers) against defense-in-depth and operational complexity, then test cross-tenant isolation against the actual runtime role. Migrations are mandatory. Redis, if retained, is non-authoritative ephemeral/cache/queue infrastructure; it must not become the only record of offers, money, events or location authorization.
- **Contexts:** Identity & Access; Organizations/Memberships; Company & Merchant profiles/branches/catalog; Ordering (only if catalog-commerce orders are in launch scope); Fulfillment (standalone/store-linked delivery request, eligibility, offers, grants, assignments and lifecycle); Tracking (trip-authorized, bounded/ephemeral location); Financial ledger/COD/reconciliation; Notifications/Support; Administration/Audit; Entitlements/Billing and Analytics only when approved. Define the shared identifier/reference and privacy boundary between Ordering and Fulfillment.
- **Client applications:** keep Arabic-first, responsive web as the near-term customer/business channel unless requirements justify a framework migration. Decide a native-capable driver app only when background-location and supported-device requirements, platform constraints and actual field tests justify it. Do not promise background GPS based on web/simulator behavior.
- **Providers:** SMS, maps/routing, push, payments and hosting stay behind replaceable adapters. Verify coverage, reliability, pricing, licensing, legal/operational eligibility and credentials in the intended operating areas before activation. Preserve useful no-provider modes: COD, text status, no ETA when uncertain, and graceful provider failure.
- **Reliability/security:** outbox only for cross-boundary work that must survive commit-to-publish failures; consumers idempotent. Server-authoritative state machines and ledger. Least privilege, tenant isolation, rate limits, redacted audit/telemetry, secrets managed outside Git, privacy minimization/retention, and tested backup/restore.
- **Product sequencing:** establish actors/invariants/policy decisions and contracts before changing UI or persistence; prove one secure database-backed vertical slice across independently authenticated tenants before adding broad operational modules.

## 9. Decisions and questions to resolve in Phase 1 (not silently assumed)

1. Pilot actors, account creation/verification, phone-based versus other authentication, recovery, sessions, and whether organizations are customer accounts, company/store tenants, or both.
2. Launch slice: standalone delivery only, store-originated delivery, merchant catalog commerce, or a clearly bounded combination. Resolve who creates the commercial order and how it references a delivery request.
3. Exact company offer recipient/acceptance actor, assignment/reassignment authority, customer selection versus automatic dispatch, offer window/retry/priority, and exceptional award resolution.
4. Business-approved delivery pricing, quote validity, distance/service fees, COD meaning, promotion eligibility, who funds discounts, commissions, taxes/fees, cancellation windows, customer refunds, no-show/failed delivery costs, and cash custody/settlement obligations.
5. Required locations, allowed service geography and zone representation; pickup/destination boundary rules; address/contact minimization and what a driver/company can access before, during and after a grant.
6. Delivery proof (OTP or alternatives), exceptions, dispute resolution, rating eligibility, and actor-authorized transition matrix for standalone versus store-commerce workflows.
7. Retention and deletion for addresses, phone numbers, audits, financial records, trip locations, proof, support data and backups; local legal requirements and data-subject workflows.
8. Target devices, network profiles, offline actions and conflict resolution; what must be durable offline, receipt/idempotency window, stale data presentation and logout/cache erasure.
9. Actual Gaza provider feasibility and procurement: SMS, maps/tiles/routing, push, hosting, email, payment (if any), support/contact channel and failover. No external provider is verified by this audit.
10. Tenant model and isolation boundary for staff who belong to multiple organizations; support/platform-administrator elevation, approvals, audit and break-glass policy; RLS operational design.
11. Launch locales/timezone, currency/rounding conventions (ILS/agorot proposal), Palestinian phone validation policy, operating hours/holiday behavior and rollout geography.
12. Scale and SLO inputs: pilot concurrency, target devices/network profiles, acceptable offer/notification delay, availability, recovery point/time, retention and support coverage.

## 10. Prioritized roadmap and phase acceptance criteria

These are audit-stage gates for planning. They do not authorize work in subsequent phases. Phase 1 and Phase 2 scope must be refined and approved before implementation; each phase still requires the user's explicit `APPROVE PHASE [NUMBER]` instruction.

### Phase 0 — Repository Audit and Engineering Baseline — **PASS (this audit)**

- Inventory repository/source/docs/dependencies/tests/infra/history and distinguish implementation from proposals.
- Run available baseline build/tests and inspect results; record unavailable checks.
- Identify domain, data-model, security, technical-debt and migration risks.
- Present a recommended architecture, roadmap, open decisions and a Phase 0 report without application feature changes.

### Phase 1 — Product Specification and Architecture — **NOT STARTED**

- Approved actors, role/organization/resource permission matrix, user journeys and sensitive-data access rules.
- Approved bounded contexts, explicit Ordering/Fulfillment relationship, state machines and business invariants for each workflow.
- Documented, versioned API/event contracts; error, idempotency, concurrency and authorization semantics.
- Reviewed logical ERD with tenant ownership, keys/constraints, address snapshots, retention and financial concepts; no invented commercial policy.
- Security/threat model, tenant isolation design, provider verification plan, deployment topology and degradation/offline behavior.
- Design-system direction and accessibility/localization requirements; ADRs with context, options, selected decisions, trade-offs, consequences and migration implications.
- Explicitly list unresolved decisions and obtain approval before Phase 2.

### Phase 2 — Engineering Foundation — **IN PROGRESS** (see `docs/phase-2-engineering-foundation.md`; database-backed acceptance remains blocked pending PostgreSQL verification)

- Reproducible local install/build and CI gates (format/lint, types, unit tests, relevant integration tests, security/dependency checks).
- Executable backend/frontend structure, centralized config/validation/errors/redacted logs, health versus readiness semantics.
- Versioned migrations and least-privilege local roles; integration-test DB startup/migration and rollback/recovery policy.
- Redis/background work only where justified; worker/outbox semantics and failure/recovery tests before claiming durable processing.
- Automated baseline can run from a clean checkout; secrets are not committed; build artifacts are ignored.

### Phase 3 — Identity, Organizations and Permissions — **NOT STARTED**

- Approved authentication, recovery/session behavior implemented with no secret leakage and suitable rate limits.
- Server-side policy checks for each role/resource, including platform admin/support elevation and organization context.
- Separate seeded test organizations prove authorized access works and deliberately unauthorized reads/writes/streams are denied or safely concealed.
- Tenant isolation verified using actual database runtime credentials/policies and pooled-connection reuse, not mocked filters alone.
- Audit coverage for sensitive privilege and membership changes; session revocation and failure cases tested.

### Phase 4 — Company and Merchant Management — **NOT STARTED**

- Persistent, migrated, tenant-scoped companies, stores, branches, memberships/employees, driver records, service areas/hours and verification states.
- Ownership and cross-tenant tests cover read/write/list/search paths; no frontend-only authorization.
- Coverage/availability semantics and provider-independent geographic tests are approved; no fabricated zone is presented as real.
- Partnership/inquiry boundaries verified to disclose no private customer records.

### Phase 5 — Delivery Requests and Pricing — **NOT STARTED**

- Persistent, owner-authorized standalone and/or store-originated requests implement approved domain relationship and required address fields.
- Server-calculated price and immutable quote/terms are shown before confirmation; currency/minor-unit math and policy boundary tests pass.
- Idempotent creation/retry prevents duplicate requests; conflicting price, invalid coordinates, cancellation and ownership cases return defined errors.
- Order/request history and privacy-filtered snapshots survive restart and are covered by database/API integration tests.

### Phase 6 — Dispatch and Fulfillment — **NOT STARTED**

- Eligibility uses approved zones, service, availability and capacity; ranking inputs and customer-facing approximation are explicit.
- Durable expiring offers, authoritative expiration, one-award invariant, company-scoped acceptance, company-driver assignment and grant lifecycle implemented.
- Concurrent acceptance and assignment-conflict tests against the actual database prove a single winner; late/duplicate/revoked actions are safe.
- Cross-tenant access, grant scope/revocation, exception/reassignment, audit and failure recovery are verified.

### Phase 7 — Customer and Business Interfaces — **NOT STARTED**

- Approved design system and Arabic RTL web flows support real authenticated server contracts and all visible controls do real, authorized work.
- Customer sees service, complete price/conditions and clear action/result states; business screens only expose authorized tenant records.
- Responsive, keyboard-accessible, screen-reader, error/empty/loading/disabled and reduced-motion checks meet approved WCAG 2.2 AA target.
- Browser e2e covers critical workflows, authorization errors, reconnect and duplicate submission; no production localStorage/mock data path is presented as real.

### Phase 8 — Driver Application and Tracking — **NOT STARTED**

- Driver app authenticates and only exposes current eligible assignments; state transitions/proof are server-authorized.
- Location starts only for authorized active trip, has expiry/sequence/accuracy checks, and revocation stops API and subscriber access immediately.
- Offline retry is bounded/idempotent and cannot create fake pickup, delivery or payment confirmation; text status works when maps/provider fail.
- Device testing on explicitly supported Android models/OS/network conditions documents permission, battery, background, restart and revocation behavior. No background GPS claim without this evidence.

### Phase 9 — Financial System — **NOT STARTED**

- Approved COD/custody/commission/driver/company/platform liability policies represented in immutable integer-minor-unit postings.
- Delivery completion, collection, settlement, earnings, refunds and adjustments remain distinct; corrections are reversals/adjustments, never silent overwrites.
- Invariants, balancing, duplicate posting, concurrency, reconciliation mismatch and audit history pass database integration tests.
- Reports reconcile against ledger source records and are authorized by role/tenant; no demo balances or fake settlement UI.

### Phase 10 — Notifications and Support — **NOT STARTED**

- In-app notifications/support tickets/complaints and permitted external delivery are persisted, scoped, idempotent where possible, and auditable.
- Provider adapters are verified for intended areas and costs; failures, delayed/ambiguous delivery and retries do not corrupt business state.
- Payloads/logs omit protected addresses, OTPs and unnecessary location; ticket access, retention and resolution permissions are tested.

### Phase 11 — Commercial SaaS and Analytics — **NOT STARTED**

- Approved plan/entitlement/usage rules are enforced server-side and cannot be bypassed by UI or direct requests.
- Promotions have atomic redemption limits, clear funding/expiry terms and integer-safe quote behavior; billing is off until provider/legal approval.
- Analytics are traceable, tenant-scoped, privacy-minimized and validated against source data; no illustrative charts masquerade as actual data.
- Subscription, renewal, cancellation, provider outage and reconciliation scenarios are tested before any paid launch.

### Phase 12 — Production Readiness and Pilot Launch — **NOT STARTED**

- Security/tenant-isolation, load, network-degradation, recovery, backup/restore, migration rehearsal and dependency/provider reviews pass agreed acceptance targets.
- Monitoring/alerts/runbooks cover API, DB, worker/outbox, offer expiry, provider failure, latency and abuse without sensitive payload leakage.
- Deployment, rollback, migration compatibility and incident/support ownership are rehearsed; service credentials and data access are least privilege.
- Pilot location, operator approval, legal/provider coverage, user consent/privacy notice and customer contact/support path are verified; launch gate has documented sign-off.

## 11. Phase 0 completion report

### A. Phase summary

Inspected all tracked files, source entry points, domain logic, test files, dependency manifests, Compose configuration, architecture documentation, visible Git history and working-tree state. Verified the repository builds and its current nine tests pass. Classified runnable prototype behavior versus proposal-only architecture and missing production capabilities. No application behavior was changed.

### B. Files changed

- **Added:** `docs/phase-0-repository-audit.md` — this auditable inventory, verification baseline, gap analysis, risk ranking, migration recommendation, target-architecture proposal, open decisions and phase acceptance gates.
- **Modified/removed:** none.

### C. Architecture changes

None. The proposed architecture in this report is advisory and does not supersede or silently amend `docs/architecture.md`. No database/API/domain/provider decision was adopted.

### D. Tests and verification

- `npm ci` — PASS; 100 packages installed, no vulnerabilities reported by install.
- `npm test` — PASS; strict TypeScript compilation and 9/9 Node tests.
- `npm audit --omit=dev` — PASS; 0 production dependency vulnerabilities reported.
- `npm ls --depth=0` — PASS; top-level dependency tree resolves.
- Docker/Compose/database/Redis verification — BLOCKED; Docker is not installed in the environment.
- Full browser, mobile-device, security penetration, tenant-isolation, concurrency, provider, and production-readiness testing — NOT IMPLEMENTED / NOT APPLICABLE to current scaffold.

### E. Security review

Confirmed no authentication, server-side authorization, tenant boundary, persistent database or production financial/location workflow exists. Browser localStorage contains potentially sensitive demo addresses and order/business data; real personal data must not be entered. The demo ranking endpoint accepts unauthenticated caller-supplied candidate data and is not an actual marketplace API. Basic input checks and text-safe DOM rendering exist, but there is no general validation/rate-limit/session/logging/security policy. No tracked secret was observed; local Compose uses a required ignored `.env` password and loopback port bindings. This review is a repository audit, not a penetration test.

### F. Outstanding issues

All Phase 1 questions in §9 remain unresolved. No application features are production ready. Most notably: identity and tenant isolation, domain and data model, commercially approved price/cancellation/financial policies, migrations, atomic dispatch, provider viability, tracking privacy, support/legal requirements and CI/security/database test infrastructure.

### G. Future change risk

Starting persistence or broad frontend migration before clarifying the Ordering/Fulfillment boundary, offer actor, standalone versus store-order lifecycle, tenant/RLS operational roles, pricing/cash obligations, retention, and provider availability would create high-cost schema, authorization, workflow and client-contract migrations. Introducing Next.js, React Native, Redis/BullMQ, Socket.IO, map/routing vendors or billing before measurable need/verification would add maintenance and operational cost without evidence. Keep these decisions open until Phase 1 approval.

### H. Acceptance criteria

| Criterion | Result |
|---|---|
| Repository/source/entry-point/dependency/test/infra/docs/history inventory | **PASS** (history limited to one grafted visible commit) |
| Existing functionality classified separately from documented/unimplemented work | **PASS** |
| Build and current automated tests executed, actual output inspected | **PASS** |
| Security, data/domain, technical-debt and migration risks documented | **PASS** |
| Proposed target architecture and open decisions documented without commitment | **PASS** |
| Roadmap acceptance criteria documented for Phases 1–12 | **PASS** |
| Application code and existing functionality preserved | **PASS** |
| Docker/database/Redis integration baseline | **BLOCKED** (Docker unavailable) |
| Production identity, multi-tenant isolation, real persistence or feature launch | **NOT IMPLEMENTED** (out of Phase 0 scope) |

### I. Phase decision

**Phase 0 is complete. Work stops here pending review.** Per the requested execution protocol, no Phase 1 work will begin until the exact instruction **`APPROVE PHASE 1`** is received.
