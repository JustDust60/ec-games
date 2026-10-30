# Revision 4 prototype ready: awaiting the teacher trial

The user resumed the saved pause. Implementation, independent review/fixes, frozen evaluation and final offline release checks are complete. The user has now launched the app and is testing it; leave their running process and current teams untouched. Their first real Life-photo scan exposed three false cells and 43 warnings. [The measured diagnosis](research/real-photo-scanner-diagnosis.md) and public-CLI reproduction are saved. Game-control acceptance and new-template migration remain pending; do not infer either from task/issue status.

## Current handoff

- Integration branch: `integration/classroom-revision-4`, based on revision 3 `6bd0e9f`. Approved prototype specification `4778a04`; runtime merge `2490afb6`, calibration merge `e19a46ba`, print design `87def82`, interface merge `d9795690`, reviewed fix merge `55cf81fe`, final release evidence `9175812`.
- Prototype GitHub issues [#18](https://github.com/JustDust60/ec-games/issues/18), [#19](https://github.com/JustDust60/ec-games/issues/19), [#20](https://github.com/JustDust60/ec-games/issues/20), [#21](https://github.com/JustDust60/ec-games/issues/21), [#22](https://github.com/JustDust60/ec-games/issues/22) are closed with evidence. Original #1/#6 retain physical classroom/photo/phone/projector work. No PR was requested.
- [The ready trial record](trials/bats-prototype.md) has three one-choice pairs, additional parent/echo checks and six-pane recipes with actual expected scores. Its observation/acceptance fields remain blank. The user can launch with `./scripts/run.sh`; full instructions are in [the guide](user-guide.md).
- The user explicitly advanced the four-choice paper design for a printshop deadline. [The delivered A4 PDF](../output/pdf/bats-form-v4.pdf), generator and future geometry are saved separately; original supplied forms are preserved. Use manual entry for the new layout. Runtime scanner geometry, synthetic labels and model weights remain unchanged until the actual trial.
- All four clean implementer worktrees were checked for ancestry and removed after integration. Branches and commits are retained. All agents have finished, owned servers/Chrome sessions stopped, and no user-facing server was started. Existing Tailscale Serve was inspected unchanged, tailnet-only.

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
| R4-SCANNER | After teacher trial, adapt synthetic generation/recognition and retrain weights only if justified | planned | main | R4-FORMS, R4-TRIAL |
| R4-FINAL | Verify agreed form/scanner behavior and complete the documented clean handoff | planned | main | R4-SCANNER |

## Outcome criteria

The six editable criteria are recorded in local tracking, goal revision 2. Evidence is verified separately from this source table. The early-print authorization amended only ordering; it did not establish teacher/scanner acceptance.

- **design:** Agree/publish controller, four meaningful choices, per-team map/scoring rules and acceptance thresholds.
- **prototype:** Deliver the manually launchable offline six-runner prototype with truthful Russian controls/replays and immutable run settings.
- **tradeoffs:** Demonstrate attainable targets, useful failures and problem-dependent choices on disjoint maps/starts within measured compute allowance.
- **checks:** Pass HTTP/browser/model regressions, independent review/fixes and offline six-run/upload checks; update guide and leave a clean stopped handoff.
- **teacher-trial:** The user runs representative cases and records acceptance or corrections before scanner migration and final control acceptance. **Pending.**
- **forms-scanner:** Deliver the authorized print design now; after accepted trial validate runtime contract/data/scanner changes, retraining only if justified. Keep synthetic and real-photo evidence distinct. **Pending.**

## Next action

Latest scanner evidence: local `IMG_3794.HEIC` is a supported Life sheet, team 1 with 9 filled cells. HEIC/QR/registration pass; the reader adds A2/G3/H4 and 43 warnings. The final selection uses a 2.5% ink cutoff; false cells score 3.8–6.2%, true fills 100%. The unchanged NN alone misclassifies 22/55 empty cells; isolated brightness normalization reduces that to 6, while naive masking is worse. This is analysis, not a deployed fix. The runtime model/server are unchanged. Use this photo as development data, preserve other real photos for validation, and fix photometric decisions/data-pipeline mismatch before assuming a larger NN is needed. See the research report for rejected experiments and the exact failing CLI case. The new bats template is a separate pending migration.


The user should run [the three trial pairs](trials/bats-prototype.md#three-core-comparisons-six-runs) and write observations/acceptance in that Markdown file. No new grilling round is needed before this trial: Rounds 4–5 are already answered and implementation was authorized. If they request control changes, resolve those before scanner/template migration; the existing print design is already delivered, so flag any proposed change that would affect it.

After actual acceptance, adapt the new template/QR and synthetic generator, evaluate the existing mark classifier on the new crops, and retrain only if evaluation justifies it. Validate synthetic fixtures and available real photographs separately; retain editable preview and explicit team/Start confirmation. Do not lower any game acceptance threshold silently or reuse frozen calibration after controller/physics/generator changes.

Keep the app stopped unless the user explicitly asks to start it. Automated checks may use owned temporary servers, which must stop afterward. Original state files remain untouched; classroom runs and prepared inventory are transient.
