# Local classifier assets

Run `python3 tools/model.py fetch --output models/omr_model.onnx --runtime-dir models` once during setup. The finished Rust application loads these files locally; it never downloads models during inference. Manual input remains available if the selected reader or runtime is unavailable. Scanning then fails explicitly; it cannot silently fall back to the original permissive mark rule.

The classifier is [hermitkk/omr-checkbox-classifier](https://huggingface.co/hermitkk/omr-checkbox-classifier/tree/046c24e341099033cc565fa5ff0fbaea01fde938), pinned revision `046c24e341099033cc565fa5ff0fbaea01fde938`. Its author declares **AGPL-3.0**. Keep this provenance and honor those terms when redistributing the weights or derivatives. The downloaded artifact is not repository source code.

- Artifact SHA-256: `ada735da9eef990edc82e0c98c0621426b8b85bc35f204e3256f7ea89057e115`.
- Input: float32 `[N,1,64,64]`, grayscale normalized to `[-1,1]`.
- Output: float32 `[N,1]` **raw logits**, followed by one sigmoid in native Rust.
- Actual inspected artifact: 147,586 bytes and 35,377 FP32 initializer values.

Native inference uses [ONNX Runtime 1.23.2](https://github.com/microsoft/onnxruntime/releases/tag/v1.23.2), MIT, loaded dynamically through the dual MIT/Apache-2.0 [`ort` Rust bindings](https://github.com/pykeio/ort). The setup command verifies the official macOS arm64 archive SHA-256 `b4d513ab2b26f088c66891dbbc1408166708773d7cc4163de7bdca0e9bbb7856`, extracts only its regular library/license files, and retains the runtime's LICENSE and ThirdPartyNotices. Its archive digest was checked against the official GitHub release API.

The revision-5 candidate is bundled at `assets/scanner/omr-v3.onnx` with `recognizer-v3.json`, its training report and the AGPL license. It reuses the existing 35,377-parameter architecture, adapted on exact native crops from synthetic camera photographs. The original `models/omr_model.onnx` remains the reference artifact and is not overwritten. Runtime defaults are the bundled candidate and `models/libonnxruntime.dylib`. `EC_GAMES_MODEL` and `ORT_DYLIB_PATH` can select local paths. The approved model checksum is enforced. To evaluate an explicitly adapted local model, also set `EC_GAMES_MODEL_SHA256` to the digest in its export report. Restart after changing the process-wide native runtime.

Downloaded reference weights, native binaries, generated data and downloaded runtime notices remain local and ignored. The small selected candidate weights and their provenance/license are intentionally tracked under `assets/scanner/`. Include the appropriate notices if packaging those files for another machine. No cloud inference or Python service is required.


The selected policy combines local paper contrast, mark shape and NN agreement. Raw neural probability alone does not select a mark. Weak fields remain empty and unresolved; bad global quality requests a retake. The current real photograph is development data, and synthetic validation does not establish fresh phone/daylight readiness. See `docs/validation/revision5-scanner.md`.

For a standalone staged release, copy the candidate as `models/omr_model.onnx` together with `recognizer-v3.json`, `training-v3.json`, `LICENSE-AGPL-3.0.txt`, the native runtime and its notices/provenance. Set `EC_GAMES_MODEL`, `EC_GAMES_MODEL_SHA256` and `ORT_DYLIB_PATH` explicitly to the staged files. The policy is compiled into the binary; it has no dependency on a source `assets/` directory at runtime.

Reproduce the synthetic camera corpus with `tools/scanner_dataset.py generate --scanner "$SCANNER" --forms-dir "$PRINTED_FORMS" --output "$DATASET" --count 120 --variants 2 --seed 6103 --include-unclear`, using the paths documented in `AGENTS.md` for the original forms. Train with `tools/train_model.py --manifest "$DATASET/manifest.json" --base-model "$REFERENCE_MODEL" --output "$CANDIDATE" --epochs 4 --batch-size 96 --learning-rate 0.0003 --threads 1`. Keep test labels unused until the candidate is frozen. Related views, base sheets, whole mark patterns and lighting/rotation families remain split before augmentation. `--quality-set` generates separately labeled unusable framing/blur cases; the evaluation CLI keeps rejections and unresolved/correction burden visible.
