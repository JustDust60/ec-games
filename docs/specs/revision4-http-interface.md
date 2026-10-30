# Revision 4 additive browser/runtime contract

This contract coordinates the two implementation tracks. The existing application HTTP seam remains the test interface. Backend may add diagnostic fields; changes to these agreed names require both tracks to coordinate. Existing Life/capture/display semantics stay intact.

## Four choices and per-team settings

`Submission` and `Draft` add `echo:null|1..3` and `pace:null|1..3` beside `mutation` and `selection`. Life ignores/nulls all bats fields. Legacy text `N E M O` remains an incomplete preview; extended `N E M O E P` supplies four choices. `/api/run` requires all four for bats and snapshots them. Old scans return new traits null, with a clear teacher-review warning; no scanner/template/weight changes in this prototype.

Settings retain shared `seeds`, `hunger`, `target`; add `courses:Course[6]` in team-number order. A retained `course` compatibility alias means team 1 only; the new UI must use `courses[team-1]`. Each course adds `id`, `family`, `seed` (32-bit numeric), `qualification` and keeps actual width/height/start/target/radius/walls/runes/food/hunger/target_arrivals. Families are `corridors`, `branches`, `foraging`. Qualification includes status (`qualified`, `teaching`, `experimental`), target, passing-recipe count, starts tested and engine/rules version. Teacher details show seed/family; the wall needs no extra preparation copy.

`POST /api/settings/maze` accepts optional `{team:1..6}`: explicitly replace that team's future-run course from the qualified pool; without team replace all six with distinct courses. Existing runs remain unchanged. If qualified inventory is insufficient, keep current courses and return an actionable Russian error.

`POST /api/settings/maps/prepare` accepts `{count?:1..12}` and returns `{job}`. `GET /api/settings/maps/prepare` returns `{job,pool}` for the current/last bounded job and available counts. A job has `id,status:queued|running|complete|failed|cancelled,completed,total,accepted,rejected,message`. `POST /api/settings/maps/cancel` cancels the current job. Preparation grows transient qualified inventory, not assignments. No unbounded job/result history. The initial qualified pool is bundled derived runtime data.

`POST /api/settings/shuffle` retains its returned `{settings}` shape. Validate proposed starts against current courses before atomic commitment (or select a documented qualified set); requests may take longer. UI must show pending progress and preserve old values on error. Runs and draft choices remain intact. `/api/settings/bats` retains partial hunger/target changes; qualification metadata states the profile/target actually checked.

## Result and replay metadata

Bats results retain raw `repeats`, median, progress, course, goal and timing. Add:

- `recipe:{mutation,selection,echo,pace}` and `seeds:[number,number,number]` snapshots.
- `controller:{kind:rules|recurrent,version,labels:string[]}`.
- `budgets:{population:80,generations:number,horizon:number,memory_limit:number}`.
- `replay_generations:number[5]`, the five supported team-animation generations; `demo_generations:number[5]` selects the five teaching stages. The UI must not assume 60 generations, 120 ticks or arrow-plan genomes.

`GET /api/runs/{id}/replay?repeat=N&generation=G` keeps the existing route. Individual traces retain points, rank, hunger and pickups. Add `bumps:number[]` (point/tick indices). `stop_reason` is `arrived`, `hunger` or `horizon`; wall bumps are recoverable events, not terminal crashes. Retain a compatibility `crashed:false` field if useful. Publish `horizon`/budgets and actual point count; hunger aligns one-to-one with points. Bounded detailed leader observations may be emitted separately rather than for all 80 individuals. They must expose actual sensed ranges/food/hunger, bump feedback and memory-reset evidence, without an omniscient route. Coordinate exact leader-trace fields before tests/UI depend on them.

A genotype is `{kind,values:number[],labels:string[]}`. `best_genome` and breeding genomes use that type. `breeding_example` retains child index, parent indices, crossover position, parent/child genomes and mutated indices; all describe actual inherited values. Label/group samples for presentation without replacing them with fictional time arrows. Color samples by real parent provenance and mutation, with static reproduction navigation stage.

The backend retains bounded checkpoints/cache for ordinary replay generations; settings changes do not alter cached or recomputed snapshots. Full engine work must not repeat for each animation frame/poll.

## Demo and experimental comparison

`POST /api/demos/bats` remains a separate genuine fixed-easy-course example, independent of all team setup. Its recipe/budgets/controller metadata follow the selected current engine; the successful stage must actually reach its declared teaching target.

A narrowly bounded public HTTP diagnostic/evaluation route may compare controller candidates using the same course/observations/recipe/seeds and return ordinary result/replay metadata. Do not expose internal helpers as the test seam, inject prepared routes or make experimental comparison a fifth classroom input. Coordinate route/schema with root before adding it.

Implementers publish concrete numeric levels, leader-trace details and preparation progress early to each other. This contract is updated alongside code when measured pilot decisions are finalized.

## Concrete reactive physics and diagnostics (development pilot)

The current numeric pilot uses `echo_range` 4/10/20, `echo_cost` 0.1/0.4/1.0, stride `pace` 1/2/3, `move_cost_per_unit` 0.5/0.75/1.1, bump cost 1.5 and bounded memory of 20 recent coarse cells. Course hunger starts at 10, limit 120, rune surcharge 2 per crossed grid unit and food relief 24. Values remain provisional until the recorded pilot freeze; always inspect actual metadata. `settings.levels` supplies Russian labels/descriptions and numeric level details; results/replays include the actual `traits` snapshot. A diagonal unit is one grid/Chebyshev unit, as is an axis-aligned unit.

Payment and trace ordering are part of the interface:

1. At decision tick `t`, observe the current position and pre-payment hunger, clipped wall ranges, visible uneaten food, active danger and previous action/bump. Off hunger disables both food/danger observations and all resource costs. Per-bat memory is empty at each flight's start.
2. Build the complete proposed stride, stopping at the earliest exit point. If a wall occurs before arrival, abort the whole stride and stay in place. No intermediate food or rune is applied on an aborted stride.
3. A bump costs `echo_cost + bump_cost`. A legal stride costs `echo_cost + crossed_units * move_cost_per_unit + rune_units * course.hunger.rune_cost`. Overlapping rune rectangles count a unit once. The rune field is a **surcharge**, not the old engine's total rune-move price; recipe traits are authoritative for movement cost.
4. Require the entire cost to be affordable before moving or collecting anything. On failure, end with `stop_reason:"hunger"` and no additional point. On success pay the full cost, move along each unit in order, and collect each crossed food item once, clamping hunger at zero. A pickup includes its actual intermediate `position`, even if the final stride endpoint is beyond the food circle.
5. Arrival after an affordable stride counts before exhaustion. Otherwise reaching the hunger limit ends the flight. Each affordable decision appends one final point and hunger value; a bump appends the unchanged position. `bumps` contains these appended point indices. `previous_bump` in the next observation reports the actual preceding event. Public hunger values are rounded to 0.001; independent arithmetic should allow that rounding.

Worked examples: echo level 2 and pace 3 costs `0.4 + 3*1.1 = 3.7` on three clear units. One rune unit adds 2, total 5.7. Hunger 10 becomes 15.7 before a food pickup; relief 24 then leaves zero. Hunger 117 cannot pay an otherwise clear 3.7-cost stride under limit 120 even if food lies on the first unit. A wall in the third proposed unit causes a stationary bump costing `0.4+1.5=1.9`, with no partial advance/pickup.

`leader_trace` is `{individual_index,memory_initial:0,observations:[{tick,position,wall_distances:number[8],echo_range,food:[x,y]|null,danger:number[8],hunger,previous_action:number|null,previous_bump,memory_cells,memory_limit}]}`. Observations are bounded by the decision horizon. Wall ranges never exceed the selected echo range; food requires local range and line of sight. These values are real policy observations, not a shortest-path oracle.

`POST /api/bats/experiment` accepts `{controller:"rules"|"recurrent",family:"corridors"|"branches"|"foraging",seed:u32,recipe,seeds?:[u64,u64,u64],generation?:number,inspect_only?:boolean,replay?:boolean,hunger?:"normal"|"off",qualify?:boolean}`. It evaluates one generated experimental course without changing team state. Defaults: normal hunger, the declared three default search seeds, final generation, actual replay included. `inspect_only:true` returns `{course,levels,budgets,engine_version,engine_fingerprint,qualification_starts}` without running evolution; `replay:false` returns only `{result}`. Ordinary result/replay metadata also includes the engine fingerprint. `qualify:true` runs the full bounded 81-recipe/three-development-triplet audit and returns `{course,accepted,reason,evidence}`; it does not assign a team or insert a winning genotype.

The three development triplets are `[314159,271828,161803]`, `[4248371487,2506840368,4051070756]`, and `[386300352,1287833218,598781722]`. Independent final evaluation must use different triplets and new map seeds. The fingerprint is a SHA-256 of compiled engine/generator/qualification source/configuration; bundled map evidence is excluded so it can record that fingerprint without circularity.


Pilot 3 uses 32 generations / 96 decision ticks. Mutation profiles differ in early exploration, but anneal to a common gentle late phase: probability `0.25 + (initial_probability - 0.25)*(1-progress)^3`, scale `0.025 + initial_scale*(1-progress)^3`. Initial probabilities are 0.22/0.35/0.5; initial scales 0.18/0.55/1.1. Immigrants start at 0/4/8 and taper to zero by 70% of generations. Each replay individual exposes its actual `origin` (`initial`, `elite`, `crossover`, `immigrant`); the final scored population has no forced random-immigrant ceiling. These are still development decisions until frozen.

Leader observations additionally expose the actual bounded `memory` coarse-cell history and `controller_state` (four recurrent floats or an empty array for rules). They enable independent reset/state-change validation rather than relying on a constant reset label.

`settings.qualified_start_sets` lists the three audited start triplets. `/api/settings/shuffle` cycles these disclosed sets only when every assigned map has the current qualified fingerprint; it does not make an unqualified arbitrary seed change. These are RNG seeds for genuine initial genomes, not prepared populations. No existing run changes.

## Frozen candidate 1

The selected classroom controller is `rules`, version `db2-reactive-v4-1`: 80 bats, 32 generations, 96 decision ticks, memory 20, and the numeric traits/resource rules above. This freezes the same measured numeric engine as development pilot 3; final disjoint evaluation can still reject it. Qualification certificates must match the actual source/config fingerprint exposed by the built binary. Normal classroom Start fails with `409 maps_not_ready` when the assigned source lacks a valid current certificate; an invalid/missing starter asset never silently enables experimental classroom runs.

`GET /api/settings/maps/prepare` returns `pool:{total,available,by_family:{corridors,branches,foraging}}`; family counts describe unassigned inventory. `completed` and `accepted` count newly qualified maps, `total` is the requested map count, and `rejected` counts raw candidates. `message` additionally reports the bounded 243 recipe/start evaluations of the current candidate. Only one preparation worker/slot exists. A cancelled worker must relinquish that slot before a new job can queue; an immediate restart may receive `409 preparation_busy` and can retry. Preparation tries at most `count*12` genuine generated candidates, retains accepted inventory on a partial failure, and never changes team assignments itself. Inventory is capped at 48 maps, evicting only unassigned maps; only the current/last job is retained.

The starter artifact contains at least four qualified seeds from every family and full raw 81-recipe/three-triplet evidence. Initial six assignments interleave the three families, two distinct maps per family. Pool certificates are checked against regenerated descriptors and raw medians, not merely trusted status labels. `tests/stale_pool_http.rs` is a package-integrity HTTP regression explicitly run with stale/empty evidence in a temporary source copy; the normal qualified build skips that deliberately incompatible fixture.
