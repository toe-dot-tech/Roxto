# PatchForge web workbench

Next.js 15 application for the challenge catalog, task workspace, patch intake, evaluation inspection, and challenge discussions.

## Requirements

- Node.js 20.9+
- npm 10+

## Run locally

From the repository root:

```bash
npm install
npm run dev
```

Open http://localhost:3000. SQLite data is stored under `apps/web/data` when running from the web workspace. Set `PATCHFORGE_DATA_DIR` or `PATCHFORGE_DB_PATH` to choose another local location.

## API

- `GET /api/challenges?q=&language=&difficulty=` — searchable catalog
- `GET /api/challenges/:id` — challenge detail and recent submissions
- `POST /api/challenges/:id/submissions` — accept a bounded unified diff
- `GET /api/submissions/:id` — inspect a submission and intake checks
- `GET /api/challenges/:id/discussion` — list comments
- `POST /api/challenges/:id/discussion` — add a comment

## Honest execution boundary

Patch intake currently checks payload size, unified-diff headers, obvious unsafe paths, and text encoding. It does **not** run candidate code, execute test suites, or claim that a patch is correct. The UI deliberately distinguishes intake checks from real tests.

Before public deployment, add authentication, authorization, rate limits, abuse controls, CSRF/origin protection, managed database migrations/backups, and moderation. Before enabling execution, build and independently review a disposable sandbox/worker with strict CPU, memory, process, output, filesystem, and network controls. Never run untrusted submissions inside the Next.js process.
