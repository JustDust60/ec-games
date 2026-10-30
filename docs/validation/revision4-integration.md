# Revision 4: validated prototype and teacher handoff

The offline four-choice procedural-bats prototype is ready for the teacher's trial. All implementation tracks and review fixes are merged on `integration/classroom-revision-4`; tested application-source integration: `55cf81fe`. The user-facing app and owned test servers are stopped. Launch with `./scripts/run.sh`; use [the trial cases](../trials/bats-prototype.md) and [complete guide](../user-guide.md).

This validates the prototype handoff, not teacher acceptance or recognition of the new printed layout. The user explicitly advanced paper design for a printshop deadline. [The new A4 sheet](../../output/pdf/bats-form-v4.pdf) is delivered for manual entry; scanner migration remains after the actual trial.

## Delivered behavior

Four three-level choices, Изменения / Родители / Эхо / Темп, control genuine inherited reactive priorities, local sensing, compass and bounded memory. Bumps are recoverable and paid; no winning route/genome is inserted. Each team has a different qualified generated castle. Twelve maps across three families are bundled; explicit replacement and bounded preparation expose progress/cancellation. Preparation grows transient inventory without assigning it. Shared starts cycle three disclosed audited triplets.

Results remain raw medians of three final arrival counts out of 80, normal target 30. Awards and recordkeeping are manual; runs are unlimited. There is no attempt/group/history/persistence administration. Classic five-stage bats demos use actual sensing/inheritance with one flight-loop control. Life's 13 patterns, annotations, genuine endless mode, unbounded editing/viewing, finite seed limits, pane expansion/dividers and Поровну remain intact.

Legacy scans create editable previews with echo/pace unresolved; only explicit correction plus Start launches. The new four-choice layout is not yet enabled in recognition.

## Frozen controller and independent calibration

Engineering compared an eight-weight evolved rules controller with a 57-weight recurrent candidate under the same observations and budgets. Both produced genuine successes. Compact rules were simpler and faster without a demonstrated capability benefit from the recurrent weights. Failed development cases and all admission rejections remain in [calibration evidence](revision4-calibration.md) and [the pilot](revision4-controller-pilot.md).

Frozen version `db2-reactive-v4-1`, fingerprint `cffa67f1e0bc3e4cd406a0b7624f2569a50398bc0cfaf28ac0624d3488c825e9`: 80 bats, 32 generations, 96 decisions, memory 20, three repeats. Hunger starts at 10, limit 120; food relief 24, rune surcharge 2/unit, bump surcharge 1.5. Echo range/cost levels: 4/.1, 10/.4, 20/1. Pace stride/per-unit cost levels: 1/.5, 2/.75, 3/1.1. [The HTTP contract](../specs/revision4-http-interface.md) records exact payment/observation ordering and annealed mutation profiles.

The preregistered assessment retained 27 admission audits and selected the first three qualified maps per family before evaluation: **nine disjoint maps × 81 recipes × three independent start triplets = 2,187 actual runs / 6,561 repeats**. All registered predicates passed. Every map/triplet had at least 24 passing recipes (required 4); every map had at least 28 stable recipes (required 8). Supported near-top ranking reversals occurred across families; no complete recipe was universally exact-best or within five of best. Root and reviewer independently reran `python3 docs/validation/revision4-evidence/verify.py` successfully. Task status did not supply verification.

Selection level 3 contains a case-best recipe in every evaluation slice, a disclosed envelope bias. It is not pointwise dominance: holding other choices fixed produces useful wins for all three parent levels. Finite evaluation does not guarantee arbitrary future maps or equal difficulty.

## Review and checks

[Independent review](revision4-review.md) found two P2 browser races. One implementer fixed both with red-to-green tests: delayed per-team replacement now blocks only the affected Start, and Start reserves confirmed settings across preview and launch to prevent conflicting map/shared-setting writes. Inventory-only preparation/cancellation acknowledgments leave runners available. [Independent recheck](revision4-fix-recheck.md) confirms both resolved at `55cf81fe`, with no additional actionable issue. Frozen runtime/assets/models were unchanged.

| Check | Actual result |
| --- | --- |
| Rust public HTTP/native startup | **54 passed**. Sandbox denied two temporary startup listeners; those two passed with loopback binding allowed. |
| Stale and empty starter packages | **Both passed**: Start returns 409 `maps_not_ready`, preserves draft, creates no run. The deliberately incompatible fixture is skipped in the normal qualified-package suite and run explicitly in isolated variants. |
| Clippy / formatting | Passed, warnings denied / format check. |
| Production browser build | Strict TypeScript and Vite passed; approximately 75.37 kB JS and 21.29 kB CSS before compression. |
| Integrated real-Chrome suite | **48/48 passed together**, 1.1 minutes; [case log](revision4-evidence/browser-final.log). Includes native upload, delayed responses, both review races, Life/endless/resource safety, demos and wall layouts. |
| Public model/data CLI | **7/7 passed**: split/noise compatibility, native inference, one actual optimizer/export/parity smoke update and artifact checksum refusal. Training output was temporary; installed weights unchanged. This checks existing geometry, not the new sheet. |
| Frozen evidence verifier | Passed: 27 audits, nine maps, 2,187 runs, 6,561 repeats and all registered predicates. |

Recognition model SHA-256 remains `ada735da9eef990edc82e0c98c0621426b8b85bc35f204e3256f7ea89057e115`. [Package-integrity evidence](revision4-evidence/pool-integrity.json) and [preparation evidence](revision4-evidence/preparation.json) retain actual outcomes. Final integration reran both package variants from current source.

## Optimized offline rehearsal

[The reproducible helper](revision4-evidence/rehearse-release.mjs) used an owned temporary loopback server under a macOS profile denying non-loopback networking. Real Chrome opened teacher, wall and phone-sized capture pages while blocking external app requests. Six genuine calculations ran concurrently with native-model upload of a legacy synthetic bats photograph. No simulation/scanner response was mocked. [Sanitized measurements](revision4-evidence/release-report.json) record binary/model/pool hashes.

| Team | Map | Recipe M / O / E / P | Median | Calculation | Start to complete, including queue/request |
| --- | --- | --- | ---: | ---: | ---: |
| 1 | corridors / 100 | 1 / 1 / 1 / 2 | 79 | 70.05 ms | 77 ms |
| 2 | branches / 2 | 3 / 2 / 2 / 1 | 77 | 76.52 ms | 100 ms |
| 3 | foraging / 100 | 3 / 3 / 3 / 2 | 80 | 58.35 ms | 78 ms |
| 4 | corridors / 107 | 3 / 3 / 2 / 2 | 79 | 84.61 ms | 99 ms |
| 5 | branches / 5 | 1 / 1 / 1 / 2 | 80 | 45.41 ms | 56 ms |
| 6 | foraging / 103 | 3 / 2 / 2 / 2 | 80 | 72.87 ms | 77 ms |

Median request-to-completion was **77.5 ms**, maximum **100 ms**, below the roughly one-second-per-team target in this rehearsal. Native scanning took **115.94 ms**; emulated capture to editable Mac preview took **272 ms**. The incoming legacy sheet left new traits null and Start unavailable, never started automatically, and did not replace the current run.

Replay extraction took **3.80 ms**. Warm server RSS was approximately **63 MB**. Six wall canvases were **479×449 px** each at 1440×900. Headless animation callback intervals were median 16.7 ms / p95 16.8 ms; callback timing does not prove physical projector performance. There were **zero external app requests and zero browser errors**. All eight guide images were captured and visually inspected for readable labels/results/HUD, annotated Life, classic controls and actual inheritance.

Separate one-map preparation took **25.11 seconds** after one rejected candidate. Assignments stayed unchanged until explicit selected-team replacement; ordinary concurrent runs took 79.02/48.97 ms. A six-map request can take substantially longer. Qualification is outside the normal run latency budget.

## Handoff and remaining acceptance

[The trial record](../trials/bats-prototype.md) provides exact successful/weak one-choice pairs and six-pane recipes. The guide, operations and README describe costs, maps, restart behavior and the paper/scanner limitation. Existing Tailscale Serve was inspected unchanged: tailnet-only HTTPS forwards to the normal loopback launch port. No public Funnel or network configuration change was made.

Owned servers/review browsers stopped. Clean implementer worktrees are removed only after merge/ancestry checks; branches and commits are retained. Original supplied PDFs and legacy state files were not deleted or overwritten. The new print artifacts are separately versioned. Prototype issues #18–#22 close after this evidence is saved; original #1/#6 retain physical rehearsal work.

**Still unverified:** the user's actual trial/acceptance, new-sheet scanner/synthetic-data migration and justified retraining, real pencil/erasure/lighting accuracy, physical phone/Tailscale/LAN/HEIC transfer and projector readability. The broader tracking goal stays incomplete until teacher-trial and forms/scanner criteria have their own evidence.
