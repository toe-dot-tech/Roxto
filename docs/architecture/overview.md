# Architecture overview

## System boundary

The web application is a client of the API. The API authenticates users, validates requests, stores challenge and submission metadata, and schedules evaluation jobs. It must not execute submitted source code.

The evaluator owns challenge-manifest validation and scoring contracts. A separately deployed runner may be added later, but only behind a queue and a hardened isolation boundary.

## Core entities

- **Challenge**: immutable identity plus versioned specification.
- **Submission**: patch metadata, source revision, and submitter identity.
- **Evaluation**: one attempt against one pinned challenge and verifier version.
- **CheckResult**: normalized result for one named check.
- **Artifact**: bounded, content-addressed logs or outputs with retention policy.

## Evaluation lifecycle

1. Validate the challenge manifest.
2. Resolve the exact challenge version and verifier version.
3. Create an evaluation record in queued state.
4. Dispatch to an isolated runner (not implemented in this milestone).
5. Collect bounded structured results.
6. Compute a deterministic score from declared weights.
7. Persist provenance and expose the result.

## Determinism

A result must include challenge version, verifier version, fixture digest, runtime image digest (when execution exists), resource limits, and normalized check outcomes. Time-based performance measurements are informational and must not silently change correctness scores.

## Failure behavior

Invalid manifests fail before scheduling. Missing provenance, unknown check types, malformed scores, and exceeded output limits fail closed. Retries must be idempotent and distinguish infrastructure failures from candidate failures.
