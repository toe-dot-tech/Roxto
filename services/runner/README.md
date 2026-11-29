# PatchForge isolated runner

This is a separately deployed execution service. It is not imported by the Next.js API and must not run in the same process, container, or host as the public web application.

## Current supported challenge

The trusted profile registry currently enables only `reject-boolean-schema-version`. The client can submit a patch, but cannot select a container image, command, verifier, mount, or resource limit. Baseline and hidden verifier tests are mounted read-only and are not part of the candidate patch workspace.

## Build the runner image

Run this on the dedicated runner host and pre-load the image before starting the service:

```bash
cd services/runner
docker build -t patchforge/python-runner:0.1.0 -f images/python/Dockerfile .
```

The runner uses `--pull=never`; it will not fetch images while evaluating untrusted submissions.

## Start the service

Install the runner package and configure a long random bearer token:

```bash
python -m venv .venv
. .venv/bin/activate
python -m pip install -e "services/runner[test]"
export PATCHFORGE_SOURCE_ROOT="$PWD"
export PATCHFORGE_RUNNER_TOKEN="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
export PATCHFORGE_RUNNER_HOST=127.0.0.1
export PATCHFORGE_RUNNER_PORT=8787
python -m patchforge_runner.server
```

The default bind address is loopback. If the API and runner are on separate hosts, expose the runner only on a private network, terminate TLS in front of it, restrict inbound traffic to the API service, and keep the bearer token in a secret manager. Never expose this service directly to the public internet.

## Execution controls

Each run creates a disposable workspace and container. The container has:
- no network;
- a read-only root filesystem and read-only source/verifier mounts;
- all Linux capabilities dropped and `no-new-privileges`;
- a non-root UID;
- CPU, memory, PID, file-size, file-descriptor, wall-time, and output limits;
- a small no-exec temporary filesystem;
- no Docker socket, host credentials, cloud metadata access, or host project mounts.

The runner accepts at most 64 KB of text patch data. It rejects path traversal and changes outside the challenge's allowlisted source tree. Only trusted, operator-maintained profiles can choose a verifier, command, image, or resource limits.

## API

`GET /healthz` returns a minimal health response.

`POST /v1/evaluations` requires `Authorization: Bearer <token>` and JSON:

```json
{
  "challengeId": "reject-boolean-schema-version",
  "patch": "diff --git ..."
}
```

A successful request returns an evaluation status, bounded test output, checked paths, and the applied resource limits. Invalid or unsupported challenges are rejected.

## Critical security caveat

Docker containers share the host kernel. These controls materially reduce exposure but are **not a complete security boundary for hostile code**. Operate this runner on a dedicated, disposable VM or isolated runner node with no production secrets, no shared writable storage, no access to the web database, and no privileged workloads. Prefer rootless Docker or a hardened user-namespace configuration, apply host security updates, rotate/rebuild the runner host regularly, and have the isolation design independently reviewed. For a public multi-tenant service, move the execution boundary to a microVM runtime such as Firecracker or an equivalent hardened sandbox before accepting arbitrary users.
