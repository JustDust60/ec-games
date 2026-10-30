# Revision 4 checkpoint — prototype implementation authorized

Latest user request: the new castles are liked, but no available parameter choice passes in their trial. They request a more capable model/controller, additional meaningful hyperparameters and genuinely procedural problems with different useful choices. Build/test a game prototype first, then let the user run it; redesign paper and adapt recognition only after that trial. Round 4 is answered and the user says to proceed. Optional Zoetrope tracking is authorized for this exact revision; source status never verifies outcomes.

## Repository and current work

- Integration branch: `integration/classroom-revision-4`, approved specification commit `4778a04`, based on completed revision 3 (`6bd0e9f`). Isolated runtime/interface implementation is active. Paper/scanner/weight changes remain gated by the teacher trial.
- [Round 4 answers](discovery/questions.md#round-4): Q29 A (flock target/median), Q30 B (learning settings plus abilities with costs), Q31 A (four three-level choices), Q32 B (different generated problems per team), Q33 A (measured budget flexibility/comparable compute, roughly one-second target). Blank follow-up answers are not approval.
- [Round 5](discovery/questions.md#round-5), Q34–Q38, is answered all A; the user explicitly says to proceed. Controller choice/numeric tuning is delegated to measured engineering. No required prototype design decision remains open. Paper/scanner changes still wait for the actual teacher trial.
- Follow [the approved specification](specs/procedural-bats-prototype.md) and [coordinated HTTP contract](specs/revision4-http-interface.md). Published parent [#18](https://github.com/JustDust60/ec-games/issues/18), runtime [#19](https://github.com/JustDust60/ec-games/issues/19), interface [#20](https://github.com/JustDust60/ec-games/issues/20), calibration [#21](https://github.com/JustDust60/ec-games/issues/21), integration [#22](https://github.com/JustDust60/ec-games/issues/22). No user-facing process is started.
- Runtime worker `/root/revision4_runtime`, branch `revision4/runtime`, owns all Rust/tests/derived pool/pilot/contract. Interface worker `/root/revision4_interface`, branch `revision4/interface`, owns all TypeScript/CSS/browser checks. Root owns this projection, guide/trial and final acceptance. Worktree locations, tracking executable/state paths and native session identity stay in local operational context.
- Calibration worker `/root/revision4_calibration`, branch `revision4/calibration`, prepares the public HTTP harness and independent development pilot. Frozen held-out evaluation waits for the completed engine/pilot freeze; development evidence must not be presented as final validation.
- [Current integration evidence](validation/revision4-integration.md) is explicitly in progress. Development search now supports the simpler rule controller; canonical candidate `db2-reactive-v4-1` is numerically frozen at 80/32/96, memory 20, hunger cap 120. [The preregistered evaluation plan](validation/revision4-evidence/evaluation-plan.json) fixes fresh admission seeds and independent start triplets before measurement. Final pool certification and held-out evaluation are still pending; no prototype acceptance is claimed.
- [Controller/procedural research](research/revision-4-controller-and-procedural-challenges.md) records primary sources, alternatives and proposed validation, not measured new-model performance.
- [Current-engine diagnosis](research/revision-4-current-engine-diagnosis.md) and [retained evidence](research/revision4-evidence/) establish the current failure. Existing approved public HTTP/browser/model-CLI boundaries carry forward.

## What is actually reproduced

Five shared-start shuffles produce seeds `[386300352,1287833218,598781722]`. Normal hunger, map 0, target 30: all nine M/O medians are `[0,15,29,0,0,3,0,0,0]`; no choice reaches target. The same problem occurs on map 2. Hunger off still misses target (best 28); default starts or map 1 restore a winner (37). Across 270 checked runs/30 map-start groups, 2 groups have no target-reaching setting. No all-zero menu was found, and no median of 80 was found. Do not conflate these meanings of “pass” or claim to have recovered the user's exact transient last run.

The current engine has fixed 120-direction plans and no reactive bat neural network. The rarest mutation wins every tested map/start group; medium mutation peaks at 4 and frequent mutation scores zero. The map button cycles six fixed variants. The redesign must demonstrate usable success regions and stable parameter-ranking changes on held-out generated maps/starts, beyond physical reachability or larger networks alone.

Reproduction, against the existing revision-3 build:

```sh
python3 docs/research/revision4-evidence/reproduce-menu-failure.py
```

It starts/stops an owned ephemeral loopback server and exits 1 for the expected baseline failure. It was run successfully as a diagnostic; no production fix is claimed.

## Tasks

This table is the current revision's local working projection of the GitHub workflow. It reuses the existing checkpoint rather than introducing another task plan. Status is attributed work, independent of the unverified outcome criteria below.

| ID | Task | Status | Owner | Depends on |
| --- | --- | --- | --- | --- |
| R4-RESEARCH | Diagnose current failures and research controllers/procedural maps | done | main | None |
| R4-DESIGN | Agree controller, traits, per-team grading, map qualification and demo decisions | done | main | R4-RESEARCH |
| R4-SPEC | Publish the agreed prototype specification and GitHub task graph — #18 | done | main | R4-DESIGN |
| R4-PILOT | Independently measure controller/recipe development matrices for the engineering choice | active | /root/revision4_calibration | R4-SPEC |
| R4-ENGINE | Implement and pilot reactive controllers, generated maps and qualification/runtime behavior — #19 | active | /root/revision4_runtime | R4-SPEC |
| R4-UI | Implement four-choice input, per-team preparation and truthful classic demos — #20 | active | /root/revision4_interface | R4-SPEC |
| R4-CALIB | Freeze settings and evaluate disjoint maps/starts with a public HTTP calibration harness — #21 | planned | /root/revision4_calibration | R4-ENGINE, R4-PILOT |
| R4-PROTOTYPE | Integrate the offline four-choice prototype through a separate merger | planned | main | R4-ENGINE, R4-UI |
| R4-CHECKS | Independently review/fix and verify the launchable trial build | planned | main | R4-PROTOTYPE, R4-CALIB |
| R4-TRIAL | Run teacher trial cases and record acceptance or requested corrections | planned | Teacher | R4-CHECKS |
| R4-FORMS | After trial acceptance, agree and redesign the bats form/contract | planned | main | R4-TRIAL |
| R4-SCANNER | Adapt synthetic generation/recognition and retrain weights only if justified | planned | main | R4-FORMS |
| R4-FINAL | Verify agreed form/scanner behavior and complete the documented clean handoff | planned | main | R4-SCANNER |

## Proposed outcome criteria

These concise criteria are editable as the remaining design is agreed. Every criterion starts **unverified**; a task marked done does not satisfy it automatically.

- **design:** Agreed controller, four choices with real costs/effects, per-team map/scoring rules and acceptance thresholds are recorded in the published specification.
- **prototype:** A manually launchable offline prototype implements that design, six independent runners and truthful Russian controls/replays with immutable run settings.
- **tradeoffs:** Disjoint-map/start calibration demonstrates attainable flock targets, useful failures and stable problem-dependent parameter tradeoffs within a measured computation allowance.
- **checks:** Relevant real HTTP/browser regressions, independent review/fixes, offline six-run/upload rehearsal, guide and clean stopped-process handoff pass with recorded evidence.
- **teacher-trial:** The user runs representative prototype cases and records acceptance or corrections before paper fields are frozen.
- **forms-scanner:** Only after accepted trial, agreed form/contract/data/scanner changes are validated; retraining is justified by evaluation, synthetic and available real-photo evidence remain distinct, and final documentation/checks are complete.

Design agreement/publication is now supported by the user's recorded answers and a direct comparison of published issue #18 with the committed specification. That criterion was verified separately in local tracking; no source task status supplied the verification. Prototype, tradeoff, checks, teacher-trial and form/scanner outcomes remain unverified. Development pilot scores are not held-out acceptance.

## Next steps and process ownership

Grilling is complete for the prototype. Follow the established to-spec → implement-spec/TDD → separate merger → independent review pipeline. Automated calibration must reserve unseen maps/starts and measure compute costs; prototype latency and success claims are unmeasured until tested on this Mac. User trial is a real phase gate before new forms/template/synthetic data and any justified scanner retraining.

The user-facing app remains stopped and is launched manually with `./scripts/run.sh`. Isolated worker servers are allowed and must be stopped by their owners. Root plus three revision-4 worker worktrees exist; revision-3 branches/commits are preserved. The prototype issues were published after agreement. Existing #1/#6 physical rehearsal stays open; completed #13–#17 remains historical.
