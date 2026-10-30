# Revision 5: bats and scanner implementation authorized

Revision 4 implementation and its original internal checks are complete, but the user’s trial requests a stronger revised contract: reliable defaults and useful graded outcomes. Revision 5 implementation is now in progress; old passing checks do not verify the new requirements. The user has now launched the app and is testing it; leave their running process and current teams untouched. Their first real Life-photo scan exposed three false cells and 43 warnings. [The measured diagnosis](research/real-photo-scanner-diagnosis.md) and public-CLI reproduction are saved. Game-control acceptance and new-template migration remain pending; do not infer either from task/issue status.

## Latest steering

The user reports further bats failures and asks for default recipes with good/middle/passing results, fixed seeds if useful, a unique level for every team and increased generation/flight/controller capacity rather than a small allowed catalogue. [Round 6 questions](discovery/questions.md#round-6--reliable-defaults-graded-scores-and-stronger-bats) Q39–Q42 are answered: hidden minimum three solutions per level, initial score bands, 3-second ideal / 10-second hard limit, and variation only if beneficial. Scanner Q43–Q45 are answered: dark fills primary, conservative global/local quality, provisional candidate on synthetic/current-photo evidence followed by fresh real testing. [Measured facts](research/revision-5-defaults-and-controller-limits.md) show the displayed 2222 defaults fail on team 2 and the menu is strongly 0/near 80. Current failed runs were inspected read-only. Existing maps are already distinct; slow-flight routes can exceed 96 decisions, so extra generations alone are insufficient. The scanner failure remains open independently.

Bats can proceed under the agreed `reliable-bats-defaults.md` specification. Scanner implementation is now authorized under `docs/specs/robust-local-form-recognition.md`, independently of bats completion. Continue through to-spec, fresh pilot/freeze/calibration, implement-spec/TDD, separate merger and independent review for each workstream. Preserve already printed fields and the user's running app. Local tracking is on revised goal scope 3; earlier evidence stays historical and does not verify the new defaults/bands.

## Current handoff

- Current integration branch: `integration/classroom-revision-5`, based on preserved revision 4 branch at `e437c54`. The scanner repair specification is [#28](https://github.com/JustDust60/ec-games/issues/28), with implementation/review children #29/#30. The new bats specification is published as [#23](https://github.com/JustDust60/ec-games/issues/23), with native children 24–27 and blockers 25/26←24,27←24/25/26. The first runtime and scanner preview/review checkpoint were separately merged. Runtime engineering is active again to address the unchanged failed balance gate; the completed failed study is preserved on the integration branch. The bats UI and scanner implementation are now separately merged; independent scanner review is active. Scanner weights and policy remain provisional for fresh real/night/daylight use. Fresh native certificates pass for all 12 resident maps; held-out ranking acceptance has failed and remains unresolved. Historical revision 4 is based on revision 3 `6bd0e9f`. Approved prototype specification `4778a04`; runtime merge `2490afb6`, calibration merge `e19a46ba`, print design `87def82`, interface merge `d9795690`, reviewed fix merge `55cf81fe`, final release evidence `9175812`.
- Prototype GitHub issues [#18](https://github.com/JustDust60/ec-games/issues/18), [#19](https://github.com/JustDust60/ec-games/issues/19), [#20](https://github.com/JustDust60/ec-games/issues/20), [#21](https://github.com/JustDust60/ec-games/issues/21), [#22](https://github.com/JustDust60/ec-games/issues/22) are closed with evidence. Original #1/#6 retain physical classroom/photo/phone/projector work. No PR was requested.
- [The ready trial record](trials/bats-prototype.md) has three one-choice pairs, additional parent/echo checks and six-pane recipes with actual expected scores. Its observation/acceptance fields remain blank. The user can launch with `./scripts/run.sh`; full instructions are in [the guide](user-guide.md).
- The user explicitly advanced the four-choice paper design for a printshop deadline. [The delivered A4 PDF](../output/pdf/bats-form-v4.pdf), generator and future geometry are saved separately; original supplied forms are preserved. Scanner migration for this fixed layout is now authorized under #28–#30. The candidate must connect its exact QR/geometry and preserve all printed fields. The live reader remains unchanged until the teacher switches to the staged release.
- Historical revision 4 worktrees were removed after clean ancestry checks; branches/commits remain. Revision 5 runtime, calibration and scanner worktrees are active. The user-owned live server and tailnet-only Tailscale Serve remain untouched; experiments use owned temporary processes.

## Actual evidence

[Integrated validation](validation/revision4-integration.md) records **54 passing Rust HTTP/startup cases, 48/48 integrated browser cases, seven model/data CLI cases, both deliberately stale/empty-package variants, strict clippy/format and production builds**. The two sandbox-denied startup listeners passed with loopback access allowed. One deliberately incompatible package test is normally ignored and explicitly passed in the isolated variants.

The final six-run/native-upload rehearsal reproduced raw medians **79,77,80,79,80,80** on six distinct qualified maps. Requests completed in **56–100 ms** including queue/transport (median 77.5 ms), editable native-model photo preview in 272 ms, server RSS 63 MB, no external app requests or browser errors. All guide screenshots were inspected. Desktop/synthetic evidence does not establish real-phone/photo/projector acceptance.

[Calibration](validation/revision4-calibration.md) froze `db2-reactive-v4-1`, compact rules, 80/32/96, memory 20 and hunger cap 120. Nine disjoint maps × 81 recipes × three independent triplets produced **2,187 actual runs / 6,561 repeats**. Root and reviewer independently verified all registered predicates from the retained raw records. All 27 admission audits/rejections remain. There is no universal near-best complete recipe; the best-eight-parent envelope bias is disclosed alongside conditional wins for all parent levels.

[Independent review](validation/revision4-review.md) found two P2 coordination races. One implementer fixed both with red-to-green real-response browser checks; [independent recheck](validation/revision4-fix-recheck.md) confirmed both resolved at `55cf81fe` with no additional actionable issue. Engine/generator/qualified assets/model were unchanged by those fixes. [The paused review](validation/revision4-review-paused.md) is historical, not the current disposition.

## Tasks

This table is the maintained local projection of the current goal's GitHub workflow. Status records attributed work; it never verifies an outcome. Runtime paths and native session identities stay in local state.

| ID | Task | Status | Owner | Depends on |
| --- | --- | --- | --- | --- |
| R4-RESEARCH | Diagnose current failures and research controllers/procedural maps | done | main | None |
| R4-DESIGN | Agree controller, traits, per-team grading, map qualification and demo decisions | done | main | R4-RESEARCH |
| R4-SPEC | Publish the agreed prototype specification and GitHub task graph — #18 | done | main | R4-DESIGN |
| R4-PILOT | Independently measure controller/recipe development matrices for the engineering choice | done | /root/revision4_calibration | R4-SPEC |
| R4-ENGINE | Implement and pilot reactive controllers, generated maps and qualification/runtime behavior — #19 | done | /root/revision4_runtime | R4-SPEC |
| R4-UI | Implement four-choice input, per-team preparation and truthful classic demos — #20 | done | /root/revision4_interface | R4-SPEC |
| R4-CALIB | Freeze settings and evaluate disjoint maps/starts with a public HTTP calibration harness — #21 | done | /root/revision4_calibration | R4-ENGINE, R4-PILOT |
| R4-PROTOTYPE | Integrate the offline four-choice prototype through a separate merger | done | main | R4-ENGINE, R4-UI |
| R4-FIXES | Fix both independent-review interface findings through the real browser seam | done | /root/revision4_review_fixes | R4-PROTOTYPE |
| R4-CHECKS | Verify final release, guide and stopped trial handoff | done | main | R4-FIXES, R4-CALIB |
| R4-TRIAL | Run teacher trial cases and record acceptance or requested corrections | active | Teacher | R4-CHECKS |
| R4-FORMS | Deliver the urgently requested four-choice A4 bats design and future geometry | done | main | R4-DESIGN |
| R4-SCAN-DIAG | Diagnose the first real Life-photo failure and record measured improvements | done | main | R4-CHECKS |
| R5-SCAN-DESIGN | Agree scanner marking, ambiguity and real-photo validation requirements | done | main | R4-SCAN-DIAG, R4-FORMS |
| R4-SCANNER | Repair Life/new bats recognition and model/data pipeline — #29 | done | /root/revision5_scanner | R5-SCAN-DESIGN |
| R5-SCAN-CHECKS | Recheck independent scanner findings and stage real-phone trial — #30 | blocked | /root/revision5_scanner_review | R4-SCANNER, R5-REVIEW-FIXES |
| R4-FINAL | Verify agreed form/scanner behavior and complete the documented clean handoff | planned | main | R5-SCAN-CHECKS, R5-CHECKS |
| R5-RESEARCH | Diagnose defaults, grade distribution and physical/controller limits | done | /root/revision5_fact_finding | R4-CHECKS |
| R5-DESIGN | Agree revised defaults, grade guarantees, budget and flock variation in Round 6 | done | main | R5-RESEARCH |
| R5-SPEC | Publish the revised bats specification and issue graph — #23 | done | main | R5-DESIGN |
| R5-IMPLEMENT | Resolve failed ranking gate with a declared mechanical/controller pilot — #24 | active | /root/revision5_runtime | R5-SPEC |
| R5-UI | Implement verified fresh defaults, teacher benchmarks and truthful progress/replays — #25 | done | /root/revision5_interface | R5-IMPLEMENT |
| R5-CALIB | Consumed development independently crosschecked; [second-freeze preparation](validation/revision5-evidence/freeze2/report.md) active; new acceptance unverified — #26 | active | /root/revision5_calibration | R5-IMPLEMENT |
| R5-REVIEW-FIXES | Fix transfer/review loss, stale dataset exports and cancellation readiness together — #29/#27 | active | /root/revision5_review_fixes | R4-SCANNER, R5-UI |
| R5-CHECKS | Review, fix and verify revised offline teacher handoff — #27 | planned | main | R5-CALIB, R5-UI, R5-REVIEW-FIXES |

## Outcome criteria

Local tracking is now goal revision 3, preserving the six outcome IDs and prior evidence history. The design outcome is verified from the answered discovery and actually published specifications. Implementation, tradeoff, check, teacher-trial and scanner outcomes remain **unverified**: earlier release measurements remain valid for their old scope but do not establish the new guarantees.

- **design — verified:** Answered Rounds 6–7 and published #23/#28 agree revised defaults, genuine score bands/scope, budgets, six-team level rules and scanner quality/validation behavior. Published bodies were independently compared to committed specifications.
- **prototype:** Deliver the revised offline prototype with reliable displayed defaults, four meaningful choices, unique levels and truthful immutable replays.
- **tradeoffs:** Demonstrate the agreed good/middle/passing benchmarks, usable defaults and problem-dependent choices with fresh frozen calibration/held-out cases and measured compute.
- **checks:** Pass updated public HTTP/browser/model-data regressions, independent review/fixes, offline six-run/upload rehearsal and documented clean handoff.
- **teacher-trial:** The user tests the revised cases and records actual acceptance/corrections before final control/scanner migration.
- **forms-scanner:** Validate paper/data/recognition including the real Life-photo failure; retrain only when justified and separate development/synthetic/held-out real evidence.

## Next action

Scanner candidate implementation is separately merged at `bd00c82`, including source `387c857`. Native HEIC/PNG and real Chrome reproduce the supplied development photograph exactly: team 1, nine filled cells, no extra cells/warnings/edits, one Start. New E4 geometry, conservative global/local quality, server review guards, native tensor export and synthetic training/evaluation are implemented. The existing tiny model is fine-tuned and bundled; corrected optics and hybrid tie on every whole-sheet validation/holdout row, so optics supply the demonstrated repair. Validation is 41/44 clear sheets exact and holdout 19/22, with three retakes each and no wrongly accepted inputs; all 30 unusable synthetic views are retaken. This is not fresh real-camera validation. See [the measured report](validation/revision5-scanner.md). Independent [scanner review](validation/revision5-scanner-review.md) confirms two P2 defects: assignment loses teacher corrections/review, and dataset regeneration can relabel stale native exports after a failed read. The frozen supplied corpus is not shown corrupted. One fix implementer is handling both together with the known preparation-cancellation lifecycle issue; independent recheck is pending. Production installed models/browser assets remain untouched.

The frozen bats candidate selects a genuine four-unit recurrent controller, 80 bats, 64 generations, 192 flight decisions, finite normal hunger limit 180, late mutation magnitudes 0.05/0.5/1.0 and no individual start spread. Critical source fingerprint: `452fda2c3e99738a66879dc24abd6593e45ca2b39329aedae0a58bbc22f9d027`. The coordinator independently hashed the source and immutable executable and inspected its public HTTP metadata before authorizing fresh measurement. Fresh full-menu native audits now verify all three default-triplet score bands on all six initial maps, and every resident map has three passing recipes on each offered triplet. Root independently recomputed all 4,374 initial repeat counts. The separate nine-map/new-start study has ≥13 passing recipes in every case and no universal near-best complete recipe, but fails its preregistered robust cross-family ranking-reversal predicate; one admission default also fails on an unoffered new triplet. Retain this failed acceptance, diagnose it and do not weaken thresholds or claim full tradeoff verification. Critical engine/maps changes require a new freeze and fresh evidence.

The old trial cases remain reproduction material for revision 4. Fresh actual scores are recorded in docs/trials/bats-revision5.md, with teacher observations still blank. Round 6 is answered; complete UI/review/release work and resolve the failed ranking gate before claiming the revised tradeoffs accepted. Scanner Round 7 is answered; its repair is authorized in parallel under #28–#30. The user can still run [the three old trial pairs](trials/bats-prototype.md#three-core-comparisons-six-runs) and write observations/acceptance in that Markdown file. Rounds 4–5 remain answered for the old prototype. Round 6 is answered for the newly requested defaults, bands and capacity tradeoffs. Preserve the delivered print design throughout both workstreams; no additional paper fields or reprint are authorized.

After scanner Round 7, repair the existing Life failure, connect the fixed new template/QR and improve the synthetic generator; compare existing/fine-tuned/replacement tiny models and promote only by evaluation. Validate synthetic fixtures and available real photographs separately; retain editable preview and explicit team/Start confirmation. Do not lower any game acceptance threshold silently or reuse frozen calibration after controller/physics/generator changes.

Leave the user-owned running app untouched. Build the candidate in a separate staged directory; do not overwrite live browser assets/models or restart the server. Automated checks may use owned temporary servers, which must stop afterward. Original state files remain untouched; classroom runs and prepared inventory are transient.
