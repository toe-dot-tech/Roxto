from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

import pytest

from patchforge_runner.profiles import PROFILES
from patchforge_runner.sandbox import RunnerError, _docker_command, validate_patch


GOOD_PATCH = """diff --git a/services/evaluator/src/patchforge_evaluator/manifest.py b/services/evaluator/src/patchforge_evaluator/manifest.py
index 1234567..abcdef0 100644
--- a/services/evaluator/src/patchforge_evaluator/manifest.py
+++ b/services/evaluator/src/patchforge_evaluator/manifest.py
@@ -1 +1 @@
-if data[\\"schemaVersion\\"] != 1:
+if isinstance(data[\\"schemaVersion\\"], bool) or data[\\"schemaVersion\\"] != 1:
"""


def test_accepts_patch_inside_challenge_scope() -> None:
    paths = validate_patch("reject-boolean-schema-version", GOOD_PATCH)
    assert paths[0].endswith("manifest.py")


def test_rejects_path_traversal() -> None:
    patch = GOOD_PATCH.replace(
        "services/evaluator/src/patchforge_evaluator/manifest.py",
        "services/evaluator/src/patchforge_evaluator/../../../../tmp/owned.py",
    )
    with pytest.raises(RunnerError, match="unsafe file path|outside this challenge"):
        validate_patch("reject-boolean-schema-version", patch)


def test_rejects_changes_outside_source_scope() -> None:
    patch = GOOD_PATCH.replace(
        "services/evaluator/src/patchforge_evaluator/manifest.py",
        "services/evaluator/tests/test_manifest.py",
    )
    with pytest.raises(RunnerError, match="outside this challenge"):
        validate_patch("reject-boolean-schema-version", patch)


def test_rejects_unknown_challenge() -> None:
    with pytest.raises(RunnerError, match="does not have an execution profile"):
        validate_patch("not-a-real-task", GOOD_PATCH)


def test_rejects_oversized_patch() -> None:
    with pytest.raises(RunnerError, match="64 KB"):
        validate_patch("reject-boolean-schema-version", GOOD_PATCH + (" " * 70000))


def test_docker_command_has_isolation_flags(tmp_path: Path) -> None:
    profile = PROFILES["reject-boolean-schema-version"]
    command = _docker_command(profile, tmp_path / "workspace", tmp_path / "verifier", "patchforge-eval-test")
    assert ["--network", "none"] == command[command.index("--network"):command.index("--network") + 2]
    assert "--read-only" in command
    assert "--cap-drop" in command and "ALL" in command
    assert "--pids-limit" in command
    assert "--memory" in command
    assert "--cpus" in command
    assert "--pull=never" in command
    assert ["--name", "patchforge-eval-test"] == command[command.index("--name"):command.index("--name") + 2]
