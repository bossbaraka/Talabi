# Talabi — Phase 1 Product Specification and Architecture

- **Status:** Proposed; awaiting product/architecture review and phase approval.
- **Phase:** 1 — Product Specification and Architecture.
- **Date:** 2026-12-19 (UTC).
- **Branch:** `arena/e44c30af-talabi`.
**Scope:** Specification and ADRs only. No application features, schema/migrations, provider integrations, or Phase 2 foundation work are authorized by this document.

> **Decision boundary:** This is a coherent proposal based on the product brief, the Phase 0 audit, the existing prototype, and `docs/architecture.md`. It is not a claim that any described capability exists. Unknown business policies and Gaza provider/legal constraints are explicitly left open below. No tariffs, commissions, cancellation fees, provider credentials, retention periods, or service-area facts are invented here.

## 1. Product definition and phase objective

Talabi is a Gaza-first logistics marketplace and SaaS operating platform. The marketplace connects customers and merchants to independent delivery companies. The SaaS side lets a delivery company manage service coverage, staff, drivers, dispatch, fulfillment, COD obligations, and performance. These are related but distinct product surfaces with separate data ownership and access policies.

**Phase 1 objective:** replace the earlier inconsistent architecture proposal with one reviewable domain and security specification. Establish the system boundaries, actors, invariants, conceptual data model, state machines, API/event contracts, deployment shape, design-system baseline, ADRs, and unresolved decisions needed before Phase 2.

### Evidence boundary from Phase 0

- Implemented today: Arabic RTL browser prototype, browser-local demo flows, two pure fulfillment helpers, NestJS liveness/demo-ranking routes, local Compose configuration, and nine passing tests.
- Not implemented: authentication, database persistence, tenant isolation, real dispatch/offer acceptance, pricing, reliable online order state, real tracking/GPS, real notifications, immutable money records, billing, or production admin/support.
- The browser prototype and `POST /demo/rank` are not the architecture contract. Keep them as UX/reference assets unless a later approved implementation plan says otherwise.

### Proposed pilot scope (requires review)

1. Personal customers can create and follow a standalone delivery request.
2. A merchant user can create a delivery request from a merchant-owned branch and review its fulfillment status. A merchant-company relationship or inquiry is a business relationship, not a grant to customer records.
3. A delivery company manages its company profile, operating coverage and availability; receives/decides company offers; and assigns eligible drivers.
4. A driver sees only tasks assigned through its company, accepts/rejects a task, and performs authorized task transitions.
5. Platform support/admin capabilities are limited, separately authenticated, and auditable.
6. Delivery is cash-on-delivery (COD) only for the initial operational flow **if** the commercial meaning, cash custody, and reconciliation obligations are approved. No electronic payment integration is required for the proposed pilot.
7. A Talabi product catalog, cart, merchant point-of-sale/order-management system, paid subscriptions, promotions, live maps, real-time GPS, route history, and background-location claims are **not assumed to be launch scope**. A store can submit a fulfillment request linked to its own external/order reference without granting the carrier access to the merchant's wider order system. Whether Talabi will own commerce orders is an unresolved product decision.

This proposed scope preserves the marketplace/SaaS intent while avoiding an implicit promise to build a second commerce platform or unverified live-map service before the core request-to-delivery workflow is proven.

## 2. Product requirements and success conditions

### Functional requirements

- Arabic-first web experience with complete RTL; ILS display and integer minor-unit arithmetic; configurable Palestinian phone-number validation; UTC persistence and configured local-time presentation.
- Secure customer, merchant, delivery-company, employee, driver, support and platform-admin identities. One person may hold multiple organization memberships; active organization context is explicit and server-verified.
- Customer or authorized merchant can submit a delivery request with pickup/drop-off landmark and instructions, optional verified coordinates, package/service information only as product policy requires, and a confirmed quote before creating a dispatchable request.
- Company discovery must show only verified public service profile/coverage and approved quote information. Availability and eligibility are server-owned, not client-provided.
- Company offer decisions and driver-task decisions are server-authorized, expiring, idempotent, version-checked and concurrency safe.
- Merchant/company/driver access is limited to its organization and an explicit, current fulfillment grant. Grant revocation invalidates subsequent reads, writes and subscriptions.
- The lifecycle is a formal state machine. Only authorized, state-valid, version-valid commands can transition it; each accepted transition is durable, auditable and emits a versioned event through an outbox.
- Order/request status remains usable as text when mapping, routing, mobile location or connectivity providers are unavailable. Offline behavior cannot falsely confirm a server action, delivery, cash collection or payment.
- COD collected, fulfillment delivered, driver amount due, company settlement, platform commission, refund and adjustment are different facts. Money is integer minor units and corrections are explicit records.

### Non-functional requirements and quality attributes

- Tenant isolation enforced server-side and, where appropriate, by PostgreSQL RLS plus composite tenant keys. UI filtering is never a security boundary.
- Availability must degrade honestly: no fabricated quote, route ETA, GPS location, company availability, notification delivery, payment or analytic value.
- Low-bandwidth and unstable-network behavior: light initial payload, text status, retry-safe writes, offline drafts/queued user actions only after the durable synchronization contract is defined, visible stale/sync state, and conflict review rather than silent overwrite.
- Privacy by default: do not collect off-trip driver GPS; share only the delivery details required by the currently authorized fulfillment grant; do not put addresses, OTPs, or location in push payloads/logs.
- Maintainable modular monolith, migration-controlled relational data, automated business-invariant tests, least-privilege runtime identities, and a reversible rollout path.
- Every visible action has a real supported action or an explicit unavailable/disabled state. Simulations are confined to clearly labelled development/test fixtures.

### Product success measures (measurement plans, not launch promises)

Before a pilot, operators and product owner must set numeric targets for successful request creation, time-to-company-award, cancellation/exception rates, delivery completion, COD discrepancy, support response, network recovery, and unit economics. Do not set targets from the current demo or assert traction. Collect only privacy-minimized telemetry needed to measure approved targets.

## 3. Actors, roles, organizations and permissions

### Identity and organization model

- `UserAccount` is a global identity. Authentication does not itself grant access to business data.
- `Organization` is a tenant of type `DELIVERY_COMPANY` or `MERCHANT`. A company/store may have branches. A user receives permissions through a scoped `Membership` in a specific organization.
- `CustomerProfile` is tied to one user and is not modeled as a shared company tenant. Customer-owned requests are authorized by the customer principal, then selectively shared through fulfillment grants.
- A driver is a user with an active driver profile and company membership, not a string name on an order. A driver may be eligible for only the company context/assignment explicitly established by the backend.
- Platform administration and support are platform principals, not tenant roles. Support access is task-scoped and time-limited where feasible; platform administrator access uses a separate elevated identity/authentication and explicit audit.
- Role names are not sufficient by themselves: every operation checks actor, active organization, action permission, resource ownership/grant, current state and any required step-up/reason.

### Proposed minimum permission matrix

`Own` means the authenticated user's own resource; `Org` means only a resource belonging to the currently verified organization; `Grant` means only the minimum resource fields authorized by an active fulfillment grant. All entries remain subject to the approved role policy and server checks.

| Actor | Read | Create / mutate | Explicitly prohibited by default |
|---|---|---|---|
| Customer | Own profile, own requests, own quote and status; limited public company profiles | Own request; permitted cancellation; post-delivery feedback if approved | Other customers' records; company internal queue; internal finance/driver data; arbitrary status or payment changes |
| Merchant owner/admin | Org branches/configuration, own-origin requests/order references, partnership/inquiry, own operational reports | Org profile/branch/member settings per role; create/cancel own-origin requests within policy; business inquiry | Other merchants' data; company private records; customer history beyond the request/grant; financial settlement not delegated |
| Merchant operator | Assigned branch and allowed request operations | Branch-scoped request and approved status/exception actions | Owner/admin config, unrelated branches, company dispatch internals, unrelated customer data |
| Company owner/admin | Org profile, service coverage, staff/drivers, offer queue, granted active delivery details, company-scoped finance/reports when authorized | Org configuration/membership, accept/decline eligible offer, company driver assignment, approved exception/financial actions | Other companies' requests/offers; customer account/history; requests without its active grant; platform administration |
| Company dispatcher | Org operational queue and active grants; task-scoped driver information | Decide offer if delegated; assign/reassign driver within grant; permitted operational transitions | Company billing/security configuration unless delegated; other tenants; broad customer records |
| Driver | Own identity/task, minimum pickup/drop-off/contact details only for an active assigned task, own task history/approved COD obligation | Accept/reject assigned task; pickup/en-route/exception/proof commands allowed by state | Other drivers' tasks; company-wide customer records; off-trip location writes; settlement edits; arbitrary delivery confirmation |
| Support agent | Ticket data plus narrowly scoped customer/request details needed to resolve a case | Ticket status/reply; request a bounded, audited exception action if separately permitted | Standing unrestricted browse/export; invisible impersonation; change financial records without approval |
| Platform administrator | Platform configuration and narrowly required account/company/exception metadata | Verification/suspension/approved platform actions with reason and audit | Unlogged or unbounded customer-content access; company role impersonation; direct ledger overwrite |

No unauthenticated role can access private resources. Reads and writes both enforce policy. Cross-tenant inaccessible resources should not disclose existence (normally a generic 404), except approved public directory fields.

## 4. Primary journeys and product behavior

### Customer request and delivery

1. Customer authenticates; account existence/challenge responses do not enumerate accounts.
2. Customer provides pickup/drop-off address landmarks/instructions and optional coordinates, plus only the package/payment data approved by policy.
3. Server validates the request and computes an immutable quote from an approved, versioned tariff. If no tariff is configured, do not show an invented amount or create a confirmed request.
4. Customer sees the final delivery charge, COD collection amount (separate), service/limits, quote expiry and cancellation conditions before confirmation.
5. Server creates the request using an idempotency key and records an immutable request/quote snapshot and audit/outbox event.
6. Customer can view only own request and textual lifecycle status. Company comparisons show public coverage/availability and approved prices; exact visibility and manual-choice policy require business approval.
7. Customer cancellation follows an explicit status/time/fee policy; the UI shows whether cancellation is available and its consequences before acting.
8. After delivery, the customer may rate/report an issue only within the approved eligibility/retention policy. A delivery status is not treated as proof that COD was collected or settled.

### Merchant request

1. Merchant member selects an authorized branch and creates a request referencing a merchant-owned order/reference or indicating that no commerce order is managed by Talabi.
2. The merchant retains ownership of its catalog/customer records. Only pickup/drop-off and the minimal package/reference data needed to fulfil the specific request are shared after award.
3. Merchant sees company selection/award and delivery status for its own request; partnership with a company does not create a blanket customer-record grant.
4. Merchant cancellation, preparation/readiness transitions, exception response and dispute paths follow explicit permission/state rules.

### Company enrollment and dispatch

1. Company representative registers/verifies a company and membership through the approved identity flow; platform verification status gates public listing/dispatch eligibility.
2. Company configures public profile, service zones, hours, availability/capacity and employees/drivers. A change is persisted, versioned and auditable.
3. Dispatch selects companies only from authoritative service eligibility, current availability/capacity and approved quote/priority rules; no GPS from off-trip drivers is used.
4. An offer includes the minimum coarse request and quote inputs needed to decide. It omits exact customer address/contact until award unless a documented safety/operational need is approved.
5. An authorized company member accepts/declines before the server deadline. Acceptance is atomic: one active award at most. Winning grant is scoped to that request/company and expires/revokes on defined terminal/handoff conditions.
6. Company assigns an eligible driver. Driver explicitly accepts/rejects if driver-side acceptance is in the launch policy; no task is represented as accepted until server records it.
7. Company can monitor only its own active grants and drivers. Staff and driver access is revoked immediately on reassignment, grant termination, membership suspension or task completion as specified.

### Driver task

1. Driver authenticates and sees own eligible tasks only.
2. Driver accepts/rejects a task under a server-side deadline and current company authorization.
3. Driver confirms pickup, starts route, reports exceptions, and completes only through permitted state transitions and approved proof-of-delivery mechanism.
4. Location, if later activated, is shared only in the authorized active-trip session. No off-trip location collection or ranking.
5. Driver sees COD collection obligation separately from delivery completion and company settlement; no client-side balance adjustment.

### Support and platform administration

1. Customer or business opens a ticket without putting secrets/addresses into notification subjects.
2. Support access is limited to ticket context and a justifiable subset of records; elevated access requires a recorded reason and should expire.
3. Verification/suspension and administrative overrides require separately authorized action, reason, actor and immutable audit event. Financial adjustment requires the designated finance privilege and reversal/adjustment record, never direct edit.

## 5. Domain boundaries and business invariants

| Context | Owns | Must not own / cross-boundary rule |
|---|---|---|
| Identity & Access | User identities, authentication challenges/sessions, platform identities, memberships and scoped permission grants | No business domain makes authorization decisions from frontend claims alone. |
| Organization & Directory | Merchant/company organizations, branches, public profiles, verification state, service areas, hours, capacity/availability configuration | A public listing or partnership conveys no private order/customer access. |
| Merchant Commerce (optional/future) | If approved, merchant-origin commerce order and its merchant-owned items/prices/order lifecycle | Fulfillment does not read a merchant catalog or customer history by joining tenant tables. Can be excluded from pilot. |
| Fulfillment | Delivery request, quote reference/snapshot, company eligibility, company offers, award/grant, driver tasks/assignments, fulfillment status and exceptions | It does not own platform identity, merchant catalog, payment provider, or company-wide unrelated customer profile. |
| Tracking (future, gated) | Active tracking session, current/ephemeral trip location and session revocation | No off-trip GPS; no location-based company ranking; no history retention absent a separately approved need/period/access policy. |
| Finance (later, before financial launch) | Immutable monetary journal, COD collection/reconciliation, company/driver/platform payable/receivable views, reversals/adjustments | Fulfillment `DELIVERED` is not financial settlement; no mutable balance source of truth. |
| Notifications & Support | Notification intent/delivery state and ticket/workflow | Provider send does not determine delivery state; payloads omit private addresses/coordinates/secrets. |
| Platform Governance & Audit | Company verification, safety/suspension, scoped admin operations and audit events | Privileged actions are separate from tenant role and never silently impersonate a user. |
| Entitlements/Analytics (later) | Server-enforced entitlements and privacy-minimized projections | A frontend selector is not billing; analytics are not a source of operational truth. |

### Non-negotiable invariants

1. A delivery request is created by exactly one principal: an individual customer or an authorized merchant organization/branch. Request origin is explicit and immutable after creation except through an audited correction flow.
2. A request is dispatchable only after required address data, approved price/terms and confirmation exist. No confirmation from local state alone.
3. One request can have at most one active winning company award and one active driver assignment at a time. Database constraint/transaction enforcement is required, not just a process mutex.
4. Only an authorized member of the offered company can decide its offer. Only that company's eligible driver may act on the active task. Cross-company acceptance never exposes a winning customer payload to losers.
5. Offer expiry is based on server time. Client timers only render a deadline. Delayed jobs are hints; durable reconciliation recovers missed expiration/dispatch progression.
6. Every state command validates principal, organization, resource ownership or grant, current state, expected version, transition data and required reason/proof inside a transaction.
7. Every accepted state change persists an append-only event/audit record and outbox message atomically. Retried client commands are idempotent within a defined, approved receipt window; same key/different normalized request conflicts.
8. Price/quote and delivery-address snapshots used for a confirmed request do not silently change. A re-quote requires customer/merchant review and reconfirmation.
9. COD amount, delivery price, promo discount, amount collected, driver cash custody, company settlement, platform commission, refund and adjustment remain distinct facts. No code may infer one from `DELIVERED`.
10. A fulfillment grant identifies the authorized company/driver, request, fields/actions, validity and revocation condition. Each protected read/write/subscription rechecks active grant; caches have bounded freshness and cannot outlive revocation policy.
11. Driver location writes are impossible outside a current authorized trip session; session IDs/epochs are non-reusable, and terminal/revoked sessions reject queued points.
12. Requests, grants, audit and finance history are not deleted to hide activity. Retention/deletion is policy-controlled and must preserve legally required records without retaining unnecessary GPS/address detail.
13. Company ranking uses declared company service data and availability/workload only, never off-trip driver GPS. No ETA is shown unless returned by a verified routing source with a known confidence/age; no straight-line distance is labelled an ETA.
14. A provider outage cannot manufacture confirmation, payment, delivery, notification or geographic coverage. The UI exposes uncertainty and a supported recovery action.

## 6. Conceptual data model (not a migration/schema)

All identifiers are opaque IDs. Every tenant-owned relationship includes tenant ownership in its key/reference and is protected by constraints plus access policies. Amounts are integer minor units with explicit currency. Times are UTC. Sensitive address/contact fields are separate from ordinary request metadata and encrypted/retained according to an approved policy.

```mermaid
erDiagram
  USER_ACCOUNT ||--o{ MEMBERSHIP : joins
  ORGANIZATION ||--o{ MEMBERSHIP : grants
  ORGANIZATION ||--o{ BRANCH : owns
  ORGANIZATION ||--o{ DRIVER_PROFILE : employs
  ORGANIZATION ||--o| COMPANY_PROFILE : may_have
  ORGANIZATION ||--o| MERCHANT_PROFILE : may_have
  BRANCH ||--o{ SERVICE_ZONE : configures
  USER_ACCOUNT ||--o| CUSTOMER_PROFILE : has
  USER_ACCOUNT ||--o| DRIVER_PROFILE : may_have
  ORGANIZATION ||--o{ PARTNERSHIP : participates
  USER_ACCOUNT ||--o{ DELIVERY_REQUEST : may_own_as_customer
  ORGANIZATION ||--o{ DELIVERY_REQUEST : may_originate_as_merchant
  DELIVERY_REQUEST ||--o{ REQUEST_EVENT : records
  DELIVERY_REQUEST ||--o{ QUOTE_SNAPSHOT : priced_by
  DELIVERY_REQUEST ||--o{ COMPANY_OFFER : receives
  ORGANIZATION ||--o{ COMPANY_OFFER : targeted
  DELIVERY_REQUEST ||--o{ FULFILLMENT_GRANT : has_award_history
  FULFILLMENT_GRANT ||--o{ DRIVER_TASK : authorizes
  DRIVER_PROFILE ||--o{ DRIVER_TASK : receives
  DRIVER_TASK ||--o| TRACKING_SESSION : may_authorize
  TRACKING_SESSION ||--o{ CURRENT_LOCATION : exposes_ephemerally
  DELIVERY_REQUEST ||--o{ IDEMPOTENCY_RECEIPT : deduplicates
  ORGANIZATION ||--o{ AUDIT_EVENT : scopes
  DELIVERY_REQUEST ||--o{ OUTBOX_EVENT : triggers
  DELIVERY_REQUEST ||--o{ FINANCIAL_JOURNAL : may_post
  FINANCIAL_JOURNAL ||--|{ FINANCIAL_ENTRY : balances
```

### Logical entities and rules

| Entity | Ownership and key constraints | Sensitive/access notes |
|---|---|---|
| `user_account`, `authenticator`, `session`, `challenge` | Identity context; globally unique account identity under approved verification rules; sessions revocable; OTP challenge stores only a protected verifier and expiry/attempt counters | No OTP/password/token in logs; challenge and account response avoids enumeration. |
| `organization`, `membership`, `role_grant` | Organization is a tenant; membership is `(organization_id, user_id)` with status and explicit role/scope; composite tenant keys | Active tenant selection is resolved from authenticated membership, never trusted solely from request header/body. |
| `branch`, `company_profile`, `merchant_profile`, `service_zone`, `schedule`, `capacity` | Owned by one organization; branch/zone keys include organization; verification and availability are separately versioned | Public directory is an explicit allowlist/projection, not a full-row API. Polygon/point representation and boundary rules require zone-policy approval. |
| `customer_profile` | Owned by one customer principal, not a shared tenant | A company or store never gets direct profile access merely by partnership. |
| `delivery_request` | Fulfillment context; origin discriminator is `CUSTOMER` or `MERCHANT`; exactly one origin owner; tenant/customer owner keys; immutable origin and created-by facts | Operational detail and contact fields separated; request access is owner or active grant, with public/coarse fields separately projected. |
| `request_address_snapshot` | Bound to a request and version; pickup/drop-off landmark/instructions and optional coordinate snapshot | Restricted, encrypted where appropriate; visibility is grant- and lifecycle-scoped; no broad company table access. |
| `quote_snapshot` | Immutable quote ID, currency, total minor units, components/rules version, issue/expiry times, confirmation actor/time | Quote must be server-calculated from approved tariff. No tariff means no payable quote; COD is not quote amount. |
| `company_offer` | Request and target company; unique batch/request/company; server deadline; status/version; only one winning award through DB-enforced invariant | Before award, coarse location/service/quote fields only. Failed contenders receive no grant. |
| `fulfillment_grant` | Request, awarded company, scope, issued/revoked/expiry time and reason; at most one active company grant per request | Authorization source for company dispatch data; revoked grants cannot be revived. Re-award creates a new grant epoch. |
| `driver_task`, `driver_assignment` | Company, driver, grant, task decision/deadline and one-active-assignment constraints; composite FKs ensure same company/grant | Driver receives only minimum task details and can access only while assignment and grant remain active. |
| `request_event`, `audit_event`, `idempotency_receipt`, `outbox_event` | Append-only event/version history; unique idempotency scope; outbox co-committed with state change; lease/retry metadata | Events contain opaque identifiers and minimal safe metadata; no address/OTP/GPS payload in generic logs/events. Retention per approved schedule. |
| `tracking_session`, `current_location` (Phase 8 gated) | One epoch per active task; monotonic sequence and expiry; no historical table until retention approved | Ephemeral location store has TTL/revocation and separate access policy. Do not persist route history by default. |
| `financial_journal`, `financial_entry`, `collection_evidence`, `reconciliation`, `adjustment` (Phase 9) | Immutable balanced postings per currency; explicit source/business event; correction by reversal/adjustment; no mutable balance authority | Exact chart of accounts, liability ownership and custody require business/accounting review before schema. |
| `support_ticket`, `notification_intent`, `entitlement` (later) | Explicit owner/tenant/resource scope and lifecycle | Support uses task scope; notification is an intent, not business-state confirmation; entitlements enforced server-side. |

**Tenant/RLS design target:** use composite `(tenant_id, id)` keys and foreign keys for tenant-owned records. Enable and force RLS on eligible tenant tables. The runtime role is not table owner and has no `BYPASSRLS`; migrations and tightly controlled platform operations use separate credentials. Application opens a transaction and sets trusted actor/tenant/request context transaction-locally; pool reuse and absent/mismatched context are tested. Customer-owned Fulfillment rows and company visibility through an active grant need policies keyed to owner/grant, not a blanket “all tenant rows” rule. Support/admin access must use explicit audited scoped policy paths, not an unreviewed RLS bypass. Exact policy design is a Phase 2/3 implementation gate.

## 7. State machines and command contract

### 7.1 Delivery fulfillment state machine

The existing proposal combined merchant commerce preparation and delivery execution into one ambiguous `DELIVERY_ORDER`. This specification instead defines **DeliveryRequest/Fulfillment** as the carrier workflow. Merchant commerce order state, if Talabi owns one, is a separate aggregate/context and must not reuse fulfillment status as its commerce status.

```mermaid
stateDiagram-v2
  [*] --> RECEIVED: confirmed request + valid quote
  RECEIVED --> ACCEPTED: company award committed
  ACCEPTED --> PREPARING: authorized origin operator starts prep, if applicable
  ACCEPTED --> READY: authorized operator confirms package ready
  PREPARING --> READY: authorized origin operator marks ready
  READY --> PICKED_UP: active assigned driver confirms handoff
  PICKED_UP --> EN_ROUTE: assigned driver starts delivery
  EN_ROUTE --> DELIVERED: assigned driver submits approved proof
  PICKED_UP --> DELIVERY_EXCEPTION: assigned driver reports exception
  EN_ROUTE --> DELIVERY_EXCEPTION: assigned driver reports exception
  DELIVERY_EXCEPTION --> PICKED_UP: authorized resolution resumes pickup stage
  DELIVERY_EXCEPTION --> EN_ROUTE: authorized resolution resumes trip stage
  RECEIVED --> CANCELLED: eligible actor + approved policy
  ACCEPTED --> CANCELLED: eligible actor + approved policy
  PREPARING --> CANCELLED: eligible actor + approved policy
  READY --> CANCELLED: eligible actor + approved policy
  DELIVERY_EXCEPTION --> CANCELLED: authorized resolution + financial handling
  DELIVERED --> [*]
  CANCELLED --> [*]
```

| Transition | Authorized actor (minimum proposal) | Required conditions / data |
|---|---|---|
| Create → `RECEIVED` | Requesting customer or merchant member with branch scope | Valid origin, address, service/quote and explicit confirmation; idempotency key; durable event/outbox. |
| `RECEIVED` → `ACCEPTED` | Company member permitted to decide the offer, through award command | Offer pending, server deadline valid, request version expected, no active award; transaction locks/enforces unique winner; grant created. |
| `ACCEPTED` → `PREPARING` / `READY` | Authorized merchant/origin operator when preparation/readiness is in the product flow | Applicable origin and branch scope; required package/ready facts; state/version check. Standalone/ready packages may use an approved bypass rule. |
| `READY` → `PICKED_UP` | Active assigned driver | Assignment and grant current; handoff confirmation; only required proof fields. |
| `PICKED_UP` → `EN_ROUTE` | Active assigned driver | Current task/session, expected version; opens an authorized tracking session only if tracking is separately enabled. |
| `PICKED_UP`/`EN_ROUTE` → `DELIVERY_EXCEPTION` | Active assigned driver or authorized company dispatcher; support/platform actor only by separate audited permission | Enumerated exception category plus safe note; tracking is paused/invalidated according to exception policy. |
| `DELIVERY_EXCEPTION` → `PICKED_UP`/`EN_ROUTE` | Authorized company operator; elevated platform role only for approved exception | Resolution reason; new session epoch if resuming tracking; old queued locations remain invalid. |
| `EN_ROUTE` → `DELIVERED` | Active assigned driver with approved proof-of-delivery | Proof is order-bound, expiring/rate-limited if OTP; confirmation is not itself proof of cash settlement. |
| Pre-pickup → `CANCELLED` | Customer, merchant, company or support only where a policy explicitly allows | Eligibility, time/state rules, reason and any financial consequence. Exact allowed actors/fees remain unresolved. |
| `DELIVERY_EXCEPTION` → `CANCELLED` | Approved company/admin resolution | Reason, package/cash custody outcome and explicit finance workflow if applicable. |

`DELIVERED` and `CANCELLED` are terminal. No arbitrary transition from client-supplied target status. A command carries `expectedVersion`; stale writers receive `409`. A valid command, event, audit record, idempotency receipt and outbox entry commit atomically. Every accepted transition has actor, organization context, timestamp (server), prior/next state, version, reason/proof reference and correlation ID. Do not write private address/OTP values into generic event/audit text.

The branch from `ACCEPTED` into `PREPARING`/`READY` is conditional: Talabi must not imply it manages merchant fulfillment preparation if the pilot only transports pre-packed parcels. Decide that scope before implementing these edges.

### 7.2 Company-offer state machine

```mermaid
stateDiagram-v2
  [*] --> PENDING: dispatch creates offer with server deadline
  PENDING --> ACCEPTED: authorized company member wins atomic award
  PENDING --> DECLINED: authorized company member declines
  PENDING --> EXPIRED: server time reaches deadline
  PENDING --> REVOKED: request canceled, withdrawn or another award committed
  ACCEPTED --> [*]
  DECLINED --> [*]
  EXPIRED --> [*]
  REVOKED --> [*]
```

Offer decision transaction verifies company membership and permission, request/offer version, offer status/deadline, request still dispatchable and award constraint. Competing pending offers are revoked after one award commits. Concurrent accept attempts yield one award; losing attempts return a safe conflict or their already-recorded idempotent result. No frontend timer or delayed job is authoritative. A DB-backed expiry/reconciliation worker recovers missed expirations. Batch width, expiry interval, retry order and final no-company behavior are product-configurable policies that remain unapproved.

### 7.3 Driver-task state machine

Proposed task states: `OFFERED → ACCEPTED | DECLINED | EXPIRED | REVOKED`; accepted task becomes the single active assignment. Only the named eligible driver can decide; company dispatch can revoke/reassign according to an audited policy. Reassignment first revokes the prior assignment/grant visibility and creates a new task epoch. Driver acceptance is a product decision; if disabled, distinguish company assignment from driver acceptance rather than falsely displaying accepted.

### 7.4 Separate but related lifecycles

- A merchant commerce order (if included) has its own merchant-owned lifecycle; it is not a delivery status alias.
- Payment/collection/settlement has a finance lifecycle; `DELIVERED` cannot mark `COLLECTED`/`SETTLED` implicitly.
- Tracking session is independent of request state but may only start for an active assignment and authorized `EN_ROUTE` stage; exception/terminal/reassignment revokes it immediately.

## 8. API contracts (proposed version 1)

### Contract conventions

- HTTPS JSON under `/v1`; timestamps are UTC ISO 8601; IDs are opaque; ILS values use integer minor units and explicit `currency`.
- Publish and test OpenAPI schemas in Phase 2; generated clients/contracts must match API behavior. This spec defines semantics, not implementation status.
- Web authentication uses same-origin secure `HttpOnly`, `Secure`, `SameSite` cookies and CSRF defense. Native client uses short-lived access credentials and refresh rotation in platform secure storage if the chosen auth flow supports it. Never put bearer tokens in URLs.
- `X-Organization-ID` may select an active organization only after the server verifies authenticated membership; it is not a credential or authority. Customer-owned endpoints derive owner from the authenticated principal.
- Write endpoints require an `Idempotency-Key` (scope: authenticated principal + organization/resource + operation); server stores request hash and committed safe response. Reuse with different content returns `409`. Receipt retention window is unresolved; clients must not assume infinite replay.
- Errors follow `application/problem+json` (`type,title,status,code,requestId` and safe field errors). Use `401` for absent/invalid auth, `403` for explicitly forbidden action when existence may be shown, `404` for concealed cross-tenant resource, `409` for state/version/idempotency/award conflict, `422` for semantic validation, `429` with retry guidance. Do not disclose sensitive ownership details in errors.
- Lists are paginated, bounded and tenant/owner scoped. Private writes, reads, streams and subscriptions share authorization policy. No raw ORM entities cross API boundaries.

### Proposed resource surface

| Method & path | Purpose / key semantics | Actor |
|---|---|---|
| `POST /v1/auth/challenges` | Start configured account-verification challenge; generic response, attempt/rate limits; provider is not selected | Public, throttled |
| `POST /v1/auth/verifications` | Verify challenge and issue session; challenge single-use/expiring | Public, throttled |
| `POST /v1/auth/sessions/refresh` / `DELETE /v1/auth/sessions/current` | Rotate/revoke session; replay/reuse policy | Authenticated session |
| `GET /v1/me` | Own account and memberships; omit credentials and unauthorized org data | Any authenticated user |
| `POST /v1/organizations` | Create merchant/company organization and initial owner membership subject to verification gate | Verified applicant |
| `GET /v1/organizations/{id}` / `PATCH ...` | Org-scoped profile; private mutations require org permission | Authorized member |
| `POST /v1/organizations/{id}/branches` / `service-zones` | Create/update scoped branch/coverage; versioned and audited | Org owner/admin per permission |
| `GET /v1/delivery-companies` | Public projection filtered by approved service-area/availability rules; no private staff/metrics | Customer/merchant; public fields only |
| `POST /v1/delivery-quotes` | Calculate immutable quote from validated request and active tariff; return quote ID, amount, components, currency, expiry and policy version. If tariff missing, fail explicitly | Customer or merchant member |
| `POST /v1/delivery-requests` | Confirm request with origin discriminator, quote ID, pickup/drop-off data and COD declaration if approved; store immutable snapshots | Customer or authorized merchant member |
| `GET /v1/delivery-requests/{id}` | Authorized owner or current-grant snapshot; return only role-appropriate fields and current version/status | Owner, granted company/driver, approved support scope |
| `GET /v1/delivery-requests` | Owner/org scoped history/queue with bounded paging | Owner or authorized org member |
| `POST /v1/delivery-requests/{id}/cancellation` | Policy-checked cancel command, expected version and reason | Eligible owner/company/support role |
| `GET /v1/company-offers` | Company-scoped pending offer inbox with coarse, privacy-filtered details | Authorized company member |
| `POST /v1/company-offers/{id}/decisions` | `ACCEPT` or `DECLINE`, expected version; atomic award and grant creation on win | Authorized member of targeted company |
| `POST /v1/delivery-requests/{id}/driver-tasks` | Assign eligible driver under active company grant; creates task decision state | Company dispatcher |
| `POST /v1/driver-tasks/{id}/decisions` | Driver `ACCEPT`/`DECLINE` if that policy is approved | Targeted active driver |
| `POST /v1/delivery-requests/{id}/transitions` | State-specific command (`target`, `expectedVersion`, reason/proof token as applicable); never arbitrary admin status patch | Transition-authorized actor |
| `POST /v1/delivery-requests/{id}/tracking/sessions` and `/positions` | **Future, gated** trip-only session; no endpoint activation until device/provider/privacy approval | Active assigned driver |
| `POST /v1/partnership-inquiries` | Business-only inquiry; does not convey customer/order access | Merchant member |
| `POST /v1/support/tickets` / `GET /v1/support/tickets/{id}` | Ticket access by owner and scoped support role | Customer/business/support |
| `GET /v1/admin/...` | Platform verification/oversight endpoints, separate auth and audited privilege | Platform role only; design/implement after separate threat review |

API fields and response schemas are subject to the unresolved decisions in §14. The request route does not include a `targetStatus` command for users to set arbitrary state; transition-specific commands must encode actor/data requirements. Do not implement a tracking route in Phase 2/3 unless Phase 8 is separately approved.

## 9. Event contracts and durable asynchronous work

### Envelope

Proposed internal event envelope:

```json
{
  "eventId": "opaque-id",
  "type": "fulfillment.request.received.v1",
  "aggregateType": "delivery_request",
  "aggregateId": "opaque-id",
  "aggregateVersion": 1,
  "occurredAt": "UTC timestamp",
  "actorId": "opaque-id-or-system",
  "organizationId": "opaque-id-or-null",
  "correlationId": "opaque-id",
  "payload": {}
}
```

The envelope is a logical contract, not actual deployed JSON. Payloads must be minimal, versioned, free of authentication secrets and normally omit addresses, phone numbers, OTPs, live coordinates and payment credentials. Consumers needing protected detail call an authorized application port; possession of an event is not permission to read a resource.

### Initial event types (proposed)

- `fulfillment.request.received.v1`
- `fulfillment.company_offer.issued.v1`
- `fulfillment.company_offer.decided.v1`
- `fulfillment.award.created.v1`
- `fulfillment.grant.revoked.v1`
- `fulfillment.driver_task.created.v1`
- `fulfillment.driver_task.decided.v1`
- `fulfillment.request.transitioned.v1`
- `fulfillment.exception.reported.v1`
- `identity.membership.changed.v1`
- `organization.verification.changed.v1`
- Later, only after finance design: `finance.collection.recorded.v1`, `finance.journal.posted.v1`, `finance.adjustment.created.v1`.

### Delivery and failure semantics

- Write aggregate change, event history, audit record, idempotency receipt and outbox entry in one database transaction when they are required for the command.
- Outbox relay uses recoverable leases/locks, bounded retry with backoff and observable age/attempt count; poison events enter an inspectable, replay-controlled failure state. A replay must be safe.
- Delivery is at least once. Consumers deduplicate by event ID and enforce aggregate-version ordering; external sends may be ambiguous/duplicated if the provider lacks idempotency. Reconcile ambiguous notifications; never roll back confirmed order state because a notification provider failed.
- PostgreSQL remains the source of truth. Redis/BullMQ is not assumed for Phase 2. Add Redis only when measured ephemeral fanout, cache, or workload volume justifies its operational cost and its data can be safely rebuilt/expired.

## 10. Security, privacy and threat-model requirements

### Security architecture

1. **Authentication:** select a provider only after Gaza/Palestine reachability, deliverability, pricing, terms and recovery are verified. OTP must be random, short-lived, single-use, attempt-limited, stored as a protected verifier, and never logged. Use generic challenge responses and layered rate limits (account/phone hash, IP/device, tenant) with abuse monitoring. Re-authenticate/step-up sensitive admin, account recovery and financial changes as policy requires.
2. **Sessions:** web cookies are Secure, HttpOnly, SameSite with CSRF protections; short-lived credentials, rotation and revocation semantics are explicit. Native credentials, if introduced, live in OS secure storage. Logout and membership suspension revoke access. Never put credentials in query strings or client-visible logs.
3. **Authorization:** centralized server-side policy layer; default deny. Evaluate actor + active organization + role/scope + resource owner/grant + state + action. UI route guards improve UX only. Support/platform admin are separate from business/company roles.
4. **Tenant isolation:** RLS and composite keys on relevant tenant-owned records; least-privilege non-owner runtime account; tenant context set transaction-locally from authenticated membership; no trusted frontend tenant ID. Test independent tenants, absent/mismatched context, connection reuse, list/search/joins, exports, streams, workers and caches with actual PostgreSQL roles.
5. **Input and abuse controls:** centralized schema validation, body size limits, pagination caps, rate limits, safe SQL parameters, output allowlists, CORS allowlist only if cross-origin is needed, security headers, CSRF, secure file handling if later introduced, and request IDs without PII. Do not echo raw invalid payloads.
6. **Privacy and data minimization:** separate profile/contact/location. Provide companies only the least detail necessary to quote/award; reveal address/contact only after a valid grant and only to permitted staff/assigned driver. Never include addresses in push, route logs or broad analytics. Audit access to sensitive data with safe identifiers and rationale.
7. **Tracking:** no off-trip GPS; session-bound writes/subscriptions; validate ranges, freshness, accuracy, sequence and plausible movement without punitive inference. Session epochs prevent stale queued points from restoring access. Reassignment, exception pause and terminal states revoke access immediately. Historical location remains disabled absent explicit purpose, retention period, role policy and legal review.
8. **Financial integrity:** immutable journal, double-entry/balanced postings per currency, permissions separated from operational status, explicit reversal/adjustment, audit and reconciliation. Never put payment secrets in Talabi if a future provider can tokenize them.
9. **Observability:** structured logs/metrics/traces redact addresses, phone numbers, OTP, credentials, precise GPS and payment secrets. Use opaque IDs, sampling and bounded retention. Alert on unauthorized access patterns, outbox backlog, expired offers, DB health, rate-limit abuse and provider failure.
10. **Secrets and supply chain:** secrets injected from deployment secret storage, never frontend bundles/repository; lockfile and dependency scanning in CI; review licenses and vulnerability response; rotate and audit credentials; no production data in development fixtures.

### Threats and required controls

| Threat | Required control / verification |
|---|---|
| Cross-tenant IDOR or guessed request IDs | Server ownership/grant policy plus actual-role RLS tests; list, detail, writes, exports, live transport and caches included. |
| Concurrent competing company acceptance | Transaction lock/unique constraint and DB concurrency test with independent connections; one winner only. |
| Replay/duplicate offline submit | Idempotency key, normalized request hash and durable receipt; replay after process restart and same-key/different-payload tests. |
| Fake delivery/cash/quote from modified client | Server-calculated quote, explicit transition actor/proof, immutable ledger; client never chooses authoritative status or payable amount. |
| Offer expiration race or delayed worker | Server deadline and DB condition in acceptance transaction; sweeper recovers missed expiry; stale acceptance fails. |
| Stale driver GPS after trip end/reassignment | Session epoch, current grant check on every write/read, revoke and evict caches; test queued points after terminal state. |
| Leaked customer address via notifications/logs/provider | Payload allowlist and automated redaction tests; exact address requires active grant; logs/events use opaque refs. |
| OTP brute-force/enumeration/provider abuse | Generic responses, challenge throttling/attempt limit, no OTP storage/logging, abuse alerts and provider adapter. |
| Admin/support misuse | Separate identity, least privilege, scoped reasoned elevation, expiry and append-only audit; no ambient tenant-wide support access. |
| Network/provider outage creates inconsistent state | Durable state/outbox, adapter timeouts/circuit behavior, text-only status, no false success; recovery and replay tests. |

## 11. Proposed deployment and runtime topology

```mermaid
flowchart LR
  Customer[Customer / Merchant browser] -->|HTTPS| Edge[Verified TLS edge / reverse proxy]
  Admin[Restricted admin browser] -->|HTTPS + separate auth policy| Edge
  Driver[Android-capable driver client, later phase] -->|HTTPS| Edge
  Edge --> Web[Web application: role-specific routes]
  Edge --> API[NestJS modular monolith API]
  API --> PG[(PostgreSQL primary; PostGIS only for approved spatial coverage)]
  Worker[Same codebase, separate worker process when needed] --> PG
  API --> Outbox[(Transactional outbox in PostgreSQL)]
  Outbox --> Worker
  API -. future / verified adapter .-> SMS[SMS / verification provider]
  Worker -. future / verified adapter .-> Push[Push / notification provider]
  API -. future / verified adapter .-> Route[Routing / geocoding provider]
  API -. Phase 8 only; ephemeral .-> Redis[(Optional TTL location/cache/fanout)]
  Ops[Metrics / logs / alerts with redaction] -.-> API
  Ops -.-> Worker
```

### Topology constraints

- Modular monolith deployment: one API codebase with independently deployable API and worker processes only when operationally justified; module boundaries and database ownership stay explicit. No microservices.
- PostgreSQL is durable source of truth. PostGIS is considered for real polygon/point coverage queries once zone model and data are approved. Do not store a degree-box as a real service zone.
- Worker claims durable outbox events from PostgreSQL with leases/locking and is safe to restart. Redis is optional future infrastructure for short-lived location/fanout/caching, not a source of truth and not required merely because Compose currently declares it.
- Web, API, worker, database, backups and secrets are separated in production network/identity policy; no public database/Redis port. Runtime and migration credentials are distinct. TLS and backups are managed by an approved operator.
- Hosting location/provider is unresolved. Verify connectivity from Gaza, data residency/transfer, sanctions/terms, payment/provider reachability, pricing, support and backup/restore before selection. Do not name a deployment provider from the currently connected apps or assume its regional coverage.
- Readiness checks verify dependencies needed for traffic; liveness only verifies process. Graceful shutdown drains requests/worker leases. Migrations are a controlled release step with compatibility/rollback plan, not an app-start destructive reset.
- Initial customer/business status transport: authenticated REST and conditional polling with backoff/visibility controls. Add SSE or another live transport only after a connected-network need and authorization/reconnect contract are demonstrated. No WebSocket dependency in the first foundation by default.
- No CDN/service-worker caching of authenticated addresses, orders, tracking, tokens or financial data. Public assets may cache. Offline drafts/actions require account/tenant-separated local storage, encryption/clear-on-logout policy, idempotency and conflict resolution designed before implementation.

## 12. Provider adapters and operational availability

No third-party provider is selected by this specification. Before activation, verify target-area coverage, current reliability, legal/contract terms, price, support, data processing, licensing, credentials and a fallback.

| Capability | Port contract / failure behavior | Launch condition |
|---|---|---|
| Phone challenge/SMS | `ChallengeSender`; generic result, bounded timeout, attempt limits, provider receipt/ambiguous-send state; no business action waits on a falsely reported send | Verified target-number delivery, local cost and support path; otherwise no public self-registration via SMS. |
| Maps/tiles/routing | `Geocoder`/`RouteEstimator` with attribution, licensing, timeout, confidence and nullable ETA; manual text locations remain usable | Verify Gaza service coverage, licensing, network behavior and cost; no public OSM tile bulk cache or fabricated ETA. |
| Push/in-app | Durable notification intent; dedupe where supported; private fields omitted; state unaffected by provider outage | In-app inbox can precede push; push provider/app/device behavior tested. |
| Payments | `PaymentProvider` future port and verified webhooks/idempotency/reconciliation; launch is COD only if COD policy approved | No electronic payment launch dependency; activate only after compliance, settlement and provider review. |
| File/media | Private object storage, signed bounded access, malware/type/size validation and retention | Not required for initial scope; photo proof remains deferred until privacy/storage policy approved. |
| Hosting/observability | Portable interfaces and exportable backups/metrics; scrub secrets/PII | Region, network reachability, privacy/legal basis, incident support and recovery tested before pilot. |

## 13. Design system and experience specification

### Brand direction

Retain the existing warm ivory/white surfaces and restrained delivery red as the **candidate** brand direction: current prototype already uses approximately `#B91C36` red, `#FFF9F7` warm background, dark warm text and red photography. This is not yet an approved logo/brand standard. Avoid the prototype's conflicting first and second root token blocks; establish one source of truth. No remote font or map asset is assumed.

### Candidate design tokens (validate contrast and brand with real screens)

| Token family | Proposed baseline |
|---|---|
| Color | `brand.700 #A71931`, `brand.600 #B91C36`, `brand.tint #FFF0EC`, `surface #FFFFFF`, `canvas #FFF9F7`, `text #241919`, `muted #645454`, `border #EBDEDA`, semantic success/warning/danger/info colors paired with text/icon; do not encode status by color alone. |
| Typography | Arabic-first system stack `Tajawal, "Noto Sans Arabic", system-ui, sans-serif`; only self-host a properly licensed font after review. Body 16px/1.6, helper 14px, title scale 24–48px; use locale-aware number/currency/date formatting. |
| Spacing | 4px base scale: 4, 8, 12, 16, 24, 32, 48, 64. |
| Radii/shadows | 8px controls, 12px cards, 20–24px feature surfaces; low-elevation shadow used sparingly and with a visible border. |
| Layout | Responsive content width 1200px max for dashboards; single-column forms on narrow screens; logical CSS properties and full RTL/LTR mirroring. |
| Breakpoints | Content-driven target breakpoints around 600px, 768px and 1024px; verify at 320px, 360px, tablet, desktop and zoom. |
| Focus/targets | 3px visible focus ring with offset; interactive target goal ≥44×44 CSS px, keyboard focus/order and no color-only state. |
| Motion | Short purposeful state transitions; respect `prefers-reduced-motion`; no animation that hides offer deadlines or sync/errors. |
| Status | Text + icon + semantic color; status vocabulary defined from approved state machine; announce meaningful updates to assistive technology without chatty per-second tracking updates. |


### Reusable components and states

- Buttons: primary, secondary, quiet, destructive; label/action semantics; loading prevents duplicate submit; disabled has explanation when relevant.
- Text/phone/amount inputs, selects, address/landmark editor, coordinate entry only when needed, form field validation, prefix/suffix and numeric direction handling.
- Dialog/drawer with focus trap/return, Escape policy, confirmation for consequential actions, error focus management.
- Navigation, branch/org switcher with explicit selected organization, breadcrumb/current location and responsive mobile navigation.
- Data table/list with accessible headings, sorting indication, pagination, empty/error/loading states and mobile alternative.
- Order/offer/task cards and timeline with text status, timestamp, actor-safe event detail, clear next action and stale/offline marker.
- Price/quote summary with currency, all components/conditions, expiry and confirmation; no hidden fees or unlabeled COD amount.
- Toast/inline notification, confirmation, empty state, skeleton/loading, connection/sync state, permission-denied, provider-unavailable and recovery action.
- Status badge/metric/driver availability control; analytics chart only when backed by a defined, authorized real query.

### Accessibility and localization gate

Target WCAG 2.2 AA for applicable web experiences: keyboard operation, visible focus, semantic landmarks/headings/forms, labels/instructions/error association, screen-reader announcements, contrast, reflow/zoom, reduced motion, target sizing, no color-only information, accessible auth and error recovery. Arabic copy is professionally reviewed; support digits and phone entry appropriately; direction is set per field; dates/times use configured local timezone from UTC; currency displays ILS consistently. Test Arabic RTL, mixed Latin identifiers, long names, low bandwidth, keyboard and screen readers before the interface phase is complete. This specification is not a completed WCAG audit.

## 14. Unresolved product, business, legal and operational decisions

No row below may be silently filled by code. The proposal is to make safe behavior explicit while the accountable product/business/legal/operations owner decides. “Default” describes the safe interim implementation boundary, not an approved business policy.

| Decision required | Why it blocks or changes the model | Safe interim boundary / decision needed |
|---|---|---|
| Pilot scope: standalone delivery, merchant-origin fulfillment, catalog commerce, or all | Changes contexts, actors, schema and UX | Proposal: standalone + merchant-created fulfillment request; no Talabi catalog/cart. Confirm or narrow. |
| Store order source | Determines ownership and permitted customer data | External merchant reference can be opaque; decide whether Talabi owns any merchant order data and exactly which fields are shared. |
| Customer/company selection vs automatic dispatch | Changes quote/discovery, acceptance and timing UX | Show no promise of a company until award; approve manual selection, ranked offer, or both. |
| Offer fan-out/batch size, deadline and retry order | Affects fairness, latency, privacy and concurrency | Atomic one-winner award regardless of fan-out. Set batch/deadline/rotation policy from operator input. |
| Service geography/zones and hours | Needed to offer coverage and calculate quotes | No provider/company is “available in Gaza” until its coverage is verified; define areas, schedules and exception calendar. |
| Delivery price/tariff, pricing inputs, quote expiry | Required to show payable amount | No confirmed production request without an approved server tariff/quote. Approve distance/zone/weight/service fees and surcharge policy. |
| COD meaning and collected amount | “Cash on delivery” may refer to goods value, delivery charge, or both | Separate delivery price and collection amount fields; define what the driver collects, from whom, in what currency and how custody moves. |
| Commission, driver earnings, company settlement and reconciliation | Determines ledger accounts/liability/timing | Do not calculate/post any commission or settlement until finance/accounting owner defines rules and evidence. |
| Cancellation windows, fees, no-show and post-pickup failure | Determines transition eligibility/refund/ledger effects | Disable/limit unsupported cancellation action until actor/state/time rules and money effects approved. |
| Delivery proof: OTP, PIN, signature, photo or alternative | Privacy, support, accessibility and offline implications | No false delivery confirmation; choose an accessible proof and recovery/dispute flow. OTP provider is not assumed. |
| Driver acceptance and company reassignment policy | Changes task state and customer ETA | Decide whether driver must accept, decline deadline, consequences, reassignment authority and notification. |
| Identity verification/auth provider and recovery | SMS/phone may be unreachable or uneconomic | Verify real provider/coverage/cost; define fallback and manual pilot onboarding before self-registration. |
| Phone-number normalization/validation and contact disclosure | Local numbering policies and abuse risks | Configurable validator/provider adapter; never expose phone by default; approve when/how contact can be shared. |
| Legal basis, privacy notice, data retention/deletion | Addresses, phones, financial records, support and potential GPS are sensitive | No real-user launch until local legal review, consent/notice, purpose and retention schedules are approved. |
| GPS precision, cadence, retention, map/routing provider | Device/network/licensing and safety implications | No GPS in initial slice; text status remains. Approve provider coverage and on-device testing before Phase 8. |
| Support access and platform-admin identity | Privileged access can expose many tenants | Separate authentication, MFA/step-up, reason, time scope and audit; decide emergency/break-glass process. |
| Promotions, discount funding, plan entitlements and billing | Demo prices/coupons are not enforceable policy | No customer-facing real promo/paid plan until redemption limits/funder/terms/provider/legal are approved. |
| Operating timezone, holidays and local cutoff behavior | Affects quote, offer deadline, expiry, support | Store UTC; select configured IANA presentation timezone and schedule/holiday policy. |
| SLO, pilot load, network/device profiles, recovery objectives | Needed for deployment and test thresholds | Agree pilot concurrency, 2G/3G profile, notification delay, backup RPO/RTO, support coverage before launch. |
| Brand/font/image license | Production design and asset rights | Red/ivory is candidate only; confirm logo, Arabic type, image license/attribution and brand use. |
| Hosting/data residency/provider terms | Provider availability and legal compliance are uncertain | Verify region, reachability from intended areas, transfer rules, cost, support and restore before vendor choice. |

## 15. Architecture Decision Records

Detailed proposed ADRs are in `docs/adr/`. All are **Proposed** until this phase is approved. They contain context, problem, options, decision, rationale, trade-offs, consequences and migration implications. No ADR authorizes Phase 2 implementation by itself.

| ADR | Proposed decision | Key trade-off / status |
|---|---|---|
| 0001 | NestJS modular monolith; application/domain ports separated from infrastructure | Retains scaffold, limits operational complexity; module boundaries/contracts require tests. Proposed. |
| 0002 | PostgreSQL source of truth; composite tenant keys and forced RLS on applicable records; PostGIS only for approved spatial needs | Defense in depth; complex grant/admin worker policies require actual-role integration tests. Proposed. |
| 0003 | Separate merchant commerce order from Fulfillment delivery request; explicit minimal reference/grant boundary | Corrects first ERD's overloaded order; cross-context consistency needs versioned commands/events. Proposed. |
| 0004 | Server-owned lifecycle/offer/task state machines; co-committed audit/event/outbox; DB concurrency invariant | More DB constraints and retry operations; required for safe dispatch. Proposed. |
| 0005 | Web target: one Next.js application with role-scoped experiences; native-capable Android driver client only when supported behavior is specified | Migration cost from vanilla prototype; defer app scaffold to later approved phase. Proposed. |
| 0006 | Location is trip-only and deferred; no background-GPS claim or route history absent device/policy validation | Limits initial live map experience; protects privacy and avoids unreliable promises. Proposed. |
| 0007 | COD is tracked separately from fulfillment; immutable balanced ledger before financial launch | Finance rules remain unresolved; no demo settlement is promoted. Proposed. |
| 0008 | Provider ports with no selected vendor; fail gracefully and preserve text/COD mode | More adapters/contracts; actual operational availability and legal terms remain blockers. Proposed. |
| 0009 | REST + conditional polling initially; add SSE/live transport only on proven need | Higher update latency than WebSocket; simpler auth/reconnect and lower infrastructure cost. Proposed. |
| 0010 | Phone verification behind a replaceable adapter; web cookie/mobile secure-storage sessions as appropriate | Provider and recovery not chosen; no launch until local delivery/abuse requirements verified. Proposed. |

## 16. Reconciliation with `docs/architecture.md`

The prior document was an explicitly pending proposal and combined several incompatible assumptions. This Phase 1 specification resolves the proposal-level ambiguities as follows:

1. **Order/fulfillment ownership:** Fulfillment owns a `DeliveryRequest`; an optional merchant commerce order remains separately merchant-owned. No carrier receives a direct broad read grant to a commerce order/catalog/customer table.
2. **Company vs driver offer acceptance:** the marketplace offer targets a delivery company and an authorized company member decides it. Driver task acceptance is a separate decision after company assignment, if enabled by policy. The earlier route description saying a driver accepts the company offer is superseded.
3. **Lifecycle separation:** delivery fulfillment and merchant commerce order have separate state machines. `PREPARING`/`READY` are conditional fulfillment stages only when merchant prep belongs in the product flow; they do not make a standalone customer request a store order.
4. **Company award/grant:** a database-enforced single active award creates a scoped company grant. Driver assignment/task is company-owned and constrained to that grant. Partnerships never grant private customer/order access.
5. **Infrastructure:** PostgreSQL remains the durable source. Redis/BullMQ, Socket.IO, map vendors, SMS vendors, analytics vendors and billing remain optional/unselected; the proposed initial foundation uses DB outbox + worker and REST/polling. Redis is future-only if justified.
6. **Tenant isolation:** composite tenant keys and RLS remain a proposed control, but shared Fulfillment rows must also implement customer ownership and grant-scoped company access. Database roles, pools, workers and admin paths require validation before migration.
7. **Pricing and finance:** ILS minor units are a format requirement, not an approved tariff, commission or accounting policy. COD collection is separate from price, delivery, settlement and ledger.
8. **Delivery proof and GPS:** proof-of-delivery method is unresolved; live GPS is gated to Phase 8/device verification and no off-trip location. Persistent route history stays disabled unless a separate policy is approved.
9. **Phase gates:** this document aligns deliverables with Phase 0–12 in the Phase 0 audit and the master roadmap. Earlier condensed verification gate numbering is non-normative.

`docs/architecture.md` is retained as historical proposal material and marked accordingly; if this Phase 1 proposal is approved, the current specification and its ADRs become the normative architecture baseline. If not approved, revise the documents from review feedback before any implementation.

## 17. Phase 1 completion report

### A. Phase summary

Produced a product/architecture proposal that separates marketplace fulfillment from optional merchant commerce, defines actors/permission boundaries, user journeys, domain invariants, a conceptual data model, formal request/offer/task state machines, API/event semantics, threat controls, deployment topology, design-system tokens, provider gates, ADRs and explicit unresolved business decisions. No application code, schema, migrations, integrations or Phase 2 components were implemented.

### B. Files changed

- **Added:** `docs/phase-1-product-architecture.md` — this product/domain/security/API/deployment/design specification, reconciliation, decision log and completion report.
- **Added:** `docs/adr/0001-modular-monolith.md` — backend architecture decision.
- **Added:** `docs/adr/0002-postgresql-tenant-isolation.md` — data source, tenant keys and RLS decision.
- **Added:** `docs/adr/0003-fulfillment-boundary.md` — order/request and fulfillment grant boundary.
- **Added:** `docs/adr/0004-state-and-outbox.md` — state machine, concurrency, audit and event delivery decision.
- **Added:** `docs/adr/0005-client-platforms.md` — web/driver application direction and migration policy.
- **Added:** `docs/adr/0006-tracking-privacy.md` — trip-scoped location and deferral decision.
- **Added:** `docs/adr/0007-cod-ledger.md` — COD and immutable finance distinction.
- **Added:** `docs/adr/0008-provider-adapters.md` — provider integration and degraded mode decision.
- **Added:** `docs/adr/0009-api-transport.md` — REST/polling and live transport decision.
- **Added:** `docs/adr/0010-authentication-sessions.md` — provider-neutral identity/session decision.
- **Modified:** `docs/architecture.md` — add a status banner identifying it as historical pending proposal and pointing to the Phase 1 specification; retain its existing content.
- **Modified/removed application files:** none.

### C. Architecture changes

Documented a proposed replacement baseline only. No executable architecture or data model changed. The Phase 1 proposal supersedes earlier contradictions only if approved. Key proposed boundaries are Identity/Organizations, Directory, optional Merchant Commerce, Fulfillment, future Tracking, Finance, Notifications/Support, Governance/Audit and later Entitlements/Analytics.

### D. Tests

No application tests were run or changed in Phase 1 because this phase is specification/documentation-only and application source was not modified. Phase 0's verified baseline remains: `npm test` passed 9/9; `npm audit --omit=dev` reported 0 production dependency vulnerabilities. Docker-based database validation remains blocked because Docker is unavailable. Documentation link/format and whitespace checks will be run on the deliverables; they do not substitute for application tests.

### E. Security review

Specified default-deny authorization; account/membership/tenant distinction; resource/grant-scoped access; composite tenant references and applicable forced RLS; least-privilege runtime/migration/admin paths; secure session/OTP behavior; idempotent writes; DB transaction and concurrency invariants; sensitive data minimization; trip-scoped GPS; provider-safe event/push payloads; immutable financial records; and redacted telemetry. These controls are proposals, not implemented or penetration-tested. Actual RLS policies, role paths, provider controls and tenant isolation must pass database/security tests in later approved phases.

### F. Outstanding issues

The business, legal and operational decisions in §14 remain open, notably pilot scope, tariffs, COD custody, commissions/settlements, cancellation/refund rules, dispatch batch/deadline, proof of delivery, provider/phone feasibility, coverage zones/hours, privacy/retention, support elevation, hosting/data residency and pilot SLOs. The candidate token values still require contrast validation against actual interface components. ADRs remain proposed. No external provider has been verified.

### G. Future change risk

Choosing whether Talabi owns merchant commerce orders, approving the pricing/COD/accounting policy, finalizing company/driver authorization, testing RLS under actual pooled runtime roles, and selecting support/admin access paths are high-impact decisions. Changing these after persistent schema, finance entries or customer access grants are live would require migrations and possibly customer data remediation. Next.js/native clients, Redis, SSE, maps and auth provider remain proposed to avoid premature irreversible infrastructure choices.

### H. Acceptance criteria

| Criterion | Result |
|---|---|
| Product requirements and proposed pilot scope defined; unapproved features explicitly gated | **PASS** |
| Actors, organization/membership model and permission matrix documented | **PASS** |
| Primary customer, merchant, company, driver, support/admin journeys documented | **PASS** |
| Business invariants and bounded-context ownership documented | **PASS** |
| Conceptual ERD, tenant boundary and RLS target documented without creating schema | **PASS** |
| Delivery, company-offer and driver-task states/transitions and authorization documented | **PASS** |
| API and versioned event contracts documented; no endpoint implemented | **PASS** |
| Security/privacy/threat model, deployment topology, offline/provider degradation documented | **PASS** |
| Design-system baseline, accessibility and localization gates documented | **PASS** |
| Significant proposed decisions recorded as ADRs with required sections | **PASS** |
| Existing architecture conflicts reconciled and source document status clarified | **PASS** |
| Unresolved product/business/legal decisions explicitly identified | **PASS** |
| Application implementation, migrations, provider commitments or Phase 2 work started | **NOT IMPLEMENTED** (correctly out of scope) |
| Numeric financial/cancellation/provider/legal policy approved | **BLOCKED** (business/legal/operator decision required) |
| Design-token table uses valid draft values; contrast validation remains a later UI acceptance gate | **PASS** |

### I. Phase decision

**Phase 1 deliverables are complete and ready for review.** The proposed specification and ADRs remain pending your approval; they do not authorize implementation. No Phase 2 work will begin until you issue exactly **`APPROVE PHASE 2`**.
