# Independent scanner review — #30 under #28

Reviewed immutable integration commit **bd00c824a9bf9db7aaf9c07f08d4489ec8aa828f** (scanner merge `387c857`; runtime policy/model freeze `30ba9ad`). This is the scanner review, not the later final bats #27 review. Recommendation: fix the two P2 defects below together in the planned implementation pass, then recheck their public behavior. No P0/P1 finding.

## Findings

### S1 — P2: moving a draft silently discards teacher corrections and review

**Location:** `web/src/runner.ts:109–118`, with `acceptDraft` at `web/src/runner.ts:210–211`; `src/runtime.rs:598–631` moves the original server draft.

Edits and `reviewed` acknowledgments live only in the source Runner. The assignment request sends only `{draft_id, team}`; on success it clears that Runner, and the destination receives the unchanged scanner draft from the server. No edited cells/choices or review state move with it.

**Confirmed using real headless Chrome and the public HTTP routes on owned port 3028:**

1. Upload `tests/fixtures/local-uncertain.png`: team 3, A1 empty and unresolved.
2. Click A1 to make it live. Chrome observes `aria-pressed=true`, `data-unresolved=false`, Start enabled.
3. Select team 4 in the draft's team control.
4. The same draft ID appears in team 4 with A1 empty and unresolved again; Start is disabled. The teacher's correction and review have been discarded.

The same code also discards corrections to confidently read fields; those have no unresolved warning to expose the loss. Moving a corrected sheet can therefore leave a ready preview containing the old input.

**Fix:** move the current edited submission and explicit review with the draft, while retaining every genuinely unreviewed field and the existing team/occupancy checks. Alternatively, explicitly prevent reassignment after edits with a clear way to preserve or intentionally discard them. Cover correction/review → reassignment → Start through real Chrome/public HTTP; merely preserving the server's original unresolved list does not preserve the teacher's work.

### S2 — P2: dataset regeneration can relabel stale native tensors after the new scan fails

**Location:** `tools/scanner_dataset.py:124–142` (existing sample/native directory reused; `crops.json` existence alone authorizes importing crops).

The generator overwrites the photograph, runs the native CLI, and imports any existing `native/crops.json`. It does not ensure that the exports came from that invocation. If registration or model loading fails before export, an earlier successful export remains. The new manifest can then attach new ground truth to old tensors, defeating the requirement that training inputs come from the actual deployed preparation of the labeled photograph.

**Confirmed with the real native CLI, using only owned synthetic data:**

```sh
# With the selected candidate model/runtime configured:
python tools/scanner_dataset.py generate --scanner "$SCANNER" \
  --output "$OWNED_DATA" --count 2 --variants 1 --seed 77
# Rerun into that same output, changing related-view count and causing model failure:
EC_GAMES_MODEL="$OWNED_DATA/missing.onnx" \
python tools/scanner_dataset.py generate --scanner "$SCANNER" \
  --output "$OWNED_DATA" --count 2 --variants 2 --seed 77
```

First output: 2 samples, 88 native crops, 0 rejected reads. Second output: 4 samples, **4 rejected reads but still 88 native crops**. For `camera-77-000001-v0`, the new photo/mark pattern differs because the extra related view changes later RNG consumption. Its 18 old tensors are reused; **8 receive reversed labels** across team, mutation, echo and pace. New v1 directories have no exports, as expected. No training was needed to demonstrate the corruption.

**Fix:** make each native export directory fresh/unique before the invocation, or reject nonempty generation output. Import only exports produced by that invocation. Preserve legitimate fresh exports from a late `photo_quality` rejection: requiring exit code zero alone would lose useful ambiguous/quality examples. Add a public data-CLI regression for regeneration after a preparation failure and assert that no stale tensors are imported.

This reproduction does **not** establish that the supplied frozen corpus is corrupt. Its manifest identity/counts match the recorded evidence; the defect affects subsequent regeneration/reuse.

## Dimension ratings and positive observations

| Dimension | Rating | Assessment |
| --- | --- | --- |
| Security and native boundary | Good within the local operating scope | No direct ImageIO FFI or unsafe ownership code exists at this commit. HEIC uses absolute `/usr/bin/sips`, literal arguments and unique `tempfile` files; output status is checked and temporary input/output are RAII-cleaned. HTTP limits the body/file, disallows an export path and limits recognition workers to two. Raster decoding has dimension/allocation limits. |
| Correctness | Needs the two P2 fixes | Poor scans return before `publish_draft`; unresolved review is checked at `/api/run`; team disagreement remains unassigned. Server reassignment removes only team review and preserves other unresolved requirements. Clear E4 choices are not replaced by defaults; legacy sheets require echo/pace. The UI transfer defect is separate from those correct server guards. |
| Performance and operational scope | Acceptable provisional evidence | HEIC preparation is bounded to a 1800-pixel long side before PNG ingestion. Its subprocess has no explicit deadline, but I did not demonstrate a hang and do not report that as a defect. The 2.19 s → 0.88 s observations are honestly diagnostic, not latency percentiles or concurrent acceptance. Quiet integrated contention timing remains coordinator work. |
| Maintainability and verification | Good, with one data integrity gap | Policy/model identity, raw logits/one sigmoid, production tensors and conservative optical/NN decisions are explicit. Public HTTP/Chrome/CLI checks exercise meaningful behaviors. The duplicated offline optical policy is versioned and checked against the selected model. Dataset reuse needs the S2 guard. |
| Evidence and provenance | Good, accurately limited | Current-photo development, disjoint synthetic evaluation, retakes, weak-field review and fresh real acceptance are distinguished. Documentation explicitly credits optics for the whole-sheet repair and does not attribute the optical/hybrid tie to NN superiority. |

### Checks of the requested focus areas

- `recognition.rs:93–147` applies raster metadata orientation; QR/corner registration determines page coordinates. The shipped HEIC boundary is **sips backed by macOS image services**, not a custom ImageIO thumbnail/FFI API. No direct FFI bounds/ownership finding applies. Decoding errors, tiny photos and invalid registration return before state publication.
- `scanner.rs:91–103` publishes only a successful recognition. `runtime.rs:521–530` rejects missing `reviewed_fields` acknowledgments. `assign_draft` does not guess a team or clear non-team unresolved requirements. Manual preview does not invoke the scanner/model.
- Exact QR identities are `DB2|L|A4P`, `DB2|E|A4P`, and `DB2|E4|A4P|1`; unknown readable codes and explicit template conflicts reject. E4 geometry has six team choices and three choices for each of all four fields; obsolete attempts are ignored. Manual fallback remains explicit.
- `scan_model.rs:27–57` checks selected model/runtime existence and model SHA before loading; scanner errors explicitly rather than reverting to the old permissive selector. Raw NN evidence alone cannot mark a cell. The compiled selected SHA matches the bundled/prepared candidate.
- `recognition.rs:595–639` exports exact little-endian float32 tensors from the same registered/bilinear production crops used for native inference, together with registered page/evidence; the image export's byte rounding is not used as a substitute training tensor. Training consumes `.f32` and rejects corrupt/range-invalid tensors. ONNX/native parity is measured on those production tensors.
- Independently inspected `/private/tmp/ec-games-scanner-camera-v3/manifest.json`: SHA `7efd4f0fd9dd6239486192157e0dd59447d6d7666caa0e04a1d4447a4ae0c020`; 240 views; no whole-pattern signature crosses splits; lighting families are disjoint. Nonambiguous prepared field counts match 5102 train / 1458 validation / 698 holdout. No private real photo was used for this review reproduction.
- The policy and runtime scanner source are unchanged between freeze `30ba9ad` and `bd00c82`; the added offline ablation does not alter runtime policy. Bundled geometry SHA `5cfd079255427a65d37a08b4b6773dc126220cccf9d23240cd56f8ede4f1d030`, model SHA `f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61`, policy SHA `344c47a7e462d08b8c97702f50c8614cbe833f9d4b6cab50e0d131b5321e9403` all match the evidence.
- Paired frozen optical/hybrid results are correctly reported as identical: 41/44 validation clear sheets exact, 19/22 holdout clear exact, three clear retakes in each, zero accepted wrong cells/choices/teams, and all 30 synthetic unusable views retaken. Raw NN 270→0 synthetic field errors and 22→7 real-development raw false cells do not establish a whole-sheet advantage. Keeping the frozen tiny hybrid under the existing-model preference is described honestly; optics supply the demonstrated repair.
- `IMG_3794.HEIC` remains development forever. Fresh real night/daylight sheets remain unverified. No claim here upgrades that status or accepts the separate bats ranking/evolution work.
- The prepared model directory contains selected/reference weights, policy/training provenance, AGPL license, runtime library and runtime notices. `stage-release.sh:14–36` rejects absent/mismatched selected policy or model checksum and sets explicit staged paths in its launcher. The library's dynamic dependencies on this Mac are system frameworks/libraries. I copied the scanner/model package into an owned directory with no source `assets/` or `models/` tree and ran from that directory: the public CLI returned exact team 3/glider, zero warnings/unresolved fields, using only its copied local model/runtime. Full final release staging and quiet six-run/upload rehearsal remain coordinator checks.

## Review execution and cleanup

- Read the required specification, validation Markdown/JSON, models README, real trial checklist, review notes, agent instructions and engineering code-review skill.
- Used a private `git archive bd00c82` source snapshot at `/private/tmp/ec-games-scanner-review-bd00c82`, not a shared checkout/worktree. Compared every Rust source, Cargo lock/manifest and bundled geometry/qualified pool against the scanner build's recorded source tree; all matched before copying its release binaries for targeted public reproductions.
- Built the snapshot's browser assets with pinned Node 24 via `scripts/build-env.sh`; build passed. Dependencies were read through a symlink; root `web/dist`, installed models and root binaries were not modified.
- Ran only the targeted real-Chrome reassignment reproduction, native camera-CLI stale-export reproduction and source-free local package smoke. Did not repeat the previously reported 36 optimized native / 11 model-data / 4 focused Chrome suites or claim those as newly rerun here.
- Owned server 3028 was stopped with SIGINT; its process exited 130. `lsof -nP -iTCP:3028 -sTCP:LISTEN` then showed no listener. Headless Chrome closed in `finally`. No other server/process was stopped or restarted; port 3000 and the user's teams/scans were untouched.
- Removed only the owned archive, copied portable package and generated repro data after writing this report. No git worktree was created or deleted. No source/model/UI/test/tracker fields were edited. This report is the sole retained owned artifact.
- The separately known P2 preparation-cancellation readiness finding remains open in `docs/validation/revision5-review-notes.md`; it is outside this scanner review and is not fixed or reclassified here.
