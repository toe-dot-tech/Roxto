import pytest

from patchforge_evaluator.scoring import CheckResult, calculate_score


def test_perfect_results_are_accepted():
    result = calculate_score([
        CheckResult("unit", 2, True, "passed"),
        CheckResult("static", 1, True, "passed"),
    ])
    assert result.score == 100
    assert result.accepted is True


def test_optional_failure_reduces_score_without_required_failure():
    result = calculate_score([
        CheckResult("required", 3, True, "passed"),
        CheckResult("optional", 1, False, "failed"),
    ])
    assert result.score == 75
    assert result.accepted is False


def test_required_failure_blocks_acceptance():
    result = calculate_score([
        CheckResult("required", 1, True, "failed"),
        CheckResult("optional", 1, False, "passed"),
    ])
    assert result.score == 50
    assert result.accepted is False


def test_empty_results_are_rejected():
    with pytest.raises(ValueError, match="at least one"):
        calculate_score([])


def test_duplicate_ids_are_rejected():
    item = CheckResult("same", 1, True, "passed")
    with pytest.raises(ValueError, match="unique"):
        calculate_score([item, item])


def test_invalid_weight_is_rejected():
    with pytest.raises(ValueError, match="invalid weight"):
        calculate_score([CheckResult("bad", 0, True, "passed")])


def test_fractional_check_scores_are_weighted():
    result = calculate_score([
        CheckResult("partial", 2, False, "failed", 0.5),
        CheckResult("complete", 2, True, "passed", 1.0),
    ])
    assert result.score == 75
    assert result.accepted is False
