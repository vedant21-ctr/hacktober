# ADR-0001: PostgreSQL for ACID Transaction Isolation

- **Status:** accepted
- **Date:** 2026-03-15
- **Recovered decision:** [#1 — PostgreSQL for ACID Transaction Isolation](/decisions/1)
- **Original discussion:** [[Fictional Demo] Architecture: Primary datastore selection for payment ledger and charges](https://github.com/acme-inc/payment-service/issues/101)

## Context and problem statement

> **Recovered summary — generated from extracted decision data; not a verbatim source statement.**
> Adopted PostgreSQL with SERIALIZABLE transaction isolation for all balance and ledger state to prevent phantom writes and duplicate charges.

## Decision

The recovered record marks the decision as **accepted** and identifies the following chosen approach:

### PostgreSQL with strict SERIALIZABLE isolation

Relational database engine with strict serializability and row-level locking.

**Recovered rationale — not separately evidence-verified:** Guarantees strict linear consistency and multi-table atomic updates for financial records.

## Alternatives considered

Alternatives and rationales below are extracted from the recovered record; consult linked source evidence for verification.

### Chosen

- **PostgreSQL with strict SERIALIZABLE isolation:** Relational database engine with strict serializability and row-level locking.

### Rejected

- **MongoDB document store:** NoSQL document database with sharded horizontal scaling.
  - Reason: MongoDB lacks multi-document cross-collection ACID guarantees at our scale, risking phantom double-spend writes during high-concurrency race conditions.
  - Reason category: maintenance

## Consequences and trade-offs

Consequences and trade-offs are not separately documented in the recovered decision record.

## Technical constraints

Recovered conditions are listed as extracted; they are not evidence-verified unless supported in the evidence section.

- **performance · PostgreSQL with strict SERIALIZABLE isolation:** Transaction volume must remain under 10,000 writes/sec to maintain single-node ACID guarantees (probe: `none`)

## Related code files

- `src/db/connection.ts` · mentioned — Database pool connection configuration
- `src/db/schema.sql` · mentioned — Primary schema definition file mentioned in datastore RFC

## Confidence

**95%** (computed in the recovered record).

## Supporting evidence

Verification badges reflect the stored Evidence Lock result. Extracted summaries and conditions above are not verbatim quotations.

### Verified quotations

#### [E-0001] Verified evidence

> MongoDB lacks multi-document cross-collection ACID guarantees at our scale, risking phantom double-spend writes during high-concurrency race conditions.

- Verification: Verified · exact match · 100% match
- Author: bob-backend (member)
- Recorded: 2026-03-15
- Source: [Open original discussion](https://github.com/acme-inc/payment-service/issues/101#issuecomment-101-2)

---

Generated deterministically by DecisionVault ADR Studio from recovered decision #1.
