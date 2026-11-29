# Security policy

## Scope

PatchForge is intended to process potentially hostile source submissions. Treat every submission, archive, manifest, filename, and test result as untrusted input.

## Current limitation

The initial implementation validates metadata and challenge manifests only. It does **not** execute user-submitted code. Do not add an endpoint that runs arbitrary commands or source files in the API process.

## Required controls before enabling execution

- Disposable per-run sandbox or micro-VM; never share a writable workspace between tenants.
- Non-root process identity, dropped capabilities, seccomp/AppArmor or equivalent isolation.
- Read-only base image and bounded writable scratch space.
- CPU, memory, process-count, output-size, and wall-clock limits.
- No host mounts, Docker socket, cloud metadata access, or ambient credentials.
- Default-deny network policy with narrowly allowlisted access if a challenge requires it.
- Archive extraction defenses against path traversal, symlinks, bombs, and oversized files.
- Immutable audit records and cleanup after success, failure, and timeout.
- Independent security review and adversarial tests.

## Reporting

Please report suspected vulnerabilities privately to the repository maintainer. Do not publish exploit details before a fix is available.
