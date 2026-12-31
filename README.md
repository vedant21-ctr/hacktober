# DecisionVault

> **Open Source Decision Intelligence and Knowledge Recovery**  
> Built as a personal open-source project for recovering architectural history from codebases.

---

> [!NOTE]
> **CURRENT STATUS: Early Development (Contract Freeze, Testing Infrastructure & Runnable Scaffolds)**  
> DecisionVault's data contracts, TypeScript types, Zod schemas, SQLite database structure with FTS5 triggers, Express server scaffold (`/api/status` live; deferred routes returning `501 NOT_IMPLEMENTED`), Next.js UI scaffold, and test suite are frozen and passing. End-to-end ingestion and live extraction pipelines are currently in progress. In offline/mock mode, the UI runs against frozen contract fixtures.

---

## Table of Contents

1. [The Problem](#1-the-problem)
2. [Why Undocumented Engineering Decisions Matter](#2-why-undocumented-engineering-decisions-matter)
3. [What DecisionVault Does](#3-what-decisionvault-does)
4. [How It Ingests Historical GitHub Discussions](#4-how-it-ingests-historical-github-discussions)
5. [How Accepted & Rejected Alternatives Are Recovered](#5-how-accepted--rejected-alternatives-are-recovered)
6. [How Original Evidence Is Verified (Evidence Lock)](#6-how-original-evidence-is-verified-evidence-lock)
7. [How Decisions Connect to Source Code](#7-how-decisions-connect-to-source-code)
8. [How Developers Receive Prior-Decision Warnings](#8-how-developers-receive-prior-decision-warnings)
9. [Technology Stack & Local Gemma Runtime](#9-technology-stack--local-gemma-runtime)
10. [Installation & Execution Guide](#10-installation--execution-guide)
11. [Project Documentation & Architecture Links](#11-project-documentation--architecture-links)
12. [Monorepo Layout](#12-monorepo-layout)
13. [License & Disclosures](#13-license--disclosures)

---

## 1. The Problem

**"Recover the engineering decisions nobody wrote down."**

Large-scale open-source and production codebases evolve across thousands of issues, pull requests, and discussion threads. While the final code is committed to Git, the architectural deliberations, trade-offs evaluated, rejected designs, and operational constraints that shaped the code remain scattered across closed threads.

---

## 2. Why Undocumented Engineering Decisions Matter

When engineering decisions are not formalized or are lost in discussion archives, teams run into recurring friction:

- **Relitigating Past Decisions:** Contributors continually open proposals or pull requests advocating designs that were debated and rejected years ago, forcing maintainers to re-explain the same technical reasons.
- **Lost Architectural Rationale:** Months or years after a design is implemented, original authors move on and engineers can no longer answer: _Why was this library selected? Why was this synchronous queue preferred over an event bus? Why was this specific constraint imposed?_
- **Accidental Regressions During Refactoring:** Developers modifying or modernizing code inadvertently remove safeguards or reintroduce architectural bottlenecks because the original constraint only lived in an old closed issue.
- **Wasted Engineering Effort:** Developers spend days writing code for proposals that conflict with unwritten operational or compatibility constraints.
