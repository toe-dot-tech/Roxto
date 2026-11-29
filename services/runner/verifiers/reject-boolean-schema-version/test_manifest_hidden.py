from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path("/workspace/services/evaluator/src")))

import pytest

from patchforge_evaluator.manifest import ManifestError, validate_manifest


def valid_manifest() -> dict:
    return {
        "schemaVersion": 1,
        "id": "boolean-schema-version",
        "version": "1.0.0",
        "title": "Boolean schema version regression",
        "summary": "True must not be accepted as integer version one.",
        "language": "python",
        "difficulty": "intermediate",
        "limits": {
            "timeoutSeconds": 5,
            "memoryMegabytes": 128,
            "cpuMillicores": 500,
            "outputKilobytes": 64,
        },
        "checks": [
            {"id": "unit-basic", "kind": "unit", "weight": 1, "required": True}
        ],
    }


def test_boolean_schema_version_is_rejected() -> None:
    manifest = valid_manifest()
    manifest["schemaVersion"] = True
    with pytest.raises(ManifestError, match="schemaVersion must be 1"):
        validate_manifest(manifest)


def test_integer_schema_version_one_remains_valid() -> None:
    assert validate_manifest(valid_manifest())["schemaVersion"] == 1

def test_float_schema_version_is_rejected() -> None:
    manifest = valid_manifest()
    manifest["schemaVersion"] = 1.0
    with pytest.raises(ManifestError, match="schemaVersion must be 1"):
        validate_manifest(manifest)


def test_string_schema_version_is_rejected() -> None:
    manifest = valid_manifest()
    manifest["schemaVersion"] = "1"
    with pytest.raises(ManifestError, match="schemaVersion must be 1"):
        validate_manifest(manifest)
