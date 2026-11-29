# PatchForge

**A reproducible software-engineering workbench for code challenges, patch review, and evaluation.**

PatchForge gives developers realistic bug-fix, feature, hardening, and refactoring tasks; a place to inspect task requirements; a patch-submission workflow; and technical discussion tied to each challenge.

> **Current milestone:** challenge catalog, task workspace, patch intake, submission history, and challenge discussions are implemented. Candidate code execution and real test-suite evaluation are intentionally disabled until a separately isolated runner is built and reviewed.

## Developer experience

- Search and filter engineering challenges by language and difficulty.
- Read task context, acceptance guidance, and clone instructions.
- Copy a Git clone command and work in the repository locally.
- Paste a unified Git diff into the patch workspace.
- Receive bounded intake checks for patch size, diff headers, obvious unsafe paths, and text payloads.
- Inspect submission history and individual intake reports.
- Discuss implementation approaches with other developers.

## Stack

| Area | Technology |
| --- | --- |
| Web | Next.js 15, React 19, TypeScript |
| UI | Tailwind CSS, responsive custom component system |
| API | Next.js route handlers, Zod validation |
| Persistence | SQLite via better-sqlite3 |
| Evaluator contracts | Python 3.11+ |
| Shared contracts | Strict TypeScript |
| CI | GitHub Actions |

## Run locally

Requirements: Node.js 20.9+ and npm 10+.

```bash
git clone --branch milestone/developer-workspace --single-branch https://github.com/toe-dot-tech/Roxto.git
cd Roxto
npm install
npm run dev
```

Open http://localhost:3000. The challenge workspace currently lives on the `milestone/developer-workspace` branch while its draft pull request is under review.

SQLite data is stored in `apps/web/data/patchforge.sqlite` when the web app runs locally. Configure `PATCHFORGE_DATA_DIR` or `PATCHFORGE_DB_PATH` to change the location.

## API

- `GET /api/challenges?q=&language=&difficulty=` — searchable challenge catalog
- `GET /api/challenges/:id` — challenge detail and recent submissions
- `POST /api/challenges/:id/submissions` — accept a bounded unified diff
- `GET /api/submissions/:id` — inspect a submission and intake report
- `GET /api/challenges/:id/discussion` — list challenge comments
- `POST /api/challenges/:id/discussion` — add a challenge comment

## Important execution and deployment limitations

Patch intake is **not code execution** and its checks do not establish correctness. No submitted source is executed and no candidate test suite is run in this milestone.

The current discussion and submission endpoints are an unauthenticated development MVP. Before a public multi-user deployment, implement authentication, authorization, rate limiting, abuse controls, CSRF/origin protections, moderation, managed database migrations, backups, and retention policies.

Before enabling arbitrary code execution, implement a separately deployed disposable sandbox/worker with non-root isolation, read-only base filesystems, strict CPU/memory/process/time/output limits, default-deny networking, no ambient credentials, adversarial tests, and independent security review. Never run untrusted submissions inside the Next.js API process.

## Audit integrity

The repository includes `scripts/audit_repository.py` to inventory tracked source candidates and their Git first-add attribution. Its count is a candidate inventory, not proof of authorship. Generated files, vendored dependencies, boilerplate, copied code, and third-party code must be manually excluded before making any originality claim. See [the audit roadmap](docs/roadmap.md).

## Contributing and security

Read [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [the architecture overview](docs/architecture/overview.md).

## License

MIT. See [LICENSE](LICENSE).
