# Runtime implementation and calibration

Validated on 2026-10-29 on the M1 Pro Mac. This report covers the Rust runtime and HTTP interface, not the integrated scanner/browser/phone rehearsal.

## Behavior and TDD evidence

Public seam: the real Axum application router with real parsing, state, simulation, and a temporary on-disk store. No private engine functions are tested and no internal modules are mocked.

Vertical slices observed before implementation:

- Previewing a preset into its team runner: HTTP 405, then green.
- Confirming a glider and retrieving its scored forty-step run: HTTP 405, then green.
- Explicitly assigning an unassigned scan draft: HTTP 405, then green.
- Three-start/sixty-generation bats result: missing result fields, then green.
- Actual bats replay: HTTP 404, then green.
- Successful unscored bats demo: HTTP 405, then green.

The completed suite contains sixteen runtime behavior checks plus the foundation's six-runner check. It covers all eight independently audited Life preset results, negative coordinates beyond the seed grid, whole-pattern travel rather than a moving fragment, invalid-input correction, concurrent duplicate confirmation, independent six-runner completion, compact state polls, normal-restart recovery and group separation, shared initial bats flights, sixty evaluated generations, actual replay geometry, and observable crossover/mutation examples.

Commands:

```sh
CARGO_HOME=/private/tmp/ec-games-cargo cargo +1.90.0 test
CARGO_HOME=/private/tmp/ec-games-cargo cargo +1.90.0 clippy --all-targets -- -D warnings
cargo +1.88.0 fmt --all
CARGO_HOME=/private/tmp/ec-games-cargo cargo +1.90.0 build --release
```

Rust 1.90 is the minimum recorded version; the runtime uses the standard file-lock API to prevent two servers from writing the same state directory.

## Frozen bats course and evolution

Engine version: `db2-discrete-v1`.

- World: 100 × 80 coordinate units, inclusive bounds.
- Start: `(10,40)`; exit center: `(88,40)`; exit radius: 5.
- One wall: left/top/width/height `(44,0,8,54)`, with its boundary treated as solid. Bats must go below it.
- Each gene is one of the eight compass movements of two coordinate units. The endpoint and midpoint are checked, so a move cannot jump through this wall. Collision stops that individual. Arrival stops and counts it once.
- The genome has 120 genes. Every repeat evaluates 80 individuals for generations 1–60, with 59 reproduction transitions.
- Rank arrivals above non-arrivals, preferring earlier arrival. For non-arrivals, rank the best reached traversable distance to the exit, then final distance, collision state, first best-progress step, and stable original index. Distances come from a reverse breadth-first map over the same legal moves, rather than through-wall Euclidean distance.
- Sample each parent uniformly with replacement from the ranked top 40/20/8. Use one crossover point between genes 1 and 119. Copy one best genome unchanged. Mutate each other gene with the printed 1%/5%/20% probability, replacing it uniformly with one of the other seven moves.
- Use an explicit xorshift64* transition and rejection-based integer sampling. Initial populations depend only on the shared seed; parameter choices never change that initial population. The transition, movement ordering, and tie order are part of the versioned implementation.

## Nine-setting calibration

All settings used the same competition seeds `314159`, `271828`, and `161803`. These are final-generation arrivals out of eighty, not hidden fitness values.

| Mutation | Selection | Start 1 | Start 2 | Start 3 | Median |
| --- | --- | ---: | ---: | ---: | ---: |
| M1 | O1 | 48 | 65 | 58 | 58 |
| M1 | O2 | 48 | 64 | 48 | 48 |
| M1 | O3 | 62 | 58 | 63 | 62 |
| M2 | O1 | 25 | 24 | 21 | 24 |
| M2 | O2 | 48 | 45 | 45 | 45 |
| M2 | O3 | 40 | 49 | 30 | 40 |
| M3 | O1 | 1 | 0 | 0 | 0 |
| M3 | O2 | 2 | 1 | 1 | 1 |
| M3 | O3 | 4 | 5 | 3 | 4 |

An additional development trio, `42424242`, `42424243`, and `42424244`, was evaluated across all nine settings with the same engine. It is separate from competition starts:

| Mutation | Selection | Development arrivals | Median |
| --- | --- | --- | ---: |
| M1 | O1 | 59, 65, 60 | 60 |
| M1 | O2 | 66, 58, 69 | 66 |
| M1 | O3 | 68, 59, 67 | 67 |
| M2 | O1 | 25, 24, 30 | 25 |
| M2 | O2 | 45, 42, 37 | 42 |
| M2 | O3 | 36, 36, 45 | 36 |
| M3 | O1 | 0, 0, 1 | 0 |
| M3 | O2 | 1, 2, 1 | 1 |
| M3 | O3 | 2, 1, 4 | 2 |

The course is neither all-failure nor saturated at eighty. Strong mutation is often destructive here; selection effects vary by seed and mutation level. These are results for this frozen course, not a promised universally winning code.

The default demonstration is a genuine M2/O3 evolution on the development trio: arrivals 36,36,45; median 36. It uses neither competition seeds nor a hand-authored successful path. Each requested replay returns all eighty actual trajectories, the best genome, eligible parent indices, and—before generation sixty—one actual crossover/mutation example from the next reproduction. The example names its actual parents, crossover point, child genome, and changed gene indices.

## Release measurements

A temporary Python loopback harness launched the real release executable with a fresh temporary state directory, previewed/confirmed each setting over HTTP, waited for completion, then started six M2/O2 attempts in the other group. All data and the harness remained in `/private/tmp`. These are individual observations, not p50/p95 estimates.

- Native computation for the three-start attempts: 9.35–14.16 ms across the nine settings in the final run.
- Confirmation-to-full-result HTTP completion: 10.86–15.94 ms for individual settings. This includes local reservation/result persistence and polling but excludes the preceding preview request.
- Six three-start attempts, including six preview/start requests, calculation, persistence, and result retrieval: 40.16 ms total with two bounded calculation workers.
- Polling the six completed runner summaries: 792 encoded JSON bytes. No frames, trajectories, or full results are sent in this poll.
- Separate-seed demo native computation: 9.35 ms in that run.

This does not measure phone transfer, image recognition, model contention, browser animation, or projected rendering. Those require integration measurements.

The first persistence experiment took about two seconds for the same six-run workload. Investigation found unbuffered JSON writes issuing many tiny filesystem writes; adding a `BufWriter` reduced the complete workload to about forty milliseconds. Normal process recovery uses a flushed temporary snapshot and atomic rename under a single mutex, protected by an exclusive state-directory lock. It deliberately does not force a physical-disk sync after every preview. Sudden-power-loss durability is not claimed.

## Limits still requiring integration/rehearsal

- Six rendered views while real image recognition is active.
- Background-window playback and reconnect behavior in the chosen browser.
- Abrupt process termination during a run; stored running attempts are resumed with the same identity on startup, but the process-kill rehearsal is separate from the completed-result restart test.
- Actual phone transfer and real printed-sheet photographs.

No tournament scoreboard or winner aggregation was implemented. The store retains only runner/draft/run information needed for recovery, replay, and duplicate protection.

## Integration correction: explicit team moves

Added three HTTP behavior cases after UI integration exposed the need to correct a single wrongly read team. Observed red responses: assigned moves returned 400; occupied-target moves incorrectly returned 200; cross-team confirmation incorrectly returned 202. The fixes now allow explicit moves of pending drafts without changing ID/session, clear the old slot and resolved team warnings, keep same-team assignment idempotent, reject occupied targets without losing either sheet, and reject stale/consumed or different-team source drafts on Start. All sixteen runtime HTTP checks pass. The scanner and frontend were unchanged in this correction.
