# Revision 5 scanner candidate evidence

Work item: #29 under #28. This records software/development evidence; fresh phone and daylight readiness remains unverified.

## Verified development behavior

- The existing public native-CLI reference regression was red on the original reader: team 1, all nine true cells, three false cells A2/G3/H4, 43 warnings with the installed reference NN.
- The repaired local-paper contrast policy returns team 1 and exactly C3/C6/D2/E2/E6/F2/F3/F4/F5 with zero warnings or unresolved fields on the converted development PNG.
- Real Chrome against an isolated server also uploaded the original private HEIC, received those exact marks with zero edits, and accepted exactly one Start. The photograph is development data permanently. No image/crop is committed or uploaded to the live classroom server.
- A weak A1 on a clear synthetic glider remains empty, is highlighted for focused review and blocks Start. One explicit “Оставить пустыми” acknowledges it without toggling it live and back. The public run endpoint independently returns 409 `unresolved_fields` without acknowledgment and accepts explicit review.
- A photograph with widespread weak evidence is rejected with `photo_quality` and leaves the previous pending draft/run unchanged.
- The actual generated four-choice bats PDF, independently filled with team 5 and choices 3/2/1/3, reads exactly through HTTP with the exact `DB2|E4|A4P|1` version, no default choices, warnings or unresolved fields. Legacy Life/bats, unknown QR rejection, rotation and obsolete-attempt ignoring remain covered.
- The native `--export-crops DIR` CLI exports registered 64×64 images and exact little-endian float32 production input tensors after orientation, targets, homography and bilinear sampling. HTTP cannot set an export path.

## Candidate and measured comparison

The candidate reuses the existing SmallOMRNet architecture (35,377 FP32 parameters), adapted on 5,102 exact native training tensors from the generated camera corpus. Four epochs made 216 optimizer updates with one CPU thread. No larger replacement architecture was needed for this provisional hybrid: the existing small model and geometric evidence met the development/validation checks. The selected ONNX is 154,318 bytes; SHA-256 `f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61`. Its source, preprocessing, decision constants, dataset fingerprint and AGPL license are bundled in `assets/scanner/`.

The corpus contains 120 base sheets and two related views each, rendered from the actual original Life/legacy bats PDFs and the authorized new bats PDF. Base sheets, whole mark-pattern signatures, related views and lighting/rotation families are separated before augmentation. Labels/crops for obsolete attempts are omitted; nuisance ink remains. Weak filled fields are labeled ambiguous and excluded from forced binary training targets. Registration/QR failures remain in the corpus and reports rather than being dropped as successful scans.

| Development/validation measure | Original NN | Adapted NN / selected reader |
| --- | ---: | ---: |
| Nonambiguous synthetic validation fields | 1,458 | 1,458 |
| Raw NN field errors | 270 | 0 |
| Current real development photo (converted PNG): raw NN false cells | 22 | 7 |
| Current real development photo: native final false/missed cells | original reader 3 / 0 | hybrid 0 / 0 |
| Current real development photo: warnings/unresolved | original reader 43 warnings | hybrid 0 / 0 |

Raw NN output still fails on real paper. The selected reader therefore requires dark local contrast, a mark with extent in both dimensions and NN agreement. The NN cannot select a shaded empty cell by itself. Gray narrow bands are distinguished from filled squares; weak broad evidence stays unselected and unresolved. Nearby full fills cannot remove the central mark's paper estimate. This combines preprocessing, data-domain repair and conservative decisions rather than trusting a neural probability or one area cutoff.

On the 48-view synthetic validation split, 41 of 44 clear sheets reconstruct exactly, three clear views request a retake (two registration, one QR), and accepted clear sheets contain no false/missed cells, wrong choices, wrong teams or unexpected review fields. Four weak-mark views remain explicitly reviewed or retaken; their intended weak marks are not forced positive labels. Legacy bats sheets correctly require the two screen-only choices; those expected reviews are reported separately. An earlier local-contrast prototype produced six unnecessary review fields on one crease case; the final band-shape guard removes them. That prototype/refinement comparison does not attribute the whole improvement to neural training alone.

Torch/export maximum absolute logit error is 3.82e-6. ONNX/native maximum absolute probability error across validation exports is 5.92e-8. Every native comparison uses the actual registered float32 crop inputs. The old artifact is retained for reproduction. Prior whitepoint/mask experiments and their failures remain in `docs/research/real-photo-scanner-diagnosis.md`; neither a blind mask nor raw neural selection was promoted.

Large HEIC preparation now uses a local ImageIO preview before encoding PNG. The same original HEIC remains exact with no corrections. A single release diagnostic changed from 2.19 s to 0.88 s; these two observations are not percentiles, network latency or concurrent-game acceptance.

## Frozen whole-sheet ablation and independent holdout

The runtime policy/model were frozen at commit `30ba9ad` before scoring the reserved test split. No weights or decision rules changed after holdout scoring. `tools/scanner_ablation.py` reads the public native crop/evidence export to score a corrected optical-only arm offline; the hybrid arm is the actual native CLI on the identical photographs. Both arms retain identical registration/QR quality gates and the declared thresholds. This is an evaluation tool, not a runtime opt-out. It checks that the exported model identity matches the frozen manifest.

| Same frozen inputs | Corrected optical-only | Selected hybrid |
| --- | ---: | ---: |
| Validation clear sheets read exactly | 41 / 44 | 41 / 44 |
| Validation clear retakes | 3 | 3 |
| Holdout clear sheets read exactly | 19 / 22 | 19 / 22 |
| Holdout clear retakes | 3 | 3 |
| False/missed cells, wrong choices or teams on accepted clear sheets | 0 | 0 |
| Unexpected unresolved fields on accepted clear sheets | 0 | 0 |
| Weak fields selected (validation and holdout) | 0 | 0 |
| Weak-case unresolved fields (validation / holdout) | 24 / 8 | 24 / 8 |

All 72 paired per-sheet records are identical. **The NN adds no measured whole-sheet benefit over corrected optics in this cohort. Corrected optics supply the demonstrated whole-sheet improvement.** The frozen tiny hybrid is retained under the agreed preference for an existing lightweight model; this result does not establish hypothetical extra safety, broader accuracy or standalone real-photo accuracy for its NN. Raw-model field improvement is reported separately above and must not be credited for the optical repair.

The independent holdout contains 12 reserved base sheets/two views each with held-out whole mark patterns and lighting/rotation families. Its 22 clear views have three explicit retakes and no accepted incorrect previews. Both weak four-choice bats views remain unselected with four unresolved choices each. The holdout raw NN has 0 / 698 nonambiguous crop errors, and native/export maximum absolute probability difference is 6.42e-8. A separate 30-view corpus of unusable framing/severe blur is rejected completely (21 train-labeled/6 validation-labeled/3 held-out examples); no unusable example publishes a draft. These are synthetic results.

`revision5-scanner-evidence.json` retains aggregate identities, all failed/retaken/unclear rows, paired comparison counts, artifact hashes and parity. No private photograph, printed teacher-guide content or raw training crop is included. The existing native attempt-noise tool regression was updated to evaluate the selected artifact: intentionally forcing the old reference NN now leaves a real filled E3 unresolved, demonstrating its known false negative rather than a failure to ignore attempts. Current/historical manifests and blank/multiple attempt nuisance variants still require exact glider reconstruction with the selected artifact.

## Remaining acceptance and operational scope

Fresh real phone/night/daylight readiness remains unverified. Synthetic accuracy is not described as real-photo accuracy. The limited-sheet trial is documented separately by the coordinator. Final integrated code review and quiet concurrent-game/upload timing remain coordinator checks.

The user-owned server, root served assets, installed reference weights, teams and scans were untouched. Owned temporary browser-test servers are stopped after checks. Staging copies the selected model, manifest/report/license, reference artifact and native runtime/notices into a separate models directory; it exports explicit model/hash/runtime paths. The policy is compiled into the binary, so the staged package needs no source assets directory. The current user session must be stopped/replaced only when the user chooses to launch the staged candidate.


## Integrated verification checkpoint

After merging integration `a61e3d0` into the scanner branch, 36 optimized native public-boundary checks pass (16 runtime HTTP, 18 scanner HTTP, two scanner CLI), together with strict Clippy across all targets, formatting and the integrated TypeScript/Vite build. All 11 model/data CLI checks pass. Four focused real-Chrome checks pass against an owned isolated release server using the standalone prepared model directory: both legacy bats correction cases, weak-cell empty confirmation and the private original HEIC with zero edits/one Start. The final visual review removes a duplicate cell-warning bar because the focused review already lists that cell. Temporary servers are stopped afterward.

An exploratory debug-profile runtime sweep timed out on three existing bats calculations under the larger revision-5 budgets; the same complete 16-test runtime suite passes optimized. Those debug timeouts are not scanner failures or release latency evidence. Root's separate integrated review and quiet contention rehearsal remain necessary.
