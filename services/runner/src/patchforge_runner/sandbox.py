from __future__ import annotations

import os
import re
import selectors
import shutil
import subprocess
import tempfile
import time
from uuid import uuid4
from pathlib import Path, PurePosixPath
from typing import Any

from .profiles import PROFILES, ChallengeProfile

MAX_PATCH_BYTES = 64 * 1024
_DIFF_PATH = re.compile(r"^diff --git a/(.+) b/(.+)$", re.MULTILINE)


class RunnerError(RuntimeError):
    pass


def validate_patch(challenge_id: str, patch: str) -> tuple[str, ...]:
    """Reject malformed, oversized, binary, and out-of-scope patches."""
    profile = PROFILES.get(challenge_id)
    if profile is None:
        raise RunnerError("This challenge does not have an execution profile.")
    if not isinstance(patch, str) or not patch.strip():
        raise RunnerError("Patch must be a non-empty unified diff.")
    try:
        patch_size = len(patch.encode("utf-8"))
    except UnicodeEncodeError as exc:
        raise RunnerError("Patch must be valid UTF-8 text.") from exc
    if patch_size > MAX_PATCH_BYTES:
        raise RunnerError("Patch exceeds the 64 KB execution limit.")
    if "\\x00" in patch or "GIT binary patch" in patch or "Binary files " in patch:
        raise RunnerError("Binary patch payloads are not accepted.")

    paths: list[str] = []
    for old_path, new_path in _DIFF_PATH.findall(patch):
        for raw_path in (old_path, new_path):
            path = PurePosixPath(raw_path)
            if path.is_absolute() or ".." in path.parts or ".git" in path.parts:
                raise RunnerError("Patch contains an unsafe file path.")
            if not any(raw_path.startswith(prefix) for prefix in profile.allowed_path_prefixes):
                raise RunnerError("Patch attempts to modify a file outside this challenge's source scope.")
            paths.append(raw_path)

    if not paths:
        raise RunnerError("No Git diff file headers were found.")
    return tuple(paths)


def _kill_container(container_name: str) -> None:
    try:
        subprocess.run(["docker", "kill", container_name], capture_output=True, timeout=3, check=False)
    except (subprocess.SubprocessError, OSError):
        pass


def _run_bounded(command: list[str], timeout: int, output_limit: int, container_name: str) -> dict[str, Any]:
    """Run Docker while bounding wall time and captured output."""
    try:
        process = subprocess.Popen(
            command,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            stdin=subprocess.DEVNULL,
            close_fds=True,
            start_new_session=True,
        )
    except FileNotFoundError as exc:
        raise RunnerError("Docker CLI is not installed on the isolated runner host.") from exc

    assert process.stdout is not None
    selector = selectors.DefaultSelector()
    os.set_blocking(process.stdout.fileno(), False)
    selector.register(process.stdout, selectors.EVENT_READ)
    output = bytearray()
    deadline = time.monotonic() + timeout
    failure: str | None = None

    while selector.get_map():
        remaining = deadline - time.monotonic()
        if remaining <= 0 and process.poll() is None:
            failure = "timed_out"
            process.kill()
            subprocess.run(["docker", "kill", container_name], capture_output=True, timeout=3, check=False)
        events = selector.select(max(0.01, min(0.1, remaining)) if remaining > 0 else 0.01)
        for key, _ in events:
            try:
                chunk = os.read(key.fileobj.fileno(), 4096)
            except BlockingIOError:
                continue
            if not chunk:
                selector.unregister(key.fileobj)
                continue
            if len(output) + len(chunk) > output_limit:
                allowed = max(0, output_limit - len(output))
                output.extend(chunk[:allowed])
                failure = "output_limit_exceeded"
                if process.poll() is None:
                    process.kill()
                subprocess.run(["docker", "kill", container_name], capture_output=True, timeout=3, check=False)
            else:
                output.extend(chunk)
        if process.poll() is not None and not events:
            # Drain the pipe to EOF after the process exits.
            continue

    return_code = process.wait()
    selector.close()
    return {
        "status": failure or ("passed" if return_code == 0 else "failed"),
        "exitCode": return_code,
        "output": output.decode("utf-8", errors="replace"),
    }


def _docker_command(
    profile: ChallengeProfile,
    workspace: Path,
    verifier: Path,
    container_name: str,
) -> list[str]:
    return [
        "docker", "run", "--rm", "--pull=never", "--init", "--name", container_name,
        "--network", "none",
        "--read-only",
        "--cap-drop", "ALL",
        "--security-opt", "no-new-privileges:true",
        "--pids-limit", str(profile.pids_limit),
        "--memory", f"{profile.memory_megabytes}m",
        "--memory-swap", f"{profile.memory_megabytes}m",
        "--cpus", str(profile.cpu_count),
        "--ulimit", "nofile=64:64",
        "--ulimit", "fsize=1048576:1048576",
        "--ulimit", f"cpu={profile.timeout_seconds}:{profile.timeout_seconds}",
        "--user", "65532:65532",
        "--tmpfs", "/tmp:rw,noexec,nosuid,nodev,size=16m",
        "--mount", f"type=bind,src={workspace},dst=/workspace,readonly",
        "--mount", f"type=bind,src={verifier},dst=/verifier,readonly",
        "--workdir", "/workspace",
        "--env", "PYTHONPATH=/workspace/services/evaluator/src",
        "--env", "PYTHONDONTWRITEBYTECODE=1",
        profile.image,
        "-m", "pytest", "-q", "-p", "no:cacheprovider", "/verifier",
    ]


def evaluate(challenge_id: str, patch: str, source_root: str | Path) -> dict[str, Any]:
    """Apply a candidate patch to a disposable copy and run trusted tests in Docker."""
    paths = validate_patch(challenge_id, patch)
    profile = PROFILES[challenge_id]
    root = Path(source_root).resolve()
    evaluator_source = root / "services" / "evaluator"
    verifier_source = root / profile.verifier_path

    if not evaluator_source.is_dir() or not verifier_source.is_dir():
        raise RunnerError("Runner source checkout is missing the evaluator or trusted verifier files.")

    with tempfile.TemporaryDirectory(prefix="patchforge-eval-") as temp_dir:
        temp_root = Path(temp_dir)
        workspace = temp_root / "workspace"
        workspace.mkdir()
        (workspace / "services").mkdir()
        shutil.copytree(
            evaluator_source,
            workspace / "services" / "evaluator",
            ignore=shutil.ignore_patterns("__pycache__", ".pytest_cache", "*.pyc", ".venv"),
        )
        verifier = temp_root / "verifier"
        shutil.copytree(verifier_source, verifier)

        patch_file = temp_root / "candidate.patch"
        patch_file.write_text(patch, encoding="utf-8")

        for operation in ("--check",):
            checked = subprocess.run(
                ["git", "apply", operation, str(patch_file)],
                cwd=workspace,
                capture_output=True,
                text=True,
                timeout=5,
                check=False,
            )
            if checked.returncode != 0:
                raise RunnerError("Patch could not be applied cleanly: " + checked.stderr[:1000])

        applied = subprocess.run(
            ["git", "apply", str(patch_file)],
            cwd=workspace,
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        if applied.returncode != 0:
            raise RunnerError("Patch application failed: " + applied.stderr[:1000])

        container_name = f"patchforge-eval-{uuid4().hex}"
        result = _run_bounded(
            _docker_command(profile, workspace, verifier, container_name),
            timeout=profile.timeout_seconds + 5,
            output_limit=profile.output_limit_bytes,
            container_name=container_name,
        )
        result.update({
            "challengeId": challenge_id,
            "checkedPaths": sorted(set(paths)),
            "limits": {
                "timeoutSeconds": profile.timeout_seconds,
                "memoryMegabytes": profile.memory_megabytes,
                "cpuCount": profile.cpu_count,
                "pids": profile.pids_limit,
                "outputBytes": profile.output_limit_bytes,
                "network": "disabled",
            },
        })
        return result
