# Contributing

Thanks for helping improve PatchForge.

## Before opening a pull request

1. Read [the architecture overview](docs/architecture/overview.md) and [security policy](SECURITY.md).
2. Keep changes focused and explain the problem they solve.
3. Add or update tests for behavior changes.
4. Run the checks listed in the affected package's README.
5. Never add secrets, real customer data, generated build output, vendored dependencies, or unlicensed third-party code.

## Engineering principles

- Prefer explicit, typed contracts over implicit conventions.
- Keep evaluation deterministic and record the verifier version.
- Fail closed when a challenge manifest is invalid.
- Never execute submitted code in the API process.
- Document security assumptions and operational limits.

## Pull requests

Include context, design decisions, test evidence, risks, and follow-up work. Do not claim tests passed unless you ran them.
