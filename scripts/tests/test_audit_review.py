import sys
import unittest
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from audit_review import classify_inventory


class AuditReviewTests(unittest.TestCase):
    def setUp(self):
        self.files = [
            {"path": "src/owned.py", "first_add_date": "2025-03-02T10:00:00+00:00", "first_add_author": "Developer"},
            {"path": "src/vendor.py", "first_add_date": "2024-01-01T00:00:00+00:00", "first_add_author": "Developer"},
            {"path": "src/new.py", "first_add_date": "2026-01-01T00:00:00+00:00", "first_add_author": "Developer"},
        ]
        self.hashes = {item["path"]: item["path"] + "-hash" for item in self.files}

    def test_only_explicit_original_pre_cutoff_files_count(self):
        review = {
            "src/owned.py": {"sha256": self.hashes["src/owned.py"], "decision": "include", "evidence": "Authored implementation; reviewed source and history."},
            "src/vendor.py": {"sha256": self.hashes["src/vendor.py"], "decision": "exclude", "evidence": "Imported vendor implementation."},
            "src/new.py": {"sha256": self.hashes["src/new.py"], "decision": "include", "evidence": "Original, but added after cutoff."},
        }
        result = classify_inventory(self.files, review, self.hashes, date(2025, 12, 31))
        self.assertEqual(result["qualifying_original_files"], 1)
        self.assertEqual(result["excluded_count"], 2)
        self.assertEqual(result["unreviewed_count"], 0)

    def test_unreviewed_files_never_count(self):
        result = classify_inventory(self.files, {}, self.hashes, date(2025, 12, 31))
        self.assertEqual(result["qualifying_original_files"], 0)
        self.assertEqual(result["unreviewed_count"], 3)

    def test_changed_file_invalidates_review(self):
        review = {"src/owned.py": {"sha256": "old-hash", "decision": "include", "evidence": "Reviewed."}}
        result = classify_inventory(self.files[:1], review, self.hashes, date(2025, 12, 31))
        self.assertEqual(result["stale_review_paths"], ["src/owned.py"])
        self.assertEqual(result["qualifying_original_files"], 0)

    def test_unknown_review_path_is_rejected(self):
        with self.assertRaises(ValueError):
            classify_inventory(self.files, {"missing.py": {}}, self.hashes, date(2025, 12, 31))

    def test_include_requires_evidence(self):
        review = {"src/owned.py": {"sha256": self.hashes["src/owned.py"], "decision": "include", "evidence": ""}}
        with self.assertRaises(ValueError):
            classify_inventory(self.files[:1], review, self.hashes, date(2025, 12, 31))


if __name__ == "__main__":
    unittest.main()
