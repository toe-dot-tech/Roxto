from __future__ import annotations

from dataclasses import dataclass
from math import isfinite
from typing import Iterable, Literal

Status = Literal["passed", "failed", "skipped", "error"]


@dataclass(frozen=True, slots=True)
class CheckResult:
    check_id: str
    weight: float
    required: bool
    status: Status
    score: float = 1.0


@dataclass(frozen=True, slots=True)
class ScoreResult:
    score: float
    passed: int
    total: int
    accepted: bool


def calculate_score(results: Iterable[CheckResult]) -> ScoreResult:
    """Calculate a deterministic weighted score in [0, 100].

    Required checks must pass for acceptance. Skipped/error checks earn no points.
    Duplicate IDs, invalid weights, and out-of-range scores are rejected.
    """
    items = tuple(results)
    if not items:
        raise ValueError("at least one check result is required")

    ids: set[str] = set()
    total_weight = 0.0
    earned = 0.0
    passed = 0
    required_failed = False

    for item in items:
        if not item.check_id or item.check_id in ids:
            raise ValueError("check IDs must be non-empty and unique")
        ids.add(item.check_id)
        if not isfinite(item.weight) or item.weight <= 0:
            raise ValueError(f"invalid weight for {item.check_id}")
        if not isfinite(item.score) or not 0 <= item.score <= 1:
            raise ValueError(f"score for {item.check_id} must be between 0 and 1")
        total_weight += item.weight
        if item.status == "passed":
            passed += 1
            earned += item.weight * item.score
        elif item.status == "failed":
            earned += item.weight * item.score
            if item.required:
                required_failed = True
        elif item.status in {"skipped", "error"}:
            if item.required:
                required_failed = True
        else:
            raise ValueError(f"unknown status for {item.check_id}")

    score = round((earned / total_weight) * 100, 2)
    return ScoreResult(
        score=score,
        passed=passed,
        total=len(items),
        accepted=score == 100 and not required_failed,
    )
