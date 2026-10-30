# Revision 5 engine development pilot

Status: the checked offered-profile promises below remain historical evidence. The frozen independent ranking gate failed, so release acceptance is not established. The active engineering follow-up is in [the balance plan](revision5-balance-development/plan.md); new pilots are development only.
This is development evidence, not a frozen controller, initial certificate, held-out result or teacher acceptance. The live application is unchanged.

## Slice 1: independent flight and search budgets

The actual public experimental HTTP route initially rejected a requested longer search/flight profile with400. `a_capacity_experiment_uses_the_requested_flight_and_evolution_limits_without_changing_teams` went red on that response. The route now accepts bounded `search.generations` and `search.horizon`, passes both into real evolution/flight/replay, and reports actual metadata/checkpoints. The same test passes with64generations/192decisions, three actual80-bat evolutions, and an observed first-generation flight longer than the old96decisions. All team runs/drafts remain empty after the experiment.

These two limits are independent. The production defaults are deliberately still32/96 during candidate comparison; no capability/default claim follows from metadata support alone. Old certificates fail closed after source changes. No successful genome/path was supplied.

## Slices 2–5: controlled capacity, mutation, resources and starts

Four further real HTTP tests each initially failed with400 on the new requested field/kind, then passed after implementing it. The larger recurrent candidate exposes eight actual state values, zeroed at flight start and updated during flight, plus145 real inherited values. A mutation-floor comparison retains identical random initial parents while producing different actual mutated offspring. A hunger-limit experiment reports and uses180 in the actual trace and course. A seeded local-start experiment produces multiple valid nearby first points and identical repeated traces/progress for identical requests. All are experimental arms; none establishes classroom effectiveness or a final profile.

Independent pilot1 (80 actual calculations) found passing case counts9/20 for rules32/96,11/20 for rules64/192,11/20 for rules128/256 and13/20 for recurrent64/192. Both tested branches2 recipes2222 and3332 remained zero in every arm. Corridors100/1111 improved0→71→77→79, confirming the physical horizon issue; foraging100/1222 varied0→55→0→55, showing that more evolution is not monotonically better. Single-client maximum calculation times were81.47/298.65/659.36/432.16ms respectively. These are development results and do not establish six-run latency or the required three score bands. The independent calibration workstream retains full raw progress and failed arms.

## Slice 6: actual calculation progress

`classroom_calculation_progress_tracks_real_completed_generations` failed on absent progress metadata, then passed through the public demo/run HTTP routes. It observes an incomplete run, monotonically increasing actual completed-generation counts and a final total equal to the retained real result progress. Classroom work now carries a10second queue-plus-calculation deadline checked between individual flights. Incomplete work is discarded with an explicit timeout; no partial result is presented as a completed three-repeat median. The deadline branch needs final optimized timing/cancellation review; the successful demo test does not claim to exercise a timeout.

## Slice 7: cached teacher lookup

The teacher endpoint test went red on404, then green with the additive lookup. It checks six scoped assignments, current declared starts, certificate profile metadata, no hidden recipe fields in wall course qualification, and unchanged revision/teams/settings/display after lookup. This verifies lookup behavior with currently unqualified development assets; fresh certificates and actual passing defaults remain to be generated after freeze. The test comparison excludes server wall-clock time.

## Selected development candidate and complete initial menu

The controlled pilot selected the four-state recurrent controller,64generations,192flight decisions, finite hunger180 and mutation floors[0.05,0.5,1.0]. Pose spread remains0: no evidence justified introducing it. This uses real bounded-state controllers and preserves80individuals, three raw-repeat median, parent pools40/20/8 and all four printed choices.

One independent81-menu audit on each unchanged original map found all three requested bands. In original assignment order, passing recipe totals were81/59/57/49/79/64 out of81. Passing/middle/strong band counts were5/37/39,9/29/21,12/33/12,17/22/10,3/31/45 and21/24/19. Failed and zero cases remain retained. Matched selection, echo and pace reversals exist; no near-best matched mutation reversal was found on this cohort, so do not claim that each mutation choice is best somewhere. Every map's median first-generation arrivals was0; median final gains ranged36–67.

The independent pilot six-request concurrent smoke preserved all literal outcomes with183–399ms request times. This is encouraging development evidence, not final optimized run-to-playback latency or a post-freeze qualification/held-out result. All six maps and declared starts were retained without substitutions.

The coherent candidate is now the normal source default, with truthful57-connection genotype labels/layout and an explicit three-solutions-per-triplet certificate contract. Existing bundled certificates still fail closed. Fresh initial evidence and independent final evaluation require coordinator freeze acknowledgement.

## Source freeze and additional runtime checks

The coordinator independently checked and acknowledged source freeze at engine fingerprint `452fda2c3e99738a66879dc24abd6593e45ca2b39329aedae0a58bbc22f9d027` (source69f87e8). The critical engine/maps source and HTTP/certificate schema are frozen for fresh qualification. Ten focused optimized HTTP tests pass; the separately invoked expensive full native audit test also passes with81 recipes on all three triplets. Strict all-target Clippy passes, nine prior engine/resource/replay/preparation regressions pass, and the genuine separate bats teaching demo succeeds.

A separate real HTTP overload check occupied all six worker permits with genuine full audits, then queued a demo. Its completed count stayed0, no result was fabricated, and it failed explicitly with `calculation_timeout` at the10second deadline.50ms polling observed the state transition between9985.5 and10038.2ms. The load audits were deliberately aborted and the owned temporary server stopped; those incomplete load requests are not qualification evidence. Runtime paths and raw run identities remain local.

Fresh initial audits, additional-map certification, held-out evaluation and integrated classroom checks remain pending. Source status is not outcome verification.

## Packaged runtime handoff checks

Fresh native evidence now supplies all12 resident maps:1,458 initial full-menu calculations and123 additional-resident calculations. The [package report](revision5-initial-pool.md) records the asset identity and checked scope. The class-default regression went red on stale evidence, then green with all18 ordinary runs reproducing their hidden raw vectors across the three allowed triplets.

The optimized full Rust HTTP/native startup suite passes65 tests with two deliberate opt-in checks excluded from that normal command. Both opt-in checks were explicitly run separately and passed: the expensive full native certificate audit and the stale-package Start rejection. One historical pass/fail fixture was updated because its formerly weak recipes now both pass under the expanded budgets; the selected recurrent controller's frozen branches-2 cases1111/1131 retain actual76/0 behavior without weakening the pass/fail assertion. No critical engine/maps source changed after the freeze.

The scanner tests in this isolated branch cover the prior scanner baseline, not acceptance of the separately developing repair. Integrated browser/UI checks, final ordinary-run timing under upload contention, independent held-out reporting and teacher trial remain coordinator work.
