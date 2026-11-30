import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from audit_review import classify_inventory, resolve_inventory_path


class InventoryPathTests(unittest.TestCase):
    def test_resolves_normal_repository_path(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / "src").mkdir()
            (root / "src" / "module.py").write_text("value = 1\n", encoding="utf-8")
            self.assertEqual(resolve_inventory_path(root, "src/module.py"), root / "src/module.py")

    def test_rejects_parent_traversal(self):
        with tempfile.TemporaryDirectory() as temporary:
            with self.assertRaisesRegex(ValueError, "unsafe inventory path"):
                resolve_inventory_path(Path(temporary), "../outside.py")

    def test_rejects_absolute_path(self):
        with tempfile.TemporaryDirectory() as temporary:
            with self.assertRaisesRegex(ValueError, "unsafe inventory path"):
                resolve_inventory_path(Path(temporary), str(Path(temporary).parent / "outside.py"))

    def test_rejects_symlink_component(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "repo"
            outside = Path(temporary) / "outside"
            root.mkdir()
            outside.mkdir()
            (outside / "secret.py").write_text("secret = True\n", encoding="utf-8")
            (root / "linked").symlink_to(outside, target_is_directory=True)
            with self.assertRaisesRegex(ValueError, "symlink inventory paths"):
                resolve_inventory_path(root, "linked/secret.py")


class InventoryValidationTests(unittest.TestCase):
    def test_rejects_duplicate_inventory_paths(self):
        files = [
            {"path": "src/a.py", "first_add_date": "2025-01-01"},
            {"path": "src/a.py", "first_add_date": "2025-01-01"},
        ]
        with self.assertRaisesRegex(ValueError, "duplicate paths"):
            classify_inventory(files, {}, {}, date(2025, 12, 31))


if __name__ == "__main__":
    unittest.main()
