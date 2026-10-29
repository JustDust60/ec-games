# Revision 2 synthetic-tool contract validation

The generator now writes version 2 manifests. Submissions contain `team`, `game`, `life_mode: "finite"`, `cells`, `mutation`, and `selection`; there is no attempt label. Labeled crops cover 70 Life fields or 12 bats fields. Printed attempt-box outlines remain unchanged.

`generate --attempt-marks blank|single|multiple|random` adds independent nuisance marks to those obsolete boxes. The default is `random`; `multiple` fills every obsolete box. A separate deterministic RNG prevents this choice from changing the input, useful crop images, later examples, or split isolation. The existing generic mark styles and model-training path remain available.

Dataset validation accepts historical version 1 manifests with 73/14 fields and current version 2 manifests with 70/12. It does not rewrite user files. Evaluation ignores obsolete attempt crops in application-relevant model metrics and ignores attempt values in whole-sheet comparison. Missing `life_mode` in old manifests defaults to `finite`; ONNX sessions remain unrelated to classroom groups.

## Red → green

The existing named-fixture test first failed because the generated submission still included `attempt`. After the generator change, it passed with the known five-cell glider, version 2, and 70 labeled fields. The nuisance-mark test failed on the missing CLI option, then passed for blank/single/conflicting/random marks while useful crop bytes and submissions stayed identical. The version-compatibility test failed on the old field-count rule, then passed for both versions and both games without changing manifest bytes.

The native evaluation slice invoked the actual release `ec-games-scan`, pinned model, and native ONNX Runtime. Its historical-manifest case first failed with zero exact sheets because the evaluator compared the obsolete attempt value. After correction, current and historical manifests give the exact known glider with `model_available: true`. Both completely blank and conflicting attempt marks are covered; no fake scanner or model is used.

## Commands and results

```sh
DB2_TEST_BASE_MODEL=/Users/melikhov/Repos/ec-games/models/omr_model.onnx \
DB2_TEST_NATIVE_BINARY=/Users/melikhov/Repos/ec-games/target/release/ec-games-scan \
/private/tmp/ec-games-model-evaluation/venv/bin/python tools/tests/test_tools_cli.py -v
```

All **7 tests passed, no skips**, including real optimizer/export and actual native scanner evaluation. The scanner environment explicitly selects the real model and native library, and the test requires `model_available` rather than allowing heuristic-only fallback.

A separately retained one-sheet evaluation/training smoke run used seed 7, the known glider, fill style, no augmentation, and conflicting obsolete attempt marks. Artifacts stay outside the repository in `/private/tmp/ec-games-revision2-tools-validation`:

- Whole-sheet hybrid scanner: exact team/game/cells/choices, real model loaded, approximately 48.7 ms in that fresh process.
- Standalone crop model: 69/70 correct (98.57%); E3 disagreed and the hybrid scanner exposed a review warning while producing the correct editable input. This does not establish broad recognition accuracy.
- Fine-tuning/export: 16 synthetic crop samples, **2 actual optimizer updates**, maximum ONNX-vs-PyTorch logit difference **4.76837158203125×10⁻⁶**. The exported adaptation is a smoke artifact, not a replacement for the pinned default model.
- Base weights SHA-256: `ada735da9eef990edc82e0c98c0621426b8b85bc35f204e3256f7ea89057e115`.

These are synthetic and developer-machine checks. Real photographs, pencil variation, physical camera transfer, classroom lighting, and projection readability still require physical rehearsal. No server was needed or started for these CLI checks.
