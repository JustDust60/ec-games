# DB-2 game contract and demo research

Research date: 2026-10-29. This is a source audit and a set of proposals, not an approved implementation specification. Conversation, code, and technical documentation are English; all displayed game and demo text must be simple Russian.

## Local sources and audit

The authoritative local materials are under `/Users/melikhov/Documents/Claude/Projects/Gymnasium/output/pdf/Лаборатория_31-10-2026/`. Read-only inspection covered the brief and JSON in `Материалы_учителю_локально/`, both one-page input forms, the two-page player reference in `Печать/`, and the three-page teacher guide. The input forms, reference-pattern page, and teacher reserve-pattern page were also rendered and visually inspected. The local-only brief, contract, and teacher guide have not been copied into this repository.

The sources agree on whole A4 sheets, checkbox-only inputs, no handwritten names/results, teacher review before a run, six teams per group, separate histories for the two groups, and automatic results. The rendered forms match the described checkbox structure and orientation. This inspection does not replace a measured PDF-to-JSON coordinate parity check or real-print camera validation.

An independent Python reference calculation using sets of integer coordinates and neighbor counts simulated every JSON preset for 40 simultaneous B3/S23 generations on an unbounded dead background. All eight stored final populations, peak populations, first peak generations, translations, and travel scores matched. No source values were changed. The check was exploratory and temporary; the implementation will need behavior tests at the agreed engine interface.

Important distinctions for the implementation:

- The 8×8 grid limits the starting seed, not the simulation world. Do not wrap edges or clip later growth to that grid.
- Peak includes generation zero and generation 40; record the first generation attaining that peak.
- Travel compares the entire nonempty final set with a single translation of the entire starting set. A moving fragment plus debris does not qualify.
- A glider or spaceship's shape period is different from an exact repeat at fixed absolute coordinates. The JSON's period field for those presets must not be used as the Pulse achievement.
- A stationary pattern has least exact period one and must not qualify as Pulse merely because it also matches two generations later. The empty state has the same issue.
- Recommended Pulse interpretation: detect the least period of an exact repeated full state within generations 0–40, including a cycle reached after a transient; require period greater than one. If only a return to the original seed is intended, that narrower interpretation should be explicitly agreed.
- Coordinates are row letters from top to bottom and column digits from left to right. Internal `(x, y)` must not transpose the two.

The player reference provides P1–P6. The teacher guide keeps P7/P8 as reserve patterns for free runs after scoring. Showing all eight in the initial demo would change when those two patterns are revealed; this is a user decision, not a data inconsistency.

## Existing examples and reuse

The official [NetLogo Life model](https://ccl.northwestern.edu/netlogo/models/Life) documents the eight-neighbor simultaneous rule and step/run controls. It is a useful independent rules reference; its model is licensed CC BY-NC-SA 3.0. Its default model interface and exploratory questions do not match DB-2's paper input and game-only session, so the recommendation is a small independent engine rather than embedding that model.

[Mark D. Niemiec's spaceship reference](https://conwaylife.com/ref/mniemiec/ss.htm) describes a glider as period four with diagonal displacement one cell per cycle, and the lightweight spaceship as period four with orthogonal displacement two cells per cycle. These support the movement annotations; use our own grid rendering rather than copying the site's images, whose footer reserves rights.

The official [Nature of Code evolutionary-computing chapter](https://natureofcode.com/genetic-algorithms/) provides the relevant Smart Rockets model: a movement-vector sequence is inherited, the population is evaluated, and selection/crossover/mutation produce another generation. Its later example adds obstacles, closest-distance tracking, arrival time, and stopping on collision/arrival. This is a genetic algorithm over movement sequences, not a neural controller and not learning within an individual flight. Its examples' population, lifespan, selection and fitness are illustrative and must not replace DB-2's fixed values.

The historical [p5.js example repository](https://github.com/nature-of-code/noc-examples-p5.js-archived) is archived; its [software license is MIT](https://github.com/nature-of-code/noc-examples-p5.js-archived/blob/master/LICENSE). Retain the required notice if code is ported. The current book's [credits](https://natureofcode.com/credits/) specify CC BY-NC-SA 4.0 and separately reserve translation rights. Write original Russian captions and original diagrams; do not translate book passages or copy its artwork into the demos.

Engineering inference: the required update rules, compact obstacle geometry, and custom scoring are small enough that a direct Rust engine avoids adapting a full educational simulator or genetic-algorithm framework. The references are useful for algorithm comparison and attribution. No runtime performance has been measured yet.

## Evolution design to specify and calibrate

Fixed contract: 80 individuals, 60 evaluated generations, up to 120 movements, three common starts, top-40/top-20/top-8 parent eligibility, one unchanged elite, per-gene mutation 1%/5%/20%, a mutation that actually changes the old movement, and a final score equal to the median of three final-generation arrival counts. Reinitialize every attempt. Keep the best of two attempts, allow both settings to change, and allow joint winners.

Proposed engineering choices, pending specification:

1. Use a finite movement alphabet with deterministic kinematics, or fixed discrete force vectors; pin the exact alphabet, position units, speed/acceleration limits, collision rules, arrival radius, and out-of-bounds behavior. Segment collision is needed if a movement can jump over an obstacle.
2. Label the evaluated populations 1–60, with 59 reproduction transitions, so a generation-count off-by-one cannot silently change the budget.
3. Use one common initial population per seed for every parameter pair and team, with a pinned generator and stable tie order. Persist the seed, algorithm version, course version and input settings with the result. A seed alone is insufficient after the algorithm changes.
4. Specify one crossover method and parent sampling rule shared by all settings. Single-point crossover with uniform parent choice within the eligible pool is a simple starting candidate; it is not dictated by the source contract.
5. Rank arrivals above non-arrivals. For non-arrivals, compare progress using the remaining traversable route around obstacles rather than only straight-line distance through a wall. Freeze an arrived individual; do not keep counting it. Treat fitness shaping as an optimization aid, not the public arrival-count score.
6. Evaluate all nine M/O pairs on the same three competition seeds and additional development seeds while tuning the course. Inspect zero-arrival cases, saturation, early/late progress, median separation, and run-to-run stability. Do not tune until one advertised setting always wins. Freeze the course and scoring before the session and do not change paper parameters.

These calibration suggestions are proposals based on the contract and the obstacle problem, not measured findings. Final calibration requires the implemented engine.

## Demo and replay proposals

Use an explicitly separate, unscored mode. Demos do not consume attempts, alter records, change the current group, or introduce mandatory questions or written explanations.

For Life, reuse the actual engine snapshots. Each click should first show the current pattern, then highlight births and disappearances, then show the next state. For an oscillator, show the return to the original state. For a glider, hold the camera fixed over at least one full four-step cycle, show the old outline and a displacement arrow, then optionally jump ahead. Stable patterns need only a short unchanged example. Provide Back, Next, replay and keyboard/clicker navigation. Use color plus shape/outline so the distinction is visible without color discrimination. Keep Russian captions short and original, such as “Эта клетка появится”, “Эта клетка исчезнет”, and “Узор сдвинулся”.

For bats, show a real saved successful evolution from the same engine on a separate demo seed: initial flights, selected parents, an illustrative inherited sequence with a changed movement, then selected later generations and an exit replay. Clearly distinguish one bat following its fixed sequence from changes between generations. A successful route is an example, not a promised winning M/O code. Do not invent results or conceal a hand-authored path inside a replay presented as evolved.

Playback duration needs a deliberate choice. Showing all 60 × 120 ticks at 60 frames per second takes 120 seconds per seed, or six minutes for three sequential seed replays. Two complete attempts would occupy 12 minutes before scanning, close to the teacher guide's entire bats segment. Calculate all seeds quickly, then use a shorter overview/time-lapse and selectable detailed replays. This arithmetic is a display-budget estimate, not a compute benchmark.

## Remaining decisions for grilling

- Whether the six views are one overview, six windows on one computer, or six physical screens/devices.
- Whether submissions queue for a synchronized round or start independently.
- Desired bats replay length and which generation/seed details should be shown by default.
- Whether the initial Life demo should expose teacher-reserve patterns P7/P8 or keep them for free play.
- Whether “one solution” for bats means an evolved route demonstration, a parameter recommendation, or both. Recommend a route demonstration without advertising a guaranteed winning setting.
- Desired visual style and whether the unfinished request for “some nice” bats material refers to artwork, animation, or existing simulation examples.

Movement discretization, crossover, and fitness details can be proposed concretely after a small calibration prototype; the material audit itself does not settle them.
