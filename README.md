# PatchForge

**A reproducible software-engineering workbench for code challenges, patch review, and evaluation.**

PatchForge gives developers realistic bug-fix, feature, hardening, and refactoring tasks; a place to inspect task requirements; a patch-submission workflow; and technical discussion tied to each challenge.

> **Current milestone:** challenge catalog, patch intake, submission history, challenge discussions, and a controlled isolated-runner preview are implemented. Only the `reject-boolean-schema-version` challenge currently has an execution profile.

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
| Isolated runner | Python 3.11+, Docker Engine, fixed trusted profiles |
| Shared contracts | Strict TypeScript |
| CI | GitHub Actions |

## Run locally

Requirements: Node.js 20.9+ and npm 10+.

```bash
git clone --branch milestone/isolated-execution --single-branch https://github.com/toe-dot-tech/Roxto.git
cd Roxto
npm install
npm run dev
```

Open http://localhost:3000. The challenge workspace currently lives on the `milestone/isolated-execution` branch while its draft pull request is under review.

SQLite data is stored in `apps/web/data/patchforge.sqlite` when the web app runs locally. Configure `PATCHFORGE_DATA_DIR` or `PATCHFORGE_DB_PATH` to change the location.

## Run the isolated test runner

The runner is a separate service and must run on a dedicated runner host, not in the Next.js process or on the public web host. Follow [the runner deployment guide](services/runner/README.md) and [the execution threat model](docs/security/threat-model.md). Configure `PATCHFORGE_RUNNER_URL` and `PATCHFORGE_RUNNER_TOKEN` on the web API to enable the **Run tests** action. Without those variables, patch intake continues to work and execution returns a clear unavailable response.

The current runner preview supports one Python challenge. It uses a prebuilt, fixed image, trusted verifier tests, no network, read-only mounts, non-root execution, and resource limits. Docker shares the host kernel; do not treat this as a complete hostile-code boundary or expose the runner publicly.

## API

- `GET /api/challenges?q=&language=&difficulty=` — searchable challenge catalog
- `GET /api/challenges/:id` — challenge detail and recent submissions
- `POST /api/challenges/:id/submissions` — accept a bounded unified diff
- `GET /api/submissions/:id` — inspect a submission, intake report, and latest execution result
- `POST /api/submissions/:id/evaluate` — run the submitted patch through its trusted isolated challenge profile
- `GET /api/challenges/:id/discussion` — list challenge comments
- `POST /api/challenges/:id/discussion` — add a challenge comment

## Important execution and deployment limitations

Patch intake checks do not establish correctness. When the isolated runner is configured, a separate **Run tests** action sends the stored patch to the runner service; the web/API process never executes candidate code. Only the single challenge profile documented in the runner guide is currently executable.

The current discussion and submission endpoints are an unauthenticated development MVP. Before a public multi-user deployment, implement authentication, authorization, rate limiting, abuse controls, CSRF/origin protections, moderation, managed database migrations, backups, and retention policies.

The isolated runner is a controlled preview, not production-grade hostile-code containment. It must be deployed on a dedicated disposable VM and must never share the web/API host or production credentials. A microVM or equivalent hardened isolation layer, durable queue, image digest pinning, adversarial testing, and independent security review are release blockers before accepting arbitrary public submissions.

## Audit integrity

The repository includes `scripts/audit_repository.py` to inventory tracked source candidates and their Git first-add attribution. Its count is a candidate inventory, not proof of authorship. Generated files, vendored dependencies, boilerplate, copied code, and third-party code must be manually excluded before making any originality claim. See [the audit roadmap](docs/roadmap.md).

## Contributing and security

Read [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [the architecture overview](docs/architecture/overview.md).

## License

MIT. See [LICENSE](LICENSE).
