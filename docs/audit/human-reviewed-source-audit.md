# Human-reviewed source-file audit

The repository's audit is deliberately two-stage. The inventory script finds tracked source candidates and Git first-add attribution; it does **not** decide whether a file is original. The review script requires an explicit human decision, a written evidence note, and a content hash that becomes stale if the file changes.

## Workflow

Run from the repository root:

```bash
python scripts/audit_repository.py --json > /tmp/roxto-inventory.json
python scripts/audit_review.py --inventory /tmp/roxto-inventory.json --write-template audit-review.json
```

Edit `audit-review.json` for every path:

- `include`: only when code inspection and history support original developer-written source; explain the evidence.
- `exclude`: generated output, dependencies, vendored/third-party code, copied material, boilerplate, fixtures that are not developer-authored source, or any uncertain provenance; explain why.
- `unreviewed`: leave uncertain files uncounted.

Then produce the evidence report:

```bash
python scripts/audit_review.py \
  --inventory /tmp/roxto-inventory.json \
  --review audit-review.json \
  --cutoff 2025-12-31 \
  --min 500 --max 800 \
  --output audit-report.json
```

Only explicitly included files with a first-add date on or before the cutoff and an unchanged content hash count. A changed file must be re-reviewed. The report separately lists included, excluded, unreviewed, and stale-review paths. Keep the review manifest and report with the audit evidence when appropriate; do not commit private or sensitive source.

## Important limits

Git author metadata can be inaccurate or rewritten and does not prove who wrote the code. A reviewer must inspect the implementation, blame/history, upstream similarity, package boundaries, generated-file markers, and provenance. Do not backdate commits or claim a pre-2026 date for code first authored later. This workflow helps document an honest audit; it cannot manufacture qualifying history or originality.
