# Revision 3 independent code review

Reviewed integration commit `361c82c` against `a89fb1a`, the answered Round3 decisions, and `docs/specs/branching-castle-and-classic-demos.md`. Scope includes equal-pane reset, calibrated Rust courses/hunger/settings/replays, classic demonstrations, gameplay rendering/controls, public boundary tests, and calibration evidence. This review did not modify tracked files.

## Findings

### P2 — Wall tools obscure the active hunger meter

`web/src/style.css:328` positions each `.hunger-meter` at `bottom:8px; right:10px` with z-index2, while `web/src/style.css:418` positions `.wall-tools` in the same bottom-right corner at z-index15. During normal six-pane hunger playback, the equal-pane/fullscreen buttons cover almost the entire sixth team's meter; expanding any team covers its meter completely. The missing value is meaningful game information while a bat is flying, so a correct hidden-behind-controls DOM value does not satisfy the presentation requirement.

Focused reproduction used the actual new Rust HTTP application, current UI build and real Chrome at1440×900. Six real normal-hunger runs were reset/paused and `/wall` opened:

- Grid tools: x1322.97,y862,w107.03,h28; sixth meter: x1308,y863,w122,h29.
- Focused tools: x1266.14,y862,w163.86,h28; focused meter: x1308,y863,w122,h29.
- Screenshots: `/private/tmp/ec-games-review-v3/hud-grid.png` and `hud-focus.png`.

Reserve separate space or relocate the meter/tools while preserving edge-to-edge panes and visible status. Add a public browser regression asserting no intersection for all six active panes and the expanded view, including resized dividers. Existing tests check meter visibility/text and end-result scenes; neither catches visual occlusion by another element.

No other actionable correctness, security or performance findings were identified in the reviewed change.

## Dimension ratings

| Dimension | Rating | Notes |
|---|---|---|
| Security | Good within the existing local/private runtime scope | New settings accept only a small validated schema, reject unknown fields and validate before mutation. No new remote assets, executable input, path handling or exposed teacher materials. |
| Performance | Good | No new runtime dependencies; static distance guidance and cached castle backgrounds remain small. Replay-only trace allocations are separated from score calculation, caches are bounded by current runs, and calibration supports fast optimized operation. |
| Correctness | Needs the P2 presentation fix | Movement/payment/pickup/arrival ordering is coherent; hunger and target snapshots are immutable; fixed teaching course is independent. One real visual collision obscures truthful state. |
| Maintainability | Good | Shared course/rule types, documented units/order, focused public HTTP/browser slices and honest heuristic/calibration limitations make the change reviewable. Geometry intentionally retains the agreed100×80 world. |

## Positive observations and independent evidence

- The genetic controller remains a genuine inherited fixed plan: random initial directions, crossover/mutation, one elite, unchanged80/60/120/three-repeat budgets. Dijkstra/prefix scoring guides selection without supplying winning genomes or steering flights.
- Hunger increases with movement, rune moves cost3 total, food is once per individual, ability to pay is checked before movement, and paid arrival is checked before exhaustion. Replay traces expose positions, pickups and distinct stop reasons.
- Partial settings are validated before mutation, and every run snapshots course, seeds, rules and goal. Old result colors use the run's own target. The simple teaching course/cache no longer follows team maze/shuffle/settings.
- Classic demos expose13 fitted pattern cards and one shared per-example loop. Manual navigation cancels it, focused Space preserves button behavior, inheritance remains an actual engine diagram, and captions occupy separate layout space.
- Independently recomputed all432 calibration medians from their three arrival counts and the published outcome/timing distributions: normal144 zero/29 partial/43 flock runs; off91/93/32; median42.7347ms, range30.2003–72.2552ms. Every normal map/start-set combination has an observed recipe reaching30; the report discloses stalls and finite coverage.
- Independently walked all12 published safe/risky path witnesses using public course rectangles, midpoint/destination checks, eight step2 directions, one-time food, payment ordering and target radius. Every witness is legal within120 movements; steps, hunger and pickup totals match the evidence. These paths are diagnostic evidence, not injected simulation plans.
- No full test suite or full calibration rerun was duplicated; parent integration acceptance owns those checks. The owned port3039 server and Chrome process were stopped. Root worktree remained unmodified by review.

Physical phone camera/HEIC transfer, real photographs and projector readability remain separate rehearsal limits, as documented.

## Resolution

The single finding was fixed in `6a9ffdb` and integrated through the separate merger as `2543c88`. Projected hunger meters sit above the bottom controls/status row. A real-browser regression first reproduced the overlap, then passed for six active panes, an expanded pane, and a resized 900×600 wall. The strict build and eight focused cases passed; see [the fix evidence](revision3-review-fixes.md). Final full-suite and release evidence is recorded in [integration acceptance](revision3-integration.md).
