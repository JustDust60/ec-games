# Life scanner: first real-photo diagnosis

Investigated 2026-10-30 using the user's local `~/Downloads/IMG_3794.HEIC`. This is a **development/debugging case**, not held-out validation. No photo, raster or crop is attached to this document or committed. Application/model/source behavior and the user's running server are unchanged.

## Reproduced failure

The image shows team 1 and nine solid filled Life cells: **C3, C6, D2, E2, E6, F2, F3, F4, F5**. Native recognition returns all nine plus **A2, G3, H4**, with **43 warnings**. The user can correct the preview, but this is an unacceptable correction burden for such clear marks.

The exact HEIC file decodes with macOS ImageIO outside the tool sandbox. QR/template, orientation, four-target registration and the team are found. An isolated PNG conversion gives the identical wrong submission. The converted/rectified page was visually inspected: global alignment is adequate and all nine true marks are found. This evidence does not implicate phone transfer or page-template identification in this particular failure.

Reproduce at the existing public CLI boundary:

```sh
python3 docs/research/scanner-real-photo-evidence/reproduce.py \
  --image "$HOME/Downloads/IMG_3794.HEIC"
```

Current result: exit 1, `matches_reference:false`, extra cells A2/G3/H4, no missing cells, team 1. A PNG converted by macOS gives the same classification and is a faster minimal feedback loop. Tool-sandbox ImageIO restrictions must not be mistaken for a production HEIC failure.

## Current implementation

1. Decode locally; HEIC on macOS uses `sips`, then the shared image decoder. Apply orientation, resize the long side to at most 1800 pixels.
2. Detect four nested corner targets; decode the QR to identify the fixed form and orientation.
3. Rectify to 840×1188 grayscale pixels and check field-border alignment.
4. Extract known fields with 15% padding per side and resize each to 64×64.
5. Run the pinned pretrained SmallOMRNet through native ONNX Runtime. It has 35,377 parameters and a 147,586-byte model; weights are still the original artifact, not the experimental synthetic adaptation.
6. Independently measure local ink. **The final selected/unselected decision currently comes from `strong > 0.025`, not the neural prediction.** The neural prediction primarily contributes disagreement/uncertainty warnings. Attempts are ignored semantically.
7. Send an editable teacher preview; require explicit Start.

Relevant code: `src/recognition.rs` (`model_crop`, `ink`, the selection loop) and `src/scan_model.rs`. This is fixed-layout optical mark recognition, not whole-page OCR or a vision-language model.

## Measured causes

An isolated diagnostic source copy logged actual native cell measurements and saved its rectified page. Its returned draft matched the original release draft exactly; production code was not instrumented.

| Cell | Human label | Strong dark fraction | Weak dark fraction | Neural marked probability |
| --- | --- | ---: | ---: | ---: |
| A2 | Empty | 6.20% | 95.25% | .746 |
| G3 | Empty | 5.12% | 81.85% | .998 |
| H4 | Empty | 3.80% | 93.75% | .687 |
| Each true filled cell | Marked | 100% | 100% | Near 1 |

The ink rule selects all three empty cells because its cutoff is only 2.5%. Its paper reference is a bright percentile from an expanded rectangle. Real paper shading/creases and differing local background can therefore turn an almost uniformly gray empty interior into apparent ink. The model independently calls **22 of the 55 empty grid cells marked**, so merely switching selection to the current neural output would be worse. G3 is confidently wrong, demonstrating why neural confidence alone is insufficient.

A controlled crop experiment reproduced native probabilities with maximum absolute error **5.96e-8**, then changed preprocessing one variable at a time:

| Neural-only preprocessing experiment | False marked empty cells /55 | Missed true cells /9 |
| --- | ---: | ---: |
| Current raw grayscale | 22 | 0 |
| Normalize each crop's 95th-percentile white point | 6 | 0 |
| Above plus white mask outside field | 23 | 0 |
| Above plus white mask outside cell interior | 55 | 0 |

Brightness normalization helps this particular case but leaves six false positives. Naive masking makes the existing model worse, presumably by removing context it expects; that explanation is an inference, not proven training provenance. These are diagnostic experiments, **not a deployed improvement or broad accuracy result**. A simple higher ink cutoff can separate this photo's solid fills, but that alone risks losing thin/faint marks and needs independent examples.

One HEIC run took about 2.13 seconds including decoding, with 103 ms neural work. The PNG release run took about 547 ms, with 32 ms neural work. These are individual observations, not latency percentiles. Conversion/image preparation dominates these runs.

## Recommended implementation order

1. **Make the optical decision robust.** Estimate illumination/paper background more locally without treating broad brightness changes as strokes. Compare interior contrast, coherent ink shape and gray distribution; distinguish clear dense fills, clear empties and genuinely ambiguous marks. Calibrate the NN/optical combination instead of using a permissive area cutoff plus a blanket warning rule. Preserve explicit team correction and Start.
2. **Match training data to deployed inputs.** Render paper, marks and realistic camera effects, then run the same native rectification/crop pipeline used in production before training. The current generator saves field crops before its perspective/camera transform; those crops miss the registration/resampling errors present at runtime. Add real paper texture, creases, local shadows, adjacent fills, grid lines, blur, compression, faint ink and erasures. Keep related variants in one split.
3. **Evaluate/fine-tune the existing small model.** Its size/speed are suitable. First fix preprocessing/domain mismatch; compare the unchanged and adapted weights on the same disjoint cases. Promote a new version/checksum only after measured improvement, and calibrate an abstention policy rather than trusting raw confidence. Cropping/masking must be part of training as well as inference if adopted.
4. **Validate complete sheets on other photographs.** Use this image for development. Reserve separate phone photos for validation, including blank cells next to fills, different teams/positions and pen/pencil/erasures. Measure wrong teams, false/missed cells, whole-sheet exactness, rejection rate and teacher correction burden. Synthetic accuracy alone is insufficient.
5. **Then improve decode latency.** Decode a suitably sized, oriented thumbnail with native macOS ImageIO instead of writing and decoding a full-resolution PNG. Benchmark before choosing an implementation; this is separate from the mark-classification fix.

Local normalization/adaptive thresholding is a standard candidate for varying illumination; [OpenCV's primary thresholding documentation](https://docs.opencv.org/4.13.0/d7/d4d/tutorial_py_thresholding.html) explains local threshold methods. This does not require shipping OpenCV/Python: the chosen small operations can remain Rust/native C. The existing model's exact artifact/interface is documented in `model-evaluation.md`.

The new four-choice bats paper remains a separate template migration. This diagnosis concerns the already-supported Life form and does not establish acceptance of game controls or recognition of that new layout.
