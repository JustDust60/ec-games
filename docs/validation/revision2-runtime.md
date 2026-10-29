# Revision 2 runtime validation and maze calibration

Date: 2026-10-29. All measurements use real application HTTP against a temporary loopback-only server, stopped afterward. Hardware: this M1 Pro Mac. The optimized Rust binary uses the unchanged 80 bats × 60 evaluated generations × 120 movement budget and three repeated starts. This is synthetic/computational validation; no new real photographs or physical phone rehearsal are claimed.

## Calibrated procedural family

The course is 100×80 with start `[10,40]`, exit `[88,40]`, radius5. A seed generates two alternating castle gates: `[30+shift,0,6,height]` and `[62-shift,30,6,50]`, where `shift=2*(seed%3)` and `height=46+2*((seed/3)%3)`. The teacher button cycles the nine members of this deliberately constrained family. These are parameter-generated layouts with broad passages, not arbitrary random branching mazes. Every generated member has a legal route well inside120 movements. Geometry is shared by collision, route-aware fitness and browser art.

All81 settings/course combinations were evolved with the shared baseline seeds `[314159,271828,161803]` (243 repeat evolutions). Each row below lists medians for mutation1/2/3 × selection1/2/3; selection pools remain40/20/8 and mutations1/5/20%.

| Maze seed | Shortest legal route | M1/O1 | M1/O2 | M1/O3 | M2/O1 | M2/O2 | M2/O3 | M3/O1 | M3/O2 | M3/O3 | Genuine demo median |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 37 | 31 | 46 | 37 | 1 | 3 | 7 | 0 | 0 | 1 | 20 |
| 1 | 37 | 0 | 40 | 33 | 1 | 0 | 12 | 0 | 0 | 0 | 9 |
| 2 | 38 | 0 | 29 | 47 | 0 | 1 | 4 | 0 | 0 | 0 | 14 |
| 3 | 37 | 0 | 46 | 38 | 0 | 14 | 17 | 0 | 0 | 0 | 13 |
| 4 | 37 | 16 | 36 | 28 | 0 | 3 | 7 | 0 | 0 | 0 | 19 |
| 5 | 39 | 13 | 41 | 38 | 0 | 1 | 3 | 0 | 0 | 0 | 11 |
| 6 | 37 | 28 | 49 | 37 | 2 | 4 | 7 | 0 | 0 | 0 | 14 |
| 7 | 38 | 0 | 42 | 0 | 0 | 0 | 13 | 0 | 0 | 0 | 14 |
| 8 | 40 | 0 | 42 | 37 | 0 | 0 | 4 | 0 | 0 | 0 | 5 |

Release computation across the81 baseline runs: median **14.06ms**, range **12.39–19.98ms** for all three repeats, excluding HTTP/polling/browser animation. Concurrent machine load can change these figures.

## Separate demonstration and additional starts

The bats demonstration uses actual evolution with mutation2, selection3 and separate seeds `[42424242,42424243,42424244]`. It reaches the exit on all nine generated members; medians range5–20. No path is inserted or fabricated. Changing the shared maze invalidates the demo cache so the example is recalculated on that maze. The demo seed set intentionally remains separate from the shared competition/exploration starts.

Additional validation applied three explicit shuffle-starts actions per generated maze and ran M1/O2 plus M2/O2 for each new shared set (54 runs,162 repeat evolutions). Release median **13.60ms**, range **12.74–16.06ms**. M1/O2 produced a nonzero median in22/27 cases; M2/O2 in19/27. Zero outcomes are possible for an unfortunate initial set or disruptive settings. Shuffling changes future runs only; every run retains its exact course and seeds for replay.

The full per-repeat baseline matrix and additional seed sets/results are recorded in [revision2-maze-calibration.json](revision2-maze-calibration.json). These results support shipping this constrained family: evolution visibly improves on useful settings, high mutation often prevents escape, and the genuine teaching example succeeds throughout. They do not establish that arbitrary generated labyrinths or every shuffled seed solve within60 generations.

## Public-boundary checks

- Unlimited identical explicit preview/Start cycles have no group/attempt administration; consumed preview double-start remains rejected.
- Startup ignores old state files and creates no runtime persistence. Fresh boots expose unique IDs; two independent processes do not contend for a state-directory lock.
- Shared display and playback controls are visible through HTTP state; calculation completion is distinct from visual completion.
- Endless Life advances in Rust beyond80 generations, keeps at most8 frames, and supports shared pause/reset/stop. Its initial seed/current world replace accumulated history; a100,000-cell resource budget pauses visibly without deleting cells.
- Finite40-step Life scores remain covered by the original independently checked pattern expectations.
- All13 patterns are exposed. New HTTP checks independently require Pulsar48cells/p3, canonical gun36cells initially and46at60, and Diehard empty at130.
- Scanner registration retains the unchanged paper geometry but attempt marks do not produce decisions/warnings.

## Red → green evidence

Five revision HTTP slices were observed failing before their implementations: attemptless input originally returned400; shared display returned405; endless evolution never exceeded40; settings/course were absent; the pattern catalogue contained8 rather than13. Each slice then passed after its implementation. Existing HTTP/scanner/startup behavior checks were adapted to the new domain without introducing internal-method tests.
