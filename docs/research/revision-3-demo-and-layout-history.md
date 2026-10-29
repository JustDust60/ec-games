# Revision 3: demo history and equal-pane reset

Inspected 2026-10-30. This is repository exploration, not an implementation. No app source, tests, or server was changed or started. The two archived PNGs below are exact existing Git blobs, copied without editing.

## What “the old demo” could refer to

The original Life and bats demo shared a cream/light teaching layout: selectable miniature pattern cards on the left, a framed board on the right, a separate explanation underneath, and Back/reset/Next along the bottom. The present revision uses a dark compact toolbar and a larger projection-oriented presentation. That is a substantial visual change even though much of the teaching content is the same.

The phrase does not establish whether the user means both demos, just bats, the old visual layout, the old slower animation, or the original simple bats teaching course. Those distinctions should be settled with visual references rather than inferred from “old version”.

### Exact original references

![Original Life demonstration, archived screenshot](../discovery/images/revision3-demo-v1-life.png)

![Original bats demonstration, archived screenshot](../discovery/images/revision3-demo-v1-bats.png)

The surrounding branding/group selector in these historical pictures belongs to the old whole application. It is not necessary to restore that chrome when restoring the demo presentation.

For comparison, the current guide contains the [current Life presentation](../images/user-guide-life-demo.png) and [current bats inheritance presentation](../images/user-guide-bats-demo.png). These pictures show different examples/stages, so they establish layout and teaching style, not a direct before/after animation comparison.

## Primary repository evidence

- `1066936` — original frontend implementation, including the original demo component and styling.
- `139f5ee` — illustrated original user guide and these historical screenshots.
- `integration/db2-system` currently points to `5fd5c93`; its subsequent work is research/docs, and the original demo code remains available there.
- `ba8db45` — revision-2 teacher/wall split, shared demo controls, expanded catalogue and playback modes.
- `0034fac` — subsequent review fixes for catalogue timing, hidden captions and motion/resize interaction. Integrated through `da44a1a`; these correctness fixes should survive a visual restoration.
- Current source: [demo component](../../web/src/demos.ts), [page and divider control](../../web/src/main.ts), [styling](../../web/src/style.css), and [public display contract](../specs/http-interface.md).

The original and current source can be compared directly with Git; no online article or remembered appearance was needed for these facts.

## Concrete changes

| Aspect | Original implementation | Current implementation |
| --- | --- | --- |
| Pattern selection | Left-hand miniature cards, P1–P6 visible; P7/P8 hidden behind “Свободная игра”. | “Паттерны” dropdown with basic/advanced groups; all 13 patterns discoverable. |
| Teaching layout | Cream sidebar and framed board; caption and navigation below the board. | Dark top toolbar on the teacher page; wall hides teacher controls; board and reserved caption row fill the remaining view. |
| Life stepping | Manual Next/Back/reset and clicker shortcuts; alternating actual generations and transition explanations. | Same manual teaching model plus shared fast motion, annotated autoplay and looping. |
| Life animation | No Life autoplay or loop button in original source. | “В движении” animates real cached generations at 90 ms per generation; “Авто” advances annotated stages at 1.6 seconds. “Повторять” chooses repetition. |
| Bats teaching content | Five stages: first flights, parent selection, crossover/mutation diagram, later generations, successful route. | Those same five stages and genuine engine metadata remain. Dedicated motion mode additionally cycles generations 1/10/20/40/60. |
| Bats manual-scene pace | Flight tick uses `now / 55 % 145`, about 8 seconds for a repeating scene. | Manual scene tick uses `now / 15 % 145`, about 2.2 seconds; visibly faster. |
| Teaching course/art | Original single obstacle and procedural bat drawing. | Shared current two-gate castle course and locally bundled animated sprites/torches. |
| Cross-window behavior | Local demo state in the original all-in-one page. | Shared server presentation state/timestamps; a teacher page controls the projected wall. |
| Known correctness | Original code could describe a still block as a longer repeat and had weaker stale-response handling. | Least-period captions, kind-aware catalogue loading, real run-keyed replay guards, and captions outside the drawing area are fixed. |

The original miniature previews assume an 8×8 picture. A restoration that keeps the new Pulsar/gun catalogue must fit previews to their actual bounds instead of clipping large examples into that old hardcoded grid.

## Smallest safe restoration boundary

Once the intended old presentation is confirmed, restore its visual shell/manual teaching pace inside the current demo component. Do not wholesale restore old `main.ts`, old runtime contracts, or the entire old stylesheet: that would bring back groups, attempt handling, browser persistence, and the crowded whole-application header.

Preserve the current teacher/projection roles and shared controls, the label **Паттерны**, the discoverable 13-pattern catalogue, true inherited-plan metadata, and the review fixes. The original Back/Next/clicker behavior, separate explanations and arrows are reusable independently of those newer foundations.

Two distinct looping behaviors are available to choose from:

1. Repeat the selected pattern's evolution or bats flight while keeping the selected explanation stage. This matches “see it moving” and leaves the teacher in charge of slides.
2. Automatically advance the entire annotated lesson, then restart it. This matches a self-running teaching presentation.

The current app supports both through separate motion/autoplay controls. A request for “the old version with the loop button” does not by itself select which of these one button should do. A concise question should specify its exact action rather than merely asking whether to keep “loop”. A playlist is a further feature and is not requested.

The bats demonstration can also retain a simple dedicated teaching course while competition runs get harder mazes. That would preserve the original accessible explanation and a genuine successful example. It is a separate choice from the layout; currently the demo follows the shared current maze and its cache is invalidated when that maze changes.

## Equal-pane reset: current facts and recommended behavior

The projected team wall is a CSS 3×2 grid with a 2-pixel gap. `installDividers` in the page controller owns local variables `columns = [1/3, 2/3]` and `row = 0.5`. Pointer/keyboard handlers mutate those boundaries and update both grid track fractions and divider positions.

The existing **Все 6** action only clears `focus_team` and reveals every runner. It does not reset the divider fractions. Thus returning from an expanded pane correctly preserves a previously resized, unequal arrangement; it cannot serve as the requested equal-size reset.

A separate compact **Поровну** button in the wall tools is a suitable simple Russian label; **Равные окна** is a more explicit two-word alternative. An accessible label such as “Сделать все окна равными” can describe the action without adding permanent interface copy.

Recommended interpretation of the user's clear request: one click restores all six panes to equal thirds/equal halves and exits a focused pane if necessary. This does not need another design interview unless the teacher explicitly wants layout-only reset to leave focus active. “All windows back to equal panes” already strongly supports a six-up reset.

The action should:

- Restore both column boundaries and the horizontal boundary, including visible divider handles.
- Clear shared focus through the existing display action when needed.
- Preserve game choice, current runs, playback clocks, results, drafts, and fullscreen state.
- Affect the current wall's locally held geometry; the present API has no shared/persisted divider layout and a new endpoint is unnecessary for this request.
- Remain absent from the demo's normal viewing area, consistent with existing wall tools being hidden during a demo.

The minimal implementation seam is to expose a reset action from the divider installer or place its state/update routine behind a small controller. It must update the existing grid rather than rebuild runner objects. It need not change simulation or runtime code.

A useful regression at the already-approved real-browser boundary would drag a vertical and horizontal divider, verify unequal actual pane rectangles, click the new reset button, and verify six visible equal-sized rectangles within pixel/gap tolerance. A focused pane should return to six-up, and current run IDs/playback should continue. Assert visible behavior rather than internal fraction variables.

## Suggested clarification frontier

The parent grilling round should distinguish only the decisions the source cannot answer:

- Does “old demo” mean the pictured old teaching layout for both games, bats only, or just the old manual/slower behavior?
- Should the loop button repeat motion at the current explanation, or cycle the complete annotated lesson?
- For bats, should the teaching example keep a simple dedicated course rather than follow the new harder game map?

These choices are independent of the new maze's detailed topology and hazards. The equal-pane reset can be specified directly from the request with the recommended six-up behavior above. No application change has been made while those demo design decisions remain open.
