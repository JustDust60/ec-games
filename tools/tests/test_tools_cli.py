"""Public command-line behavior checks; no imports from tool internals."""
import json
import importlib.util
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from PIL import Image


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
                "team": 3, "game": "life", "life_mode": "finite",
                "cells": [[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]],
                "mutation": None, "selection": None,
            })
            self.assertEqual(manifest["version"], 2)
            self.assertTrue((Path(folder) / sample["image"]).is_file())
            self.assertEqual(len(sample["fields"]), 70)
            self.assertFalse(any(crop["field"] == "attempt" for crop in sample["fields"]))
            self.assertEqual(len({crop["split"] for crop in sample["fields"]}), 1)

    def test_obsolete_attempt_marks_are_independent_visual_noise(self):
        with tempfile.TemporaryDirectory() as folder:
            submissions = []
            counts = {}
            hashes = []
            labeled_crops = []
            for mode in ["blank", "single", "multiple", "random", "random"]:
                output = Path(folder) / str(len(submissions))
                command = subprocess.run(
                    [sys.executable, str(ROOT / "tools/synthetic_data.py"), "generate",
                     "--output", str(output), "--count", "1", "--seed", "7",
                     "--fixture", "life-glider", "--style", "fill", "--no-augment",
                     "--attempt-marks", mode], text=True, capture_output=True,
                )
                self.assertEqual(command.returncode, 0, command.stderr)
                sample = json.loads((output / "manifest.json").read_text())["samples"][0]
                submissions.append(sample["submission"])
                with Image.open(output / sample["image"]) as image:
                    # Worked centers of the three existing printed boxes in the
                    # 4 px/mm procedural sheet; semantic crop entries omit them.
                    counts[mode] = sum(image.getpixel(center) < 200 for center in [(290, 322), (374, 322), (458, 322)])
                    self.assertEqual(image.getpixel((272, 304)), 0)  # Outline remains.
                self.assertFalse(any(field["field"] == "attempt" for field in sample["fields"]))
                labeled_crops.append([(output / field["image"]).read_bytes() for field in sample["fields"]])
                if mode == "random":
                    hashes.append(sample["image_sha256"])
            self.assertTrue(all(submission == submissions[0] for submission in submissions))
            self.assertEqual(counts["blank"], 0)
            self.assertEqual(counts["single"], 1)
            self.assertEqual(counts["multiple"], 3)
            self.assertEqual(hashes[0], hashes[1])
            self.assertTrue(all(crops == labeled_crops[0] for crops in labeled_crops))

    def test_current_and_legacy_manifests_validate_without_rewriting_data(self):
        with tempfile.TemporaryDirectory() as folder:
            for fixture, active_fields, obsolete_fields in [("life-glider", 70, 3), ("bats", 12, 2)]:
                output = Path(folder) / fixture
                subprocess.run([sys.executable, str(ROOT / "tools/synthetic_data.py"), "generate",
                                "--output", str(output), "--count", "1", "--seed", "7",
                                "--fixture", fixture, "--no-augment"], check=True, capture_output=True)
                path = output / "manifest.json"
                original = path.read_bytes()
                command = subprocess.run([sys.executable, str(ROOT / "tools/synthetic_data.py"),
                                          "validate", "--manifest", str(path)], text=True, capture_output=True)
                self.assertEqual(command.returncode, 0, command.stderr)
                self.assertEqual(json.loads(command.stdout)["images"], active_fields + 1)
                self.assertEqual(path.read_bytes(), original)

                # Historical v1 datasets include labels/crops for attempt boxes.
                # Feed that documented public format through the same CLI;
                # existing images/data must remain untouched.
                legacy = json.loads(original)
                legacy["version"] = 1
                legacy["generator"] = "db2-synthetic-v1"
                sample = legacy["samples"][0]
                sample["submission"].pop("life_mode")
                sample["submission"]["attempt"] = 1
                for value in range(1, obsolete_fields + 1):
                    sample["fields"].append({"field": "attempt", "value": value, "marked": value == 1,
                                             "split": sample["split"], "image": sample["fields"][0]["image"]})
                path = output / "legacy.json"
                path.write_text(json.dumps(legacy))
                original = path.read_bytes()
                command = subprocess.run([sys.executable, str(ROOT / "tools/synthetic_data.py"),
                                          "validate", "--manifest", str(path)], text=True, capture_output=True)
                self.assertEqual(command.returncode, 0, command.stderr)
                self.assertEqual(json.loads(command.stdout)["images"], active_fields + obsolete_fields + 1)
                self.assertEqual(path.read_bytes(), original)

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


class NativeEvaluation(unittest.TestCase):
    def test_native_scanner_ignores_attempt_noise_in_current_and_historical_datasets(self):
        source = Path(os.environ.get("DB2_TEST_BASE_MODEL", str(ROOT / "models/omr_model.onnx")))
        binary = Path(os.environ.get("DB2_TEST_NATIVE_BINARY", str(ROOT / "target/release/ec-games-scan")))
        if not source.is_file() or not binary.is_file() or importlib.util.find_spec("onnxruntime") is None:
            self.skipTest("Set DB2_TEST_BASE_MODEL and DB2_TEST_NATIVE_BINARY after building the native scanner")
        environment = os.environ.copy()
        environment["EC_GAMES_MODEL"] = str(source)
        environment.setdefault("ORT_DYLIB_PATH", str(source.parent / "libonnxruntime.dylib"))
        with tempfile.TemporaryDirectory() as folder:
            subprocess.run([sys.executable, str(ROOT / "tools/synthetic_data.py"), "generate",
                            "--output", folder, "--count", "1", "--seed", "7",
                            "--fixture", "life-glider", "--style", "fill", "--no-augment",
                            "--attempt-marks", "multiple"], check=True, capture_output=True)
            current_path = Path(folder) / "manifest.json"
            legacy = json.loads(current_path.read_text())
            legacy["version"] = 1
            legacy["generator"] = "db2-synthetic-v1"
            sample = legacy["samples"][0]
            sample["submission"].pop("life_mode")
            sample["submission"]["attempt"] = 2
            for value in range(1, 4):
                sample["fields"].append({"field": "attempt", "value": value, "marked": False,
                                         "split": sample["split"], "image": sample["fields"][0]["image"]})
            legacy_path = Path(folder) / "legacy.json"
            legacy_path.write_text(json.dumps(legacy))
            blank_output = Path(folder) / "blank"
            subprocess.run([sys.executable, str(ROOT / "tools/synthetic_data.py"), "generate",
                            "--output", str(blank_output), "--count", "1", "--seed", "7",
                            "--fixture", "life-glider", "--style", "fill", "--no-augment",
                            "--attempt-marks", "blank"], check=True, capture_output=True)
            for path in [legacy_path, current_path, blank_output / "manifest.json"]:
                command = subprocess.run([sys.executable, str(ROOT / "tools/evaluate_model.py"),
                                          "--manifest", str(path), "--split", "all", "--model", str(source),
                                          "--native-binary", str(binary)], env=environment,
                                         text=True, capture_output=True)
                self.assertEqual(command.returncode, 0, command.stderr)
                report = json.loads(command.stdout)
                self.assertEqual(report["scanner_exact_sheets"], 1)
                self.assertEqual(report["nonambiguous_fields"], 70)
                self.assertFalse(report["real_photos_validated"])
                native = report["results"][0]["scanner"]
                self.assertTrue(native["stats"]["model_available"])
                self.assertNotIn("attempt", native["draft"])
                self.assertEqual(sorted(native["draft"]["cells"]), [[2, 4], [3, 2], [3, 4], [4, 3], [4, 4]])


if __name__ == "__main__":
    unittest.main()
