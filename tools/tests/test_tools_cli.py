"""Public command-line behavior checks; no imports from tool internals."""
import json
import importlib.util
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[2]


class ModelIntegrity(unittest.TestCase):
    def test_fetch_rejects_wrong_artifact_and_does_not_install_it(self):
        with tempfile.TemporaryDirectory() as folder:
            directory = Path(folder)
            source = directory / "wrong.onnx"
            source.write_bytes(b"not the approved model")
            target = directory / "installed.onnx"
            command = subprocess.run(
                [sys.executable, str(ROOT / "tools/model.py"), "fetch",
                 "--source", source.as_uri(), "--output", str(target)],
                text=True, capture_output=True,
            )
            self.assertNotEqual(command.returncode, 0)
            self.assertIn("checksum", command.stderr.lower())
            self.assertFalse(target.exists())


class SyntheticDataset(unittest.TestCase):
    def test_named_fixture_has_known_glider_cells_and_one_isolated_split(self):
        with tempfile.TemporaryDirectory() as folder:
            command = subprocess.run(
                [sys.executable, str(ROOT / "tools/synthetic_data.py"), "generate",
                 "--output", folder, "--count", "1", "--seed", "7",
                 "--fixture", "life-glider", "--no-augment"],
                text=True, capture_output=True,
            )
            self.assertEqual(command.returncode, 0, command.stderr)
            manifest = json.loads((Path(folder) / "manifest.json").read_text())
            sample = manifest["samples"][0]
            self.assertEqual(sample["submission"], {
                "team": 3, "game": "life", "attempt": 2,
                "cells": [[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]],
                "mutation": None, "selection": None,
            })
            self.assertTrue((Path(folder) / sample["image"]).is_file())
            self.assertEqual(len(sample["fields"]), 73)
            self.assertEqual(len({crop["split"] for crop in sample["fields"]}), 1)

    def test_dataset_validation_rejects_a_crop_moved_to_another_split(self):
        with tempfile.TemporaryDirectory() as folder:
            subprocess.run([sys.executable, str(ROOT / "tools/synthetic_data.py"), "generate",
                            "--output", folder, "--count", "1", "--seed", "7",
                            "--fixture", "life-glider", "--no-augment"], check=True, capture_output=True)
            path = Path(folder) / "manifest.json"
            manifest = json.loads(path.read_text())
            manifest["samples"][0]["fields"][0]["split"] = "test"
            path.write_text(json.dumps(manifest))
            command = subprocess.run([sys.executable, str(ROOT / "tools/synthetic_data.py"),
                                      "validate", "--manifest", str(path)], text=True, capture_output=True)
            self.assertNotEqual(command.returncode, 0)
            self.assertIn("split", command.stderr.lower())


class TrainingExport(unittest.TestCase):
    def test_one_synthetic_training_update_exports_a_parity_checked_model(self):
        source = Path(os.environ.get("DB2_TEST_BASE_MODEL", str(ROOT / "models/omr_model.onnx")))
        if not source.is_file() or any(importlib.util.find_spec(module) is None for module in ["torch", "onnx", "onnxruntime"]):
            self.skipTest("Run model setup first and set DB2_TEST_BASE_MODEL for training smoke checks")
        with tempfile.TemporaryDirectory() as folder:
            subprocess.run([sys.executable, str(ROOT / "tools/synthetic_data.py"), "generate",
                            "--output", folder, "--count", "1", "--seed", "7",
                            "--fixture", "life-glider", "--no-augment"], check=True, capture_output=True)
            output = Path(folder) / "adapted.onnx"
            command = subprocess.run([sys.executable, str(ROOT / "tools/train_model.py"),
                                      "--manifest", str(Path(folder)/"manifest.json"),
                                      "--base-model", str(source), "--output", str(output),
                                      "--epochs", "1", "--max-samples", "16", "--batch-size", "8"],
                                     text=True, capture_output=True)
            self.assertEqual(command.returncode, 0, command.stderr)
            report = json.loads(output.with_suffix(".report.json").read_text())
            self.assertGreater(report["optimizer_steps"], 0)
            self.assertLess(report["export_parity_max_abs_logit_error"], 0.0001)
            self.assertFalse(report["real_photos_validated"])


if __name__ == "__main__":
    unittest.main()
