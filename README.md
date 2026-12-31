# DecisionVault

**Engineering Decision Intelligence & Knowledge Recovery**

![License](https://img.shields.io/badge/license-MIT-blue)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![SQLite](https://img.shields.io/badge/SQLite-FTS5-003B57)
![Ollama](https://img.shields.io/badge/Ollama-local%20AI-white)

DecisionVault recovers architectural decisions from GitHub discussions, links them to source evidence and code files, and helps engineers assess whether historical constraints still hold.

## Why it exists

Engineering rationale is often scattered across issues, pull requests and discussion threads. When the original context disappears, teams can relitigate rejected designs or introduce changes that conflict with historical constraints.

DecisionVault provides a searchable, evidence-oriented view of that engineering history.

## What it provides

- Repository ingestion and decision extraction jobs
- FTS5-backed decision search and filtering
- Decision dossiers with alternatives, evidence and relationships
- Source and code-file mappings
- Chronological decision timelines
- Evidence verification status and source links
- Proposal, PR and diff prior-art analysis
- Reopen Radar condition checks
- Grounded Ask Assistant responses
- Benchmark case execution and result review
- SQLite, Express, Ollama and database health status
- Fictional demo repository seeding and reset controls

## Screenshots

| Overview | System Status |
|---|---|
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

Evidence verification is deterministic: normalized exact matches are marked exact, sufficiently similar fuzzy matches are marked approximate, and quotes that cannot be substantiated remain unverified. The local LLM assists extraction and synthesis; it does not guarantee hallucination-free output.

## Technology stack

| Area | Technology |
|---|---|
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS |
| Backend | Node.js, Express, TypeScript, Zod |
| Storage | SQLite with FTS5 |
| Local AI | Ollama, Gemma 4 E4B |
| Testing | Vitest, Playwright |
| Package layout | npm workspaces |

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

Prerequisites: Node.js 20 or newer, npm 10 or newer, and optionally Ollama for live inference.

```bash
git clone https://github.com/vedant21-ctr/hacktober.git
cd hacktober
npm ci
npm run build --workspace=@decisionvault/shared
cp .env.example .env
npm run dev
```

Open <http://localhost:3000>. The API runs on <http://localhost:4000>.

## Environment variables

| Variable | Purpose | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Frontend API base URL | Same origin |
| `NEXT_PUBLIC_API_MODE` | Set to `mock` for frozen contract fixtures | Live API |
| `LLM_MODE` | Extraction inference mode | `replay` |
| `OLLAMA_URL` | Local Ollama base URL | `http://localhost:11434` |
| `OLLAMA_MODEL` | Local model name | `gemma4:e4b` |

Example model setup:

```bash
ollama pull gemma4:e4b
ollama serve
```

## Demo walkthrough

1. Open `/import`.
2. Seed the fictional `acme-inc/payment-service` demo repository.
3. Confirm that demo data is clearly identified as fictional.
4. Explore `/decisions`, `/code`, `/relationships`, `/timeline`, `/evidence` and `/radar`.
5. Use `/sandbox` or `/prior-art` to test proposal analysis.
6. Reset demo data only after confirming the reset dialog.

## Available commands

```bash
npm run dev
npm run build
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run seed:demo
```

## Testing

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

Playwright also requires its browser runtime:

```bash
npx playwright install
```

## Current limitations

- Live GitHub ingestion and extraction depend on network access and available API credentials or limits.
- Local Ollama inference depends on a compatible installed model and runtime.
- Evidence verification reduces unsupported claims but is not a guarantee of factual completeness.
- Some optional endpoints may depend on successful data extraction or repository mappings.
- Replay and demo modes do not represent newly evaluated live repository performance.

## Contributing

1. Create a focused branch.
2. Keep shared API changes synchronized with Zod contracts and server handlers.
3. Add or update relevant Vitest coverage.
4. Run typecheck, lint, tests and build before submitting.
5. Do not commit secrets or environment-specific database files.

## Team

Team **Glitch**

- Vedant Satbhai
- Prajjwal Tripathi
- Hrishabh Prajapati
- Adil Mirza

Development assistance disclosure: AI-assisted pair programming was used during implementation.

## License

DecisionVault is released under the [MIT License](LICENSE).
