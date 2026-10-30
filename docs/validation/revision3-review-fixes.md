# Revision 3 review fix

The independent review of integrated commit `361c82c` found one actionable issue: projected wall controls covered the hunger meter in the sixth active pane and in expanded views.

The projected hunger meter now sits above the bottom control/status row. Teacher panes retain their existing placement. No simulation, playback, scoring, settings or paper-input behavior changed.

A new real HTTP/Chrome case starts and pauses six genuine bats runs, then checks that each visible meter and its output fit inside its pane without overlapping wall buttons, generation text, team tags or expansion buttons. It covers the equal six-pane wall, expanded team6, returning to six panes, and a900×600 wall with both divider axes resized. The initial case failed on the overlap predicate in6.5seconds; it passed after the CSS change.

Strict TypeScript/Vite build passed. All eight focused browser checks passed in8.3seconds against a fresh isolated release server: the new no-overlap case, six hunger/gameplay cases and the equal-pane reset case. A repeat immediately after the red run initially exposed stale test setup in the food-preview case because that red run had populated all six transient slots; restarting the owned test server restored the required empty state. The final focused pass used a fresh server.

```sh
source scripts/build-env.sh
npm --prefix web run build
DB2_TEST_URL=http://127.0.0.1:3046 npm --prefix web run test:ui -- \
  revision3-review-fixes.spec.ts bats-challenge.spec.ts wall-reset.spec.ts \
  --output=/private/tmp/ec-games-revision3-review-fix-results
```

The resized six-pane screenshot was visually inspected. The owned temporary server was stopped afterward; this does not claim physical projector acceptance. Root performs the final integrated suite and offline rehearsal separately.
