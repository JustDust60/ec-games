# Branching castle challenges and classic demonstrations

## Problem Statement

The bats task currently looks like a two-obstacle slalom, lacks genuine choices and dead ends, and makes even a few arrivals look like complete success. The revised demo presentation also lost the teaching layout and pace the teacher preferred. The teacher wants a richer challenge while retaining simple paper input, fast offline operation, and an uncluttered projected wall.

## Solution

Provide a calibrated family of readable branching castles with safe and risky routes, loops, and real dead ends. Add an optional shared hunger/food challenge with very few teacher settings. Keep the children's two existing paper choices and the same genetic movement-plan game. Restore the original light teaching presentation, pattern cards, manual explanations and arrows, with one clear loop button. Use a separate simple bats teaching course.

## User Stories

1. As a child, I want real forks and dead ends, so that an unsuitable plan can fail in an interesting way.
2. As a child, I want a longer safe route and a shorter costly route, so that route choice matters.
3. As a child, I want evolution to improve inherited movement plans, so that the genetic-algorithm lesson remains understandable.
4. As a teacher, I want reachable resource-feasible courses within the existing numerical budgets, so that the activity remains practical.
5. As a teacher, I want calibrated failures and useful successes, so that changing mutation/parent choices is meaningful.
6. As a teacher, I want measured outcomes across all nine paper settings and additional starts, so that one favorable seed does not define difficulty.
7. As a child, I want “Голод” to increase while flying and food to reduce it, so that the resource behaves as its name suggests.
8. As a child, I want dangerous floor markings to cause extra hunger, so that the shorter route has a visible cost.
9. As a child, I want exhaustion and wall collisions to look different, so that I can understand why a plan ended.
10. As a child, I want every bat to have its own food pickups, so that the first bat does not consume the other bats' help.
11. As a teacher, I want a small shared hunger preset rather than many sliders, so that preparation is quick.
12. As a teacher, I want unchanged forms and only mutation/parent choices on paper, so that no reprinting is required.
13. As a teacher, I want an optional target control with the original median retained, so that a rare escape and a successful flock can be distinguished.
14. As a teacher, I want the initial target chosen from actual calibration, so that the goal is achievable and meaningful.
15. As a child, I want result colors to reflect progress toward the target, so that every nonzero score does not automatically look like a win.
16. As a teacher, I want old runs to retain their course, objects, hunger rules, seeds and target, so that later settings cannot rewrite a replay.
17. As a teacher, I want genuine replay traces for hunger and food, so that explanations match the engine.
18. As a teacher, I want the original light teaching layout for both games, so that demonstrations are comfortable to present.
19. As a teacher, I want visible miniature pattern cards under “Паттерны”, so that all 13 examples are easy to find.
20. As a teacher, I want large-pattern thumbnails fitted to their true bounds, so that advanced examples are recognizable.
21. As a teacher, I want manual Back/Next/reset and clicker shortcuts, so that I control each explanation.
22. As a teacher, I want one button to repeat the chosen example's motion, so that children can see it move without competing playback modes.
23. As a child, I want readable bats flight timing, so that the routes can be followed.
24. As a teacher, I want separate captions and unobscured highlights/arrows, so that every explained cell remains visible.
25. As a teacher, I want a fixed simple bats teaching course and a genuine successful example, so that hard team settings do not disrupt the inheritance lesson.
26. As a teacher, I want shared teacher/projector controls and correct late loading, so that both displays show the same example.
27. As a teacher, I want attempts/groups/persistence and old crowded application headers to stay absent, so that restoring the demo does not undo earlier decisions.
28. As a teacher, I want the existing equal-pane reset and Life modes preserved, so that this revision does not regress unrelated work.
29. As a teacher, I want updated English instructions and local assets, so that the activity works offline and can be launched manually.

## Implementation Decisions

- Preserve Rust simulations/server/scanner, the small TypeScript Canvas interface, the existing local recognition model and synthetic-data pipeline. Add no game engine or controller neural network.
- Bats retain fixed inherited plans, eight directions, 80 individuals, 60 evaluated generations, 120 movement genes, three shared repeats, mutation1/5/20%, parent pools40/20/8, crossover and genuine reproduction metadata. Collision still ends a flight. A bat does not acquire sensors or learn within that flight.
- Replace the two-gate family with a generated/filtered or parameterized family of forked castle layouts. Require connected broad passages, at least several genuine dead-end side branches, a meaningful safe/risky fork or loop, and a route feasible under the real diagonal lattice/collision and resource rules. Preserve the current world dimensions initially; if metadata becomes generalized, update every physical and distance calculation together.
- Retain helpful map-aware selection guidance, accounting for static movement costs where appropriate. Do not insert known routes into genomes or fabricate evolved trajectories. Explain limitations of a position-only heuristic when one-time food changes available resources.
- Use “Голод” in product text. Internally remaining budget may be convenient, but displayed hunger increases with costs and decreases with food. Initial prototype values translate remaining100/cap120 into hunger20/limit120. Normal movement costs1; a red rune destination costs3 total; food relieves15 once per item per individual, clamped at zero hunger. Check ability to pay before movement, then move, collect food, and check exit. Insufficient budget stops before moving. These values may be calibrated transparently without increasing the fixed gene budget.
- Food is independent for every bat and resets each flight/generation. It gives no extra score. Decorative torches remain harmless. Active hazards/food must be obvious and correspond exactly to replay/course geometry.
- Keep teacher controls minimal: one shared hunger challenge preset, including an off/plain-maze option and an enabled standard profile; an optional target control can live in a compact advanced disclosure. Avoid independent starting-budget/rune/food sliders and new per-team traits. Preserve the original two paper choices.
- Raw score remains median arrivals out of80. The user explicitly accepts either a flock target or rare single escape depending on calibrated difficulty. Choose and document the initial shared target from actual results, using30 only if supported, or1 when a rare genuine escape is the appropriate objective. Allow explicit teacher adjustment1–80. Clearly separate below-target/partial/reached colors, retaining the number and no attempt administration.
- Snapshot complete course/object/rule/target settings at run start. Changes affect future runs. Replays expose truthful hunger/pickup/stop information and remain immutable after changing global setup.
- Restore the original light/cream teaching component and pattern-card/manual-navigation organization for both games, with all13 patterns visibly grouped and the label “Паттерны”. Keep the separate teacher and projected viewing roles. Do not restore old whole-application branding/groups/attempts or hidden advanced-pattern reveal behavior.
- Use one clear per-example motion-loop button, such as “Повторять”, with an active state. Manual Next/Back/reset or changing example stops the loop. Remove the competing Auto/motion/loop-checkbox combination from the product. Preserve correct least-period captions, arrows, separate caption space, bounded caches, shared clocks, boot handling and stale-response guards.
- Bats flights use the original readable pace, approximately8seconds per repeating scene. Loop the currently selected flight/generation; the reproduction diagram remains an explanatory diagram. Life motion can run at the already-approved faster per-generation pace. Do not autoplay an entire lesson or add a playlist.
- The bats demo uses a fixed simple teaching course, like the original single-wall course, with hunger disabled, separate demo seeds and genuine evolution. Team maze/seed/hunger/target changes neither replace nor invalidate that lesson. Preserve the five original genetic teaching stages and actual inheritance diagram.
- Keep unbounded/free Life, finite paper restrictions, score timing, manual Start/scan review, shared wall layout/focus and “Поровну” unchanged.

## Testing Decisions

- Existing approved seams carry forward: real application HTTP, public model/data CLI, and real browser flows. No new permission round or internal-helper test seam is introduced.
- Use red → green vertical behavior slices, actual engines and native scanner. Test observable contracts and independently worked rules rather than copied implementation formulas or private variables.
- HTTP checks cover actual maze connectivity/dead ends/alternative routes and traversability; hunger costs, exhaustion, one-time independent food and arrival ordering; immutable rule/target/course snapshots; settings validation; deterministic repeats; and a successful simple demo immune to team setup changes.
- Calibrate all nine paper settings on each shipped map/profile and shared starts, plus unseen development starts. Record per-repeat scores, early/late progression, first arrivals, useful failures, resource-feasible routes, timings and selected initial target. Reject unusable/all-trivial courses. Report distributions rather than promising every configuration solves.
- Browser checks cover few teacher-global controls, visible truthful hunger/objects, target colors and final score timing, unchanged scan choices, classic pattern cards including large examples, manual/clicker navigation, one shared loop, late loading/boot/mode changes, unobscured responsive captions, and the existing wall reset.
- Run appropriate Rust/TypeScript/browser checks, followed by independent integrated code review and one implementer for all findings. Exercise the actual optimized release offline with six runners and a phone-sized upload. Distinguish synthetic/desktop evidence from physical-photo/phone/projector rehearsal.

## Out of Scope

- Reactive/sensing/backtracking controllers, NEAT or a new simulation NN; changed population/generation/genome budgets; new printed fields or per-team extra traits.
- Wind/timed gates, multiple interacting resource systems, elaborate inventories, food bonuses to score, automatic tournament/attempt tracking, persistence, or cloud runtime assets.
- A wholesale rollback to the original application, hidden advanced examples, or fabricated successful demos.

## Further Notes

Round3 is answered and the user says “Answered the questions, proceed”. All recommended choices are selected; their notes override defaults: the term is “Голод”, additional parameters must remain few, and success criterion A/B is delegated to engineering calibration. There are no unresolved required product choices. Existing English communication/code/docs and simple Russian product text remain mandatory. Leave user-facing processes under their existing ownership; isolated checks stop their own servers, and do not launch the app for the user.
