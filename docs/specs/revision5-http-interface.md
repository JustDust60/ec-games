# Revision 5 development HTTP contract

The existing public HTTP/Chrome seams remain approved. This additive contract coordinates runtime, interface and independent calibration; it is not a new teacher control surface.

## Candidate comparison, development pilot 2

`POST /api/bats/experiment` retains controller/family/seed/recipe/seeds/hunger/inspect_only/replay. It adds optional `search:{generations?:number,horizon?:number,mutation_floor?:[number,number,number],hunger_limit?:number|null,start_spread?:number}`. Omitted fields retain baseline32/96, mutation floors[0.025,0.025,0.025], unmodified course hunger limit, and zero start spread. Bounds are generations16–192, horizon96–384, each mutation floor0–1, optional hunger limit64–300, and integer start spread0–4. The replay `generation` is optional and defaults to the actual requested final generation; it must be within the requested generation budget. Result/replay `budgets`, replay horizon/checkpoints and actual progress use this immutable request configuration.

`inspect_only:true` reports the requested budgets without evolution. `qualify:true` currently permits only selected default budgets because its certification schema is not yet revised. Invalid bounds/profile combinations return400 `invalid_experiment`. Ordinary team assignments/runs/drafts are unchanged by the experimental route.

`controller` supports `rules` (8 inherited values), `recurrent` (4 recurrent state units/57 inherited values), and experimental `memory` (8 units/145 values). Recurrent state resets for every individual flight; replay exposes the actual bounded state. `mutation_floor` sets each mutation choice’s late per-weight perturbation magnitude; offspring still use real crossover, sampled mutation and selection.

`hunger_limit` changes the actual course resource budget, also returned in result/replay course metadata. `start_spread` samples seeded valid starting cells within a local square around the entrance, using separate randomness from inherited initial values. The same individual poses are used in every generation and exact replay. Zero remains the default: variation will be adopted only if completion or robustness improves in measurement.

Run progress/deadlines and teacher benchmark/default metadata are subsequent slices. This contract will be updated before final source freeze and UI handoff.
