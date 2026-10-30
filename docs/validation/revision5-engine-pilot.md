# Revision 5 engine development pilot

This is development evidence, not a frozen controller, initial certificate, held-out result or teacher acceptance. The live application is unchanged.

## Slice 1: independent flight and search budgets

The actual public experimental HTTP route initially rejected a requested longer search/flight profile with400. `a_capacity_experiment_uses_the_requested_flight_and_evolution_limits_without_changing_teams` went red on that response. The route now accepts bounded `search.generations` and `search.horizon`, passes both into real evolution/flight/replay, and reports actual metadata/checkpoints. The same test passes with64generations/192decisions, three actual80-bat evolutions, and an observed first-generation flight longer than the old96decisions. All team runs/drafts remain empty after the experiment.

These two limits are independent. The production defaults are deliberately still32/96 during candidate comparison; no capability/default claim follows from metadata support alone. Old certificates fail closed after source changes. No successful genome/path was supplied.

## Slices 2–5: controlled capacity, mutation, resources and starts

Four further real HTTP tests each initially failed with400 on the new requested field/kind, then passed after implementing it. The larger recurrent candidate exposes eight actual state values, zeroed at flight start and updated during flight, plus145 real inherited values. A mutation-floor comparison retains identical random initial parents while producing different actual mutated offspring. A hunger-limit experiment reports and uses180 in the actual trace and course. A seeded local-start experiment produces multiple valid nearby first points and identical repeated traces/progress for identical requests. All are experimental arms; none establishes classroom effectiveness or a final profile.

Independent pilot1 (80 actual calculations) found passing case counts9/20 for rules32/96,11/20 for rules64/192,11/20 for rules128/256 and13/20 for recurrent64/192. Both tested branches2 recipes2222 and3332 remained zero in every arm. Corridors100/1111 improved0→71→77→79, confirming the physical horizon issue; foraging100/1222 varied0→55→0→55, showing that more evolution is not monotonically better. Single-client maximum calculation times were81.47/298.65/659.36/432.16ms respectively. These are development results and do not establish six-run latency or the required three score bands. The independent calibration workstream retains full raw progress and failed arms.
