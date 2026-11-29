from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class ChallengeProfile:
    challenge_id: str
    image: str
    allowed_path_prefixes: tuple[str, ...]
    verifier_path: str
    timeout_seconds: int = 25
    memory_megabytes: int = 256
    cpu_count: float = 1.0
    pids_limit: int = 64
    output_limit_bytes: int = 32 * 1024


# This registry is trusted operator-controlled configuration. The request body
# cannot choose an image, command, mount, resource limit, or verifier.
PROFILES: dict[str, ChallengeProfile] = {
    "reject-boolean-schema-version": ChallengeProfile(
        challenge_id="reject-boolean-schema-version",
        image="patchforge/python-runner:0.1.0",
        allowed_path_prefixes=("services/evaluator/src/patchforge_evaluator/",),
        verifier_path="services/runner/verifiers/reject-boolean-schema-version",
    )
}
