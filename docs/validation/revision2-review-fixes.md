# Revision 2 review-fix verification

All six findings from [the independent review](revision2-review.md) are resolved on the single `revision2/fixes` branch. Work resumed from the committed pause checkpoint and its preserved draft changes. The fixes change only the browser application and its public-flow regressions; the Rust simulation/scanner, numerical budgets, neural weights, and API contracts are unchanged.

## Resulting behavior

- Null bats choices from a scan remain unselected. Start stays disabled until each unresolved choice is explicitly corrected; corrections remove that field's warning. Fresh manual defaults remain separate from scanned uncertainty.
- Starting after a game change creates a matching preview instead of confirming an incompatible pending draft. Both Life → bats and bats → Life are covered.
- Bats submissions always use finite mode. Result visibility and Stop/Result controls qualify endless behavior by the game/result kind, so a previous endless Life selection cannot hide bats scores.
- Catalogue/show initialization respects the shared demo kind. Remote reconciliation also repairs a mismatch between loaded and shared kind, so delayed Life catalogue data cannot replace the projected bats explanation.
- An expected paused-run error is visible in the teacher warning and projected scene status independently of failed calculation status. It takes priority over population counters and clears after reset. The resource budget/current world remain intact.
- Demonstrations reserve a separate measured caption row. Their canvas and annotations use the remaining area, so captions cannot cover pattern cells or birth/death highlights. The inheritance diagram uses the newly available board area as well.
- Resize observations repaint the active fast-motion view instead of restoring manual transition overlays. This prevents the caption row from oscillating between manual and motion heights.

## Public-boundary red → green evidence

The tests exercise real Chrome and the actual application HTTP interface. Scanner cases upload synthetic whole-sheet images to the real native scanner; no application modules or model were replaced. Timing regressions delay and fulfill the actual HTTP response unchanged.

| Behavior | Observed failing evidence | Passing check |
| --- | --- | --- |
| Missing/conflicting bats choices | Independent review found null fields silently selected as option 2; partial fix and fixtures were preserved at the pause. | Both real synthetic uploads keep zero selected choices/disabled Start, then allow explicit correction and a successful run. |
| Cross-game pending draft | Review's real Start returned `draft_mismatch`; the resumed draft fix was preserved. | One browser flow successfully starts in both game-switch directions. |
| Endless Life → bats | New browser regression first read `life_mode: endless` where finite was required. | Recorded submission is finite; teacher and wall show the finished median and the correct controls. |
| Late catalogue | New regression observed zero consecutive bats frames after delayed catalogue delivery. | Five consecutive observations plus the visible initial-flight caption remain bats. |
| Resource pause | Genuine 20,000-cell seed reached the actual 100,000-cell safety pause; teacher warning was empty. | Teacher and wall show the Russian explanation, retain 100,000 cells, and clear the warning after reset/pause. |
| Caption overlap | Rendered Pulsar highlights extended 50.19 pixels below the caption's top. | Actual colored cells/highlights remain above readable captions for Pulsar and the gun at 1440×900, 900×600, and 390×844. |
| Motion layout stability | New layout's resize callback restored the manual “3 neighbours” caption while fast motion was selected. | Motion caption remains active and board height stays stable across 60 real animation frames. |

## Final checks

From this worktree, with the Node 24 build helper and an isolated release server on port 3018:

```sh
source scripts/build-env.sh
DB2_TEST_URL=http://127.0.0.1:3018 npm --prefix web test
```

**All 22 browser tests passed together in 34.4 seconds, with no skips.** This comprises the prior 14 cases and eight review regressions. Strict TypeScript checking and Vite production build passed; final output is approximately 60.24 kB JavaScript and 13.93 kB CSS before compression. `git diff --check` passed.

The temporary server explicitly selected this Mac's installed model and native inference runtime, and was stopped after validation. Port 3000 was not used. Root integration owns the final combined release rehearsal, updated guide/screenshots, and tracker completion. These synthetic/browser checks do not claim real-paper, physical-phone, or classroom-projector validation.
