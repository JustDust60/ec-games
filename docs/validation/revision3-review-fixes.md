# Revision 3 review and integration fixes

The independent review of integrated commit `361c82c` found one actionable issue: projected wall controls covered the hunger meter in the sixth active pane and in expanded views.

The projected hunger meter now sits above the bottom control/status row. Teacher panes retain their existing placement. No simulation, playback, scoring, settings or paper-input behavior changed.

A new real HTTP/Chrome case starts and pauses six genuine bats runs, then checks that each visible meter and its output fit inside its pane without overlapping wall buttons, generation text, team tags or expansion buttons. It covers the equal six-pane wall, expanded team 6, returning to six panes, and a 900×600 wall with both divider axes resized. The initial case failed on the overlap predicate in 6.5 seconds; it passed after the CSS change.

Strict TypeScript/Vite build passed. All eight focused browser checks passed in 8.3 seconds against a fresh isolated release server: the new no-overlap case, six hunger/gameplay cases and the equal-pane reset case. A repeat immediately after the red run initially exposed stale test setup in the food-preview case because that red run had populated all six transient slots; restarting the owned test server restored the required empty state. The final focused pass used a fresh server.

```sh
source scripts/build-env.sh
npm --prefix web run build
DB2_TEST_URL=http://127.0.0.1:3046 npm --prefix web run test:ui -- \
  revision3-review-fixes.spec.ts bats-challenge.spec.ts wall-reset.spec.ts \
  --output=/private/tmp/ec-games-revision3-review-fix-results
```

The resized six-pane screenshot was visually inspected. Root performs the final integrated suite and offline rehearsal separately.

## Retained focus and responsive demos

The first complete browser run exposed a genuine integration issue: a retained focused team kept the unrelated **Все 6** control visible during demonstrations. On a 390×844 teacher page it wrapped the toolbar to a greater height, while the demo still subtracted a fixed 104px header allowance. Its footer ended at 857px.

The teacher demonstration now uses a two-row viewport grid with the actual toolbar height. The restore-team control is hidden during demonstrations, while the shared focus remains intact and the control returns when switching to team view. The strengthened existing test explicitly retains team 4 focus, checks both `/demo` and `/` on the phone-sized viewport, then checks desktop sizing and restores the team view. It reproduced the 857px failure before the fix and passed afterward. The change does not alter the projected demo layout.

## Deterministic Life camera acceptance

The first complete browser run also exposed a timing-dependent Life test assertion. Its total 1000-green-pixel requirement assumed most of a travelling glider would be visible at an arbitrary paused generation. The approved camera policy deliberately follows only after all living-cell centers leave the view. Public pixel diagnostics reproduced the failure in isolation: a 479×449 canvas contained one full 15×15 cell and one clipped 8×15 cell (345 green pixels), with the correct unchanged six-cell submission and five surviving glider cells. Other runs paused at different phases and passed. This did not indicate reduced camera zoom or lost simulated cells.

The test now retains the beyond-paper edit and advancement beyond 160 steps, then independently measures visible cell rectangles. Fit must show all five survivors at readable size; a wheel gesture must enlarge them; a small drag must move them; and dragging the whole population off-screen must recenter all five at the same selected zoom. Their full painted bounds must fit inside the canvas and their center must return near the viewport center. No Life camera/runtime source changed, and no arbitrary total-pixel threshold was relaxed.

The stronger camera test passed three standalone repetitions. The final focused batch passed all seven cases in 14.7 seconds, including the real resource-limit pause before camera acceptance, retained-focus mobile/root/direct demos, pattern cards, caption/highlight bounds, fast motion, and all-active hunger meters. Strict TypeScript/Vite build passed. The corrected phone demo was also captured for visual inspection. All owned port 3046 test servers were stopped after validation; these desktop checks do not establish physical projector acceptance.
