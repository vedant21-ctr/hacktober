# DecisionVault

> **Open Source Decision Intelligence and Knowledge Recovery**
> A personal open-source project for recovering architectural history from codebases, maintained with contributions from Team Glitch.

![License](https://img.shields.io/badge/license-MIT-blue)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![SQLite](https://img.shields.io/badge/SQLite-FTS5-003B57)
![Ollama](https://img.shields.io/badge/Ollama-local%20AI-white)

DecisionVault recovers architectural decisions from GitHub discussions, links them to source evidence and code files, and helps engineers assess whether historical constraints still hold.

> [!NOTE]
> **Project status: Early development.** Shared API contracts, TypeScript and Zod schemas, the SQLite/FTS5 database, runnable Express and Next.js applications, and automated tests provide the current foundation. Some operations or provider integrations may remain unavailable or return `501 NOT_IMPLEMENTED`. Offline mock mode uses frozen contract fixtures.

## Contents

- [The problem](#the-problem)
- [Why engineering decisions matter](#why-engineering-decisions-matter)
- [What DecisionVault provides](#what-decisionvault-provides)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Installation](#installation)
- [Environment variables](#environment-variables)
- [Local AI setup](#local-ai-setup)
- [Demo walkthrough](#demo-walkthrough)
- [My Workspace](#my-workspace)
- [ADR Studio](#adr-studio)
- [Commands and testing](#commands-and-testing)
- [Current limitations](#current-limitations)
- [Contributing](#contributing)
- [Team and development credits](#team-and-development-credits)
- [License](#license)

## The problem

**Recover the engineering decisions nobody wrote down.**

Large open-source and production codebases evolve through issues, pull requests and discussion threads. The code that ships captures the result, while the architectural deliberations, trade-offs, rejected designs and operational constraints behind it can remain scattered across closed discussions.

## Why engineering decisions matter

When engineering decisions are lost in discussion archives, teams face recurring costs:

- **Relitigating past decisions:** Contributors propose designs that maintainers debated and rejected, requiring the same technical explanations again.
- **Lost architectural rationale:** Engineers can no longer answer why a library was selected, a queue was designed synchronously, or a constraint was imposed.
- **Accidental regressions:** Refactoring can remove safeguards or reintroduce architectural bottlenecks when their rationale lived only in an old issue.
- **Wasted engineering effort:** Proposals can conflict with operational or compatibility constraints that were never captured in the code.

DecisionVault provides a searchable, evidence-oriented view of that engineering history.

## What DecisionVault provides

- Repository ingestion and decision extraction jobs
- FTS5-backed decision search and filtering
- Decision dossiers with alternatives, evidence and relationships
- Decision Comparison Studio for comparing two or three recovered decisions side by side, with source-linked Markdown export
- My Workspace for browser-local bookmarks, collections, personal notes, recently viewed decisions and JSON/Markdown exports
- ADR Studio for deterministic, editable architecture decision records and Markdown, PDF and JSON exports
- Source and code-file mappings
- Chronological decision timelines
- Evidence verification status and original source links
- Proposal, PR and diff prior-art analysis
- Reopen Radar condition checks
- Ask Assistant responses grounded in recovered records
- Benchmark case execution and result review
- SQLite, Express, Ollama and database health status
- Clearly identified fictional demo repository seeding and reset controls

Evidence verification is deterministic: normalized exact matches are classified as exact, sufficiently similar fuzzy matches as approximate, and quotes that cannot be substantiated remain unverified. The local LLM assists extraction and synthesis; it does not guarantee hallucination-free output.

## Screenshots

| Overview                                                  | System Status                                     |
| --------------------------------------------------------- | ------------------------------------------------- |
| ![DecisionVault overview](docs/screenshots/home_page.png) | ![System status](docs/screenshots/api_status.png) |

Additional UI captures are available in [`docs/screenshots/`](docs/screenshots/).

## Architecture

```mermaid
flowchart LR
    G[GitHub repository discussions] --> I[Express ingestion jobs]
    I --> DB[(SQLite + FTS5)]
    I --> E[Gemma extraction via Ollama]
    E --> V[Deterministic Evidence Lock]
    V --> DB
    DB --> API[Typed Express API]
    API --> UI[Next.js engineering workspace]
    API --> C[Code and relationship mappings]
    API --> R[Reopen Radar probes]
```

## Technology stack

| Area               | Technology                                          |
| ------------------ | --------------------------------------------------- |
| Frontend           | Next.js App Router, React, TypeScript, Tailwind CSS |
| Backend            | Node.js, Express, TypeScript, Zod                   |
| Storage and search | SQLite with FTS5                                    |
| Local AI           | Ollama, Gemma 4 E4B                                 |
| Testing            | Vitest, Playwright                                  |
| Package layout     | npm workspaces                                      |

## Project structure

```text
apps/web/       Next.js frontend
server/         Express API and background jobs
shared/         Shared Zod schemas and TypeScript contracts
tests/          Vitest contract and integration tests
e2e/            Playwright browser tests
fixtures/       Shared API fixtures
docs/           Architecture and project documentation
```

## Installation

Prerequisites: Node.js 20 or newer, npm 10 or newer, and optionally Ollama for local inference.

```bash
git clone https://github.com/vedant21-ctr/hacktober.git
cd hacktober
npm ci
npm run build --workspace=@decisionvault/shared
cp .env.example .env
npm run dev
```

Open <http://localhost:3000>. The Express API runs on <http://localhost:4000>.

## Environment variables

| Variable               | Purpose                                       | Default                  |
| ---------------------- | --------------------------------------------- | ------------------------ |
| `NEXT_PUBLIC_API_URL`  | Frontend API base URL                         | Same origin              |
| `NEXT_PUBLIC_API_MODE` | Set to `mock` to use frozen contract fixtures | Live API                 |
| `LLM_MODE`             | Inference mode                                | `replay`                 |
| `OLLAMA_URL`           | Ollama base URL                               | `http://localhost:11434` |
| `OLLAMA_MODEL`         | Local model name                              | `gemma4:e4b`             |

## Local AI setup

Ollama is optional for development and replay workflows. For local model inference, install Ollama, then run:

```bash
ollama pull gemma4:e4b
ollama serve
```

## Demo walkthrough

1. Open `/import`.
2. Seed the fictional `acme-inc/payment-service` demo repository.
3. Confirm that demo data is identified as fictional.
4. Explore `/decisions`, `/compare`, `/workspace`, `/code`, `/relationships`, `/timeline`, `/evidence` and `/radar`. In Decision Comparison Studio, choose a repository, search for two or three decisions, and compare their recovered status, confidence, evidence verification, alternatives, constraints and linked files. Export the comparison as Markdown.
5. Use `/sandbox` or `/prior-art` to test proposal analysis.
6. Reset demo data only after confirming the reset action.

## ADR Studio

ADR Studio creates an editable Architecture Decision Record from an existing recovered decision. Open `/adr-studio`, choose a repository and decision, adjust the title and document sections, then select **Generate ADR**. From a decision detail page, use **Generate ADR** to open the workspace with that decision selected.

The document is generated deterministically from the decision detail API; ADR Studio does not use AI or add inferred rationale. Recovered summaries and extracted conditions are labelled as such, only stored verified quotations receive a verified badge, and undocumented dates, consequences, evidence or code mappings are called out instead of fabricated. Editing Markdown is local to the draft and never changes the recovered decision or its evidence. Use **Reset** to confirm and discard local edits.

Use the export controls to download `.md`, `.pdf` (with source links), or `.json` (including decision metadata and separately classified verified and unverified evidence). Filenames include the ADR identifier and a title slug.

The [generated ADR example](docs/examples/ADR-0001-postgresql-for-acid-transaction-isolation.md) was produced from decision #1 in the fictional `acme-inc/payment-service` demo repository using the same deterministic generator.

## My Workspace

Open `/workspace` to review saved decisions, create named collections, add personal notes, search and filter saved records, and export saved decision details and notes as JSON or Markdown. Decisions can be bookmarked from Decision Explorer or their detail pages. Recently viewed records are added only when a decision detail successfully loads through normal navigation; mock fixtures and search results are not recorded as visits.

My Workspace is **browser-local, not a synchronized personal account**. Only saved decision IDs, collection membership, personal notes and recent-visit timestamps are stored in this browser's `localStorage`; recovered decisions and evidence continue to come from the DecisionVault API. Personal notes are exported and displayed separately from recovered decision text and verified evidence. Browser-local workspace data is not available on other browsers or devices and can be removed by clearing this site's storage.

## Commands and testing

```bash
npm run dev
npm run build
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run seed:demo
```

Playwright requires its browser runtime:

```bash
npx playwright install
```

## Current limitations

- Live GitHub ingestion and extraction depend on network access and applicable API limits.
- Local Ollama inference depends on a compatible installed model and runtime.
- Evidence verification helps assess whether a claim matches source text; it does not guarantee factual completeness.
- Optional endpoints may depend on successful data extraction, repository mappings or provider support.
- Replay and fictional demo data do not represent newly evaluated live repository performance.

## Contributing

1. Create a focused branch.
2. Keep shared API changes synchronized with Zod contracts and server handlers.
3. Add or update relevant Vitest coverage.
4. Run typecheck, lint, tests and build before submitting.
5. Do not commit secrets or environment-specific database files.

## Team and development credits

DecisionVault is maintained as an open-source project by its project owner, with contributions from Team **Glitch**:

- Vedant Satbhai
- Prajjwal Tripathi
- Hrishabh Prajapati
- Adil Mirza

Development assistance disclosure: AI-assisted pair programming was used during implementation.

## License

DecisionVault is released under the [MIT License](LICENSE).
