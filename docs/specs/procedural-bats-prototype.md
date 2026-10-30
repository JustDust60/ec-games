# Reactive bats and qualified procedural problems — teacher-trial prototype

Subsequent user steering, 2026-10-30: an urgent printshop deadline explicitly authorizes the new four-choice bats paper design now. `output/pdf/bats-form-v4.pdf` and its companion geometry deliver that narrow change ahead of the trial. Earlier paper-deferral statements below are superseded for the print design only. Runtime scanner integration, synthetic-data adaptation and any justified model retraining remain after the actual teacher trial. No trial acceptance is implied.

## Problem Statement

The current bats activity can offer no parameter combination that reaches its goal after changing starts. Its rarest mutation choice dominates the tested problems, and six related fixed layouts do not give children enough meaningful decisions. The teacher wants more capable bats, four understandable choices and different generated problems for each team. They must be able to try the working game before paper forms or recognition change.

## Solution

Evolve compact reactive controllers that use local observations and bounded memory, recover from costly wall bumps and genuinely improve between generations. Give each team an independent, qualified procedurally generated castle. Combine two learning choices with two abilities that have real hunger/time costs. Preserve the uncluttered six-pane wall, raw escaped-flock result, classic teaching presentation and offline local operation. Deliver a measured, manually launchable prototype with a teacher trial checklist; defer paper/scanner work until trial acceptance.

## User Stories

1. As a child, I want a bat to react to nearby walls, so that it can recover from a wrong turn.
2. As a child, I want limited memory to affect behavior, so that revisiting a junction can differ from seeing it first.
3. As a child, I want a costly visible bump rather than an unexplained disappearance, so that a mistake can be understood.
4. As a child, I want inherited controllers to improve between generations, so that the genetic-learning lesson remains real.
5. As a child, I want Изменения to alter evolutionary search, so that different learning choices have consequences.
6. As a child, I want Родители to change selection pressure, so that keeping variety can matter.
7. As a child, I want Эхо to reveal more nearby information at a hunger cost, so that farther is not a free improvement.
8. As a child, I want Темп to trade time for hunger and maneuverability, so that fast and slow have useful situations.
9. As a child, I want exactly four simple three-level choices, so that the task stays manageable.
10. As a child, I want generated problems with real forks, dead ends and routes, so that the castle is more than decoration.
11. As a child, I want different choices to help different problems, so that one memorized recipe does not win everywhere.
12. As a teacher, I want each team to receive a different reproducible map, so that they face independent problems.
13. As a teacher, I want maps qualified by actual evolution as well as physical feasibility, so that a classroom problem has useful achievable choices.
14. As a teacher, I want more than one passing recipe, so that exploration is practical.
15. As a teacher, I want genuine new topology/resources beyond the initial pool, so that map creation is not a six-layout cycle.
16. As a teacher, I want preparation progress and bounded work, so that slower qualification is explicit and ordinary runs remain responsive.
17. As a teacher, I want explicit replacement of a team's problem, so that preparation never changes a current problem unexpectedly.
18. As a teacher, I want a common target and raw median out of 80, so that I can make awards manually without an invented normalization.
19. As a teacher, I want difficulty bands and map/seed details, so that I understand the limits of cross-map comparisons.
20. As a teacher, I want frozen rules, traits, map and starts in every run, so that later changes cannot rewrite results or animation.
21. As a teacher, I want variable generation/horizon metadata, so that truthful playback does not assume the old 60/120 values.
22. As a teacher, I want bounded reusable replay data, so that showing six runners does not rerun the search repeatedly.
23. As a teacher, I want the existing classic manual/loop demo to explain the actual new genotype, so that the lesson is accurate.
24. As a teacher, I want a fixed simple genuine successful teaching course, so that team setup does not disrupt teaching.
25. As a teacher, I want legacy scans to leave new choices explicitly unresolved, so that missing paper fields are not silently invented.
26. As a teacher, I want manual four-choice input independent of scanning, so that I can trial the prototype before new sheets exist.
27. As a teacher, I want measured six-run and scanner contention on this Mac, so that speed claims reflect classroom use.
28. As a teacher, I want useful successful and weak trial cases across map families, so that I can assess the activity myself.
29. As a teacher, I want paper redesign and scanner adaptation only after my trial, so that fields are not frozen prematurely.
30. As a teacher, I want offline bundled assets, no attempts/groups/persistence and manual launch, so that the existing operating model remains intact.

## Implementation Decisions

- Preserve the Rust runtime and small TypeScript/Canvas interface. No cloud inference, CDN, GPU or Python runtime is needed for classroom operation. Keep the paper-recognition NN independent of the controller that flies bats.
- Benchmark a small recurrent neural policy against compact evolved rule weights using the same available observations, physical rules and bounded memory. Select the simplest measured capable implementation and record the comparison. No prepared winning genomes, injected paths, universal path-solving controller skeleton or omniscient shortest-route action input. Uniform/random genuine initial populations, reproduction, mutation and selection remain observable.
- Local observations include limited wall distances, local food/danger, hunger, previous action/bump and a compass toward the exit. Memory is bounded, independent per individual and reset each flight. Weights/rules stay fixed during a flight; only controller state changes. Map-aware selection guidance may be retained and disclosed separately from sensed information.
- A wall bump stays in place and consumes time/hunger. Swept movement checks every crossed segment for walls, rune costs, food and arrival; pace cannot tunnel through obstacles or skip costs. Check affordability before moving; food cannot finance an otherwise unaffordable move. Pickups remain once per item per individual/flight.
- Four team inputs each have three levels: mutation profile (Изменения), parent selection (Родители), echo range (Эхо) and movement pace (Темп). Longer echo has a sensing cost; faster pace costs more hunger per distance and reduces opportunities to turn per distance. Publish exact calibrated values and their rules before final held-out evaluation. Off hunger is practice; do not claim the same balanced cost tradeoffs there.
- Final score remains the median of three arrival counts out of 80; initial target 30, adjustable 1–80. Retain 80 evaluated bats so the denominator stays truthful. Global generations, decision horizon, mutation schedules and memory size may be retuned under comparable work allowance. Aim for median per-run calculation at or below one second during a six-run release batch; report tails and contention separately. Preparation time is a separate measured quantity.
- Give all six slots distinct course assignments. Generate multiple topology/resource families, initially corridors, branching/revisit challenges and resource/shortcut challenges. Use actual seeded graph generation, varying branches, cycles, entrance/exit placement and resources; do not cycle six templates or accept reflection as sufficient variety. Keep broad readable geometry and at least three genuine side dead ends where appropriate. Every actual physics helper must honor the course metadata.
- Initial classroom maps come from a bundled derived qualified pool, at least twelve maps with four from each family. Store seeds/descriptors/qualification evidence, not successful controllers or routes. Additional genuinely generated candidates are prepared by explicit teacher action with progress. Qualify before offering assignment; replacing a team's map is explicit. Retain current assignments on failure/cancellation, and do not change an existing replay.
- Qualification uses the frozen engine/rules and a broad region of all 81 recipes. Default target is not lowered to rescue a candidate. No seed retries until one favored preset wins. Generation is bounded and records rejection reasons. Preparation runs off the async request thread, with bounded jobs and memory; ordinary runs get priority.
- New search starts must preserve menu viability: either qualify the proposed starts before committing them or draw from disclosed qualified sets. Do not reintroduce an immediate unqualified shuffle that reproduces the all-below-target bug. Keep this distinct from random genomes within genuine evolutionary runs; never insert a winning population. Snapshot the actual three seeds.
- Raw counts and a common target remain; no normalized leaderboard or automatic tournament. A calibrated band does not establish mathematically equal problems. Teacher details expose family, seed and qualification target/version; target changes above a qualification target must not imply stronger certification.
- Drafts gain nullable echo/pace fields. Legacy two-choice manual text and unchanged paper scans can still produce previews, but the new traits require teacher choice before Start. Fresh manual editors may show explicit balanced defaults; Start confirms the displayed four values. Do not claim that old paper encodes the two new traits.
- Simulation calculation stays separate from playback. Retain bounded population checkpoints/replay caches for the five displayed generations so normal six-pane animation does not repeat the full search for every frame/request. Replay data includes actual horizon/generations, controller genotype labels, bumps, hunger/pickups and bounded leader observations/memory evidence. Clear caches with replaced current runs; do not add history/persistence.
- Adapt the five-stage bats demo to actual controller inheritance and sensing/memory, using real genotype/reproduction data. Preserve the classic light/manual layout, one Повторять button, approximately eight-second selected-flight cycle, static inheritance stage, independent easy teaching map and genuine success. Life demos, 13 pattern cards, caption space, keyboard guards and late-response protection remain.
- Keep separate teacher/wall routes, draggable dividers/focus/Поровну, large goal-aware post-playback results, explicit scan review/Start, unbounded/endless Life and no attempt/group administration. Keep the user-facing app stopped unless explicitly asked to start it.

## Testing Decisions

- Carry forward approved real application HTTP, real Chrome flows and existing model/data CLI seams. No new permission round or tests against private engine helpers. One behavioral red → green slice at a time, independently worked physical/resource examples and actual engine trajectories; no mocked winning evolution or snapshots derived from implementation formulas.
- HTTP tests cover all four validated choices; incomplete legacy previews and explicit Start; local sensing limits, independent/reset memory and genuine controller inheritance; paid bumps and swept pace/rune/food/arrival ordering; dynamic course geometry; deterministic snapshots; per-team assignments; preparation progress/failure/assignment; qualified start changes; bounded replay behavior and isolated truthful demo.
- Before held-out evaluation freeze engine/controller, generator rules, trait levels, search budgets and scoring. A candidate is qualified on three declared development start triplets: at least 12 distinct recipes reach median 30 on at least two triplets, every triplet has at least eight passing recipes, and at least six recipes remain below target on some triplet. Report the whole matrix and rejection counts. This is the initial explicit engineering threshold; do not lower it silently after failure.
- Final evaluation uses at least nine new qualified maps (three per family) and three independent start triplets not used for qualification/tuning. Every map must retain at least four passing recipes per triplet, with at least eight distinct recipes succeeding on two or more evaluation triplets. Report all failed cases. Do not select away failed held-out cases or rename development data as held out.
- Demonstrate stable ranking reversals: for at least two families, a recipe pair reverses its median advantage by at least five arrivals across at least two of three maps and two of three evaluation triplets. Each preferred recipe must be within five arrivals of that case's best result in its favored family. Reversals between inferior recipes do not establish useful decisions if another recipe dominates across families; treat that as failed acceptance rather than hide it. Show real effects for every choice and flag any universally dominating learning level. Trait tests also prove their cost/sensing/movement differences directly rather than relying only on a score change.
- Run complete relevant Rust/browser checks, strict builds, clippy/format, independent review and one implementer for all findings. Exercise an optimized offline six-run/native-upload batch, inspect actual screenshots and measure calculation/animation/preparation/memory separately. Synthetic/desktop observations do not validate physical photos/phone transport/projector readability.
- Provide a short English manual trial checklist with exact reproducible maps/recipes/expected ranges, useful weak cases and choices that favor different families. The teacher records actual trial acceptance/corrections manually. All prototype outcome criteria require actual evidence; source status alone never verifies them.

## Out of Scope

- Paper layout/QR/contract changes, scanner relabeling/retraining or new printed material before accepted teacher trial.
- NEAT/topology evolution or a general game/ML framework without measured need; pretrained navigation routes, fabricated success or a hidden exact path follower.
- Normalized cross-map scoring, persistent attempts/history, groups, automatic awards, mandatory written copying or cloud runtime services.
- Unqualified arbitrary map/start changes marketed as reliable classroom problems; guaranteed success for every possible random population.

## Further Notes

Round 4 selections are A/B/A/B/A and Round 5 selections are all A. The user explicitly says to proceed. All necessary product choices are settled; engineering owns measured numeric/controller decisions inside this specification. The existing test approvals remain valid. The teacher trial is a real phase gate: complete this prototype and its trial handoff first; do not close the broader form/scanner outcomes until later agreed work is actually evidenced.

The development pilot selected the compact evolved rule-weight controller over the recurrent candidate: both produced genuine successes, and the simpler controller met the development choice-diversity criteria at lower measured computation cost. The frozen candidate is `db2-reactive-v4-1`: eight inherited rule weights, 80 individuals, 32 generations, 96 decisions, memory of 20 recent coarse locations, hunger cap 120 and three repeats. Its independent evaluation is preregistered before execution; development performance does not verify final acceptance. Runtime/API metadata, rather than browser constants, describes these budgets.
