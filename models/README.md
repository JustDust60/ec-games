# Local classifier assets

Run `python3 tools/model.py fetch --output models/omr_model.onnx --runtime-dir models` once during setup. The finished Rust application loads these files locally; it never downloads models during inference. Model/runtime absence leaves manual input available and makes scanning use mark measurements with an explicit review warning.

The classifier is [hermitkk/omr-checkbox-classifier](https://huggingface.co/hermitkk/omr-checkbox-classifier/tree/046c24e341099033cc565fa5ff0fbaea01fde938), pinned revision `046c24e341099033cc565fa5ff0fbaea01fde938`. Its author declares **AGPL-3.0**. Keep this provenance and honor those terms when redistributing the weights or derivatives. The downloaded artifact is not repository source code.

- Artifact SHA-256: `ada735da9eef990edc82e0c98c0621426b8b85bc35f204e3256f7ea89057e115`.
- Input: float32 `[N,1,64,64]`, grayscale normalized to `[-1,1]`.
- Output: float32 `[N,1]` **raw logits**, followed by one sigmoid in native Rust.
- Actual inspected artifact: 147,586 bytes and 35,377 FP32 initializer values.

Native inference uses [ONNX Runtime 1.23.2](https://github.com/microsoft/onnxruntime/releases/tag/v1.23.2), MIT, loaded dynamically through the dual MIT/Apache-2.0 [`ort` Rust bindings](https://github.com/pykeio/ort). The setup command verifies the official macOS arm64 archive SHA-256 `b4d513ab2b26f088c66891dbbc1408166708773d7cc4163de7bdca0e9bbb7856`, extracts only its regular library/license files, and retains the runtime's LICENSE and ThirdPartyNotices. Its archive digest was checked against the official GitHub release API.

Defaults are `models/omr_model.onnx` and `models/libonnxruntime.dylib`. `EC_GAMES_MODEL` and `ORT_DYLIB_PATH` can select local paths. The approved model checksum is enforced. To evaluate an explicitly adapted local model, also set `EC_GAMES_MODEL_SHA256` to the digest in its export report. Restart after changing the process-wide native runtime.

Weights, native binaries, generated provenance, and downloaded notices remain local and ignored. Include the appropriate notices if packaging those files for another machine. No cloud inference or Python service is required.
