# Revision 5 fact finding — current defaults, score bands and budget limits

Read-only investigation against the committed revision-4 source and bundled qualification records. No engine runs, application state writes, servers, source edits, model changes or calibration sweeps were performed. Numerical results below recompute already-recorded native outcomes; they are not new acceptance evidence.

## The actual default UX

`web/src/runner.ts:11–14` initializes mutation/selection/echo/pace all to **2**. These are four independent three-level controls. There is **no bats preset picker**; the existing `presets` picker is for Life. Thus 1111/2222/3333 are natural diagonal combinations, not three officially defined default configurations.

`src/runtime.rs:1136` initially assigns six distinct IDs in family-interleaved order: corridors-100, branches-2, foraging-100, corridors-107, branches-5, foraging-103. These are six distinct generated descriptors, two per family. An independent hash of width/height/start/target/radius/walls/runes/food confirms all twelve bundled physical descriptors are distinct. Under the initial shared triplet `[314159,271828,161803]`, the actual initial UI recipe **2222** has medians **80 / 0 / 77 / 75 / 76 / 76** respectively. This reproduces a default failure for team 2; it does not establish that the user's other manually selected combinations are 2222. Read-only inspection of the user’s latest runs found team 2 recipe 3332 with repeats 0/0/0, and team 3 recipe 1222 with repeats 0/0/78 (median 0).

The prior acceptance proved multiple successful recipes per admitted problem and six explicit strong trial recipes. It did not require every UI default to pass. It also did not require three score bands.

## Full bundled menu facts

Each entry below gives medians on the three audited triplets. Last columns count recipes on the default triplet in bands 30–39 / 40–59 / 70–80, and recipes landing in each band on at least 2/3 triplets. Bands are an exploratory interpretation of passing/mediocre/very good, not an agreed new grading scheme.

| Map | 1111 medians | 2222 medians | 3333 medians | Default band counts | Stable band counts |
| --- | --- | --- | --- | --- | --- |
| corridors-100 | 0/0/0 | 80/80/78 | 80/80/80 | 0 / 0 / 54 | 0 / 0 / 54 |
| corridors-107 | 0/0/0 | 75/73/0 | 0/0/0 | 0 / 2 / 8 | 0 / 1 / 6 |
| corridors-111 | 0/0/0 | 60/0/77 | 74/0/0 | 0 / 1 / 10 | 0 / 0 / 7 |
| corridors-113 | 0/0/0 | 80/80/79 | 80/0/0 | 0 / 0 / 47 | 0 / 0 / 47 |
| branches-2 | 73/76/75 | 0/73/71 | 0/0/0 | 2 / 0 / 12 | 0 / 0 / 13 |
| branches-5 | 60/0/62 | 76/80/77 | 0/0/0 | 0 / 1 / 57 | 0 / 0 / 58 |
| branches-6 | 0/0/0 | 79/0/0 | 0/0/0 | 0 / 2 / 18 | 0 / 0 / 18 |
| branches-17 | 75/ 70/64 | 79/79/80 | 0/0/0 | 0 / 0 / 54 | 0 / 0 / 58 |
| foraging-100 | 0/0/0 | 77/74/74 | 0/0/0 | 0 / 0 / 16 | 0 / 0 / 13 |
| foraging-103 | 0/0/0 | 76/79/79 | 80/68/75 | 1 / 1 / 38 | 0 / 0 / 35 |
| foraging-104 | 0/0/0 | 0/0/65 | 0/0/0 | 0 / 0 / 12 | 0 / 0 / 10 |
| foraging-105 | 0/0/0 | 78/0/71 | 0/0/0 | 0 / 0 / 16 | 0 / 0 / 17 |

Across all **12 × 81 × 3 = 2,916** recipe/triplet medians:

| Score | Number |
| --- | ---: |
| 0 | 1,748 |
| 1–29 | 41 |
| 30–39 | 9 |
| 40–59 | 26 |
| 60–69 | 85 |
| 70–80 | 1,007 |

Every map has a >=70 recipe, but no map has a recipe stable in 30–39 on two audited triplets. Only corridors-107 has a stable 40–59 recipe (1232 -> 0/55/59); it scores 0 on the initial triplet. Corridors-100 has no 30–59 recipe on any audited triplet. Therefore merely exposing known recipes cannot satisfy three robust strong/intermediate/just-passing defaults per current map. The current final-flock metric is strongly bimodal.

## Why more generations alone is insufficient

Current budgets are 80 individuals / 32 generations / 96 decisions per flight / memory 20 / three repeats (`src/bats_v4.rs:13–16`). These are distinct limits:

- **Generations:** chances to discover/refine a controller between flights.
- **Flight horizon:** how long one bat may move and recover within its flight.
- **Hunger:** finite resource budget; initial 10, limit 120, trait-dependent sensing/movement costs, food and runes.
- **Controller expressiveness/observations:** whether the inherited policy can represent the needed context-dependent choices at all.

Every corridor map is physically impossible at pace 1 under horizon 96: independently stored shortest unit distances are 106,146,117,104. Foraging-103's shortest is 111 too. No number of evolutionary generations, and no smarter controller, can traverse these routes at stride1 in 96 decisions. Horizon/physics/resources must be considered alongside generation count. The admission geometry gate checks shortest<=96×3, so it certifies some pace's physical viability, not all paces.

Branches-2 with 2222 is different: medians 0/73/71 on the three audited triplets; the initial triplet's raw repeats are0/0/ 70. Other starts already prove that recipe is capable there. The initial failure is search/start-sensitive, so more search may help but requires an actual pilot.

Increasing total generations also changes the search schedule: `reproduce` uses `generation / GENERATIONS`, cubic annealing and immigrants tapering by 70%. A 32→128 change is not simply continuing the original 32-generation run. It changes mutation strength and immigration timing and requires a new freeze, qualification and held-out evaluation.

The final score is the final generation's actual escaped flock, not the best-ever flock. One elite is preserved each generation; the remainder crossover/mutate. Convergence of similar deterministic policies from a common start plausibly contributes to the0/near80 distribution, but that is an inference. More generations may make scores higher without creating reliable intermediate bands.

## Smarter-controller alternatives inside the agreed design

The selected rules controller has eight evolved real priorities. Candidate action features are exit compass, local wall clearance, recent coarse-cell revisits, action momentum, visible-food direction weighted by hunger, local danger, compass-relative turn and bump feedback. Local sensing is clipped by selected echo; history holds 20 recent positions.

The implemented alternative has 57 evolved weights and four recurrent hidden units, plus the same inputs/history. Prior pilot 3 found rules 131/243 versus recurrent 129/243 passing across three development maps. Per-family median computation was rules 33.95–63.36ms versus recurrent 62.28–104.37ms. That small recurrent candidate did not show a capability gain then; it does not prove a better-designed recurrent controller cannot help now. Those pilots are development evidence, not a new performance promise.

Reasonable next pilot arms: a larger generation budget; a physically viable longer flight budget/resources; a richer stateful policy or discrete evolved rules with explicit wall-following/junction state; and a small recurrent policy whose memory representation is trained/evolved for these situations. Compare actual initial/default recipes on the same maps, starts and compute allowance. Do not inject a route or a winning initial population, and do not advertise an architectural improvement before measurements.

The final optimized six-run rehearsal took 56–100 ms request-to-completion. There appears to be headroom within the old approximately 1 second target, but any linear scaling estimate for 64/128 generations or larger policies is only an estimate. Preparation qualification will also become more expensive because it evaluates 243 three-repeat recipe/start combinations per candidate. Its measured accepted-map job was 25.11 seconds after one rejection.

## Level count is not limited to twelve possible levels

The starter pool contains 12 maps; `MAX_POOL=48` is the maximum **transient resident inventory**, not a limit on the generator's possible seed space. Preparation makes genuine new seeded graph/geometry/resource layouts. Its cursor uses a 32-bit LCG and cycles three families, with each job requesting 1–12 accepted maps (the UI requests 6). Each job tries at most count×12 candidates, records rejection/progress, and never assigns automatically.

When inventory reaches 48, only unassigned entries are evicted. Current assigned maps stay; subsequent jobs can continue producing new candidates. Inventory and generation cursor reset on app restart. The normal replacement button alone draws from already-qualified resident inventory, which can make the immediate UI feel like a small fixed catalogue until explicit preparation is used. Better UX can explain this without imposing a finite lifetime level count.

## Product decisions worth grilling

1. What does three default configurations mean: 1111/2222/3333, three explicit complete presets, or merely good initial settings plus optional teacher examples?
2. Define requested bands and whether all three should pass target 30. Does mediocre mean below target or 40–59, and just passing 30–39?
3. Should the same three complete recipes be used on every team map, with the strongest recipe changing across maps, or should each map have its own recommended baseline/presets? A globally always-best preset would weaken the previously requested problem-dependent decisions.
4. Confirm guarantee scope: all six initial unique maps only, or every additionally generated/admitted map and each allowed seed set too? Fixed disclosed seed triplets can provide reproducibility without prepared controllers.

Model topology and exact generation/horizon numbers were previously delegated to measured engineering; do not re-ask the user implementation facts or force a technology choice. Fresh runtime latency tradeoffs can be asked after a pilot demonstrates what the stronger guarantee costs, rather than guessed in advance.
