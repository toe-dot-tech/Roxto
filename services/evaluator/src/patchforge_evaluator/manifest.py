from __future__ import annotations

import re
from typing import Any

_ID = re.compile(r"^[a-z0-9][a-z0-9._-]{1,63}$")
_VERSION = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+(?:[-+][0-9A-Za-z.-]+)?$")


class ManifestError(ValueError):
    """Raised when a challenge manifest violates the public contract."""


def _positive_int(value: Any, field: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
        raise ManifestError(f"{field} must be a positive integer")


def validate_manifest(data: Any) -> dict[str, Any]:
    """Validate and return a detached manifest mapping.

    This function validates metadata only. It never loads or executes challenge code.
    """
    if not isinstance(data, dict):
        raise ManifestError("manifest must be an object")

    required = {
        "schemaVersion", "id", "version", "title", "summary",
        "language", "difficulty", "limits", "checks",
    }
    missing = required - data.keys()
    unknown = data.keys() - required
    if missing:
        raise ManifestError(f"missing fields: {', '.join(sorted(missing))}")
    if unknown:
        raise ManifestError(f"unknown fields: {', '.join(sorted(unknown))}")
    if data["schemaVersion"] != 1:
        raise ManifestError("schemaVersion must be 1")
    if not isinstance(data["id"], str) or not _ID.fullmatch(data["id"]):
        raise ManifestError("id must be a lowercase slug (2-64 characters)")
    if not isinstance(data["version"], str) or not _VERSION.fullmatch(data["version"]):
        raise ManifestError("version must be semantic version syntax")
    for field in ("title", "summary", "language"):
        if not isinstance(data[field], str) or not data[field].strip():
            raise ManifestError(f"{field} must be a non-empty string")
    if data["difficulty"] not in {"beginner", "intermediate", "advanced", "expert"}:
        raise ManifestError("difficulty is invalid")

    limits = data["limits"]
    if not isinstance(limits, dict) or set(limits) != {
        "timeoutSeconds", "memoryMegabytes", "cpuMillicores", "outputKilobytes"
    }:
        raise ManifestError("limits must contain exactly the four supported resource limits")
    for field, value in limits.items():
        _positive_int(value, f"limits.{field}")

    checks = data["checks"]
    if not isinstance(checks, list) or not checks:
        raise ManifestError("checks must be a non-empty array")
    seen: set[str] = set()
    for index, check in enumerate(checks):
        prefix = f"checks[{index}]"
        if not isinstance(check, dict) or set(check) != {"id", "kind", "weight", "required"}:
            raise ManifestError(f"{prefix} has an invalid shape")
        check_id = check["id"]
        if not isinstance(check_id, str) or not _ID.fullmatch(check_id):
            raise ManifestError(f"{prefix}.id is invalid")
        if check_id in seen:
            raise ManifestError(f"duplicate check id: {check_id}")
        seen.add(check_id)
        if check["kind"] not in {"unit", "static", "property", "integration"}:
            raise ManifestError(f"{prefix}.kind is invalid")
        weight = check["weight"]
        if isinstance(weight, bool) or not isinstance(weight, (int, float)) or weight <= 0:
            raise ManifestError(f"{prefix}.weight must be positive")
        if not isinstance(check["required"], bool):
            raise ManifestError(f"{prefix}.required must be boolean")

    return {
        **data,
        "limits": dict(limits),
        "checks": [dict(check) for check in checks],
    }
