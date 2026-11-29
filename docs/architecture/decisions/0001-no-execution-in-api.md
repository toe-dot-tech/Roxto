# ADR 0001: Never execute submissions in the API process

- Status: accepted
- Date: 2026-11-29

## Context

Submissions are attacker-controlled. The API process has credentials and access to persistent services, so running candidate code there would create an unacceptable isolation boundary.

## Decision

The API validates metadata and dispatches work. Candidate execution, when implemented, runs in a separate disposable sandbox with explicit resource and network controls. The initial release does not execute submissions.

## Consequences

The first milestone can validate manifests and deterministic scoring contracts but cannot claim end-to-end code execution. A future runner requires independent threat modeling, adversarial tests, and security review.
