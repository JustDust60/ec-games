# Revision 5 development HTTP contract

The existing public HTTP/Chrome seams remain approved. This additive contract coordinates runtime, interface and independent calibration; it is not a new teacher control surface.

## Candidate comparison, first implemented slice

`POST /api/bats/experiment` retains controller/family/seed/recipe/seeds/hunger/inspect_only/replay. It adds optional `search:{generations?:number,horizon?:number}`. Omitted fields currently retain baseline32/96. Bounds are generations16–192 and horizon96–384. The replay `generation` is optional and defaults to the actual requested final generation; it must be within the requested generation budget. Result/replay `budgets`, replay horizon/checkpoints and actual progress use this immutable request configuration.

`inspect_only:true` reports the requested budgets without evolution. `qualify:true` currently permits only selected default budgets because its certification schema is not yet revised. Invalid bounds/profile combinations return400 `invalid_experiment`. Ordinary team assignments/runs/drafts are unchanged by the experimental route.

Mutation-schedule comparison, conditional starting variation, stronger policies, run progress/deadlines and teacher benchmark/default metadata are subsequent slices. Do not send unimplemented fields yet. This contract will be updated before final source freeze and UI handoff.
