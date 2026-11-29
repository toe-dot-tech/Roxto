# Roadmap

## Milestone 0 — engineering foundation

- [x] Product charter and safety boundary
- [x] Challenge manifest contract
- [x] Deterministic score aggregation contract
- [x] CI and package-level test automation
- [x] Persistent storage and migrations

## Milestone 1 — inspectable challenge workflow

- [ ] Challenge authoring CLI
- [ ] Challenge catalog API
- [ ] Submission metadata API
- [ ] Evaluation state machine and audit trail
- [ ] Web challenge explorer and submission review

## Milestone 2 — isolated execution preview

- [x] Initial threat model and sandbox design
- [x] Separate Docker-backed runner service with fixed challenge profiles
- [x] CPU, memory, PID, wall-time, output, and file limits
- [x] Network-disabled execution and read-only mounts
- [x] Baseline plus hidden verifier tests for one Python challenge
- [x] Runner unit and end-to-end CI checks
- [ ] Durable queue, cancellation, retries, and idempotency
- [ ] Image digest pinning and signed provenance
- [ ] MicroVM isolation and independent security review
- [ ] Expand execution profiles across supported languages

## Milestone 3 — benchmark quality

- [ ] Versioned task packs with original tests
- [ ] Calibration and score reproducibility
- [ ] Performance and regression reports
- [ ] Public benchmark methodology

The repository's qualifying original source-file count is intentionally not claimed until an audit script has classified and counted actual source files. Documentation, generated files, fixtures, dependencies, and copied material do not count toward that target.
