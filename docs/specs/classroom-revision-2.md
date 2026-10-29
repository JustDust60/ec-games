# Classroom revision 2

## Problem Statement

The first version spends too much projection space on interface copy and bookkeeping. The teacher records competition attempts manually and needs unlimited practice runs. The bats task is visually plain and too simple. Life needs a readable unbounded free mode, and demonstrations need obvious advanced patterns and fast looping motion.

## Solution

Separate teacher operation from projection. Give the projected browser viewport to six large simulation panes, with expansion and draggable dividers. Remove groups, attempt administration, persistence, and routine instructional copy. Retain goal calculations and show large colorful numbers after playback. Add a shared castle labyrinth with locally bundled Halloween sprites, genuine endless Life, and clear annotated/animated demonstrations.

## User Stories

1. As a teacher, I want a dedicated control page, so that controls do not crowd the projector.
2. As a teacher, I want a separate wall URL, so that I can place it on an extended display.
3. As a child, I want six large panes, so that I can see my team's simulation.
4. As a teacher, I want one-pane expansion and an obvious return to all six, so that I can explain one run.
5. As a teacher, I want draggable dividers, so that enlarging panes reallocates space to the others.
6. As a teacher, I want browser fullscreen as an explicit action, so that it follows browser permission rules.
7. As a teacher, I want unlimited deliberate reruns, so that practice does not consume a competition allowance.
8. As a teacher, I want no group or attempt fields, so that manual recordkeeping remains mine.
9. As a teacher, I want the app to start empty, so that it does not restore old class data.
10. As an existing user, I want old state files left untouched, so that removing persistence does not delete files.
11. As a teacher, I want scan previews to remain editable and require Start, so that recognition cannot launch a wrong input.
12. As a teacher, I want obsolete printed attempt boxes ignored, so that existing paper remains usable.
13. As a teacher, I want manual input without a camera, so that I can recover quickly from a scan failure.
14. As a child, I want large colored goal numbers after visual playback, so that I can understand the result.
15. As a teacher, I want to jump to a result, so that playback does not delay teaching.
16. As a teacher, I want play/pause/reset controls to affect the projected run, so that separate windows remain coordinated.
17. As a child, I want a castle labyrinth with several clear turns, so that bats have an interesting route.
18. As a child, I want bright animated bats and warm torches, so that the scene feels like Halloween and stays readable.
19. As a teacher, I want one shared maze and starting population set, so that teams remain comparable.
20. As a teacher, I want a shared shuffle-starts button, so that I can vary later exploration deliberately.
21. As a teacher, I want constrained new mazes only if they evolve useful solutions quickly, so that exploration remains practical.
22. As a teacher, I want old runs to retain their original course and seeds, so that changing the shared setup cannot change replay.
23. As a teacher, I want 40-step Life runs with 1–12 cells inside the paper area, so that competition inputs keep the agreed rules.
24. As a child, I want a genuine endless Life mode, so that patterns can continue beyond step 40.
25. As a teacher, I want unbounded free-mode editing and large presets, so that I can demonstrate more complex behavior.
26. As a teacher, I want pause, reset to seed, and stop in endless mode, so that I control free exploration.
27. As a teacher, I want readable pan/zoom and Fit, so that emitted gliders do not shrink the source to a dot.
28. As a child, I want the camera to follow the population center when everything leaves view, so that a moving pattern stays visible.
29. As a teacher, I want an obvious “Паттерны” selector, so that I can find every example immediately.
30. As a teacher, I want the original eight patterns plus Pulsar, pentadecathlon, Acorn, Diehard, and the Gosper glider gun, so that demonstrations cover more behaviors.
31. As a teacher, I want annotated click-through steps and arrows, so that I can explain simultaneous cell changes.
32. As a teacher, I want a fast motion button for each selected example, so that children see it moving without repeated clicks.
33. As a teacher, I want repeatable motion/loop controls and manual stepping that pauses autoplay, so that demonstrations are predictable.
34. As a teacher, I want one genuine successful evolved bats example on the selected maze, so that the explanation reflects the actual algorithm.
35. As a teacher, I want all runtime code, model weights, and art available offline, so that internet service is unnecessary during class except phone transport.
36. As a teacher, I want an updated English guide with every route and workflow, so that I can launch and operate the app myself.

## Implementation Decisions

- Keep Rust simulations/server/scanner and the small TypeScript Canvas interface; add no game engine or cloud dependency.
- The main route is teacher control. Provide a clean wall route, direct team routes, a demo route, and the existing phone capture route. Explicit static routing must preserve meaningful 404s for unknown assets and APIs.
- The wall fills the viewport with a 3×2 grid, 1–2 pixel separators, restrained team IDs and expansion controls, no branding/instructions/editor panels. Draggable shared row/column dividers resize panes within minimum sizes. Focus and return to all six use the same window; fullscreen remains a separate explicit action.
- Server state is transient and bounded to current six team slots, a small unassigned inbox, and current demo state. Do not read/write persistent classroom state or browser local storage. Do not delete legacy state files. Boot identity prevents a restarted server's revision counter being mistaken for stale state.
- Remove attempt and group fields from current domain/API/UI/parser behavior. Fresh explicit preview/Start cycles may repeat identical input indefinitely; stale consumed draft reuse remains rejected to prevent accidental double start. Input examples become `3 L P6`, `3 L C4 D5 E3 E4 E5`, and `3 E 2 1`.
- Preserve explicit assignment and warnings for uncertain teams. Printed attempt geometry may assist page registration but must produce no attempt decisions or warnings.
- Teacher actions and wall playback use shared server state/timing. Finite calculation completion is distinct from visual playback completion. Large results appear only after playback or an explicit jump-to-result action. Results show the three existing Life goals or bats median arrivals, each with a short Russian label.
- Life scored mode remains 40 generations with 1–12 unique initial cells in the 8×8 paper area. Evolution uses unbounded coordinates. Endless mode accepts larger/free-coordinate seeds and advances the actual world in Rust, retains bounded recent frames/current state, and exposes pause/reset/stop. Show population and peak as free-play observations rather than the 40-step score.
- Use sensible explicit resource limits with a visible pause/error rather than silent cell deletion; normal gliders and guns must continue well beyond 40. Finite camera fits the full 40-step replay. Free camera supports pan/zoom/Fit and follows center of mass at the current readable zoom when no active cell remains in view.
- Bats retain 80 individuals, 60 evaluated generations, 120 movements, three repeats, existing mutation/selection choices, route-aware fitness, and real evolution/reproduction metadata. Calibrate a broad-passage alternating-gate maze. Shared starting seeds are deterministic until the teacher explicitly shuffles them. Snapshot seeds/course in each run.
- Evaluate constrained procedural alternating-gate variants with reachability and evolution checks. Include a shared new-maze control only for a calibrated family; otherwise retain the fixed maze and document why. Do not add a general-purpose difficult random maze generator.
- Bundle selected CC0 0x72 castle tiles, animated bat/torch assets with source/license/hash records. Draw walls from the same geometry used by collision/replay; cache static backgrounds and keep bats clearly visible at six-up size.
- Demos remain unscored and separate from team runs. “Паттерны” visibly lists basic and advanced choices. Provide manual annotated stages plus a fast per-example motion toggle that repeats the selected animation; do not conflate a resettable animation loop with endless Life evolution. Switching example/mode cancels old timers and stale requests. Teacher demo controls must work on the wall route.

## Testing Decisions

- Carry forward the confirmed real application HTTP, model/data CLI, and real-browser seams; no new permission round is required.
- Use red → green vertical slices at those seams. Test observable runs, scans, controls, routes, and playback rather than private helpers or self-derived constants.
- HTTP checks cover unlimited runs, no attempt/group requirements, transient restarts, stale draft safety, ignored scan attempt markings, retained 40-step scores/limits, actual evolution beyond 40, bounded streaming, shared pause/reset/stop, reproducible seeds and immutable replay course, successful maze evolution, and advanced pattern data.
- Browser checks cover separate teacher/wall pages, cross-window controls, six-pane viewport coverage, focus/restore and resizing, post-playback large results, paper/free editor restrictions, pan/zoom/follow, clear pattern discovery, per-example motion loops, keyboard stepping, demos, phone preview, and offline local assets.
- Measure maze calibration across all nine settings and the three shared seeds; include development variants for the procedural decision. Record measured computation times separately from physical-photo/phone validation.
- Run existing model/data CLI regression checks because scanner contracts change; retain the distinction between synthetic fixture validation and real physical photographs.
- Complete visual inspection of actual six-up, focused castle, advanced Life, demos, and phone screens. Update the user guide and screenshots. Stop temporary test servers afterward.

## Out of Scope

- Attempt counters, groups, history, tournament management, databases, persistence/recovery, leaderboards, and automatic selection of scored runs.
- New printed forms, full teacher-source publication, cloud inference, multiplayer transport beyond the local server, or official D&D artwork.
- General random mazes, harder numerical budgets, a different GA, or claims of real-phone/real-photo validation without those materials.

## Further Notes

The user's Round 2 answers and explicit go-ahead confirm the shared understanding. Their free-text answers override suggested defaults: separate routed teacher/projection pages; draggable resizing; conditional procedural labyrinths; center-of-mass following; per-example fast motion; the term “Паттерны”; a shared shuffle-starts control. All communication/code/docs stay English and all product text stays simple Russian. Leave the app stopped for the user to launch.

Research and the original local-source paths remain in the repository. Previously completed revision-1 work is the starting point, not a requirement to preserve obsolete workflows.
