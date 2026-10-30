# Revision 5 engine development pilot

This is development evidence, not a frozen controller, initial certificate, held-out result or teacher acceptance. The live application is unchanged.

## Slice 1: independent flight and search budgets

The actual public experimental HTTP route initially rejected a requested longer search/flight profile with400. `a_capacity_experiment_uses_the_requested_flight_and_evolution_limits_without_changing_teams` went red on that response. The route now accepts bounded `search.generations` and `search.horizon`, passes both into real evolution/flight/replay, and reports actual metadata/checkpoints. The same test passes with64generations/192decisions, three actual80-bat evolutions, and an observed first-generation flight longer than the old96decisions. All team runs/drafts remain empty after the experiment.

These two limits are independent. The production defaults are deliberately still32/96 during candidate comparison; no capability/default claim follows from metadata support alone. Old certificates fail closed after source changes. No successful genome/path was supplied.
