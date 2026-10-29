# Form scanner, synthetic data, and training verification

Verified on 2026-10-29 on this M1 Pro Mac. These are synthetic and local interface checks. Actual phone capture, physical paper, pencil/pen variability, and classroom lighting remain unverified until real examples are available.

## Implemented interface

`POST /api/scans` accepts one multipart image (15 MiB file limit plus 64 KiB of bounded request-envelope headroom), session, and optional manual template/clockwise correction. The phone/desktop helper enforces the same file limit. Recognition runs on at most two blocking workers, apart from the async executor. It publishes an editable draft to its marked team or to the unassigned inbox. It never starts a run. Shared session/submission validation and one-button confirmation remain authoritative in the runtime.

The native scanner decodes image orientation, detects the four nested printed targets, rectifies the page, reads the exact static QR and known field geometry, and combines border-excluding ink measurements with the pretrained classifier. A failed whole-photo QR detection gets a rectified high-resolution QR-region retry and actual module decoding for the known printed DB-2 QR layout. QR decoding/error correction and exact payload validation still run; the fallback never guesses a template from marks.

Missing QR requires explicit type and clockwise correction. A decoded unknown QR is rejected even if a manual type was supplied. Multiple choices stay invalid. Faint/uncertain marks and neural/ink disagreement remain editable warnings. The model is not the sole source of uncertainty because earlier experiments found confidently wrong faint-mark predictions.

JPEG/PNG/WebP/TIFF decoding is local. On macOS, HEIC imports use the system `sips` converter with fixed arguments and temporary paths, then the same decoder limits and recognition. The HEIC code path has not been checked against the actual phone.

## TDD evidence

The following public-interface slices were observed failing before their implementation/integration and then passing:

- Model fetch rejected a wrong artifact with a checksum error and left no installed file.
- Named synthetic glider generation produced the independently specified team 3, attempt 2, and cells C4/D5/E3/E4/E5.
- Dataset validation rejected a field moved to another split.
- The training CLI performed real optimizer updates and emitted an ONNX model whose logits match the trained PyTorch network.
- Invalid photo upload became a structured Russian error rather than an absent route.
- Known form reconstruction replaced the unfinished route.
- A narrow/asymmetrically rasterized target-ring regression fixed the first real-form synthetic registration failure.
- Projected/blurred QR regressions fixed whole-photo finder failures.
- Scan-to-slot/no-auto-start initially failed against the foundation's placeholder publisher, then passed after merging the actual runtime.

Current Rust checks pass, including fourteen scanner HTTP behavior tests plus the foundation/runtime/startup suite. `cargo +1.90.0 clippy --all-targets -- -D warnings` passes. Four Python CLI checks pass in the isolated training environment, including a one-epoch export smoke run. All Rust behavior tests use the real application router and public requests; there are no scanner-private function tests or mocks of runtime modules.

Test images committed under `tests/fixtures/` are procedural fixtures generated from the geometry, not copies of the teacher's original PDFs. Actual-form synthetic images, full evaluation data, adapted weights, and local native libraries remain outside source control.

## Actual-form synthetic exercise

Generated twenty distinct marked sheets from the unchanged local form PDFs with seed `20261029`: fourteen training base sheets, four validation sheets, and two held-out test sheets. The set includes perspective, rotations, exposure gradients, shadows, blur, weak marks, both form types, and 1,106 labeled field crops. Related variants/crops retain their base sheet's split.

The initial whole-photo-only QR approach reconstructed seven sheets and rejected thirteen as unreadable QR; it did not return wrong submissions for those rejections. Region rectification improved that to thirteen; reading actual registered QR modules yielded **20/20 exact complete submissions on this small synthetic exercise**. This is a regression/plumbing result, not an estimate of real-photo accuracy.

The pretrained classifier by itself made nineteen crop errors, including four team/attempt crop errors. The combined scanner reconstructed all twenty sheets correctly and surfaced disagreements. This illustrates why per-field neural accuracy is insufficient for deciding whether an entire form is safe to submit.

Fresh-process release scanner timing over those twenty sheets: **p50 59.22 ms, maximum 71.09 ms** from image decoding through editable draft construction, including first model loading/inference. This excludes process startup, phone capture/upload, HTTP publication, browser rendering, and simultaneous six-view contention. It is not a phone-to-screen latency claim.

A separate release-server loopback HTTP exercise uploaded the projected/blurred procedural fixture eight times, publishing each draft through the real runtime. The first request took 103.17 ms; the next seven had **p50 42.12 ms, maximum 43.84 ms** including local multipart transfer and state publication. This measured loopback HTTP only, without the actual phone, browser drawing, or six simultaneous visible replays. The temporary acceptance server was stopped afterward.

## Synthetic adaptation/export exercise

Fine-tuned the existing pretrained architecture for two epochs using 786 synthetic training crops; 174 validation crops remained disjoint. The run performed fifty optimizer updates. Exported ONNX logits agreed with the trained network within **2.86 × 10⁻⁶ maximum absolute error**. The test split was not used for training or tuning. The run's reported validation accuracy was 1.0 on these 174 synthetic crops; no real data or broad accuracy claim is implied.

The initial pretrained artifact remains the runtime default. Adapted weights are an experimental local artifact, not silently promoted based on this small synthetic result. `EC_GAMES_MODEL` plus the export report's `EC_GAMES_MODEL_SHA256` explicitly select an adapted model for evaluation.

Temporary reproduction data lives under `/private/tmp/ec-games-synthetic-evaluation`. The public commands below reproduce the procedure using a fresh local output directory.

## Public tool commands

Create an isolated Python environment and install `tools/requirements.txt` for generation. Install `tools/requirements-training.txt` only for offline evaluation/adaptation/export. Normal application use requires neither Python nor this training environment.

```sh
python tools/model.py fetch --output models/omr_model.onnx --runtime-dir models

python tools/synthetic_data.py generate --output data/synthetic --count 100 --variants 2 --seed 20261029 --forms-dir /path/to/unchanged/Печать
python tools/synthetic_data.py validate --manifest data/synthetic/manifest.json

python tools/evaluate_model.py --manifest data/synthetic/manifest.json --split test --native-binary target/release/ec-games-scan --output data/synthetic/evaluation.json

python tools/train_model.py --manifest data/synthetic/manifest.json --base-model models/omr_model.onnx --output data/adapted.onnx --epochs 3
```

Omit `--forms-dir` for procedural pipeline fixtures. `--fixture life-glider` or `bats`, `--no-augment`, `--style`, and `--rotation` support explicit debugging cases. Additional fixture choices cover missing/multiple team marks and missing/unknown QR payloads. A forced style is a debugging override; default training generation separates its style families across splits.

The standalone `ec-games-scan --image FILE` emits the recognized draft and measured scanner statistics without starting a server or consuming an attempt. `--template DB2-L --rotation 180` supplies an explicit unreadable-QR fallback. The JSON result remains a draft, never authorization to start a game.

## Remaining physical checks

- Both actual printed sheets photographed with the intended phone/browser.
- Pencil, pen, marker, erasures, neighboring marks, shadows, folds, cropped targets, and practical rescan/correction burden.
- Actual HEIC/browser export formats and the chosen Tailscale/LAN/hotspot upload flow.
- End-to-end photo-to-visible-preview latency while six runners render.

Preserve a small untouched real-photo subset for evaluation; do not tune on every example and report the same examples as a held-out score.
