# Historical architecture proposal (retained for traceability)

> **Status:** Superseded as the active proposal by [`phase-1-product-architecture.md`](phase-1-product-architecture.md), which reconciles the domain, lifecycle, API and infrastructure conflicts below. This document is retained without deleting its original content. The Phase 1 specification and ADRs remain proposed pending review; no infrastructure or vendor commitment is implied.

The diagrams and contracts below are historical proposal material, not implementation evidence or the current normative specification.

## Scope and assumptions

The pilot supports independently registered delivery companies and stores, Android-first drivers, Arabic-first web and COD in ILS. A store order belongs to one store tenant and branch; a standalone delivery request belongs to the requesting customer and may initially have no provider. Drivers operate under an explicit company membership. See the revised marketplace boundary below. Pilot zones, capacity, SMS deliverability and retention policy are unconfirmed. Until approved, persistent route history is disabled, masked calling is not advertised, phone numbers are not shared by default, and the pilot is not opened to real users without a tested identity and contact path.

## C4 — System context

```mermaid
flowchart LR
  C[Customer] --> T[Talabati SaaS]
  M[Merchant operator] --> T
  D[Driver] --> T
  A[Platform administrator] --> T
  T --> N[Push and SMS providers]
  T --> G[Map and routing providers]
```

## C4 — Containers

```mermaid
flowchart LR
  W[Next.js customer and merchant PWA] -->|HTTPS and live events| API[NestJS modular monolith]
  D[React Native driver app] -->|HTTPS and live events| API
  A[Restricted admin web] --> API
  API -->|Tenant-scoped transactions| PG[(PostgreSQL with PostGIS)]
  API --> R[(Redis live state and pub/sub)]
  J[Worker: same codebase, separate process] --> PG
  J -->|BullMQ transient jobs| R
  J --> N[Push and SMS adapters]
  W --> G[Licensed tile endpoint]
  API --> H[Routing adapter]
```

## C4 — Backend components

```mermaid
flowchart LR
  HTTP[HTTP and Socket.IO adapters] --> I[Identity and Tenant]
  HTTP --> O[Ordering application]
  HTTP --> T[Tracking application]
  O --> C[Catalog checkout port]
  O --> P[Payments COD port]
  O --> B[(Transactional outbox)]
  B --> D[Dispatch offer and expiry handlers]
  B --> N[Notifications]
  B --> A[Analytics projections]
  B --> T
  D -->|Authorized commands| O
  T -->|Assignment and session authorization| O
  I --> L[Billing entitlement port]
```

Each context owns its schema and writes through application ports. Domain logic imports no NestJS, ORM or Redis dependencies. Modules exchange commands and versioned events, not writable ORM entities. Ordering co-commits the order, status event, idempotency receipt and outbox record. Poll workers claim outbox rows using leases; expired leases are reclaimable. Delivery is at least once: consumers deduplicate by event ID, projections apply aggregate versions in order, and clients resync from authoritative snapshots on gaps. External SMS delivery can still duplicate if a provider lacks idempotency; ambiguous sends require reconciliation rather than blind retries.

## Logical ERD

```mermaid
erDiagram
  TENANT ||--o{ MEMBERSHIP : grants
  USER_ACCOUNT ||--o{ MEMBERSHIP : holds
  TENANT ||--o{ BRANCH : owns
  BRANCH ||--o{ PRODUCT : lists
  BRANCH ||--o{ DELIVERY_ORDER : receives
  MEMBERSHIP ||--o{ DELIVERY_ORDER : places
  DELIVERY_ORDER ||--|{ ORDER_ITEM : contains
  DELIVERY_ORDER ||--o{ ORDER_EVENT : records
  DELIVERY_ORDER ||--o{ OFFER : receives
  MEMBERSHIP ||--o{ OFFER : receives
  DELIVERY_ORDER ||--o{ ASSIGNMENT : has
  MEMBERSHIP ||--o{ ASSIGNMENT : drives
  ASSIGNMENT ||--o| TRACKING_SESSION : authorizes
  TRACKING_SESSION ||--o{ LOCATION_SAMPLE : optionally_retains
  DELIVERY_ORDER ||--|| PAYMENT : settles
  TENANT ||--o{ OUTBOX_EVENT : scopes
  TENANT ||--o{ IDEMPOTENCY_RECEIPT : scopes
  TENANT ||--o{ AUDIT_EVENT : scopes
  TENANT ||--o{ SUBSCRIPTION : holds
```

All tenant-owned relations use `(tenant_id, id)` keys and composite foreign keys. User accounts are global and not tenant-queryable directly; memberships carry scoped role grants. Order items and delivery addresses are immutable checkout snapshots; monetary amounts are integer agorot. A partial unique index limits each order to one active assignment; the pilot also limits each driver to one active assignment per tenant, with an explicit active tenant context. Device availability is a short-lived heartbeat without GPS outside a trip. Initial dispatch ranks by zone and workload (optionally by voluntarily declared staging zone), not by off-trip GPS. Batching is deferred until route/privacy rules are approved.

## Order lifecycle

```mermaid
stateDiagram-v2
  [*] --> RECEIVED
  RECEIVED --> ACCEPTED: merchant accepts
  ACCEPTED --> PREPARING: merchant starts
  PREPARING --> READY: merchant marks ready
  READY --> PICKED_UP: assigned driver confirms pickup
  PICKED_UP --> EN_ROUTE: assigned driver starts delivery
  EN_ROUTE --> DELIVERED: assigned driver submits valid proof
  RECEIVED --> CANCELLED: merchant rejects or customer cancels
  ACCEPTED --> CANCELLED: merchant cancels with reason
  PREPARING --> CANCELLED: merchant cancels with reason
  READY --> CANCELLED: merchant cancels with reason
  PICKED_UP --> DELIVERY_EXCEPTION: driver reports failure
  EN_ROUTE --> DELIVERY_EXCEPTION: driver reports failure
  DELIVERY_EXCEPTION --> EN_ROUTE: authorized operator resumes
  DELIVERY_EXCEPTION --> CANCELLED: operator records resolution
  DELIVERED --> [*]
  CANCELLED --> [*]
```

Dispatch offers have their own lifecycle (`PENDING → ACCEPTED | DECLINED | EXPIRED | REVOKED`). A transaction locks the offer and order when accepting, checks server-side deadline and assignment constraints, revokes competing offers, and commits before acknowledging. Delayed jobs are hints; a database sweep recovers missed expirations. Manual assignment uses the same constraints and audits the operator. State commands require expected version, actor permissions and audit reason where applicable. Delivery exceptions pause tracking; resumption creates a new session epoch. OTP proof is distinct from login OTP, bound to the order, rate limited, and stored as a keyed digest with expiry. Photo proof is deferred until private media storage and retention are agreed.

## API contract — pilot

Base `/v1`, JSON, timestamps UTC ISO 8601, opaque IDs, coordinates WGS84. Tenant comes from verified host mapping or explicit `X-Tenant-ID`; reject mismatches. All scoped routes authorize the authenticated actor against tenant membership and resource ownership. Unauthorized cross-tenant resources return 404. Use `Idempotency-Key` for writes; key scope is tenant, actor and operation. Store the normalized request hash and committed response; reuse with different input returns 409. Clients do not silently retry beyond the documented receipt window (proposed 72 hours).

| Method and path | Request | Success and actor |
| --- | --- | --- |
| POST `/auth/otp/challenges` | `phone` (E.164) | 202, opaque `challengeId`; generic response, no account enumeration |
| POST `/auth/otp/verifications` | `challengeId`, `code` | 200, session and access token |
| POST `/auth/refresh` | Web: protected cookie; driver: secure storage token | 200, rotated session credentials |
| POST `/orders` | `branchId`, `items[{productId,quantity}]`, `address{landmark,description,pin?}`, `expectedTotalMinor`, `currency: ILS`, `paymentMethod: COD` | 201, `orderId,status,version,totalMinor`; customer |
| GET `/orders/{id}` | Optional `If-None-Match` | 200 snapshot or 304; resource-authorized actor |
| POST `/orders/{id}/transitions` | `expectedVersion`, `targetStatus`, optional `reason`, `deliveryCode` when delivering | 200, updated snapshot; transition-specific actor |
| PUT `/drivers/me/availability` | `available`, optional `zoneId` | 200, `available,expiresAt`; driver |
| POST `/offers/{id}/decision` | `decision: ACCEPT or DECLINE` | 200, offer outcome and assignment ID on accept; offered driver |
| POST `/orders/{id}/assignments` | `driverId`, `expectedVersion`, `reason` | 201, assignment; authorized merchant/operator |
| POST `/orders/{id}/tracking/positions` | `sessionId,seq,capturedAt,lat,lon,accuracyM` | 204, accepted or duplicate; assigned driver only |
| GET `/orders/{id}/tracking` | Optional `If-None-Match` | 200, `sessionState,lastPosition,route,etaSeconds,serverTime`, or 304; position/route/ETA nullable |
| GET `/orders/{id}/events` | SSE, optional `Last-Event-ID` | 200 stream; authorized subscriber |

Errors use `application/problem+json` with `type,title,status,code,requestId` and safe validation details. Use 409 for version, price, stock or offer conflicts; 422 for invalid coordinates or transition input; 429 with `Retry-After`. Exact schemas and generated OpenAPI are implementation deliverables, not yet implemented. Socket.IO subscriptions are server-authorized (`order.subscribe`, `merchant.orders.subscribe`); events carry `eventId,type,orderId,version,occurredAt`. Position events use session epoch and sequence instead of order version. SSE resumes durable order events when retained; otherwise fetch snapshot. Polling uses ETags, adaptive backoff and visibility checks. Web SSE uses same-origin session cookies, never access tokens in query strings. The merchant also receives a scoped queue snapshot when reconnecting; sound is enabled after a user gesture.

## Tracking and intermittent networks

- Start tracking only at `EN_ROUTE` for the current assignment. Every write and subscribe validates the tenant, actor, assignment and current session; Redis is not an authorization source. Session IDs are epoch-specific so queued positions from a completed trip cannot revive it. Terminal transitions invalidate the session in the order transaction; readers and fan-out consult authoritative session state, clear the UI and evict cached coordinates on revocation. A screen that loses connectivity cannot learn of delivery instantly: clear its cached marker after a short freshness deadline and never persist it in the service worker.
- Validate coordinate ranges, freshness, accuracy, monotonic sequence and physically implausible jumps relative to elapsed time and uncertainty. Treat unusual readings as low confidence rather than misconduct. Keep only the newest eligible queued point, with a short expiry; on reconnect prefer a fresh GPS fix. Use geolocation every 5–10 seconds while moving when OS and network allow, easing battery use when stationary; stop foreground/background tracking immediately when the driver ends a trip locally, even offline. Server-side tracking leases expire if updates stop.
- Redis stores last position with short TTL and fans out ephemeral data. Use a monotonic update per session; replay is snapshot-based, not Redis Pub/Sub history. Keep historical sampling disabled pending approval; when enabled use PostGIS, tenant scoping, a retention job and narrowly audited access. Logs, traces, push payloads and error monitoring exclude coordinates and proof secrets. Initial ETA uses routing when available; display no ETA when uncertain rather than presenting a straight-line estimate as a road ETA.
- Cache the app shell and public tenant catalog scoped by tenant and locale; use IndexedDB for the draft and action queue, separated by account and tenant and cleared at logout. Replay on foreground/reconnect without assuming Background Sync support; retry transient failures with jitter, pause on auth expiry, and ask for confirmation on price changes. Never cache authenticated tracking responses. Lazy-load maps, serve lightweight catalog images and support text-only status. Keep licensed tile caches bounded; do not bulk-download public OSM tiles. Use logical CSS properties, Arabic/English message catalogs, locale-aware ILS formatting, accessible status text, dark mode and reduced motion.
- Landmark, description and optional pin are captured separately. A customer may reuse or correct their own saved delivery location; do not infer or share another customer's address from driver history.

## Architecture decision records

| ADR | Decision | Alternative and trade-off |
| --- | --- | --- |
| 001 | NestJS modular monolith with a separate worker, Next.js PWA and React Native driver app | Microservices increase operational cost. A driver PWA is cheaper but cannot promise locked-screen GPS. Native OS restrictions and battery use still require field validation. |
| 002 | Shared PostgreSQL with forced RLS and composite tenant keys | Database per tenant offers stronger physical isolation but adds provisioning overhead. Use transaction-local tenant context set by trusted application code; runtime role is neither owner nor `BYPASSRLS`. Migration, platform administration and worker discovery use separate least-privilege paths; worker operations run in per-tenant transactions. |
| 003 | Order state machine, database outbox and idempotency receipts | Direct publication is simpler but can lose events between commit and publish. The outbox needs monitoring, deduplication and replay. Redis/BullMQ is not the source of truth. |
| 004 | Socket.IO, SSE and conditional polling; ephemeral location first | Polling-only wastes requests; WebSocket-only degrades poorly behind proxies. Three transports need contract parity and reconnection tests. |
| 005 | Lazy MapLibre with licensed OSM-derived tiles and external routing behind a port | Public tile servers are not an offline distribution service; operating tiles/routing increases cost. A text-only mode remains usable without either. |
| 006 | COD provider port with a separate ledger and explicit reconciliation | Do not equate delivery with cash settlement. Wallet adapters later introduce asynchronous outcomes, webhook verification and reconciliation. |
| 007 | SMS OTP behind a provider port; short JWT access and rotating refresh credentials | Delivery and masking are launch dependencies only if required for the chosen pilot. Refresh token reuse revokes the family; rate-limit by account identifier, IP and tenant; use secure cookies with CSRF protection on web and secure storage on mobile. |

Use validated inputs, TLS, narrowly scoped RBAC, encrypted sensitive fields with managed keys, secrets injected at deployment, dependency scanning and redacted structured telemetry. Tenant plan features are enforced server-side in Billing; Analytics consumes scoped projections rather than reading raw location. Platform admin access is separately authenticated, narrowly authorized and audited. Use OpenTelemetry metrics/traces and configure Sentry scrubbing before enabling collection.

## Verification and rollout gates

- Phase 2: establish tooling, module boundaries, local PostgreSQL/PostGIS and Redis, migration roles, Docker development setup and a minimal health endpoint.
- Phase 3: vertical slice with real database-backed ordering, assignment and bounded live map tracking. Validate on-device background behavior before claiming support.
- Phase 4: incrementally deliver merchant catalog/inventory and operations, settlement and notifications, then platform controls and optional features behind entitlements. Confirm SMS, tile and hosting providers before depending on them.
- Phase 5: GitHub Actions gates for lint, types, unit, database integration and browser E2E; deploy only after migration rehearsal, rollback/runbook review and load tests. Track outbox lag, dispatch expiry, update age and reconnect rate without personal data.
- Unit-test all allowed and forbidden transitions, duplicate writes and GPS validation. Integration-test concurrent offer acceptance, process crashes between commit and publish, reconnect and terminal tracking revocation. Exercise RLS as the runtime role with two tenants, absent or mismatched tenant context, API/stream access, composite-key writes and connection reuse. Acceptance is zero observed unauthorized disclosures in the suite; tests do not prove absence of every leak.
- Measure p95 order commit-to-merchant-render below 2 s for connected clients, and capture-to-client-render below 3 s for eligible live points on an agreed 3G profile. Report sample cadence, stale-point rate and offline time separately so exclusions cannot hide a poor experience. On an agreed 2G profile, test warm catalog browsing, offline checkout recovery without duplicates, and text tracking without tiles. Fix device models, RTT, loss, bandwidth and target concurrency with pilot operators before interpreting benchmark results.


## ADR 008 — Company marketplace and explicit fulfillment grants

This decision supersedes the store-only dispatch assumptions and order-scoped assignment relationships in the original pilot diagrams. Ordering owns commerce orders; Fulfillment owns standalone and store-originated delivery requests. A company registers independently, verifies its operator, publishes coverage, hours and service availability, and manages drivers. Store operators discover companies by public business profile and request a partnership or contact them through a platform inbox. Partnerships can govern rates and dispatch priority but never grant access to customer records.

```mermaid
flowchart LR
  Customer -->|Pickup and drop-off| Request[Delivery request]
  Store -->|Order fulfillment| Request
  Request --> Match[Eligibility and ranking]
  Profiles[Public company coverage and availability] --> Match
  Match --> Offer[Expiring company offer]
  Offer -->|Accept atomically| Grant[Scoped fulfillment assignment]
  Grant --> Driver[Company assigns driver]
  Driver --> Tracking[Trip-scoped tracking]
  Store -->|Business inquiry or partnership| Company
```

For standalone delivery require both a pickup and destination (allow destination-only browsing, not dispatch). Rank companies that cover both endpoints and can accept work, first using pickup proximity to declared hubs or staging zones, then availability, expected pickup time, and load. Support manual selection and show the customer that proximity is approximate. Never collect off-trip driver GPS to rank companies. Allow store orders to prefer a contracted provider. Notify the highest-ranked eligible company through its authenticated inbox and optional push; expire unanswered offers server-side and advance to the next candidate. Use a single active award per request and transactional locks to resolve acceptance races. The company assigns its own eligible driver; rejection or handoff revokes the old grant before a new award. A platform coordinator may resolve exceptions with a recorded reason.

Logical additions: `company_profile`, `company_service_zone`, `store_company_partnership`, `delivery_request`, `company_offer`, `fulfillment_grant`, and `driver_assignment`. A request has exactly one origin: standalone customer or a store order reference. An offer references one request and company, and a grant references the winning offer. Provider-side rows retain `company_tenant_id`; store orders retain `store_tenant_id`. The shared request boundary uses resource membership/grant policies, not blanket policies allowing companies to read across tenants. Store-linked ordering commands are explicit and versioned. Before award, offer views expose only coarse zones, service type and necessary quote inputs. After award, authorized company dispatchers and the assigned driver receive minimal address and contact details, never the store's private catalog/customer history or a direct read grant to order tables. Revocation cuts API and live access; record and audit grants and never place addresses in push notifications. Company staff cannot subscribe to a different company's offers, even if both serve a common store.

Contract extensions to implement in subsequent phases: `POST /delivery-companies` provisions a company membership; `GET /delivery-companies` returns public service profiles; `POST /delivery-requests` accepts standalone pickups/drop-offs or a store order reference; `POST /company-offers/{id}/decision` accepts or declines at company scope; `POST /delivery-requests/{id}/driver-assignments` assigns a company driver strictly under the active grant. `POST /store-company-inquiries` routes business contact without sharing order data. Sensitive commands require idempotency keys. Pilot scope is scheduling and execution of a single company per request; bidding, multi-leg transport and cross-company cash reconciliation are deferred.
