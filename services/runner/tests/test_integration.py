from __future__ import annotations

import os
from pathlib import Path

import pytest

from patchforge_runner.sandbox import evaluate


pytestmark = pytest.mark.skipif(
    os.environ.get("PATCHFORGE_RUNNER_INTEGRATION") != "1",
    reason="requires a local Docker daemon and prebuilt runner image",
)


PATCH = """diff --git a/services/evaluator/src/patchforge_evaluator/manifest.py b/services/evaluator/src/patchforge_evaluator/manifest.py
index 1234567..abcdef0 100644
--- a/services/evaluator/src/patchforge_evaluator/manifest.py
+++ b/services/evaluator/src/patchforge_evaluator/manifest.py
@@ -37,2 +37,2 @@ def validate_manifest(data: Any) -> dict[str, Any]:
-    if data["schemaVersion"] != 1:
+    if isinstance(data["schemaVersion"], bool) or not isinstance(data["schemaVersion"], int) or data["schemaVersion"] != 1:
         raise ManifestError("schemaVersion must be 1")
"""


def test_candidate_patch_passes_baseline_and_hidden_tests() -> None:
    repository_root = Path(__file__).resolve().parents[3]
    result = evaluate("reject-boolean-schema-version", PATCH, repository_root)
    assert result["status"] == "passed", result["output"]
    assert result["exitCode"] == 0
    assert result["limits"]["network"] == "disabled"
