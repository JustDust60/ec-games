# Local form scanning and small-model research

Research date: 2026-10-29. Target: the user's Apple M1 Pro Mac with 16 GB RAM. This note contains proposals and source research, not measured latency or recognition accuracy. No model was downloaded or trained. The local-only brief, JSON contract, and teacher materials have not been copied into this repository.

## Recommendation

Use fixed-template geometry to locate the fields and **evaluate an existing task-specific pretrained OMR classifier first**. The closest candidate found is `hermitkk/omr-checkbox-classifier`, which supplies a small ONNX checkbox model. Compare it against optical mark recognition (OMR, local contrast and ink measurements) on generated DB-2 examples and tomorrow's real photos before committing to custom training. A pretrained model is a candidate for immediate reuse, not evidence that its accuracy transfers to these forms.

Choose by complete-sheet correctness, correction burden, and end-to-end latency on this Mac. Generate DB-2 examples for evaluation and, only if necessary, adaptation. If existing weights fail on faint marks or the Life grid, consider fine-tuning them or a tiny custom classifier; a general ImageNet backbone is a later fallback. The user's few real photos available tomorrow are essential. Synthetic scores alone cannot demonstrate real-camera accuracy. All recognition and simulation should work offline after dependencies and weights have been obtained once and bundled locally.

## Pipeline and task boundary

The supplied DB-2 contract describes fixed A4 forms, four identical registration targets, static template QR payloads, option boxes, and an 8×8 binary grid. There is no arbitrary handwriting to recognize. The proposed pipeline is:

1. Decode the phone image and apply its orientation metadata. Detect the expected QR payload and the registration targets on a reduced-resolution image.
2. Use the detected QR location relative to the targets to choose the canonical page orientation. Four identical corner targets alone cannot distinguish an upside-down sheet. An unreadable QR requires explicit template/orientation selection; an unknown payload requires rejection or explicit correction.
3. Refine the target positions and rectify to a bounded-resolution A4 image. Use the contract's field rectangles; do not infer new field positions from text.
4. Extract box and cell crops using a documented crop policy. OMR should ignore printed borders; a pretrained model must initially receive its documented border/padding context. Normalize according to the selected model or OMR method. Produce mark probabilities and quality/ambiguity flags.
5. Validate whole-sheet constraints and present an editable reconstruction. Missing/multiple option selections, excessive Life cells, and uncertain marks require correction rather than silently selecting a likely answer.
6. Translate the confirmed reconstruction through the same input parser used by keyboard entry. Recognition never consumes an attempt or starts a simulation by itself. Repeated submissions use the session/group, team, game, and attempt key.

The homography implementation is conventional: OpenCV supplies four-point perspective transforms and image warping; Rust's `imageproc::Projection::from_control_points` and `warp_into` provide corresponding projective primitives. [OpenCV transforms](https://docs.opencv.org/4.x/da/d54/group__imgproc__transform.html), [imageproc projection](https://docs.rs/imageproc/latest/imageproc/geometric_transformations/struct.Projection.html), [imageproc warp](https://docs.rs/imageproc/latest/imageproc/geometric_transformations/fn.warp_into.html).

Registration quality must be checked against additional evidence such as target outlines and expected grid-line locations. A homography fitted to exactly four target centers can fit those centers exactly, so their fitted residual alone is not a useful correctness check. Blurred targets, a folded page, or a wrong target combination must remain recoverable errors.

## Existing implementations to build on

| Option | Verified capabilities and integration | Assessment for this project |
| --- | --- | --- |
| Rust `image` + `imageproc` + `rqrr` | Native Rust image decoding, projective transforms, contour extraction, adaptive thresholding, and QR finding/decoding. | First candidate when a self-contained Rust build is the priority. Marker grouping and quality checks remain project code. |
| Rust `opencv` bindings to C++ OpenCV | Existing bindings expose OpenCV; module features can be restricted rather than enabled wholesale. OpenCV has perspective warping, adaptive thresholding, and a QR detector. | A strong reference implementation or fallback if real-photo registration is difficult. Requires OpenCV and Clang at build time; packaging should account for native libraries. |
| Apple Vision + Core ML behind a small native adapter | Vision has rectangle and barcode requests and can run supplied Core ML models. | Useful macOS-specific candidate. Rectangle detection does not by itself read filled fields; printed targets still need validation. A proposed C ABI adapter can isolate the Objective-C API from Rust. |

The Rust capabilities above are documented by their maintainers: [image](https://github.com/image-rs/image), [imageproc contours](https://docs.rs/imageproc/latest/imageproc/contours/fn.find_contours.html), [imageproc adaptive threshold](https://docs.rs/imageproc/latest/imageproc/contrast/fn.adaptive_threshold.html), [rqrr](https://github.com/WanzenBug/rqrr). `imageproc` explicitly advises benchmarking its parallel variants for the particular workload rather than assuming parallel execution wins. [imageproc README](https://github.com/image-rs/imageproc).

OpenCV integration and build/module requirements are documented in [opencv-rust](https://github.com/twistedfall/opencv-rust). Its image thresholding documentation explains local thresholds for uneven illumination, and `QRCodeDetector` provides QR detection and decoding. [OpenCV thresholding](https://docs.opencv.org/4.x/d7/d4d/tutorial_py_thresholding.html), [QR detector](https://docs.opencv.org/4.x/de/dc3/classcv_1_1QRCodeDetector.html).

Apple documents projected-rectangle observations, barcode observations, and supplied-model object recognition. These are API capabilities, not evidence of DB-2 mark accuracy or a guaranteed hardware execution path. [Rectangle requests](https://developer.apple.com/documentation/vision/vndetectrectanglesrequest), [barcode requests](https://developer.apple.com/documentation/vision/vndetectbarcodesrequest), [Vision/Core ML sample](https://developer.apple.com/documentation/vision/recognizing-objects-in-live-capture).

## Existing pretrained checkbox solutions

**Closest task fit: `hermitkk/omr-checkbox-classifier`.** Its author supplies SmallOMRNet for filled/empty exam-checkbox crops: 64×64 grayscale, documented normalization mean/std 0.5/0.5, padded box crops, and an estimated ~120k parameters. It was trained on synthetic PDF-template crops and is marked AGPL-3.0. The author explicitly reports failures on faint pencil/gray ink and unresolved erasure ambiguity. The architecture describes a sigmoid output while sample inference applies sigmoid to a purported logit; inspect the exported graph rather than applying sigmoid twice. [Author's model card](https://huggingface.co/hermitkk/omr-checkbox-classifier).

The file page shows a directly downloadable **148 kB ONNX artifact**, with SHA-256 `ada735da9eef990edc82e0c98c0621426b8b85bc35f204e3256f7ea89057e115`. Verify the actual graph, parameter count, datatype, shapes, and output semantics: the file size alone does not confirm the card's architecture estimate. [ONNX artifact metadata and download](https://huggingface.co/hermitkk/omr-checkbox-classifier/blob/main/omr_model.onnx). No artifact has been downloaded in this research.

DB-2's connected Life grid differs from isolated answer-sheet boxes. It needs separate validation, including effects of neighboring marks and padding. AGPL-3.0 must fit the intended project distribution before adopting these weights. The candidate's admitted pencil/erasure limitations make it a useful starting experiment, not a reliable finished scanner.

**Paper-checkbox detector: `wendys-llc/checkbox-detector`.** The author's model card describes a YOLO12n ONNX model with checked/unchecked classes, 1024×1024 RGB input, trained on document pages. It supplies actual task-specific weights rather than generic COCO labels. The card marks the model Apache-2.0 and says the Python wrapper auto-downloads it. [Model card](https://huggingface.co/wendys-llc/checkbox-detector). The file listing shows `checkbox_yolo12n.onnx` at **10.8 MB**, while the card describes 10.3 MB; pin and measure the actual artifact. [Files](https://huggingface.co/wendys-llc/checkbox-detector/tree/main). It solves whole-page localization we already know, may miss filled Life cells that are not separate checkboxes, and adds model/postprocessing work. It is a secondary candidate. Confirm model/base-code provenance before redistribution rather than relying on one metadata tag.

**Less suitable: `wendys-llc/checkbox-classifier`.** This is a fine-tuned EfficientNet-B0 checked/unchecked classifier, marked Apache-2.0, with 4.05M parameters and 224×224 RGB input. Crucially, its full card states it targets **UI screenshots and interface images**. It should not be presented as a pretrained paper-mark specialist. [Model card](https://huggingface.co/wendys-llc/checkbox-classifier). The file tree supplies a **16.3 MB safetensors** model plus configuration, not an ONNX deployment artifact. A one-time export and parity check would be needed for the proposed native runtime. [Files](https://huggingface.co/wendys-llc/checkbox-classifier/tree/main).

Existing Python wrappers need not become the application server: obtain a pinned weight artifact once, reproduce its preprocessing/postprocessing in native code, and load it locally. Final selection remains dependent on measured DB-2 task fit.

## Fallback neural training candidates

**Tiny custom classifier, proposed architecture.** Use a 64×64 grayscale field crop; three 3×3 stride-2 convolutions with 8, 16, and 32 output channels and ReLU; global average pooling; and a three-class linear head. Including biases, this design has 5,987 trainable parameters, approximately 24 KB of raw FP32 parameter values before serialization and metadata. This is a calculated design size, not a measured deployed artifact. Train on `blank`, `marked`, and visibly `ambiguous` examples, while retaining an abstention threshold and independent image-quality checks. Compare 32×32 and 64×64 inputs only after examining faint pencil strokes; smaller crops can discard useful evidence. The model has no external pretrained-weight dependency. It is a candidate, not an assumption that scratch training will beat transfer learning.

**Pretrained base: torchvision MobileNetV3-Small.** The official `IMAGENET1K_V1` weights have 2,542,856 parameters and a documented 9.8 MB file size. The reference preprocessing resizes to 256, crops to 224, rescales to 0–1, and applies ImageNet channel normalization. These weights classify ImageNet objects, not marked boxes. Replace and fine-tune the classifier on field crops; preserve the complete field crop rather than center-cropping an entire page. Start with the documented input size and explicitly validate any smaller input or quantized export. [Model and preprocessing](https://docs.pytorch.org/vision/main/models/generated/torchvision.models.mobilenet_v3_small.html). The official model source identifies the downloadable checkpoint as `https://download.pytorch.org/models/mobilenet_v3_small-047dcff4.pth`; download only as part of the approved training experiment. [Checkpoint declaration](https://github.com/pytorch/vision/blob/main/torchvision/models/mobilenetv3.py).

Torchvision source is BSD-3-Clause, but its maintainers explicitly distinguish pretrained model terms from the library license. Preserve provenance and inspect the selected weights' applicable terms before redistribution; do not label every downloadable weight as BSD merely because the code is BSD. [Source license](https://github.com/pytorch/vision/blob/main/LICENSE), [pretrained model notice](https://github.com/pytorch/vision/blob/main/README.md#pre-trained-model-license).

Apple also distributes Core ML MobileNetV2 variants, listed as 24.7 MB, 12.4 MB FP16, and 6.3 MB Int8LUT. Those are still general image classifiers; changing file format or quantization does not create a checkbox classifier. They are an alternative starting point, not the preferred field model here. [Apple model catalog](https://developer.apple.com/machine-learning/models/?q=MobileNetV2).

## Synthetic training data plan

These are proposed experiments; generation and training have not run. Start with generation and evaluation of existing pretrained weights. Training is conditional on their observed shortcomings.

1. Rasterize each unchanged, actual form PDF locally. Keep an immutable blank raster and use the JSON geometry to label all field crops exactly. Draw on generated copies only; do not alter the printed forms or commit the local teacher materials.
2. Sample legal team/attempt choices, Life patterns with varying cell counts, and both evolution choices. Also generate invalid cases: no selection, multiple selections, out-of-range Life counts, unknown QR payloads, occluded targets, and cropped pages. Retain field-level labels and the intended whole-sheet validation result.
3. Vary mark style independently of game values: filled regions, diagonal ticks/crosses, outline scribbles, weak pencil, pen, broad marker, strokes touching borders, partial fills, and partial erasures. Distinguish a clearly selected check from an ambiguous erased mark. Do not teach the model to guess the writer's intention from an unreadable erasure.
4. Compose pages against varied backgrounds; apply projective camera poses, page rotation, exposure gradients, local shadows, gamma changes, blur, sensor noise, and JPEG artifacts. Include difficult blank cells with only printed lines as negatives. Keep a subset of corruptions for rejection rather than forcing a classification.
5. Split base sheets, mark-style families, textures/backgrounds, and random-generation seeds before augmentation. Related crops or transformed copies of one base image must stay in one split. Keep unseen styles/backgrounds for a harder synthetic test. Record the generator version and seed in a local manifest.
6. Evaluate the existing pretrained OMR model and classical OMR against identical crop labels and splits first. If adaptation is needed, compare a fine-tuned existing OMR model with the tiny CNN; consider MobileNetV3-Small only if those are inadequate. Evaluate per-field errors and complete-sheet reconstruction; a high average cell score can conceal one wrong team or attempt.
7. Tomorrow's real photos should cover both forms and several writing tools/lighting conditions. Use a clearly designated small subset for calibration and freeze the rest for validation. Do not train or tune on all the real images and then report their score as held-out performance. With only a few photos, report the exact cases and correction counts, not a broad accuracy claim.

A separate offline Python training/export environment is practical, while the shipped application can remain Rust/C/native libraries with no Python service. This is a proposal requiring the user's language/tooling decision. Apple documents export from captured PyTorch graphs through Core ML Tools; test an exported model against its training-runtime outputs. [PyTorch-to-Core-ML workflow](https://apple.github.io/coremltools/docs-guides/source/convert-pytorch-workflow.html).

## Inference runtime choice

| Runtime | Source-backed behavior | Proposed use |
| --- | --- | --- |
| Direct Core ML | Apple's framework integrates supplied models with Vision. | Strong macOS-only candidate; isolate the adapter and avoid a second inference runtime if native calls suffice. |
| ONNX Runtime, optionally through Rust `ort` | CoreML execution provider supports configurable compute units, static-shape restrictions, and model caching. It must be included and explicitly registered. | Good ONNX compatibility reference. Confirm provider availability, operator placement, and compilation/cache behavior in the actual build; enabling an accelerator does not guarantee every operation runs there. |
| Rust `tract` | Its current runtime table lists ARM CPU support and Apple Metal GPU support. Original work is MIT/Apache-2.0. | Candidate for self-contained Rust inference. Benchmark CPU first for tiny crops; the documented table does not establish a Core ML/Neural Engine backend. |

Sources: [CoreML execution provider](https://onnxruntime.ai/docs/execution-providers/CoreML-ExecutionProvider.html), [Rust ort interface](https://github.com/pykeio/ort), [tract runtimes and license](https://github.com/sonos/tract#runtimes). Keep a model session warm and test batches of field crops; compare that with individual calls. This is an experiment proposal, not a claim that batching or hardware offload is automatically faster.

Code-license metadata: [OpenCV Apache-2.0](https://github.com/opencv/opencv/blob/4.x/LICENSE), [opencv-rust MIT](https://github.com/twistedfall/opencv-rust#license), [image MIT/Apache-2.0](https://github.com/image-rs/image), [imageproc MIT](https://github.com/image-rs/imageproc/blob/main/LICENSE), [rqrr MIT/Apache-2.0 and upstream notices](https://github.com/WanzenBug/rqrr#license), [ONNX Runtime MIT](https://github.com/microsoft/onnxruntime/blob/main/LICENSE), [ort MIT/Apache-2.0](https://github.com/pykeio/ort). Preserve third-party notices in the eventual package; record the exact pinned dependency/model versions.

## Benchmark and acceptance experiment

Use a release build on the actual M1 Pro. Compare identical image inputs and reconstructions across the candidate implementations; do not time only the neural forward pass.

- Measure decode/orientation, QR/target detection, rectification, crop extraction, classification, validation, preview delivery, and total phone-to-preview latency separately. Report cold startup, warm p50/p95, peak memory, model and dependency sizes, and CPU load. First-run model compilation is a separate measurement.
- Run the same workload while all six game views are active and when display windows are in the background. Bound scan work so camera imports do not stall simulation or rendering.
- Use rendered synthetic fixtures to verify every contract coordinate, both exact QR payloads, orientation variants, missing/unknown QR behavior, invalid choices, duplicate submission handling, and parser equivalence. This verifies plumbing, not real-camera accuracy.
- Evaluate untouched real photos for complete-sheet correctness, per-field false positives/negatives, registration failures, ambiguity rate, and number of teacher corrections. Include faint pencil, checks, shadows, blur, perspective, and erasures as the small sample permits.
- Compare the existing pretrained OMR model and classical OMR on exactly the same real cases first; include adapted/custom candidates only if needed. Retain the simpler approach if a more complex model fails to reduce correction burden at acceptable latency.
- Agree on a phone-to-editable-preview latency target with the user before treating any result as a pass. No numerical latency target has been confirmed or measured in this research.

Before accepting offline behavior, test recognition with external network access unavailable after initial setup: no model downloads, inference APIs, remote scripts/fonts, or license-service requests may be needed at runtime. The phone upload link is a separate networking concern; scanning, correction, simulation, persistence, and demos should be local.

Remaining uncertainties: real print/phone conditions; pretrained model transfer to faint marks and the connected Life grid; the preferred native inference adapter; phone image format; and a measured latency/correction-rate tradeoff. Manual keyboard and graphical correction remain necessary for every candidate.
