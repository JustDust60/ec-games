# Independent revision-2 code review

**Resolved:** all six findings below are fixed and integrated through `da44a1a`. The findings and original ratings are retained as review evidence. See [review-fix verification](revision2-review-fixes.md) and [final acceptance](revision2-integration.md).

Reviewed integration `eb452d3` against completed revision-1 branch `integration/db2-system`. Read the agreed specification/current HTTP contract, implementation reports, runtime/scanner changes, browser state and demos, synthetic tools, and asset loading. Application source was not edited. Focused reproductions used real public HTTP, the actual native scanner/model, and real Chrome on disposable loopback servers; every review server/browser was stopped afterward.

## Findings

### 1. P1 — Missing/conflicting scanned bats choices become valid option 2 without a correction

**Locations:** `web/src/runner.ts:135` (draft ingestion) and `web/src/runner.ts:174` (Start validation).

`acceptDraft` replaces null `mutation`/`selection` with 2, and the editor treats every bats input as valid. Therefore a scanner warning that asks the teacher to choose a value is accompanied by an already-selected value and enabled Start. This regresses the previous unresolved-zero behavior and can calculate a result for choices that were never present on the paper or explicitly selected.

**Observed public reproduction:** Uploaded a synthetic whole-sheet bats fixture with both choice blocks blank through `/api/scans`. The actual model loaded and returned HTTP 200, team 4, `mutation:null`, `selection:null`, plus two `invalid_choice` warnings. The real teacher page selected **Средние** and **Из 20 лучших**, and Start was enabled. Evidence: `/private/tmp/ec-games-review-repros.json`, with fixture `/private/tmp/ec-games-review-bats-missing.png` and runnable helper `/private/tmp/ec-games-review-repros.mjs`.

**Fix:** Keep unresolved scan choices unresolved and disable Start until both are explicitly valid. Defaults for a fresh deliberate manual bats editor can remain separate from uncertain scan values. Add real scan/browser coverage for blank and conflicting choices, followed by explicit correction and successful Start.

### 2. P2 — Switching game with a pending draft makes manual Start fail indefinitely

**Locations:** `web/src/runner.ts:130` and `web/src/runner.ts:205`.

`setGame` changes the editor's game but retains its draft. Start creates a preview only if no draft exists, so it sends a Life draft ID with a bats submission (or the reverse). The server correctly rejects it; repeated Start keeps sending the same mismatched draft. Normal game switching/manual entry requires an unrelated fresh upload/fast-input command to recover.

**Observed public reproduction:** Entered `3 L P6` through the real teacher fast-input control, switched to **Летучие мыши**, then pressed team 3 Start. `/api/run` returned HTTP 400 `draft_mismatch` and the visible warning **Проверьте игру перед стартом.** Evidence: `/private/tmp/ec-games-review-repros.json`.

**Fix:** Before confirming, obtain a fresh preview when the pending draft does not match the active game, as the revision-1 implementation did. Preserve legitimate same-game draft corrections. Add a real browser regression covering both directions.

### 3. P2 — Endless Life mode leaks into bats and prevents all final bats results

**Locations:** `web/src/runner.ts:196` (submission), `web/src/runner.ts:181` (controls), `web/src/runner.ts:296` (result completion); relevant server validation is `src/runtime.rs:354`.

The editor retains `lifeMode` when switching games and submits it unchanged for bats. Rendering and button visibility then interpret a bats run with `life_mode:endless` as endless Life. Its genuine finite calculation/replay completes, but the result overlay is permanently hidden, **Результат** is hidden, and **Стоп** appears instead.

**Observed public reproduction:** On a fresh teacher page selected **Без конца** for team 1, changed the global game to bats, and pressed Start. The server recorded `{game:"bats",life_mode:"endless"}`. After waiting for calculation and explicitly finishing playback through its real control endpoint, `playback.finished:true` and `result.kind:"bats"`, but metrics remained invisible; result control was invisible and stop was visible. Evidence: `/private/tmp/ec-games-review-extra.json`; helper `/private/tmp/ec-games-review-extra.mjs`.

**Fix:** Normalize bats submissions to finite mode (or reject an inapplicable endless mode at the API) and make UI endless handling conditional on game/result kind. Test Life-endless → bats → final visible median through the actual browser.

### 4. P2 — A delayed pattern catalogue can permanently replace a projected bats demo with Life

**Locations:** `web/src/demos.ts:59` (`setPresets`), `web/src/demos.ts:92` (`show`), and `web/src/demos.ts:65` (`applyRemote`).

Catalogue loading assumes that a missing Life `current` means a Life pattern should be selected, even when shared demo state is bats. Selecting that pattern changes the local renderer kind and cancels the in-flight bats request. Later polls compare the incoming shared state with the previous shared state, rather than noticing the mismatched local renderer, so they do not repair it.

**Observed public reproduction:** Set the server's projected demo to bats, then opened a new wall page while delaying only the real `/api/presets` response by 1.6 seconds (the actual response was fetched and fulfilled unchanged). After 3.5 seconds and subsequent state polls, the server still reported `kind:"bats"`, but the wall showed **Блок / Начало**, and the bats link state was false. Evidence: `/private/tmp/ec-games-review-extra.json`.

**Fix:** Catalogue/show initialization must respect the active shared demo kind and avoid starting a Life load during a bats presentation. Remote reconciliation should also recover if loaded local kind differs from shared kind. Add a real-browser delayed-catalogue regression, using actual server responses.

### 5. P2 — The endless resource safety pause has no visible explanation

**Locations:** `web/src/runner.ts:262` (only failed status surfaces `run.error`) and `web/src/runner.ts:320` (ordinary population text overwrites scene status). Runtime produces this expected paused-running state at `src/runtime.rs:1005`.

The runtime deliberately keeps status `running` while pausing at its resource budget and supplies a Russian `life_resource_limit` error. The browser ignores errors unless status is `failed`, so the required explicit safety explanation never appears. The teacher sees an apparently frozen population and a Continue button that can only hit the same limit again.

**Observed public reproduction:** Submitted a legal endless seed of 4,000 widely separated R-pentominoes (20,000 initial cells) through real preview/Start endpoints. At generation 17, the actual runtime paused with 100,000 cells and `error.code:"life_resource_limit"`. The real teacher page had no visible warning, empty warning text, and only **Шаг 17 · Клеток 100000 · Больше всего 100000** in scene status. Evidence: `/private/tmp/ec-games-review-resource.json`; helper `/private/tmp/ec-games-review-resource.mjs`. The isolated process was stopped after the check.

**Fix:** Surface expected paused-run errors independently of failed status, with priority over the ordinary scene counter on the wall and an appropriate teacher warning. Reset/new-run recovery should clear the message. Keep the resource limit and current world intact; do not discard cells.

### 6. P2 — Demo explanation overlays conceal cells and transition highlights

**Locations:** `web/src/style.css:741`–`web/src/style.css:778`, together with full-canvas drawing at `web/src/demos.ts:145`.

The demo board fills its container and the opaque explanation is absolutely overlaid at the bottom. Pattern fitting and transition annotations use the entire canvas height, without reserving the caption's occupied area. This conceals part of the example precisely while the teacher is explaining its highlighted births/deaths.

**Observed visual reproduction:** Inspected the integrated 1440×900 P9/Pulsar stage-1 screenshot supplied by root at `docs/images/user-guide-life-demo.png`. The bottom highlighted birth cell at about y=780 and neighboring bottom-row cells sit behind the explanation panel starting around y=751. The issue is visible in the actual screenshot, not inferred only from CSS.

**Fix:** Reserve a measured explanation area or use safe drawing insets for demonstration canvases/annotations, including responsive layouts. Keep ordinary six-pane wall coverage unchanged. Verify the complete Pulsar/gun and arrows remain visible alongside the caption on the real demo route.

## Ratings and positive observations

| Dimension | Rating | Assessment |
| --- | --- | --- |
| Security | Good | No new critical issue identified in the changed local-only boundaries. JSON input is typed/bounded, UI dynamic text is escaped or assigned through textContent, and external artwork is bundled rather than fetched during class. |
| Performance | Good | Native simulations remain small; course/seeds are snapshotted, finite work uses a bounded worker semaphore, endless history is bounded, driver references are weak, and backgrounds/art are cached. The explicit resource limit exists; its visibility needs finding 5. |
| Correctness | Needs fixes | Six reproducible workflow/presentation regressions above affect corrected scans, ordinary mode switching, final results, asynchronous projection loading, and resource-pause explanations. |
| Maintainability | Fair | Public HTTP/browser/CLI boundaries and validation evidence are strong. The mode-carryover and catalogue races show that editor, run, and shared-demo state transitions need explicit invariants. No broad stylistic refactor is requested. |

Additional checks: course/seed snapshots preserve existing replays after shared shuffle/maze changes; current persistence removal leaves legacy files untouched; attempt boxes are ignored semantically while registration geometry stays intact; new synthetic manifests retain historical compatibility; all selected runtime art has a local CC0 provenance record. No additional dependency/framework was introduced.

The explicit fast-motion/annotated autoplay paths use the server-derived clock and honor loop-off at their final frame/stage. Manual bats explanation scenes still animate their current flight using local animation time; I am not treating that pre-existing explanatory behavior as a separate blocking finding because the new loop control is attached to explicit autoplay/motion. Late catalogue loading, in contrast, is a proven incorrect game selection and is included above.

This was an independent code review with focused reproductions, not a rerun of the complete acceptance suite or a real-phone/printed-photo rehearsal. All six findings should be fixed in the single review-fix implementer required by the pipeline, then covered by targeted public-boundary regressions and integrated checks.
