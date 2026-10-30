# Revision 4: evolving controllers and meaningful procedural challenges

Research date: 2026-10-30. Local baseline: `6bd0e9f`, revision 3. This note researches options for the new request; it is **not an approved specification or an implementation**. Only this research file was written. Application code, forms, scanner weights and running user-facing services were not changed.

The requested sequence is a richer game prototype, automated evaluation, a teacher trial, then paper redesign and scanner adaptation. The controller that flies a bat and the neural model that reads a photograph are separate systems. Improving the former does not by itself require retraining the latter.

## What must change conceptually

The current [Rust engine](revision4-evidence/bats-v3.rs) evolves a fixed sequence of eight-direction movements. It uses a map-aware cost-distance field to rank unsuccessful plans, but the bat receives no observations and cannot make a new decision from a wall, food or previous visit. Its wall collision ends the flight. Six parameterized layouts are a constrained family, rather than a broad procedural distribution. These are source observations, not a diagnosis of the user's particular lost run; transient runs cannot be recovered after the server stops.

A bigger search space is not proof of a more useful task. Two observations can look identical while requiring different actions because of an earlier visit or cue. A deterministic policy using only the current observation must produce the same action for both. More hidden neurons do not remove that ambiguity. Memory, additional observable state or a changed task is needed. This is an engineering consequence of partial observation; Peshkin, Meuleau and Kaelbling explicitly study policies that read and write a small external memory alongside their observations. Their learning algorithms are not a recommendation to transplant an RL framework here. [Original paper](https://arxiv.org/abs/cs/0103003).

## Controller decision matrix

These are conditional design recommendations, not performance results.

| Controller | Useful capability | Main limit or teaching cost | Suitability |
| --- | --- | --- | --- |
| Longer or chunked movement plans | Keeps the existing inheritance lesson and replay representation | Still commits to time-indexed movements; cannot react to new local information. Longer genomes also enlarge the search. | Keep as a comparison baseline, rather than call it sensing. |
| Evolved local rule priorities with explicit state | Compact, explainable rules and a small memory can react to a blockage or revisit | The supplied rule skeleton may solve most mazes automatically, leaving cosmetic parameters. A large transition table can also become difficult to evolve. | Strong alternative if the lesson should be explainable in terms of rules rather than a neural “brain”. |
| Fixed small feedforward NN | Learns a mapping from ray/goal/food/hunger observations to actions; fixed arrays are straightforward | Has no hidden history unless memory, coordinates or history features are explicitly supplied. Local aliases and repeated loops remain possible. | Useful ablation; sufficient only for tasks where the selected observations resolve the relevant state. |
| Fixed small recurrent NN, or feedforward NN with explicit memory | Evolved reactions plus bounded state during a flight | Memory is capacity, not a guarantee of correct backtracking; state must reset per bat/flight. More weights can make evolution harder. | Recommended first neural prototype **if the user wants sensing and memory**. Compare against a memoryless policy and a simple rule baseline. |
| NEAT | Evolves topology as well as weights | Adds structural mutations, historical gene matching and species management; changes more than the flight policy | A later experimental alternative if fixed topology proves inadequate, rather than a prerequisite. |

NEAT's original paper attributes its approach to matching differently structured genomes, protecting new structures and growing from a small initial network. It also demonstrates recurrence for hidden state and notes that extra connections enlarge the parameter space. Its pole-balancing results do not establish solve rates or runtimes for these castles. [Stanley and Miikkulainen, 2002](https://nn.cs.utexas.edu/downloads/papers/stanley.ec02.pdf).

Observation choices need an explicit agreement: local wall distances; local food/rune information; hunger; goal direction available as a compass versus only a visible exit; previous action/bump; and any memory. Giving the policy a complete shortest-path direction would bypass the navigation question. Full-map distance can remain a disclosed **selection heuristic or diagnostic**, distinct from the bat's sensors. Absolute coordinates or a clock can help memorize a particular map without demonstrating a transferable local strategy.

Collision is another dependent choice. Keeping terminal collisions is coherent but gives an exploratory policy no chance to recover from one mistaken move. A proposed alternative is a visible bump: stay in place, spend movement time/hunger, provide a bump observation, then allow another action. This needs exact payment/arrival/resource rules and calibration; it is not silently authorized here. Discrete eight-direction actions can retain the existing physical lattice. Continuous steering would require new swept-collision and turning rules as well as a new controller.

The existing demo's direction-by-direction genome diagram would cease to describe the actual genotype if genomes became weights or rules. Either update the inheritance demonstration truthfully, or explicitly separate a legacy movement-plan lesson. Do not display an arrow-plan crossover while claiming it bred a recurrent policy.

## Optimizer and runtime options

| Option | Verified source fact | Project implication |
| --- | --- | --- |
| Real-valued GA with mutation and optional crossover | The existing project already owns seeded reproduction and metadata; a weight vector can be evaluated as a candidate. | Smallest conceptual change to the current selection/inheritance lesson. Compare mutation probability **and magnitude**; do not assume arbitrary per-weight crossover preserves useful neural subfunctions. |
| Simple/separable evolution strategy | NES optimizes a search distribution from evaluated candidates; its paper includes separable variants. | A credible continuous-weight comparison without evolving graph topology. Changes the reproduction explanation; not automatically superior under our finite budget. [Wierstra et al., original NES paper](https://jmlr.csail.mit.edu/papers/v15/wierstra14a.html). |
| CMA-ES | Hansen's method adapts a distribution and covariance for continuous optimization; the tutorial derives the mechanism. | Worth a benchmark if the small GA stalls. Full covariance adds matrix state and processing; do not add it solely to expose more controls. [Author's tutorial](https://arxiv.org/abs/1604.00772). |
| Existing Rust `cmaes` 0.2.2 | Maintainer docs provide iterative evaluation, restarts and parallel evaluation. The package is MIT/Apache-2.0, uses `nalgebra`, `rand`, `rayon` and `statrs`, and enables optional plotting by default. | Reuse is possible; disable plotting for a runtime experiment. It is not a neural inference library and adds dependencies beyond a small direct evaluator. This version and metadata were checked, not compiled on this Mac. [Maintainer package/docs](https://docs.rs/crate/cmaes/0.2.2). |
| Existing C `genann` | Its repository supplies a C99 feedforward evaluator in a source/header pair, with no library dependencies, exposed weights and a zlib license. | A valid reusable feedforward option. It does not supply the proposed recurrent state; C FFI may cost more integration work than a tiny Rust matrix loop. [Author's source and documentation](https://github.com/codeplea/genann). |

Recommendation: retain the Rust simulator and first compare a small direct fixed-topology evaluator plus seeded real-valued GA with a simpler rule baseline. Use existing optimizer code when its measured benefit justifies its dependencies. No ONNX model loading, Python runtime or GPU is necessary for a few hundred directly evaluated controller weights. This is an architectural proposal, not a benchmark.

For scale only: a one-hidden-layer recurrent policy with 12 inputs, 8 hidden units and 8 outputs contains `(12+1)×8 + 8×8 + (8+1)×8 = 240` weights/biases, or 960 bytes as `f32`, plus 8 floats of transient hidden state. These input/action counts are illustrative. At the old maximum 80×60×120×3 evaluations, 240 weights imply roughly 415 million weight operations before sensing/collision work, when every bat uses the full horizon. The old plan engine's millisecond timings therefore **cannot be carried forward**. Measure complete six-run calculation, native scanning contention, browser responsiveness and memory on this M1 Pro before fixing budgets or claiming speed.

## Procedural maps with genuinely different problems

Growing Tree offers a useful coarse graph generator: newest-cell selection and random-cell selection create different corridor/branch textures, and mixtures vary them. Partial braiding can add alternative routes while retaining dead ends; full braiding removes them. Neither property alone shows that different hyperparameters become useful. [Buck's original algorithm](https://weblog.jamisbuck.org/2011/1/27/maze-generation-growing-tree-algorithm), [Daedalus author's taxonomy](https://www.astrolog.org/labyrnth/algrithm.htm).

Proposed generation pipeline:

1. Sample an explicit **problem family**, then an independent map seed: long corridors/rare turns; many short branches; long deceptive dead ends; loops requiring revisit handling; safe detours versus rune/food shortcuts. Vary topology and resources, not only reflection or doorway offsets.
2. Build a connected coarse room graph, carve readable passages, optionally open selected extra links, then place start/exit and resources from recorded constraints. A small graph grammar for each family is easier to explain and audit than arbitrary noise.
3. Validate actual physical traversability, diagonal/midpoint collisions, resource state including one-time food, time horizon and required side branches. A graph path or position-only hunger estimate is insufficient. Diagnostic paths must never become prepared genomes.
4. Record descriptors: path length, junction count, dead-end depth, cycle count, safe/shortcut costs, food detour cost and sensory ambiguity. Use a reproducible bounded generation attempt count and report rejected seeds/reasons.
5. Sample accepted maps across descriptor bins. Avoid rejection sampling until one preferred preset wins; that would silently bias the exercise toward that preset.

Lehman and Stanley's maze experiments show a concrete failure mechanism: neural robots with range/goal sensors can be drawn into goal-adjacent dead ends by the objective. Novelty helped in their tasks, but their setup does not prove it will solve this one. [Original novelty-search study, maze section](https://www.cs.swarthmore.edu/~meeden/DevelopmentalRobotics/lehman_ecj11.pdf). MAP-Elites supplies an archive organized by behavior descriptors rather than a single winner; this is useful inspiration for **offline coverage/calibration**, not a requirement to run another algorithm in the classroom. [Mouret and Clune, original paper](https://arxiv.org/abs/1504.04909).

Visual differences are weak evidence of gameplay diversity. Beukman et al. compare solution action trajectories and search effort, while reporting limitations of difficulty estimates. Zhang et al. show, in a platformer setting, that different tester personas select different level experiences. For DB-2 this suggests testing multiple policies/settings and their actual outcomes, rather than a single omniscient solver or wall-image similarity. It remains an inference to validate here. [Original level-metric paper](https://arxiv.org/abs/2201.10334), [original persona-evaluation paper](https://arxiv.org/abs/2207.02100).

## More parameters must create decisions, not free advantages

These are proposed experiment controls, subject to the grilling decisions:

- Start with roughly four child-facing, three-level choices: mutation probability, mutation magnitude, parent/elite pressure, and exploration versus directed progress. The teacher trial may expose advanced numerical controls separately. Explain each using simple Russian and actual behavior.
- Treat population, generations, horizon and model size as workload controls. If children choose them, use a shared explicit evaluation/compute allowance or make their tradeoff visible. Unrestricted extra generations or sensing should not be advertised as an intentional balanced disadvantage elsewhere.
- A fixed `population×generations` allowance compares broad versus deep search, but is not exactly equal CPU time when sensor/policy sizes or flight horizons differ. Report both evaluations and measured wall time.
- If selecting physical traits such as sight range, speed or memory, specify a real cost or learning-budget tradeoff. More information can always be ignored by an ideal policy; adding a cosmetic “sight” field does not create a decision by itself.
- Keep one scoring rule across families. Do not adjust hidden per-map fitness weights merely to manufacture different winning settings. Diagnose whether diversity stems from stable problem structure or random one-off noise.

## Validation and teacher-trial gate

Agree thresholds before tuning. A practical candidate plan is three problem families × eight development maps × five search seeds, followed by **disjoint** maps/seeds/family variants reserved for final evaluation. Exact counts and time limits need a measured pilot; they are not completed tests or fixed promises.

Use the real public run/replay boundary and actual policies. Report zero/partial/target outcomes, raw median and per-repeat counts, first successful generation, best-versus-final population, resource failures, route/behavior descriptors, computation time and six-pane readability. Clarify separately whether “pass” means at least one arrival, a target flock, or 80/80. They are different acceptance conditions.

Measure **pairwise rank reversals**: setting A beats B consistently on one family while B beats A on another, across multiple unseen maps and search starts. Inspect uncertainty and effect size; one crossover in one seed does not prove a meaningful choice. Report any universal best recipe and the usable parameter region, not only the highest score. Include easy/medium challenge presets, known reproducible successes and useful failures for the teacher to try; disclose their status rather than seed a prepared solution into evolution.

Freeze generator rules, controller, score, parameter levels and acceptance thresholds before evaluating the held-out set. Report rejected-map rates and difficult accepted cases. “Physically solvable” and “learnable within the classroom budget” are separate checks. If an accepted classroom map has no reasonably attainable target, expose that result during calibration instead of silently increasing budgets or searching new RNG seeds until it passes.

After internal checks, provide a manually launched prototype and a short teacher trial matrix: several distinct map families, a reproducible attainable run, a weak choice, and a setting change that helps a different family. Record the user's observed experience before finalizing paper field count/geometry. Only then revise the form contract, synthetic generator, scanner labels/model and real-photo validation. A new form template/version should coexist deliberately with old input during transition; do not silently reinterpret the existing QR or old fields.

No performance or success rate for any proposed controller is claimed by this research. A larger model, a published algorithm or a generated path alone does not satisfy the user's trial requirement.

Historical source note: fixed-plan engine citations refer to the uncompiled [revision-3 source archive](revision4-evidence/bats-v3.rs), byte-identical to `git show 6bd0e9f:src/bats.rs`. Runtime line references in these historical findings describe that baseline; inspect `git show 6bd0e9f:src/runtime.rs` for its original wiring. The active revision-4 engine is `src/bats_v4.rs`.
