# Shared application interface

This is the implementation contract for the parallel runtime, scanner, and TypeScript tasks. It is covered by the confirmed application-HTTP test seam. Coordinates are `[x, y]` integers: x is the paper column, y is the row, zero-based.

## Shared values

`game` is `"life"` or `"bats"`; `session` is `"Пи1"` or `"Пи2"` initially. Every JSON error has shape `{ "error": { "code": "stable_english_code", "message": "Простое сообщение по-русски" } }` and an appropriate non-2xx HTTP status.

```json
{
  "team": 3,
  "game": "life",
  "attempt": 2,
  "cells": [[3,2],[4,3],[2,4],[3,4],[4,4]],
  "mutation": null,
  "selection": null
}
```

That is a `Submission`. A bats submission uses empty cells and mutation/selection numbers 1–3. A `Draft` adds `id`, `session`, `source` (`manual`/`scan`), and `warnings`; team/attempt are nullable until corrected. Warnings contain `code`, Russian `message`, and optional `field` (`team`, `attempt`, `mutation`, `selection`, or a cell coordinate such as `C4`). Drafts may contain invalid input; starting must validate everything again.

## State and previews

- `GET /api/health` → `{ "status": "ok" }`.
- `GET /api/state?session=Пи1` → `{ "revision": 1, "session": "Пи1", "teams": [ ...six slots... ], "unassigned": [] }`.
- Each slot is `{ "team": 1, "draft": null, "run": null }`. A run summary has `id`, `status` (`running`/`complete`/`failed`), `game`, `attempt`, and optionally a result summary/error. Clients can fetch the full run separately.
- `POST /api/preview` with `{ "session": "Пи1", "input": "3 L 2 P6" }`, or `{ "session": "Пи1", "submission": { ... } }` → `{ "draft": { ... } }`. Store/publish the draft into its team slot; parsing/validation never starts a run. Parser errors do not consume attempts.
- `POST /api/scans` multipart with `image` and `session`; optional `template` (`DB2-L`/`DB2-E`) and `rotation` (clockwise degrees 0/90/180/270) for QR fallback → `{ "draft": { ... } }`. Publish into the detected team slot or the unassigned inbox. Phone displays success; Mac reviews/edits. No run starts.
- `POST /api/drafts/assign` with `{ "draft_id": "...", "session": "Пи1", "team": 3 }` → `{ "draft": { ... } }` for unassigned scans or an explicit correction of an assigned pending draft. Preserve the draft ID/session, clear the old slot, and remove resolved team warnings. Assignment to the same team is idempotent. A different pending draft already occupying the target produces HTTP 409 `target_occupied` and preserves both drafts. Consumed/stale drafts produce HTTP 409 `draft_not_pending`. No silent team choice.

Use a bounded 500 ms state poll initially, with no concurrent overlapping polls. Preserve local in-progress edits while polling; apply a new server draft only when its ID changes. Six clients are small enough that a separate live-event infrastructure is unnecessary before measurements justify it.

## Confirm, compute, and replay

- `POST /api/run` with `{ "session": "Пи1", "draft_id": "...", "submission": { ...edited values... } }` → HTTP 202 `{ "run_id": "...", "status": "running" }`. This is the single confirmation/start action. Validate source/session/identity, require the draft to be current and pending for the submitted team, reserve the attempt transactionally, then calculate off the async executor. Change team through the explicit assignment route first (`draft_team_mismatch` otherwise). A duplicate identity cannot start again automatically; return the existing run reference with an explicit duplicate code/status or a conflict. Consumed/stale drafts cannot source a new attempt. Corrections do not consume attempts until successful confirmation.
- `GET /api/runs/{id}` → `{ "id", "session", "submission", "status", "result": null, "error": null }`. Completed results use the shapes below. Include `elapsed_ms` from actual computation.
- `GET /api/runs/{id}/replay?repeat=0&generation=60` → actual bats replay for one repeat/generation. See below. Validate repeat and generation.

Life result:

```json
{
  "kind": "life",
  "peak_population": 5,
  "first_peak_generation": 0,
  "pulse_period": null,
  "travel": { "dx": 10, "dy": 10, "score": 10 },
  "frames": [{ "generation": 0, "cells": [[3,2],[4,3],[2,4],[3,4],[4,4]] }],
  "elapsed_ms": 1.2
}
```

Frames contain generations 0–40; `travel` and `pulse_period` are null if ineligible. The example deliberately shows only frame zero; actual responses include all 41.

Bats result:

```json
{
  "kind": "bats",
  "repeats": [
    { "seed": 314159, "arrivals": 12 },
    { "seed": 271828, "arrivals": 16 },
    { "seed": 161803, "arrivals": 14 }
  ],
  "median_arrivals": 14,
  "median_repeat_index": 2,
  "progress": [
    { "repeat": 0, "generation": 1, "arrivals": 0 },
    { "repeat": 0, "generation": 60, "arrivals": 12 }
  ],
  "course": {
    "width": 120,
    "height": 90,
    "start": [12,45],
    "target": [108,45],
    "target_radius": 5,
    "walls": [[54,0,10,65]]
  },
  "elapsed_ms": 25.0
}
```

The values above illustrate the response shape, not measured/evolved results. Course geometry may be calibrated before it is frozen; keep the response shape stable. `progress` contains the actual arrival count for all evaluated generations/repeats.

Bats replay:

```json
{
  "repeat": 2,
  "generation": 60,
  "course": { "width": 120, "height": 90, "start": [12,45], "target": [108,45], "target_radius": 5, "walls": [[54,0,10,65]] },
  "individuals": [
    { "points": [[12,45],[13,46]], "arrived": false, "crashed": false }
  ],
  "best_genome": [[1,1],[1,0]],
  "elapsed_ms": 0.3
}
```

Return eighty actual individuals. Trajectory lengths depend on collision/arrival. Keep full per-tick trajectories out of the state poll and ordinary run summary. Cache or deterministically reproduce only requested generation/repeat detail; normal browser playback can request a few generation snapshots. A replay must correspond to the actual run.

The runtime also returns each individual's actual zero-based `rank`, `parent_pool_size`, `eligible_parent_indices`, and an optional `breeding_example` for the next reproduction. That example includes `parent_indices`, `parent_genomes`, `crossover_at`, `child_genome`, and `mutated_indices`. It is absent for generation 60. These are genuine engine outputs for demo annotations; eligibility does not imply that every listed parent was sampled for a particular child.

## Presets and demos

- `GET /api/presets` → `{ "presets": [{ "id": "P1", "name": "Блок", "cells": [[3,3],[4,3],[3,4],[4,4]] }, ...] }`, preserving all eight contractual patterns. UI initially shows only P1–P6; P7/P8 require the free-play control.
- `GET /api/demos/life/{preset}` → an unscored Life result in the same shape as run result.
- `POST /api/demos/bats` → `{ "run_id": "...", "status": "running" }`. An unscored separate-seed run that uses the genuine evolution engine and does not reserve an attempt. Retrieve through normal run/replay routes. Pick a calibrated successful setting/seed, document it, and do not claim it is a guaranteed competition winner.

## Rust integration between tasks

- `src/contracts.rs` defines shared `Game`, `Submission`, `Draft`, and `Warning` serializable types. Keep these stable; coordinate additions before changing them.
- Runtime owns `AppState`, a cloneable shared handle with `memory()` for public-interface tests and `open(directory)` for local recovery.
- Scanner exposes `scanner::routes() -> Router<AppState>`. Its upload handler calls `AppState::publish_draft(Draft) -> Result<Draft, AppError>` after recognition. The runtime assigns a nonempty ID when necessary, increments revision, persists and places the draft appropriately.
- Runtime owns all other HTTP routes/state/engine code. Scanner owns recognition/data/model tooling. Frontend owns `web/` and browser-flow checks.
- The composition root merges runtime and scanner routes and serves local `web/dist` assets. The CLI starts on loopback by default; LAN binding is explicit.

Changes needed after implementation evidence should be documented here and communicated to other implementers. Do not silently change a shape that another task uses.
