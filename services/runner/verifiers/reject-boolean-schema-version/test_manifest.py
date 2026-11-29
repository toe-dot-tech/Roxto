import pytest

from patchforge_evaluator.manifest import ManifestError, validate_manifest


def valid_manifest():
    return {
        "schemaVersion": 1,
        "id": "array-deduplicate",
        "version": "1.0.0",
        "title": "Deduplicate an array",
        "summary": "Preserve first occurrence order.",
        "language": "python",
        "difficulty": "beginner",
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


def test_accepts_valid_manifest():
    manifest = validate_manifest(valid_manifest())
    assert manifest["id"] == "array-deduplicate"


def test_rejects_unknown_top_level_field():
    manifest = valid_manifest()
    manifest["shellCommand"] = "echo unsafe"
    with pytest.raises(ManifestError, match="unknown fields"):
        validate_manifest(manifest)


def test_rejects_duplicate_check_ids():
    manifest = valid_manifest()
    manifest["checks"].append(dict(manifest["checks"][0]))
    with pytest.raises(ManifestError, match="duplicate check id"):
        validate_manifest(manifest)


def test_rejects_boolean_resource_limit():
    manifest = valid_manifest()
    manifest["limits"]["timeoutSeconds"] = True
    with pytest.raises(ManifestError, match="positive integer"):
        validate_manifest(manifest)


def test_rejects_invalid_version():
    manifest = valid_manifest()
    manifest["version"] = "latest"
    with pytest.raises(ManifestError, match="semantic version"):
        validate_manifest(manifest)
