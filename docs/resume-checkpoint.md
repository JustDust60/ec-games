# Revision 4 checkpoint — discovery in progress

Latest user request: the new castles are liked, but no available parameter choice passes in their trial. They request a more capable model/controller, additional meaningful hyperparameters and genuinely procedural problems with different useful choices. Build/test a game prototype first, then let the user run it; redesign paper and adapt recognition only after that trial. Round 4 is answered and the user says to proceed. Optional Zoetrope tracking is authorized for this exact revision; source status never verifies outcomes.

## Repository and current work

- Current branch: `discovery/bats-revision-4`, based on completed revision 3 (`6bd0e9f`). Only discovery/instructions/research and a diagnostic reproduction/evidence changed. No application implementation, paper edit or model-weight change.
- [Round 4 answers](discovery/questions.md#round-4): Q29 A (flock target/median), Q30 B (learning settings plus abilities with costs), Q31 A (four three-level choices), Q32 B (different generated problems per team), Q33 A (measured budget flexibility/comparable compute, roughly one-second target). Blank follow-up answers are not approval.
- [Round 5](discovery/questions.md#round-5), Q34–Q38, is the current unanswered frontier: controller/flight behavior, the four concrete controls, grading across different maps, map admission/reliability, and truthful inheritance-demo changes. Do not silently choose a recurrent NN, normalization formula or new printed fields.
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
| R4-DESIGN | Agree Round 5 controller, traits, per-team grading, map qualification and demo decisions | active | main | R4-RESEARCH |
| R4-SPEC | Publish the agreed prototype specification and GitHub task graph | planned | main | R4-DESIGN |
| R4-PROTOTYPE | Implement the offline four-choice prototype with per-team generated problems through TDD | planned | main | R4-SPEC |
| R4-CHECKS | Calibrate held-out problems/starts, review and verify the launchable trial build | planned | main | R4-PROTOTYPE |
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

## Next steps and process ownership

Finish grilling in Markdown before publishing an implementation spec/task graph. Once shared understanding is confirmed, follow the established to-spec → implement-spec/TDD → separate merger → independent review pipeline. Automated calibration must reserve unseen maps/starts and measure compute costs; prototype latency and success claims are unmeasured until tested on this Mac. User trial is a real phase gate before new forms/template/synthetic data and any justified scanner retraining.

All investigation servers are stopped. The user-facing app remains stopped and is launched manually with `./scripts/run.sh`. One root worktree remains; revision-3 implementation branches/commits are preserved. No new implementation GitHub issue was published before agreement. Existing #1/#6 physical rehearsal stays open; completed #13–#17 remains historical.
