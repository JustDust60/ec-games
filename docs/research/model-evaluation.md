# Pretrained SmallOMRNet artifact evaluation

Evaluated on 2026-10-29 on the user's Apple M1 Pro Mac, 16 GB RAM. This is an exploratory research experiment, not an application test or real-camera accuracy measurement. All downloaded artifacts, the isolated Python environment, source-form rasters, and exploratory scripts remain under `/private/tmp/ec-games-model-evaluation`; no original teacher PDF or full JSON contract was copied into the repository. No training was performed.

## Result

The existing pretrained model runs locally and is small enough to remain a serious reuse candidate. Its actual ONNX graph is simpler than the model-card estimate suggests. CPU neural inference is comfortably below the likely photo-transfer and registration costs, although those other costs have **not** been measured.

Recognition is the unresolved issue: synthetic black fills, crosses, and ticks work, while several clearly visible gray/faint marks are classified confidently as empty. Crop context also matters: an unpadded empty Life-grid cell was classified as marked. Reusing these weights requires DB-2-specific crop/quality validation and a fallback or disagreement signal; neural confidence alone does not detect these failures.

## Artifact and exact native interface

The artifact was fetched from the author's primary repository at a pinned revision, with its SHA-256 verified before parsing. The pinned README and configuration were also fetched and read, without executing author code. The repository tree supplies templates and configuration but no separate Python training/inference source files; the README contains a Python inference example. [Pinned repository](https://huggingface.co/hermitkk/omr-checkbox-classifier/tree/046c24e341099033cc565fa5ff0fbaea01fde938), [pinned ONNX download](https://huggingface.co/hermitkk/omr-checkbox-classifier/resolve/046c24e341099033cc565fa5ff0fbaea01fde938/omr_model.onnx), [pinned configuration](https://huggingface.co/hermitkk/omr-checkbox-classifier/blob/046c24e341099033cc565fa5ff0fbaea01fde938/config/config.yaml).

| Item | Inspected value |
| --- | --- |
| Repository revision | `046c24e341099033cc565fa5ff0fbaea01fde938` |
| Artifact | `omr_model.onnx`, 147,586 bytes |
| SHA-256 | `ada735da9eef990edc82e0c98c0621426b8b85bc35f204e3256f7ea89057e115` |
| ONNX IR / operator set | IR 8 / standard ONNX opset 17 |
| Producer metadata | `pytorch`, version `2.12.0` |
| Input | Name `input`; contiguous float32 NCHW tensor `[N, 1, 64, 64]`; dynamic batch `N` |
| Output | Name `logit`; float32 tensor `[N, 1]` |
| Stored parameters | 26 FP32 initializers, totaling **35,377 scalar values** |
| Nodes | 11 `Conv`, 12 `Relu`, 1 `GlobalAveragePool`, 1 `Flatten`, 2 `Gemm` |
| Output activation | Last node is `Gemm`; **no sigmoid exists in the exported graph** |
| Model check | `onnx.checker.check_model` passed |
| License metadata | Author repository declares AGPL-3.0 |

The model card's estimated parameter count is not the exported initializer count. Record the inspected artifact rather than repeating that estimate. Its README architecture describes a sigmoid, but the actual artifact outputs a logit, so native inference must apply sigmoid **exactly once**: `p(marked) = 1 / (1 + exp(-logit))`, using a numerically stable implementation. This resolves the ambiguity identified in [the discovery note](form-scanning.md).

The evaluated preprocessing follows the author's example: grayscale crop, resize to 64×64 with OpenCV `INTER_LINEAR`, cast to float32, then `(pixel / 255 - 0.5) / 0.5`. It retains dark ink as low normalized values; do not invert black and white. Native preprocessing needs numerical parity checks against these recorded inputs. The crop experiment used padding ratios of 0, 0.15, and 0.35 **per side**; that per-side interpretation is an experiment choice, not a verified reproduction of unavailable author crop code. [Pinned author example](https://huggingface.co/hermitkk/omr-checkbox-classifier/blob/046c24e341099033cc565fa5ff0fbaea01fde938/README.md).

Only `CPUExecutionProvider` was registered for measured inference. The installed wheel also advertises CoreML and Azure providers; neither was exercised. Successful Python calls exercise the native ONNX Runtime library, but Rust bindings, a standalone C package, Core ML conversion, and `tract` compatibility have not been tested.

## Measured neural-only timing

Environment: arm64 macOS 26.7.1; Python 3.10.10; ONNX 1.23.2; ONNX Runtime 1.23.2; NumPy 1.26.4; OpenCV 4.7.0; Pillow 9.5.0. Packages were installed only into the temporary virtual environment. NumPy was pinned there to match the existing OpenCV binary; system packages were not changed.

Inputs were already allocated, normalized, contiguous float32 tensors. Each measurement covers `session.run` and its Python/native-call overhead, **excluding** PDF/image decoding, crop extraction, registration, sigmoid conversion, phone transfer, preview rendering, and simultaneous game rendering. Each batch had 30 warm-up calls. A repeated identical crop was used for timing; this measures shape/batch cost, not recognition diversity.

| CPU setting | Batch size | Measured runs | Warm p50 | Warm p95 |
| --- | ---: | ---: | ---: | ---: |
| Explicit single thread for intra/inter-op | 1 | 1,000 | 0.265 ms | 0.280 ms |
| Explicit single thread for intra/inter-op | 14 | 300 | 3.588 ms | 3.779 ms |
| Explicit single thread for intra/inter-op | 73 | 200 | 18.987 ms | 19.658 ms |
| Runtime default threading | 1 | 1,000 | 0.136 ms | 0.160 ms |
| Runtime default threading | 14 | 300 | 0.926 ms | 0.983 ms |
| Runtime default threading | 73 | 200 | 4.420 ms | 4.648 ms |

Batch 14 corresponds to the number of option boxes on an evolution form; batch 73 corresponds to six team boxes, three attempt boxes, and 64 Life cells. These field counts are not the complete scanner workload. Default threading was faster in this experiment, but its contention with six active game views remains unmeasured.

With ONNX Runtime already imported and filesystem caches warm, repeated single-thread session creation had p50 0.805 ms / p95 1.973 ms over ten sessions. First batch-1 inference after those session creations had p50 0.287 ms / p95 0.335 ms. The first session creation in the main evaluation process took 28.141 ms; distinguish that from later warm creations.

Five additional fresh-interpreter launches measured startup separately. Median total process wall time was 166.573 ms, with a range of 147.141–338.391 ms; this includes Python startup/imports/shutdown and is **not** a prediction of Rust application startup. Inside those processes, median NumPy/ORT import time was 117.590 ms, session creation 3.869 ms, and first inference 1.545 ms. These are process-fresh observations, not controlled cold-disk measurements.

## Exploratory synthetic crop observations

The unchanged Life and evolution PDFs were rasterized locally at 300 DPI. Three field locations were selected using the supplied geometry: a Life team checkbox, Life cell D4, and the evolution M2 checkbox. Marks were drawn only on temporary raster crops. Eight styles across three locations and three padding choices produced **72 illustrative crops**, not a representative validation dataset. The contact sheet was visually inspected to confirm that the intended printed fields and marks were present.

The following table shows raw model probabilities with 0.35 padding per side, before any binarization or correction. Values are outputs for these particular synthetic examples, not calibrated confidence or accuracy estimates.

| Synthetic mark | Life team checkbox | Life cell D4 | Evolution M2 checkbox |
| --- | ---: | ---: | ---: |
| Blank | 0.000298 | 0.091672 | 0.002761 |
| Black fill | 0.999993 | 0.999987 | 0.999992 |
| Black X | >0.999999 | 0.999999 | >0.999999 |
| Black tick | 0.999993 | 0.999991 | 0.999999 |
| Gray fill, intensity 170/255 | 0.234482 | **0.012339** | 0.655553 |
| Faint X, intensity 185/255 | **0.089569** | **0.014054** | **0.150183** |
| Small gray partial fill | 0.000434 | 0.006886 | 0.003541 |
| Very pale erasure-like X | 0.000524 | 0.003320 | 0.003333 |

At a 0.5 decision threshold, several deliberately marked gray/faint examples become empty. Their low probabilities show why simply highlighting values near 0.5 is insufficient. The pale erasure-like sample is inherently ambiguous about intent; the experiment does not establish whether an actual child erased it or intended a light mark.

Without padding, the **blank Life cell scored 0.851920**. The same blank at 0.15 padding scored 0.000030, and at 0.35 padding scored 0.091672. Padding is consequently part of the interface to validate, not a harmless presentation detail. Adjacent filled cells and camera misalignment were not yet explored.

An additional Otsu-binarization experiment on the 24 crops with 0.35 padding repaired the three large gray-fill examples: all then scored above 0.999999. It did **not** repair the faint X examples; their probabilities became 0.000179, 0.059946, and 0.001675. In those crops the dark printed border dominated the threshold and the pale strokes disappeared. Therefore a global Otsu pass is not an established solution to faint marks. Lighting, noise, shadows, perspective errors, real erasures, and partial occlusions remain unvalidated.

## Consequence for the planned implementation

Continue with the existing pretrained artifact as an experiment before training a replacement. Keep registration, crop preprocessing, model inference, whole-form validation, and teacher confirmation separate. The neural signature above is suitable for a narrow native inference adapter; runtime/deployment footprint must be measured separately from the 148 kB model size.

The next discriminating checks are real photos tomorrow, neighboring Life marks, and a border-excluding OMR disagreement signal that can flag visible ink even when the neural output confidently says empty. Synthetic fixtures should include faint strokes and blank grid cells precisely because this exploration exposed failures there. Any adaptation should be evaluated on disjoint examples; no synthetic-only score should be advertised as real-phone accuracy. Manual correction remains necessary.

Temporary reproduction artifacts: `evaluate.py` generates the base crop/timing experiment; `results.json` records raw results plus the Otsu/fresh-process follow-ups; `crop-contact-sheet.png` shows the inspected crops; `artifacts/` contains the pinned ONNX/README/configuration. The local inference commands ran under the normal network-restricted tool sandbox; only earlier artifact fetching and isolated package installation required network access. No cloud inference or model download occurred during inference.
