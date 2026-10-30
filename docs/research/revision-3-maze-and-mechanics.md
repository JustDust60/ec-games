# Revision 3: branching mazes, useful difficulty, and bat mechanics

Research date: 2026-10-30. Source snapshot: `a89fb1a`. This is research and a set of proposals, not an agreed specification. No application source, printed form, numerical budget, or running service was changed. Web claims below were checked against the authors' own publications or original papers; proposed DB-2 rules are labeled explicitly.

## What the existing game is doing

The current [`archived bats-v3.rs`](revision4-evidence/bats-v3.rs) has a 100×80 course, start `[10,40]`, exit `[88,40]`, and exactly two alternating rectangular gates. Nine variants change a gate's height and the gates' horizontal positions. This creates a slalom, rather than a branching maze with meaningful cul-de-sacs. The existing [calibration](../validation/revision2-runtime.md) establishes those nine courses' performance, not that more complex layouts will work.

The unchanged baseline is **80 bats × 60 evaluated generations × at most 120 movement genes × three shared repeated starts**. The paper supplies the mutation and parent-selection choices. Each bat follows a fixed sequence of eight-direction movements. It has no sensors, memory, within-flight learning, or neural policy. A collision immediately ends that flight. A dead end therefore defeats an unsuitable plan; the bat does not deliberately turn around unless its inherited sequence already contains that turn. The scanner's neural model is independent of this simulation.

Before evaluating plans, the engine builds a reverse breadth-first distance field over every legal movement position. Non-arrivals are ranked first by their **best-ever true remaining route distance**, then final route distance, collision state, time of best progress, and stable index. Arrivals rank above failures and favor earlier arrival. The bat still executes its genes; BFS does not steer it. However, selection receives much more guidance than simple visual closeness to the exit. A goal-adjacent dead end is not a special low-distance trap under this map-aware distance field. This is an engineering inference from the source, not a claim that the GA cannot stall.

Two implementation details matter when designing future maps: movements currently stay on the even-coordinate lattice and check destination plus midpoint for collision; and several world/start/goal constants are hard-coded even though corresponding values appear in course metadata. Changing serialized dimensions/exit alone would not create correct new physics. Preserve the existing world for the first branching layouts, or parameterize every relevant engine calculation together.

## Existing primary-source maze patterns

| Pattern | Verified source fact | Useful DB-2 application |
| --- | --- | --- |
| Randomized Prim | Jamis Buck grows a connected maze by repeatedly joining a random frontier cell. His implementation produces many short cul-de-sacs. | A small network of junctions and obvious wrong turns. [Author's algorithm and animation](https://weblog.jamisbuck.org/2011/1/10/maze-generation-prim-s-algorithm). |
| Growing Tree | Choosing the newest active cell behaves like recursive backtracking; choosing a random active cell behaves like Prim. Mixtures combine their corridor textures. | Control long corridors versus frequent branches without adopting another engine. [Author's explanation, diagrams, and interactive demo](https://weblog.jamisbuck.org/2011/1/27/maze-generation-growing-tree-algorithm). |
| Recursive division | Buck begins with open space, adds a wall containing one opening, and repeats within its subregions. | Readable castle rooms and doors, with a small subdivision depth. [Author's diagrams and animation](https://weblog.jamisbuck.org/2011/1/12/maze-generation-recursive-division-algorithm). |
| Partial braid | Walter Pullen distinguishes perfect mazes (one route between points), full braids (no dead ends), and partial braids (loops plus dead ends). | Two competing routes while retaining blind branches. A **full braid would remove the exact dead ends the user requested**. [Daedalus author's maze taxonomy](https://www.astrolog.org/labyrnth/algrithm.htm). |

Buck's [algorithm gallery](https://www.jamisbuck.org/mazes/) is a convenient visual reference. These are algorithm/layout inspirations; no screenshots, source code, or maze artwork were copied into runtime assets. A small independent Rust implementation using ordinary arrays/queues should suffice. That is an implementation recommendation, not a measured benchmark or a request for a new framework.

## Three coherent layout proposals

These are original DB-2 design proposals. Their dimensions, counts, and route lengths are **calibration targets**, not generated/tested results.

1. **Branching castle corridors — simplest first choice.** Generate a coarse Growing Tree/Prim-style graph, approximately 8×6 logical rooms, then turn its edges into broad passages. Require several genuine dead-end branches, including at least one long wrong branch and one tempting branch near the exit. Retain one connected start-to-exit route. Filter for a nontrivial legal route inside the 120-movement horizon. At six-up scale, a small number of broad choices is clearer than a dense puzzle-book grid.
2. **Forked castle with a risky shortcut — recommended if help/hurt objects are included now.** Use a small room graph with two routes: a longer safe route and a shorter costly route. Add three or more dead-end side branches; opening a few extra connections creates a partial braid without erasing all dead ends. Place a helpful item on a deliberate detour and a hazard on the shortcut. Geometry and resources then create a visible tradeoff rather than merely more walls.
3. **Deceptive courtyard — stronger experimental challenge.** Put a U-shaped/cul-de-sac branch close to the visible exit; the successful route initially moves away from it. Add another wrong branch before a final winding corridor. This specifically demonstrates why a simple “closer is better” score can get stuck. It should be an explicitly chosen harder mode, rather than an accidental consequence of changing the fitness function for every class run.

Recommendation: start with a small **curated/generated-and-filtered family**, measure it, and reject unusable seeds. Generation alone does not guarantee useful teaching difficulty. A connected coarse graph must also be checked against the actual diagonal movement and wall-collision rules, which could otherwise allow corner shortcuts or close intended doorways.

## Maze topology and fitness must be chosen together

Lehman and Stanley's original maze experiment deliberately places goal-adjacent cul-de-sacs where straight-line goal distance rewards the wrong branch. Their evolved sensor-driven neural robots and evaluation budgets differ from DB-2; the result supports the **deception mechanism**, not a claim about our solve rates or a need to adopt NEAT. [Original 2011 paper, section 5 and Figure 2](https://www.cs.swarthmore.edu/~meeden/DevelopmentalRobotics/lehman_ecj11.pdf), [authors' university publication record](https://stars.library.ucf.edu/facultybib2010/1530/).

The authors' later study also warns that preserving genetic variety alone can fail when fitness strongly points away from necessary progress. Behavioral novelty can help in those experimental domains; it is not a universal guarantee and would add teaching/calibration complexity here. [Lehman, Stanley, and Miikkulainen, original GECCO 2013 paper](https://nn.cs.utexas.edu/downloads/papers/lehman.gecco13.pdf).

Consequences for this project:

- **Keep map-aware guidance:** the minimal extension. Dead ends still produce crashed or wasted plans and consume a finite movement/energy budget. More turns, branches, and resource costs can make the task selective without making “move away from the exit first” an unexplained failure of evolution. The selection score remains deliberately helpful.
- **Use only straight-line closeness:** intentionally creates deceptive traps. This may provide the visual frustration the user describes, but could turn most settings into all-zero results within 60 generations. It requires a new calibration and should be presented as a harder experimental rule, not an automatic improvement in intelligence.
- **Use progress checkpoints/local exploration:** an intermediate engineering proposal. Reward reaching a small ordered set of visible course regions, then remaining progress, rather than supplying the exact full route distance. This can provide stepping stones while keeping choices visible. It changes selection rules and the lesson, so obtain a design decision before implementation. Do not secretly insert a known route into a replay or call it evolved.

Changing non-arrival ranking from best-ever approach to final position also matters. The current best-ever rule preserves a promising prefix even when its later genes fail; final-position-only ranking can punish plans that backtrack or use a useful detour. Simply turning off BFS while retaining the same few walls is not a dependable difficulty control.

Daniel Shiffman's primary smart-rockets example follows inherited movement plans for a lifespan and evolves them between flights; it also demonstrates obstacles and modifying fitness. This is the appropriate conceptual lineage for the existing engine. New map rules do not inherently require a neural controller. If “smarter” means a bat senses a dead end and adapts during its current flight, that is a different controller requirement and should be discussed explicitly. [The Nature of Code, evolutionary computing](https://natureofcode.com/genetic-algorithms/).

## Minimal deterministic help/hurt mechanics

**Recommended pair: energy-draining runes plus one-time food.** This is a proposed rule set, not a sourced game mechanic or approved numeric contract:

- Keep the existing maximum 120 genes, population, generations, three starts, and shared static map.
- Give each bat a finite initial energy budget, for example 100 with a cap of 120. Treat these as initial prototype values to calibrate.
- A normal legal movement costs 1 energy; a destination in a clearly marked red rune zone costs 3 in total.
- If the current energy cannot pay for that movement, stop before moving. Otherwise pay, move, then collect any food at that position.
- Each food item restores a fixed amount, for example 15, up to the cap. A given bat can consume each item only once per flight; items are independent between bats and reset for each generation. This prevents farming a loop for unlimited energy or competition between the 80 bats.
- Count entering the exit after a paid movement as arrival. A non-arriving bat at zero energy stops. Wall collisions retain their current stopping rule unless a separate choice changes that behavior.
- Food grants no separate score: the public result remains the median number reaching the exit. Its value is enabling a route, not distracting from the exit objective.

This pair supports safe-long versus risky-short routes, route detours, and a clear reason for running out of time/energy in a dead end. Use simple Russian labels such as **«Силы»**, **«Еда»**, and **«Опасно»** after wording review. Decorative torches must remain distinguishable from real hazards; no invisible damage zones.

A map-aware fitness may need a cost-distance field rather than ordinary BFS if hazards have unequal movement cost. Amit Patel's author-maintained pathfinding tutorial distinguishes uniform-cost BFS from weighted-cost Dijkstra and shows terrain costs affecting routes. [Red Blob Games: movement costs](https://www.redblobgames.com/pathfinding/a-star/introduction.html#movement-costs). Engineering caution: a position-only weighted field still cannot exactly model one-time food without also tracking pickup state. It can be a disclosed heuristic; do not describe it as exact energy feasibility.

Alternatives to ask about, rather than implementing all of them:

- **Static lethal traps:** entering a marked cell ends the flight. Cheap and visually clear, but mostly equivalent to additional collision areas. A “help” object has little purpose unless resources or another benefit exists.
- **Fog:** increases energy cost or consumes extra movement time in an area. Resource cost preserves the present coordinate lattice. Halving the physical step from 2 to 1 would introduce odd coordinates and invalidate the existing step-2 distance-field assumptions.
- **Wind or timed gates:** offer richer behavior but change collision/timing state. Wind can create longer segments that need more than the current destination/midpoint checks; timed gates raise phase/fairness and waiting-action questions. Defer them unless the user specifically prefers those mechanics.

## Difficulty is a measurable goal, not just a larger drawing

The current calibration contains many all-zero high-mutation results, while some settings produce a few arrivals and others many. The user's observation can still be valid: if one escaping bat already feels like “solved,” a run with a median of 1 and one with a median of 46 both look successful. Ask what a satisfying success band means; do not dispute the observation or claim that every current combination solves.

Suggested calibration criteria, subject to user choice:

- Preserve the raw median out of 80; a teacher-configured target can make “one found a route” visibly different from “many got out.” The target is a display/teaching threshold, not a hidden change to the simulation score.
- Compare all nine original M/O combinations on the same maps and initial populations. Measure final counts, generation of first arrival, improvement over generations, all-zero frequency, and whether a few settings dominate every course.
- Use additional unseen development seeds so a successful demo seed does not become the whole difficulty test. Keep a separate genuine successful demonstration.
- Check dead-end count and depth, start-to-exit path length, choices along the successful route, minimum legal corridor width, and resource-feasible routes. These are diagnostics, not substitute proof that evolution works.
- Require visible improvement on at least some settings and leave meaningful failures. A concrete acceptable spread/target is a design decision; no solve percentages were measured for the proposed maps or objects in this note.

## Parameters and unchanged paper input

The existing forms only encode mutation and parent selection. The least disruptive choice is to keep those as the children's scored choices and place new difficulty/environment settings on the teacher page, shared by all six teams. Possible teacher settings: maze family/difficulty, initial energy, and hazard/food level, preferably a few named presets rather than many independent sliders. Snapshot every map, item, numeric rule, and shared seed in each run so later changes cannot rewrite an existing replay.

If children should choose an additional trait, settle what it means and how the teacher enters it without changing the forms. “Speed,” “sight,” “caution,” and “energy” are not interchangeable: speed changes motion/time, sight needs a reactive controller, and caution needs a concrete risk-sensitive rule. Do not add a decorative parameter whose value never changes behavior.

## Recommended first grilling frontier

1. **Desired type of intelligence:** keep evolution of inherited movement plans with meaningful failed branches, or require sensing/backtracking within a flight? Recommend preserving the educational GA unless reactive behavior is explicitly wanted.
2. **Course style:** branching broad corridors versus a forked safe/risky castle versus a deliberately deceptive U-trap experiment. Recommend forked castle if objects are definitely wanted; otherwise a small branching family.
3. **Help/hurt scope:** one simple energy/food pair, only geometry for now, or timed/wind mechanics? Recommend one deterministic pair; do not bundle several rule systems.
4. **Who chooses parameters:** teacher-global environment presets while children keep paper M/O, or additional child-entered settings? Recommend teacher-global to preserve the forms and direct comparability.
5. **Meaning of success:** raw median only, or raw median plus a shared target/band that makes one escaped bat insufficient? Recommend a visible optional target with the raw score retained. Exact target/ranges depend on calibrated proposed courses and can be settled after that fact-finding.

Detailed fitness and collision-policy questions depend on the selected controller/challenge and therefore belong to the next design frontier where necessary. This note does not silently authorize changing the numerical budgets, adding a controller NN, or publishing an implementation spec.

Historical source note: fixed-plan engine citations refer to the uncompiled [revision-3 source archive](revision4-evidence/bats-v3.rs), byte-identical to `git show 6bd0e9f:src/bats.rs`. Runtime line references in these historical findings describe that baseline; inspect `git show 6bd0e9f:src/runtime.rs` for its original wiring. The active revision-4 engine is `src/bats_v4.rs`.
