# Agent instructions

## Language

- Use English for conversation, code, comments, and technical documentation.
- Use simple Russian for every game-facing screen, control, message, and demo caption. The children are approximately nine years old and Russian is not their first language.

## Project and source materials

Build a lightweight local system for six teams playing Conway's Game of Life and a genetic-algorithm bats game. The teacher operates it; children submit the existing paper forms. The system calculates and displays each run's results. The teacher handles scoring decisions and recordkeeping manually.

Authoritative local inputs:

- Brief: `/Users/melikhov/Documents/Claude/Projects/Gymnasium/output/pdf/Лаборатория_31-10-2026/Материалы_учителю_локально/Задание_агенту_DB-2.txt`
- Parameters, presets, and form geometry: `/Users/melikhov/Documents/Claude/Projects/Gymnasium/output/pdf/Лаборатория_31-10-2026/Материалы_учителю_локально/Контракт_бланков_DB-2.json`
- Printed forms and player reference: `/Users/melikhov/Documents/Claude/Projects/Gymnasium/output/pdf/Лаборатория_31-10-2026/Печать/`
- Local teacher guide: `/Users/melikhov/Documents/Claude/Projects/Gymnasium/output/pdf/Лаборатория_31-10-2026/Материалы_учителю_локально/03_Учителю_план_и_ответы.pdf`

Keep the printed forms unchanged during the revision-4 game prototype and teacher trial. The user now requests bats form redesign and scanner/template/model evaluation only after that hands-on trial; the old two-field restriction is not a constraint on the prototype's manual controls. The latest user direction explicitly supersedes the original contract's attempt/group/persistence workflow and extends Life/demo modes. Treat the original numerical game budgets as the baseline until a subsequent agreed decision changes them. Keep the local-only brief, full JSON, and teacher guide out of public issues and shipped browser assets. Refer to local paths when needed.

## Current revision

The user has requested a substantial revision after trying the first implementation. These are confirmed requirements, not open questions:

- Remove attempt tracking, Pi1/Pi2 groups, attempt limits, and data persistence. Runs are unlimited; the teacher chooses the three scored runs and records results manually. Keep only transient state needed to operate the current runners.
- Keep goal scoring and present large, colorful per-pane results after visual playback finishes, or an explicit jump to results.
- Give bats a simple, interesting labyrinth and a Halloween medieval-castle presentation with torches and sprites. Research existing free assets and record their licenses.
- Remove unnecessary interface copy and controls from the main display. Simulation panes should use the available desktop space and be expandable.
- Provide an unbounded Life editing/viewing experience and a genuine endless-run option, alongside finite-step operation.
- Add demo looping and make advanced patterns easy to find. Preserve useful demo explanations/arrows without adding routine-game clutter.
- Keep the user-facing app stopped unless the user explicitly asks to start it. The user wants to launch it themselves. Automated checks may use isolated temporary servers that are stopped afterward.

Round 2 is answered and the user explicitly authorized proceeding. Follow `docs/specs/classroom-revision-2.md` and `docs/specs/revision-2-plan.md`; research lives in `docs/research/revision-2-*.md`. Separate routed teacher and projected-wall pages are required. Include draggable pane dividers, in-place expansion, shared shuffle-starts control, and per-example fast demo motion. Use “Паттерны” for the pattern picker. Keep the 1–12-cell/8×8 seed restriction for scored 40-step Life; larger/unbounded seeds belong to endless/free mode. Free camera follows the population center at readable zoom when no living cell remains visible. Include constrained procedural mazes only after successful calibration.

### Revision 3 baseline

Round 3 is answered and the user explicitly says to proceed. Follow `docs/specs/branching-castle-and-classic-demos.md` and `docs/specs/revision-3-plan.md`. Keep the genetic movement-plan controller and original80/60/120/three-repeat budgets; add calibrated forked castles with real dead ends, safe/risky routes and a hunger/food challenge. The user's product term is “Голод”; show increasing hunger, not a decreasing bar mislabeled as hunger. Keep new environment controls few and shared by the teacher; printed M/O choices stay unchanged. The user delegates flock-target versus rare-escape difficulty to actual calibration. Restore the original teaching presentation for both games with one motion-loop control, all13 discoverable patterns and current correctness guards. Use a fixed simple genuine bats teaching demo independent of team environment changes. Equal-pane reset #12 is complete and must be preserved. Do not restore obsolete attempts/groups/persistence.

Revision 3 software is complete on `integration/classroom-revision-3`; #13–#17 are closed. Calibration selected normal hunger and target 30. See `docs/validation/revision3-integration.md` for that historical acceptance and `docs/resume-checkpoint.md` for the latest work state. Physical phone/photo/projector rehearsal remains under #1/#6. Keep the app stopped until the user launches it.

### Latest feedback (revision 4)

The user likes the new castles but reports that no parameter choice passes. They explicitly request a richer simulation model/controller, more meaningful hyperparameter choices and genuinely generated problems for which different choices are useful. First build and internally test the game prototype, then let the user run it themselves. Redesign the bats paper form and adapt its scanner/synthetic-data/model pipeline only after the trial settles the final controls. Evaluate the existing mark classifier before assuming retraining is necessary. The game controller and paper-recognition NN are distinct systems.

Rounds 4 and 5 are answered and the user explicitly authorizes implementation. Follow `docs/specs/procedural-bats-prototype.md` and the coordinated contract `docs/specs/revision4-http-interface.md`; the maintained task graph is in `docs/resume-checkpoint.md#Tasks`. Four choices are Изменения, Родители, Эхо and Темп. Use individual qualified generated maps, raw counts/common target/manual awards, bounded-memory reactive behavior with paid bumps, and truthful adapted demos. Engineering chooses the simplest measured neural/rule controller and calibrated numeric budgets inside that agreement. Do not ask for these decisions again. Keep the app stopped unless the user explicitly asks to start it. Existing real HTTP/browser/model-CLI test seams remain approved. The previous fixed-plan/two-paper-choice/shared-map restrictions are superseded; paper/scanner changes remain gated by the actual teacher trial.

## Workflow

- Use `grilling` to settle design decisions. Record questions with options and answers in `docs/discovery/questions.md`; the user prefers answering in Markdown. Never treat a blank answer as approval.
- Research existing solutions and primary documentation before choosing frameworks or models. Findings live in `docs/research/`.
- Once shared understanding and test boundaries are confirmed, use `to-spec` to publish the agreed specification to the configured issue tracker.
- Use `implement-spec` for implementation and `tdd` for behavior tests at agreed public boundaries.
- Do not begin application implementation while required design decisions are unanswered. Use a Rust runtime with a small TypeScript browser UI; offline Python training/export is allowed.

## Runtime requirements

- Prefer Rust/C and small dependencies for an efficient local runtime on the M1 Pro Mac.
- Bundle runtime assets and any model weights. Simulations, inference, demos, and transient results must not require cloud services or CDNs. Phone transfer is the networking exception; retain Tailscale and a local-network fallback.
- Prefer an existing lightweight neural solution when it fits the task. Provide synthetic-data generation for training and scanner validation. Distinguish synthetic results from validation on real photographs.
- Camera recognition must produce an editable preview and require teacher confirmation. Never silently choose a team. Ignore obsolete attempt markings; intentional repeated runs of the same sheet/settings are allowed.
- Keep manual and graphical input independent of scanning. Separate simulation calculation from animation. Do not add persistence, groups, attempt administration, or tournament/history management. Removing persistence must not delete the user's existing state files.
- Show six independent team runners together with as much simulation area as possible and an expandable view. Phone capture sends an editable preview to the corresponding Mac runner. One explicit Start action confirms and runs that team immediately.
- Keep demos separate from team runs and add looping. Do not add mandatory teaching questions or written result copying to gameplay.

## Agent skills

### Issue tracker

Issues and specifications are tracked in GitHub Issues for `JustDust60/ec-games`. See `docs/agents/issue-tracker.md`.

### Domain docs

Use a single-context layout: root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
