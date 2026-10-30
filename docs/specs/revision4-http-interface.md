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
