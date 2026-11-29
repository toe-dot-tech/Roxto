# Execution threat model

## Assets

- Web/API credentials and application database
- Runner host and container runtime
- Challenge source, hidden verifier tests, and evaluation results
- Other users' submissions and artifacts

## Adversary

Assume a submitted patch is malicious. It may attempt arbitrary Python execution during import or test collection, filesystem traversal, process and fork bombs, memory exhaustion, CPU exhaustion, output flooding, network access, test tampering, or attempts to discover credentials and other submissions.

## Trust boundaries

1. The public web/API accepts a bounded patch and stores it as data. It never executes candidate code.
2. The runner API authenticates the internal caller and accepts only a challenge ID and patch. It does not accept a command, image, mount, path, or limit from the request.
3. A trusted profile selects the fixed image, verifier, command, writable temporary paths, and resource ceilings.
4. A disposable Docker container runs on a dedicated runner host. The container receives only the candidate workspace and verifier as read-only mounts.

## Controls implemented

- 64 KB patch limit; NUL/binary payloads rejected.
- Challenge allowlist and source-path prefix allowlist.
- Git patch validation before execution.
- Fixed image and test command; client cannot override them.
- Network disabled, read-only root and mounts, non-root UID, dropped capabilities, no-new-privileges.
- CPU, memory, PID, wall-time, file-size, file-descriptor, and captured-output limits.
- Per-host concurrency limit and internal bearer authentication.
- No request-body or token logging.
- Temporary workspace and disposable container per run.

## Known gaps and release blockers

- Docker shares the host kernel; a kernel/container-runtime escape could compromise the runner host.
- The current service is synchronous and in-memory; it does not yet have a durable queue, idempotency keys, cancellation, or retry accounting.
- Authentication is a single shared service token, not per-user identity or authorization.
- The web MVP does not yet have end-user authentication, quotas, abuse controls, or moderation.
- Container images are tag-pinned in code, not digest-pinned.
- No signed artifact store, provenance attestation, or independent sandbox penetration test exists.

## Deployment requirements

Do not run the runner on the web/API host or mount the Docker socket into the web application. Use a dedicated disposable VM/runner pool with no production secrets, no cloud instance credentials, no shared writable volumes, restricted outbound access from the host, rootless Docker or user namespaces, host patching, log redaction, and automated host recycling. Keep the runner endpoint private and protect it with TLS and network policy.

Before public arbitrary-code execution, replace the Docker-only boundary with a hardened microVM or equivalent isolation layer and commission an independent security review. The current implementation is a controlled engineering preview, not a claim of production-grade hostile-code containment.
