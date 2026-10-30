# Revision 4 checkpoint — discovery awaiting answers

Latest user request: the new castles are liked, but no available parameter choice passes in their trial. They request a more capable model/controller, additional meaningful hyperparameters and genuinely procedural problems with different useful choices. Build/test a game prototype first, then let the user run it; redesign paper and adapt recognition only after that trial. “Proceed” continues this work; unanswered Round 4 choices remain unanswered.

## Repository and current work

- Current branch: `discovery/bats-revision-4`, based on completed revision 3 (`6bd0e9f`). Only discovery/instructions/research and a diagnostic reproduction/evidence changed. No application implementation, paper edit or model-weight change.
- [Round 4 questions](discovery/questions.md#round-4), Q29–Q33, await answers in Markdown: success criterion, learning versus ability choices, prototype control count, fair sharing of generated problems, and numerical/latency budget flexibility. Blank answers are not approval.
- Later frontier: controller type, sensors/memory, collision recovery, exact parameter effects/levels and truthful inheritance-demo changes. These depend on the first answers. Do not silently choose a recurrent NN, NEAT, new budgets or new printed fields.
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

## Next steps and process ownership

Finish grilling in Markdown before publishing an implementation spec/task graph. Once shared understanding is confirmed, follow the established to-spec → implement-spec/TDD → separate merger → independent review pipeline. Automated calibration must reserve unseen maps/starts and measure compute costs; prototype latency and success claims are unmeasured until tested on this Mac. User trial is a real phase gate before new forms/template/synthetic data and any justified scanner retraining.

All investigation servers are stopped. The user-facing app remains stopped and is launched manually with `./scripts/run.sh`. One root worktree remains; revision-3 implementation branches/commits are preserved. No new implementation GitHub issue was published before agreement. Existing #1/#6 physical rehearsal stays open; completed #13–#17 remains historical.
