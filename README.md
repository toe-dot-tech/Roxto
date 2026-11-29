# PatchForge

**Reproducible software-engineering challenges, patch verification, and evaluation.**

PatchForge is an open-source engineering workbench for creating realistic code tasks, reproducing defects, submitting patches, and evaluating solutions with deterministic tests and resource-aware execution.

> Status: early development. The first milestone establishes the product contract and safe local development workflow. Execution of untrusted submissions is deliberately disabled until the isolated runner is implemented and security-reviewed.

## Product goals

- Model bug-fix, feature, refactoring, and performance tasks as versioned challenge specifications.
- Run deterministic verification against pinned fixtures and explicit resource budgets.
- Preserve submission, evaluation, and benchmark provenance.
- Compare human- and AI-produced patches without trusting self-reported results.
- Make every result inspectable: inputs, environment, test output, timings, and verifier version.

## Architecture

| Package | Responsibility |
| --- | --- |
| `apps/web` | Next.js engineering workspace and challenge explorer |
| `apps/api` | TypeScript HTTP API and orchestration |
| `services/evaluator` | Python evaluation contracts and deterministic scoring |
| `packages/contracts` | Shared schemas and API contracts |
| `packages/challenge-kit` | Challenge authoring and validation |
| `infra` | Local development and deployment configuration |

## Safety model

PatchForge must never execute untrusted code in the API process. The evaluator initially supports metadata validation and fixture-based checks only. A future execution worker must use a disposable sandbox, non-root identity, read-only base filesystem, bounded CPU/memory/time, no ambient credentials, restricted networking, and explicit cleanup. Do not expose a public submission endpoint that executes arbitrary code until those controls are implemented and tested.

## Development

The initial milestone is being built in small, reviewable increments. See [docs/architecture/overview.md](docs/architecture/overview.md), [CONTRIBUTING.md](CONTRIBUTING.md), and [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).
