# Revision 2: simulation, input, and demo research

Research date: 2026-10-29. Source snapshot: `139f5ee`. This note records the existing behavior, primary-source findings, and engineering proposals. It is not an agreed implementation specification. No application code, production tests, numerical contract, or printed forms were changed, and no application server was started for this research.

The user's latest corrections supersede the earlier requirements for numbered attempts, Pi1/Pi2 groups, saved histories, and restart recovery. Deliberate retries should be unlimited. The teacher will track the three scored tries manually. Per-run calculations still matter; tournament bookkeeping does not.

## Source audit

The private brief and full JSON were inspected read-only at their paths in `AGENTS.md`. They distinguish the 8×8 starting sheet from an unbounded Life world and fix the scored Life horizon at 40 steps. The existing bats budget is 80 individuals, 60 evaluated populations, up to 120 movements, and a median over three common random starts. This note does not reproduce the private documents. The previous [contract and demo audit](game-contract-and-demos.md) remains useful for those numerical rules, but its attempt, group, persistence, and winner-management proposals are obsolete under the latest request.

| Area | What the current source actually does | Consequence for the revision |
| --- | --- | --- |
| Life world | [`src/life.rs`](../../src/life.rs) uses sparse integer-coordinate sets and simultaneous B3/S23 updates. There is no clipping, wrapping, or fixed world rectangle. | Retain these rules. The apparent boundary is chiefly an editor/camera issue. |
| Life starting input | [`src/runtime.rs`](../../src/runtime.rs), `validate_submission`, requires 1–12 unique cells with both coordinates in `0..8`. Fast text input accepts only A1–H8. [`web/src/runner.ts`](../../web/src/runner.ts) builds 64 fixed seed buttons and checks the same population cap. | An unbounded visible world does not automatically authorize changing the scored starting-seed rules. An unbounded free-play editor needs a separate input policy. |
| Life duration | `calculate` builds 41 full snapshots, generations 0–40, and keeps complete state signatures for Pulse. `Runner.tick` clamps playback at 40. | Removing that clamp alone cannot implement endless Life. The backend currently has no generation 41. |
| Life camera | [`web/src/drawing.ts`](../../web/src/drawing.ts), `lifeBounds`, fits a square around all supplied snapshots, anchored to include the paper region and padding. There is no pan or zoom. `drawLife` draws a finite square grid. | The camera can show growth beyond the sheet, but its finite square presentation suggests a board edge and wastes space in wide panes. |
| Attempts and groups | [`src/contracts.rs`](../../src/contracts.rs) requires `Submission.attempt`; drafts carry attempt and session. Runtime validation, preview parsing, assignment, state queries, reservations, and run records all depend on them. UI types, runner controls, imports, and phone capture also carry them. | This is a domain/API simplification, not just hiding two selectors. Remove attempt/group semantics through the full flow. |
| Persistence | Runtime `open` creates a directory/lock, reads `runners.json`, resumes interrupted calculations, and writes snapshots. The browser stores group and mode in `localStorage`. The store retains maps of runs and reservations. | Use transient runner state. Merely disabling file writes would still allow memory to grow during unlimited retries. |
| Scan input | [`src/recognition.rs`](../../src/recognition.rs) reads team and attempt choices, emits uncertainty/invalid-choice warnings for both, reads the fixed 8×8 form, and warns outside 1–12 marked cells. [`src/scanner.rs`](../../src/scanner.rs) validates Pi1/Pi2 upload metadata. | Ignore printed attempt marks semantically; blank or multiply marked attempt boxes should no longer block a preview. Preserve team ambiguity review. Remove the group requirement from phone and Mac uploads. |
| Form alignment | Recognition's `border_quality` uses printed team **and attempt box outlines** as alignment evidence. | Ignoring attempts does not require deleting their geometry. The existing sheet can still help rectification, without interpreting the attempted choice or emitting attempt warnings. |
| Result timing | Runner metrics become visible as soon as the computation finishes, while animation starts at its beginning. | The requested big result at the end needs presentation timing separate from calculation completion. |
| Demos | [`web/src/demos.ts`](../../web/src/demos.ts) supports finite click-through stages. P7/P8 are hidden under a button named “Свободная игра”. Life has no autoplay. The bats flight loops within a stage, but the five-stage explanation does not advance or loop. | Expose advanced patterns directly. Distinguish looping an annotated explanation from an actual continuously evolving Life world. |

Existing [runtime HTTP tests](../../tests/runtime_http.rs) already verify Life births outside the paper grid, a glider's whole-pattern displacement, and exclusion of moving debris from Travel. They also freeze single-wall bats results and enforce obsolete attempt reservations/restart recovery. [Scanner HTTP tests](../../tests/scanner_http.rs) currently assert attempt recognition. Preserve mathematical and routing invariants, replace the obsolete behavioral expectations, and recalibrate the bats fixtures when the new course is agreed.

## Lightweight state after removing bookkeeping

Recommended shape, subject to the shared specification:

- Keep six transient team slots with the current input preview, current computation, and current displayed result. Replace superseded data rather than accumulating a history. Keep demo data separately and bounded.
- Preserve one explicit Start action, an editable recognition preview, and protection against an accidental double click/network retry. A short-lived request/draft identity is sufficient; it must not prohibit a later intentional rerun of the same cells or M/O settings.
- Use transient run IDs for fetching results and deterministic replay, without assigning competition meaning to them. A fresh process starts with empty runner state. Repeated photos still produce previews and never start a run by themselves.
- Keep paper forms unchanged. Their printed attempt boxes become irrelevant to the application. Team and game identification remain relevant to delivering the preview to the correct pane.
- Remove obsolete group/attempt instructions from the quick-input grammar, phone capture, UI errors, examples, and guide. Do not preserve hidden attempt increments under an otherwise simplified UI.

These are implementation recommendations derived from the code and the latest request, not extra tournament features. Repeated deterministic inputs should still give identical simulation results under the shared fixed seeds.

## Unbounded Life and actual endless running

An unbounded **world**, an unbounded **editor**, and unlimited **time** are three different features. The first already exists mathematically. The latter two need decisions and implementation.

Recommended engineering boundary:

1. Expose a small Rust stateful stepper: current cells, generation number, and `step`/bounded `advance`. Keep rendering out of it. The existing sparse implementation is a reasonable starting point for these small seeds.
2. Retain a fixed 0–40 calculation path for the agreed scored metrics. The score should not change merely because a teacher continues the animation past generation 40. Do not generalize Pulse's complete-state history into an ever-growing map for endless play.
3. Continue from the real state at generation 40, or start a separate free run from the seed, as chosen in discovery. Do not reset to generation zero every 40 frames and label that “endless”.
4. Calculate finite chunks and keep a bounded display buffer. Store the live state and a reset seed; discard old animation frames outside the agreed short replay window. Slow clients can resynchronize to a current full snapshot. Neither HTTP polling nor a second expanded view should advance the simulation as a side effect: the runner owns progression, clients observe it.
5. Use backpressure and short compute work units so six live runners, scanning, and finite bats calculations remain responsive. A fixed pending-frame allowance is more useful than computing thousands of unseen generations ahead. Exact chunk size and rate need measurement on the M1 Pro.
6. Make the camera independent of world state: pan, zoom, fit-current-pattern, and an optional follow/fit mode. During a short annotated cycle, hold the camera still so displacement remains understandable. Viewport clipping is visual only; cells outside the view must still participate in the simulation.
7. Draw grid lines only when individual cells are large enough, and only across the visible viewport. Cull offscreen cells. Avoid `flatMap` over all past frames and spread-based `Math.min`/`Math.max` over an ever-growing list. The present finite implementation is not a suitable endless-history representation.

Bounded frame history does **not** bound the live population: a gun can continually add cells. Use a measured computation/population budget and visibly pause if that budget is reached, rather than silently deleting distant cells or changing the rule. An unlimited coordinate plane does not promise unlimited memory.

The official [Golly QuickLife documentation](https://golly.sourceforge.io/Help/Algorithms/QuickLife.html) describes a conventional non-hashing Life algorithm. Its [HashLife documentation](https://golly.sourceforge.io/Help/Algorithms/HashLife.html) says hashing benefits regular patterns but performs poorly on highly chaotic ones. Engineering inference: there is no evidence that introducing HashLife or embedding Golly is necessary for a classroom's sparse seeds. First measure the small Rust stepper with the agreed advanced presets and six concurrent views; consider a chunked representation or other optimization only if that establishes a real limit.

## Bats: a small castle labyrinth

### Current model and reusable ideas

[`archived bats-v3.rs`](revision4-evidence/bats-v3.rs) already implements the relevant genetic algorithm, independently of the scanner's neural model. Each inherited genome has 120 discrete movement genes. There are eight directions, each component is -2, 0, or 2, and the zero vector is excluded. The course is 100×80, start `[10,40]`, exit center `[88,40]`, and arrival radius 5. A single inclusive rectangle `[44,0,8,54]` is the present obstacle. Destination and midpoint checks prevent passing through that rectangle between legal endpoints.

The algorithm already uses remaining traversable distance, computed by BFS over the legal step-2 movement lattice, for non-arrival fitness. It therefore has route-aware guidance around walls. It also freezes arrivals/crashes, preserves one elite, uses common initial populations, stable tie ordering, uniform sampling within the selected 40/20/8 parent pool, single-point crossover, and 1/5/20% mutations that change the selected gene. There are 60 evaluated populations and 59 reproduction transitions. Keep these shared numerical budgets while choosing a new course unless the user explicitly changes them.

The primary [Nature of Code evolutionary-computing chapter](https://natureofcode.com/genetic-algorithms/) models inherited movement sequences, stationary rectangular obstacles, stopping on collision/arrival, and fitness based on closest approach and arrival time. It explicitly suggests trying harder courses and reconsidering fitness as difficulty increases. It does not establish that a particular maze succeeds within DB-2's budget. Engineering inference: retain the existing route-aware fitness rather than replacing it with straight-line distance through castle walls. No additional neural controller or GA framework is needed for this revision.

### Reachability checks for candidate maps

A standalone exploratory Python BFS, run without importing or changing the application, used exactly the current eight moves, inclusive bounds/rectangles, midpoint collision test, start, and circular exit. Rectangles below are `[x,y,width,height]`; the last coordinates are inclusive under the current collision rule.

| Course | Wall rectangles | Minimum movements to enter the exit | Unused movements out of 120 |
| --- | --- | ---: | ---: |
| Existing comparison | `[44,0,8,54]` | 37 | 83 |
| A: two alternating gates | `[32,0,6,50]`, `[62,30,6,50]` | 37 | 83 |
| B: three alternating gates | `[26,0,6,50]`, `[50,30,6,50]`, `[74,0,6,50]` | 45 | 75 |
| A with a side pocket | A plus `[38,24,12,6]`, attached to the first wall | 37 | 83 |

A makes a clear down/up/down route around broad lower and upper openings. B adds another alternating obstruction and a more obvious zigzag. The side spur creates an optional upper pocket that requires returning to its mouth; it leaves A's shortest route unchanged. These are topology proposals, not calibrated game maps. Avoid a branching maze for the first revision unless the extra difficulty is specifically wanted.

For B, one shortest route crosses below the first wall at y=52, above the second at y=28, then below the third at y=52 before reaching the exit. A is no longer than the current optimal path because diagonal and orthogonal genes each cost one movement. Visual complexity is not equivalent to movement count in this model.

The calculations prove that each candidate has a legal solution inside the genome horizon. They do **not** prove that random populations evolve a useful solution in 60 generations. Before freezing a map, evaluate all nine M/O combinations with the same three shared seeds and additional development seeds, checking visible progression, all-zero outcomes, saturation, and useful result differences. Do not infer maze performance from the old single-wall calibration.

Use one shared course for all six teams and all settings. Collision, BFS fitness, replay metadata, and castle-wall drawing must consume the same geometry; decorative art should not introduce invisible obstacles or imply safe gaps that are actually blocked. Keep collision footprints as currently defined unless a new physical bat radius is explicitly agreed. A sprite's wing span can extend beyond its collision point, so visual scaling needs care in narrow passages.

A demo should show an actual successful evolution on the selected course using separate demo seeds. Revalidate it after the course changes. A hand-authored shortest route may illustrate the goal if clearly presented as such, but it must not be substituted into a replay presented as an evolved result.

## Advanced Life patterns

The existing eight presets were independently checked against the local contract in the [earlier audit](game-contract-and-demos.md). P7 is a lightweight spaceship; P8 is the R-pentomino. Discoverability can improve without changing either pattern.

The following small expansion covers several distinct ideas. Initial cell counts and bounding boxes refer to specific seed phases, not minimum populations over their evolution.

| Pattern | Verified seed and behavior | Useful demonstration | Fit under existing scored seed input |
| --- | --- | --- | --- |
| Lightweight spaceship, existing P7 | 9 cells, period 4, two-cell orthogonal displacement per cycle. [Niemiec's author catalogue](https://conwaylife.com/ref/mniemiec/ss.htm) | Fixed-camera four-step movement with an arrow. | Fits. |
| R-pentomino, existing P8 | 5 cells, 3×3; the authors' collection reports a 1,103-generation transient. [Book authors' Chapter 1 pattern collection](https://conwaylife.com/book/patterns.php?p=early_life) | A tiny seed develops into much more activity; short explanation, then optional live continuation. | Fits. |
| Pulsar | 48-cell seed, 13×13, exact period 3. [Book authors' Figure 1.7](https://conwaylife.com/book/patterns.php?p=early_life) | A larger three-step repeating pattern. | Exceeds both paper dimensions and 12-cell cap. |
| Pentadecathlon | 12-cell seed, 10×3, exact period 15. [Book authors' Figure 1.8](https://conwaylife.com/book/patterns.php?p=early_life), [Life Lexicon](https://conwaylife.com/ref/lexicon/lex_p.htm) | A longer cycle with a clear return marker. | Population fits, width does not. |
| Acorn | 7 cells, 7×3; published transient length 5,206. [Niemiec's author catalogue](https://conwaylife.com/ref/mniemiec/meth.htm) and [book authors' pattern](https://conwaylife.com/book/patterns.php?p=early_life) | A small seed with a surprisingly long development; live running or a clearly labelled time jump. | Fits, but its long behavior is invisible in a 40-step-only demonstration. |
| Diehard | 7 cells, 8×3; the entire state becomes empty at generation 130. [Life Lexicon's published pattern](https://conwaylife.com/ref/lexicon/lex_d.htm) | A long-lived seed that eventually disappears. | Fits; requires a longer demo horizon. |
| Gosper glider gun | Canonical seed: 36 cells, 36×9. Emits a glider every 30 steps. [ConwayLife's published pattern](https://conwaylife.com/patterns/gosperglidergun.rle), [Life Lexicon](https://conwaylife.com/ref/lexicon/lex_g.htm) | A fixed source repeatedly creates moving patterns. | Exceeds paper dimensions and 12-cell cap. |

The [Golly homepage](https://golly.sourceforge.io/) links the Life Lexicon as its integrated reference. The references above are the original published pattern data, author-maintained catalogues, or the book authors' companion collection, rather than third-party tutorials. Use independently rendered cells and original simple Russian explanations, not copied reference artwork or prose.

Additional independent exploratory checks parsed the published pattern encodings and used a separate simultaneous neighbor-count implementation. They confirmed Pulsar's 48 cells/13×13/least period 3, pentadecathlon's 12 cells/10×3/least period 15, Diehard's first empty state at 130, and Acorn's seven-cell starting shape. For the canonical gun, generation 30 contains the original 36-cell core plus five cells; those five form a glider displaced by `[1,1]` after another four steps. Generation 60 has 46 cells. The 1,103/5,206 transient lengths above are published catalogue facts, not claims of a new exhaustive transient classification here.

Do not mix pattern phases: the [book's Figure 1.18 gun example](https://conwaylife.com/book/patterns.php?p=early_life) has 52 cells in 36×16, including an emitted glider; the table uses the canonical 36-cell seed. Demo metadata must match bundled coordinates. A gun's repeating source is not an exact repeat of its entire unbounded state; emitted gliders remain part of the world.

Recommendation: make existing P7/P8 immediately visible under a plainly named advanced-pattern control, then add Pulsar, pentadecathlon, Acorn, Diehard, and the gun as optional unscored demos. Keep large presets out of scored paper input unless the numerical rules are explicitly revised. Free play can have different seed limits if agreed.

## Looping demos and remaining decisions

There are two distinct playback operations to specify: automatically repeat an annotated finite explanation, and keep simulating the actual Life state beyond the explanation. A repeating slide sequence may reset to its beginning; an endless Life world must not. For bats, repeating the same true evolution/replay is honest, predictable, and cheap; it does not imply evolution beyond generation 60.

Recommended demo behavior is one shared stage model for clicker and timed playback, with Play/Pause and Loop controls visible, a pause at the final result before restarting, and manual Back/Next pausing autoplay. Keyboard shortcuts already exist and should remain. Choosing a different pattern must cancel pending timers and stale responses. An optional playlist is a separate scope decision from looping the currently selected demo.

Discovery still needs the user's choices on:

- Whether “unbounded grid” also removes the scored 8×8 starting placement restriction, or applies to the world/camera with a separate larger free-play editor.
- Free-play seed population limits and access to the large demo presets.
- Whether endless Life starts directly in a free mode or continues a completed 40-step run, and what result display remains visible there.
- Two or three alternating castle gates, whether a dead-end pocket is wanted, and whether the shared fixed seeds and current GA budgets remain unchanged.
- Whether demo looping repeats one chosen explanation or cycles through a playlist, and the preferred automatic pace.
- Which result numbers should remain visible during animation versus appearing prominently only when animation finishes.

After those choices, useful public-boundary verification covers repeated deliberate starts without attempt limits, absent group requirements, scanner indifference to attempt marks, unchanged fixed-horizon scores, growth beyond both the sheet and generation 40, independent six-runner control, bounded frame retention, read-only expanded views, shared collision/render geometry, and a truly successful evolved maze demo. This note proposes those boundaries; no new production tests or application implementation were started.

Historical source note: fixed-plan engine citations refer to the uncompiled [revision-3 source archive](revision4-evidence/bats-v3.rs), byte-identical to `git show 6bd0e9f:src/bats.rs`. Runtime line references in these historical findings describe that baseline; inspect `git show 6bd0e9f:src/runtime.rs` for its original wiring. The active revision-4 engine is `src/bats_v4.rs`.
