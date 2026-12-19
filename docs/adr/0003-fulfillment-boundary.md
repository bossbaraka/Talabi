# ADR 0003 — Separate commerce orders from delivery fulfillment

- **Status:** Proposed (Phase 1; pending approval)
- **Date:** 2026-12-19
- **Context:** Earlier diagrams treated `DELIVERY_ORDER` as both a merchant commerce order and a carrier dispatch object. ADR 008 in the prior proposal later added a separate delivery request and fulfillment grant. The prototype has no persistent model.
- **Problem:** Define ownership and privacy when a customer or store asks an independent company to deliver something.
- **Options considered:** (1) One cross-tenant order aggregate; (2) Fulfillment request as a distinct aggregate with customer/merchant origin and a minimal commerce reference; (3) Require all merchant commerce/catalog data to live in Talabi.
- **Decision:** Fulfillment owns a `DeliveryRequest`, company offers, award, explicit fulfillment grant, driver task and delivery lifecycle. If Talabi later owns merchant commerce orders, Ordering remains a separate merchant-owned context and references fulfillment through explicit versioned commands/events. The pilot proposal permits a merchant-owned opaque/external order reference without a direct carrier read grant. Partnerships do not grant customer/order access.
- **Reason:** Preserves resource ownership, supports standalone delivery, and minimizes exposure of merchant/customer data to carriers.
- **Trade-offs:** Cross-context status synchronization and references require explicit contracts; merchant users may see a restricted fulfillment projection rather than order internals. If Talabi later adds commerce, an integration slice is required.
- **Consequences:** API and schema separate source origin, owner, fulfillment grant and commerce references. Before award, offers use coarse quote/area fields; after award, scoped details are authorized. Company decision is made by an authorized company member; driver-task decision is a separate workflow.
- **Migration implications:** There is no persistent order schema to migrate. The browser demo is not an import source. Phase 2/3 must implement the approved resource boundary before production data is introduced.
