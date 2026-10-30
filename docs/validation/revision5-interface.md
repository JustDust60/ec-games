# Revision 5 interface validation

Implementation for [#25](https://github.com/JustDust60/ec-games/issues/25), under [the agreed bats specification](../specs/reliable-bats-defaults.md) and [HTTP contract](../specs/revision5-http-interface.md). Interface implementation `cbfc31c`; latest coordinator integration `b1ee989` merged through `3bc94d8`.

## Implemented behavior

- Fresh manual editors use the actual cached passing recipe for their current assignment. Course ID, certificate fingerprint, declared starts, target and finite hunger must match. Late responses cannot replace a newer context, manually touched choices, imported sheets or unresolved nulls. Fresh editors without matching evidence remain unselected and can be filled manually.
- Collapsed teacher map details show actual band examples, raw three-repeat counts and starts. Where fewer than three measured bands exist, additional distinct passing recipes fill the three-example teacher list. No solution table is rendered on the wall or in demo mode; there is no child preset picker.
- Team and teaching calculation bars use `calculation_progress`, including actual completed generations, repeat, generation and measured elapsed time. Withheld responses do not make progress advance. Generation, flight horizon, population and inherited-connection displays use runtime/result metadata.
- The five-stage teaching example retains genuine trajectories, actual parent/child connection values, crossover/mutation, one motion-loop control, and current full connection labels/layout. Its selected controller currently has 57 inherited connections grouped as signals 32, memory 20 and choice 5; these counts are not hardcoded in the interface. The sensing overlay also exposes the actual recurrent state separately from remembered places.
- Existing scanner unresolved review, explicit Start, four choices, Life, immutable runs, scoped settings coordination, wall focus/dividers and `Поровну` remain intact.

## Checks

The combined candidate was compiled in an isolated child target directory using the inherited runtime/scanner sources, without changing engine/maps, certificates, model weights, live browser assets or the user's server. Chrome used owned temporary HTTP servers, including fresh public servers per reactive/default test. Every owned process was stopped afterward.

- Strict TypeScript/Vite production build: pass with pinned Node 24.
- Focused preservation run: **34 passed, 1 skipped** across `reactive-bats`, `classic-demos`, `review-fixes`, `revision3-review-fixes`, `scanner-review`, `wall-reset`, and `reliable-bats`.
- Final checks after the demo visibility and compact layout changes: **10 passed** across `reliable-bats` and `classic-demos`.
- The private real-photo browser case was skipped because `DB2_REAL_PHOTO` was not supplied. Synthetic photo upload and unresolved-review cases did run. This does not establish independent real-photo or projector acceptance.
- Visually inspected the fresh teacher details at 1440×900 and controller demo at 1440×900, 900×600 and 390×844. Both parents and child remain visible in compact diagrams; full sampled labels are readable and the board can scroll additional detail. Navigation stays inside the viewport. Browser checks require rendered SVG text at least 12 px.
- Behavioral red checks first reproduced the identical initial recipe, absent actual-progress bar and missing full-controller explanation; the final public HTTP/Chrome checks pass.

The reactive suite now uses fresh public runtime instances per independent test. With `DB2_TEST_URL` for the shared legacy suites, set `DB2_TEST_BINARY` to the matching candidate executable. Use distinct Playwright output directories across independent workers.

## Retained lifecycle finding

**Preparation cancellation can be acknowledged before the qualifier releases its worker.** `POST /api/settings/maps/cancel` immediately reports `cancelled`. The interface then says preparation stopped and enables `Подготовить карты`, while a sufficiently quick new `POST /api/settings/maps/prepare` can still receive 409 `preparation_busy` with “Подготовка ещё останавливается. Попробуйте через секунду.” The public status response currently supplies no separate worker-readiness indication. Starts and assignments remain available/unchanged, and the explicit error is displayed, but the two cancellation messages can contradict one another.

This was observed in the initial shared-server regression, where one test's cancelled qualifier was still retiring during the next test. Fresh-server isolation prevents cross-test leakage; it does **not** fix or verify this user-visible lifecycle path. Keep it for integrated review and a coordinated runtime/UI correction.

The independent new-map ranking gate remains failed as recorded by calibration. These interface checks do not recertify an engine, repair that gate, or establish passing defaults on unoffered starts. Any later engine change requires fresh runtime/certificate evidence and matching interface regression checks.
