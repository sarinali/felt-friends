"""Check release behavior with tiny files instead of loading Blender."""

import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from tools import release


class ReleaseTests(unittest.TestCase):
    def test_added_removed_changed_and_reordered(self):
        old = {"characters": ["apple", "lime"], "inputs": {"apple": "1", "lime": "2"}}
        new = {"characters": ["banana", "lime"], "inputs": {"banana": "1", "lime": "3"}}
        self.assertEqual(
            release.differences(old, new), ["apple", "banana", "lime", "character list"]
        )
        self.assertEqual(release.differences(old, old), [])
        self.assertEqual(
            release.differences(old, {**old, "characters": ["lime", "apple"]}),
            ["character list"],
        )

    def test_part_boundaries(self):
        with tempfile.TemporaryDirectory() as temp:
            paths = [Path(temp) / str(i) for i in range(3)]
            for path in paths:
                path.write_bytes(b"123")
            self.assertEqual(list(release.volumes(paths, 6)), [paths[:2], paths[2:]])
            with self.assertRaises(ValueError):
                list(release.volumes(paths, 2))

    def test_corrupt_download_and_overwrite(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            folder = root / "1.0.0"
            folder.mkdir()
            archive = folder / "library.zip"
            archive.write_bytes(b"v1")
            checksum = release.digest(archive)
            record = root / "record.json"
            state = {"characters": ["apple"], "inputs": {"apple": "1"}}
            record.write_text(
                json.dumps(
                    {
                        **state,
                        "version": folder.name,
                        "archives": {archive.name: checksum},
                    }
                )
            )
            (folder / "manifest.json").write_bytes(record.read_bytes())
            (folder / "SHA256SUMS").write_text(f"{checksum}  library.zip\n")
            with patch.multiple(
                release, OUTPUT=root, RECORD=record, snapshot=lambda: state
            ):
                release.check(True)
                archive.write_bytes(b"v2")
                with self.assertRaises(ValueError):
                    release.check(True)
                with self.assertRaises(ValueError):
                    release.build(folder.name)
                self.assertEqual(archive.read_bytes(), b"v2")

    def test_packages_only_current_models(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            target = root / "output"
            target.mkdir()
            (root / "docs").mkdir()
            (root / "sources").mkdir()
            for name in [
                "CREDITS.md",
                "docs/install-library.md",
                release.BLEND,
                "blender_assets.cats.txt",
                "sources/old.blend",
                "sources/current.blend",
            ]:
                (root / name).write_text(name)
            state = {"characters": [{"slug": "current", "name": "New character"}]}
            with patch.object(release, "ROOT", root):
                hashes = release.package(root, target, "1.2.3", state)
            self.assertEqual(len(hashes), 2)
            for name, checksum in hashes.items():
                self.assertEqual(release.digest(target / name), checksum)
                with release.ZipFile(target / name) as bundle:
                    self.assertIn("Felt Friends/CREDITS.md", bundle.namelist())
                    self.assertNotIn("Felt Friends/models/old.blend", bundle.namelist())
                    if "models-" in name:
                        self.assertIn(
                            "Felt Friends/models/current.blend", bundle.namelist()
                        )
                    else:
                        self.assertIn(
                            "Felt Friends/Felt Friends.blend", bundle.namelist()
                        )
