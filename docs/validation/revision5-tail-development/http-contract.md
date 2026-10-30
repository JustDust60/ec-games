# Experimental tail operator contract

Add technical-only `search.breeding` enum: `standard` (default), `late_parent_a`, `late_m1_gentle`, `late_parent_a_gentle`; and optional `search.breeding_proof:boolean` (default false). Ordinary selected defaults remain original G128/standard and require no proof work. The existing experimental generation ceiling 256 is unchanged. Nondefault search cannot qualify native classroom maps.

Emit actual `breeding` metadata in experiment inspection, result and replay, including profile, applicable mutation-choice scope, late start/final breeding generations, actual selected parent-pool size and original/effective mutation probabilities/sigma at declared schedule points. Keep work budgets 80/G/H/repeats separate from operator choice.

When requested, `breeding_proof` contains per-repeat rolling prefix population/RNG fingerprints for every evaluated generation through 75%, plus final population/RNG fingerprints. Hash actual binary gene values/kind/origin and existing RNG state without drawing new randomness. Every arm must share the first 96 populations/progress in this G128 pilot and the entire original RNG stream. Proof mode is experimental observation, not another game hyperparameter.

Replay individual origin `single_parent` means late parentA copy before mutation. Breeding examples emit `inheritance_kind`, actual used `parent_indices`/`parent_genomes`, and a real `crossover_at` only for crossover. Consumed-unused parentB/cut are explicitly separate fields. ParentA is the original uniform draw, not a hidden fitness comparison. Early default crossover fields remain backward-compatible.

Existing `breeding_diagnostics` v1 is valid only for `standard` M1/zero-spread calculation. It is rejected for altered operators to avoid calling a copied intermediate a crossed child. No source, certificate, UI/default or acceptance claim follows from adding this public experimental output.
