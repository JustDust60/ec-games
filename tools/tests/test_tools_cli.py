"""Public command-line behavior checks; no imports from tool internals."""
import json
import hashlib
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
        source = Path(os.environ.get("DB2_TEST_NATIVE_MODEL", str(ROOT / "assets/scanner/omr-v3.onnx")))
        binary = Path(os.environ.get("DB2_TEST_NATIVE_BINARY", str(ROOT / "target/release/ec-games-scan")))
        if not source.is_file() or not binary.is_file() or importlib.util.find_spec("onnxruntime") is None:
            self.skipTest("Set DB2_TEST_BASE_MODEL and DB2_TEST_NATIVE_BINARY after building the native scanner")
        environment = os.environ.copy()
        environment["EC_GAMES_MODEL"] = str(source)
        environment.setdefault("ORT_DYLIB_PATH", str(ROOT / "models/libonnxruntime.dylib"))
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


class NativeCameraDataset(unittest.TestCase):
    def test_fresh_quality_rejections_retain_their_actual_native_exports(self):
        scanner = os.environ.get('DB2_TEST_SCANNER')
        if not scanner:
            self.skipTest('Set DB2_TEST_SCANNER to the public native CLI')
        with tempfile.TemporaryDirectory() as folder:
            generated = subprocess.run([sys.executable, str(ROOT/'tools/scanner_dataset.py'), 'generate',
                '--scanner', scanner, '--output', folder, '--count', '22', '--variants', '1',
                '--seed', '6103', '--include-unclear'], text=True, capture_output=True)
            self.assertEqual(generated.returncode, 0, generated.stderr)
            sample = json.loads((Path(folder)/'manifest.json').read_text())['samples'][21]
            self.assertEqual(sample['development_read']['error']['code'], 'photo_quality')
            self.assertEqual(len(sample['fields']), 70)
            self.assertTrue(all((Path(folder)/field['tensor']).stat().st_size == 16384
                                for field in sample['fields']))

    def test_regeneration_refuses_existing_data_before_a_failed_scan_can_relabel_tensors(self):
        scanner = os.environ.get('DB2_TEST_SCANNER')
        if not scanner:
            self.skipTest('Set DB2_TEST_SCANNER to the public native CLI')
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / 'dataset'
            command = [sys.executable, str(ROOT/'tools/scanner_dataset.py'), 'generate',
                '--scanner', scanner, '--output', str(output), '--count', '2', '--seed', '77']
            first = subprocess.run(command + ['--variants', '1'], text=True, capture_output=True)
            self.assertEqual(first.returncode, 0, first.stderr)
            self.assertEqual(json.loads(first.stdout)['native_crops'], 88)
            before = {str(p.relative_to(output)): hashlib.sha256(p.read_bytes()).hexdigest()
                      for p in output.rglob('*') if p.is_file()}
            failed_model = {**os.environ, 'EC_GAMES_MODEL': str(Path(folder)/'missing.onnx')}
            regenerated = subprocess.run(command + ['--variants', '2'], env=failed_model,
                                         text=True, capture_output=True)
            self.assertNotEqual(regenerated.returncode, 0)
            self.assertIn('not empty', regenerated.stderr)
            after = {str(p.relative_to(output)): hashlib.sha256(p.read_bytes()).hexdigest()
                     for p in output.rglob('*') if p.is_file()}
            self.assertEqual(after, before, 'Refused regeneration must preserve every original photo/label/tensor')
            fresh = Path(folder)/'fresh-failed'
            failed = subprocess.run([sys.executable, str(ROOT/'tools/scanner_dataset.py'), 'generate',
                '--scanner', scanner, '--output', str(fresh), '--count', '2', '--variants', '2', '--seed', '77'],
                env=failed_model, text=True, capture_output=True)
            self.assertEqual(failed.returncode, 0, failed.stderr)
            self.assertEqual(json.loads(failed.stdout)['native_crops'], 0)
            samples = json.loads((fresh/'manifest.json').read_text())['samples']
            self.assertEqual(len(samples), 4)
            self.assertTrue(all('error' in sample['development_read'] and not sample['fields'] for sample in samples))

    def test_camera_dataset_uses_exact_native_registered_tensors_for_related_views(self):
        scanner = os.environ.get('DB2_TEST_SCANNER')
        if not scanner:
            self.skipTest('Set DB2_TEST_SCANNER to the public native CLI')
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            output = root / 'dataset'
            command = subprocess.run([sys.executable, str(ROOT/'tools/scanner_dataset.py'), 'generate',
                '--scanner', scanner, '--output', str(output), '--count', '1', '--variants', '2', '--seed', '77'],
                text=True, capture_output=True)
            self.assertEqual(command.returncode,0,command.stderr)
            manifest = json.loads((output/'manifest.json').read_text())
            self.assertEqual(manifest['version'],3)
            self.assertEqual(manifest['domain'],'synthetic')
            samples = manifest['samples']
            self.assertEqual(len(samples),2)
            self.assertEqual(len({s['base_id'] for s in samples}),1)
            self.assertEqual(len({s['split'] for s in samples}),1)
            sample = samples[0]
            check = root/'direct'
            direct = subprocess.run([scanner,'--image',str(output/sample['image']),'--export-crops',str(check)],text=True,capture_output=True)
            self.assertEqual(direct.returncode,0,direct.stdout+direct.stderr)
            native = json.loads((check/'crops.json').read_text())
            self.assertEqual(len(sample['fields']),70)
            for expected, actual in zip(native['fields'], sample['fields']):
                self.assertEqual(actual['preprocessing'],'registered-gray64-v1')
                self.assertEqual((output/actual['tensor']).read_bytes(),(check/expected['tensor']).read_bytes())
                self.assertEqual(actual['split'],sample['split'])
                self.assertNotEqual(actual['field'],'attempt')

    def test_unusable_camera_cases_are_kept_and_reported_as_retakes(self):
        scanner = os.environ.get('DB2_TEST_SCANNER')
        if not scanner: self.skipTest('Set DB2_TEST_SCANNER')
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            generated = subprocess.run([sys.executable,str(ROOT/'tools/scanner_dataset.py'),'generate',
                '--scanner',scanner,'--output',folder,'--count','1','--variants','1','--quality-set'],text=True,capture_output=True)
            self.assertEqual(generated.returncode,0,generated.stderr)
            sample = json.loads((root/'manifest.json').read_text())['samples'][0]
            self.assertEqual(sample['mode'],'reject')
            self.assertIn('error',sample['development_read'])
            evaluated = subprocess.run([sys.executable,str(ROOT/'tools/scanner_dataset.py'),'evaluate',
                '--manifest',str(root/'manifest.json'),'--scanner',scanner,'--split','train','--output',str(root/'report.json')],text=True,capture_output=True)
            self.assertEqual(evaluated.returncode,0,evaluated.stderr)
            report = json.loads((root/'report.json').read_text())
            self.assertEqual(report['expected_retakes'],1)
            self.assertEqual(report['accepted_unusable'],0)

    def test_optical_ablation_and_real_hybrid_share_one_known_whole_sheet(self):
        scanner = os.environ.get('DB2_TEST_SCANNER')
        if not scanner: self.skipTest('Set DB2_TEST_SCANNER')
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            subprocess.run([sys.executable,str(ROOT/'tools/synthetic_data.py'),'generate','--output',folder,
                '--count','1','--seed','7','--fixture','life-glider','--style','fill','--no-augment'],check=True,capture_output=True)
            command = subprocess.run([sys.executable,str(ROOT/'tools/scanner_ablation.py'),'--manifest',str(root/'manifest.json'),
                '--scanner',scanner,'--split','train','--output',str(root/'comparison.json')],text=True,capture_output=True)
            self.assertEqual(command.returncode,0,command.stderr)
            result=json.loads((root/'comparison.json').read_text())
            for key in ['optical_only','hybrid']:
                self.assertEqual(result[key]['sheets'],1)
                self.assertEqual(result[key]['exact_clear_sheets'],1)
                self.assertEqual(result[key]['false_cells_clear'],0)
                self.assertEqual(result[key]['unexpected_unresolved_fields_clear'],0)
            self.assertEqual(result['optical_only']['rows'][0]['id'],result['hybrid']['rows'][0]['id'])


class NativeTensorTraining(unittest.TestCase):
    def test_training_rejects_corrupt_native_tensors_instead_of_using_old_png_crops(self):
        source = Path(os.environ.get('DB2_TEST_BASE_MODEL',str(ROOT/'models/omr_model.onnx')))
        if not source.is_file(): self.skipTest('Set DB2_TEST_BASE_MODEL')
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            subprocess.run([sys.executable,str(ROOT/'tools/synthetic_data.py'),'generate','--output',folder,
                '--count','1','--fixture','life-glider','--no-augment'],check=True,capture_output=True)
            path = root/'manifest.json'; manifest = json.loads(path.read_text())
            (root/'broken.f32').write_bytes(b'bad')
            manifest['samples'][0]['fields'][0].update(tensor='broken.f32',preprocessing='registered-gray64-v1')
            path.write_text(json.dumps(manifest))
            command = subprocess.run([sys.executable,str(ROOT/'tools/train_model.py'),'--manifest',str(path),
                '--base-model',str(source),'--output',str(root/'out.onnx'),'--epochs','1','--max-samples','16'],text=True,capture_output=True)
            self.assertNotEqual(command.returncode,0)
            self.assertIn('tensor',command.stderr.lower())
            evaluation = subprocess.run([sys.executable,str(ROOT/'tools/evaluate_model.py'),'--manifest',str(path),
                '--model',str(source),'--split','all'],text=True,capture_output=True)
            self.assertNotEqual(evaluation.returncode,0)
            self.assertIn('tensor',evaluation.stderr.lower())


if __name__ == "__main__":
    unittest.main()
