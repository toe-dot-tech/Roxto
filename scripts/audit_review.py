#!/usr/bin/env python3
"""Apply explicit human originality decisions to a Git source inventory.

A file counts only when a reviewer explicitly includes it, supplies evidence,
and the reviewed bytes still match the inventory. This tool does not determine
whether code is original; it makes that human decision auditable.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from datetime import date
from pathlib import Path
from typing import Any


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def classify_inventory(
    files: list[dict[str, Any]],
    review: dict[str, dict[str, Any]],
    hashes: dict[str, str],
    cutoff: date,
) -> dict[str, Any]:
    known_paths = {item["path"] for item in files}
    unknown = sorted(set(review) - known_paths)
    if unknown:
        raise ValueError(f"Review contains paths absent from inventory: {', '.join(unknown)}")

    included: list[dict[str, Any]] = []
    excluded: list[dict[str, Any]] = []
    stale: list[str] = []
    unreviewed: list[str] = []

    for item in files:
        path = item["path"]
        decision = review.get(path)
        if not decision or decision.get("decision") == "unreviewed":
            unreviewed.append(path)
            continue
        if not hashes.get(path) or decision.get("sha256") != hashes.get(path):
            stale.append(path)
            continue

        evidence = str(decision.get("evidence", "")).strip()
        choice = decision.get("decision")
        if choice not in {"include", "exclude"}:
            raise ValueError(f"{path}: decision must be include, exclude, or unreviewed")
        if not evidence:
            raise ValueError(f"{path}: a written evidence note is required")

        try:
            added = date.fromisoformat(item["first_add_date"][:10])
        except (KeyError, TypeError, ValueError):
            added = None
        record = {
            **item,
            "review_decision": choice,
            "review_evidence": evidence,
            "content_sha256": hashes.get(path),
            "pre_2026_first_add": bool(added and added <= cutoff),
        }
        if choice == "exclude":
            excluded.append(record)
        elif added and added <= cutoff:
            included.append(record)
        else:
            # A manually included file with no qualifying historical first-add
            # date is retained as excluded-from-target evidence, not counted.
            excluded.append({**record, "review_decision": "exclude", "review_evidence": "First-add date is after cutoff or unavailable: " + evidence})

    return {
        "cutoff_date": cutoff.isoformat(),
        "candidate_count": len(files),
        "reviewed_count": len(files) - len(unreviewed) - len(stale),
        "qualifying_original_files": len(included),
        "excluded_count": len(excluded),
        "unreviewed_count": len(unreviewed),
        "stale_review_count": len(stale),
        "included_files": included,
        "excluded_files": excluded,
        "unreviewed_paths": unreviewed,
        "stale_review_paths": stale,
        "warning": (
            "The qualifying count is only as reliable as the reviewer's evidence. "
            "Git first-add attribution does not prove authorship; inspect content, "
            "provenance, dependencies, generated output, copied code, and boilerplate."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inventory", required=True, type=Path, help="JSON from audit_repository.py --json")
    parser.add_argument("--review", type=Path, help="Human-reviewed JSON manifest")
    parser.add_argument("--write-template", type=Path, help="Write an unreviewed manifest template")
    parser.add_argument("--cutoff", default="2025-12-31", help="Latest qualifying first-add date (YYYY-MM-DD)")
    parser.add_argument("--min", type=int, default=500)
    parser.add_argument("--max", type=int, default=800)
    parser.add_argument("--output", type=Path, help="Write report JSON to this path")
    args = parser.parse_args()

    if bool(args.review) == bool(args.write_template):
        parser.error("provide exactly one of --review or --write-template")

    inventory = json.loads(args.inventory.read_text(encoding="utf-8"))
    files = inventory.get("files")
    if not isinstance(files, list):
        parser.error("inventory JSON must contain a files array")

    hashes: dict[str, str] = {}
    for item in files:
        rel = Path(item["path"])
        if rel.is_absolute() or ".." in rel.parts:
            parser.error(f"unsafe inventory path: {item['path']}")
        if not rel.is_file():
            hashes[item["path"]] = ""
        else:
            hashes[item["path"]] = sha256_file(rel)

    if args.write_template:
        template = {
            item["path"]: {
                "sha256": hashes[item["path"]],
                "decision": "unreviewed",
                "evidence": "",
            }
            for item in files
        }
        args.write_template.write_text(json.dumps(template, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote {len(template)} review entries to {args.write_template}")
        return 0

    review = json.loads(args.review.read_text(encoding="utf-8"))
    report = classify_inventory(files, review, hashes, date.fromisoformat(args.cutoff))
    report["target_range"] = [args.min, args.max]
    report["target_met"] = args.min <= report["qualifying_original_files"] <= args.max
    report["all_candidates_reviewed"] = not report["unreviewed_count"] and not report["stale_review_count"]
    rendered = json.dumps(report, indent=2)
    if args.output:
        args.output.write_text(rendered + "\n", encoding="utf-8")
    print(rendered)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
