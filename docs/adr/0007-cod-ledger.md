# ADR 0007 — COD and immutable financial records

- **Status:** Proposed (Phase 1; pending approval)
- **Date:** 2026-12-19
- **Context:** The prototype asks for a COD amount and toggles a local `settledAt` timestamp. No pricing, ledger, custody, commission or settlement policy is approved.
- **Problem:** Prevent fulfillment completion from being confused with cash collection, company settlement, driver earnings or platform revenue.
- **Options considered:** (1) Mutable order totals/status flags; (2) immutable integer-minor-unit financial journal with explicit business events, balanced entries, reversal/adjustment and reconciliation; (3) defer all financial records until policies are approved.
- **Decision:** COD-only operation is a pilot candidate, not yet a confirmed policy. Before financial launch, use a separate immutable ledger with explicit currency/minor units and balanced postings. Model delivery price, COD collection amount, collection evidence, driver custody, company settlement, platform commission, refunds and corrections distinctly. Corrections create reversals/adjustments; no silent overwrites. Do not infer any posting from `DELIVERED`.
- **Reason:** Traceable financial liabilities and reconciliation cannot be represented by mutable UI flags. Integer units avoid floating-point accounting errors.
- **Trade-offs:** Requires accounting-owned chart of accounts, custody policy, reconciliation workflows and additional testing. Full ledger work is deferred until business policy is approved.
- **Consequences:** Phase 1 makes no commission, earnings, fee, tax, settlement-period or refund assumption. No demo balance/settlement is production functionality. Electronic payments remain optional future adapters.
- **Migration implications:** Existing local COD values are fictitious and not importable. Ledger schema must be designed before live collection, company settlement or paid-provider launch; later corrections are additive entries.
