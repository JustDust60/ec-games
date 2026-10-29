# DB-2 local classroom game system

> Historical revision-1 document. [Revision 2](classroom-revision-2.md) supersedes attempt/group/persistence, projection, Life free-play, and demo behavior.
Status: software implemented and automatically validated. Round-one decisions and the public test seams in discovery Q10 are confirmed. Actual-phone and real-paper rehearsal remains open in [issue #6](https://github.com/JustDust60/ec-games/issues/6).

## Problem Statement

A teacher has 45 minutes to run two paper-input simulation games for six teams. Entering sheets, correcting recognition, starting runs, switching games, and explaining demonstrations must be fast. Children need to see their own simulation and understandable Russian labels. The existing printed DB-2 sheets cannot change.

The teacher uses one M1 Pro Mac and one classroom display, with a phone for photographing sheets. Internet access may be unreliable. The teacher will record winners manually and does not need a tournament scoreboard.

## Solution

Provide one local Rust application serving a lightweight, bundled TypeScript interface. The main screen shows six independent team runners. Each team also has a dedicated view that can open in its own window. The phone opens a capture/upload page and sends a whole-sheet photo to the Mac. A recognized draft appears immediately in the corresponding runner; the teacher can change cells or choices there and press one Start button to confirm and run it.

Calculate scores independently of animation and display each run's results automatically when it completes. Give the teacher simple controls for Life, bats, and separate unscored demos. Bundle assets and model weights after setup so normal use needs no internet or cloud inference. Preserve manual entry and graphical editing throughout.

## User Stories

1. As the teacher, I want one local launch command so I can prepare the classroom quickly.
2. As the teacher, I want the six teams visible together so I can operate without repeatedly changing tabs.
3. As a team, I want my own labeled runner so I can follow my simulation independently.
4. As the teacher, I want to open a dedicated team view when a larger view is helpful.
5. As the teacher, I want to switch between Life, bats, and demos without starting another application.
6. As the teacher, I want to choose the current classroom group so inputs go to the correct session.
7. As the teacher, I want to photograph a whole sheet on my phone and see an upload/progress result there.
8. As the teacher, I want the sheet's marked team and attempt read separately from its static template QR.
9. As the teacher, I want a photo draft to appear in the matching runner immediately, without a separate import workflow.
10. As the teacher, I want an unreadable team choice reported explicitly instead of being assigned to another team.
11. As the teacher, I want to select the form type and orientation manually if its QR cannot be read.
12. As the teacher, I want an unknown QR version rejected rather than interpreted using the wrong geometry.
13. As the teacher, I want uncertain cells and choices highlighted for a quick correction.
14. As the teacher, I want to fill or clear Life cells directly in the runner preview.
15. As the teacher, I want to correct team, attempt, mutation, or selection choices before starting.
16. As the teacher, I want one Start action to validate, confirm, and immediately run that team.
17. As the teacher, I want invalid input to leave the attempt available.
18. As the teacher, I want duplicate scans, request retries, and repeated button presses to avoid creating a second run.
19. As the teacher, I want concise keyboard input and Life presets when camera capture is unavailable.
20. As a team, I want Life to follow the printed rules beyond the starting 8×8 area.
21. As a team, I want the peak, first peak generation, exact Pulse period, and whole-pattern travel score displayed correctly.
22. As a team, I want bats to use the printed mutation and selection choices with identical shared starting conditions.
23. As a team, I want all three bats repeat results and their median displayed clearly.
24. As the teacher, I want six calculations and camera imports to keep the interface responsive.
25. As the teacher, I want a background or temporarily disconnected team window to reconnect to its actual run and result.
26. As the teacher, I want playback speed, pause, and replay to affect animation without changing scores.
27. As the teacher, I want short normal playback rather than watching every tick of all three full evolution runs.
28. As the teacher, I want to select a bats repeat for detailed replay, with the median repeat selected initially.
29. As the teacher, I want the current runner state and duplicate protection to recover after a normal restart.
30. As the teacher, I want to record winners myself without using a tournament-management interface.
31. As the presenter, I want Life demos to advance and go back one annotated stage at a time.
32. As a child, I want simple Russian captions and arrows showing which Life cells appear, disappear, or move.
33. As the teacher, I want P1–P6 available before play and P7–P8 reserved for a clearly separate free-play section.
34. As the presenter, I want one genuinely evolved successful bats example with a separate demonstration seed.
35. As a child, I want to see that inherited movement plans change between generations, rather than a bat learning during its own flight.
36. As the teacher, I want demos and replays to leave normal attempts and results untouched.
37. As the teacher, I want all fonts, scripts, icons, models, and demos available offline after initial setup.
38. As the teacher, I want private Tailscale HTTPS and a same-network/hotspot upload option instead of a public website.
39. As the developer, I want to evaluate an existing lightweight checkbox model before building a new network.
40. As the developer, I want reproducible synthetic sheets and crop labels for evaluation and any needed training.
41. As the developer, I want explicit train/validation/test split isolation and a separate real-photo evaluation.
42. As the developer, I want an optional offline training/export command if existing weights need adaptation.
43. As the teacher, I want friendly simple bats and castle visuals that remain readable across six panels.
44. As the maintainer, I want English code and technical documentation while every game-facing message stays in Russian.

## Implementation Decisions

### Runtime and interface

- Use a single Rust server with bounded CPU work and a static TypeScript/Canvas frontend. Use a small build tool rather than a second Node/Next.js runtime. Node is a development/build dependency only.
- Bundle all runtime frontend assets locally. Use system fonts with Cyrillic coverage or included licensed fonts; avoid external fonts and CDNs.
- Keep authoritative simulation, validation, state, and scoring in Rust. Browser animation callbacks never determine a result.
- Provide a teacher overview, dedicated team routes, a phone capture route, and demo mode. Keep the overview's six runners visible together; do not depend on six physical display outputs.
- Phone upload produces a draft, never a started attempt. Show drafts immediately through a small state-update channel; periodically resynchronize state after reconnecting.
- A preview retains the active group, form type, detected team/attempt, editable values, quality flags, and source draft identity. Missing/conflicting identity remains unassigned until corrected.
- One Start action confirms the displayed draft, validates it, protects its submission identity, and immediately starts the matching runner. There is no coordinated batch queue.
- Keep the existing fast-input grammar, case and whitespace tolerance, coordinate orientation, and P1–P8 preset parity. Manual and graphical inputs produce the same typed submission as scans.
- Store only what is needed for last-run recovery, replay, and duplicate confirmation protection in a local transactional store. Do not add tournament rankings, winner aggregation, or manual-score forms.
- Show clear Russian errors and status messages. Keep technical diagnostics in English logs, outside the children-facing view.

### Life

- Use B3/S23 with simultaneous updates and an effectively unbounded dead background. The 8×8 paper grid is the seed area only; never wrap or clip growth to it.
- Accept one to twelve distinct initial live cells; reject out-of-range or conflicting input without consuming an attempt. Support three attempts per team/session.
- Calculate generations zero through forty and retain their actual states for animation.
- Peak is the maximum population over that inclusive range; record the first generation achieving it.
- Pulse is the least period of an exact full-state cycle observed within the range, including a cycle reached after a transient; require a period greater than one. Stable and empty states do not earn Pulse. A translated shape cycle is not an absolute-position repeat.
- Travel requires the complete nonempty generation-forty set to equal the initial set under one nonzero translation. Score the larger absolute displacement coordinate. A fragment with debris is ineligible.
- Keep the existing preset cells and independently checked example metrics. Use fixed world coordinates when showing motion and explain the displacement with an arrow in demos.

### Bats

- Preserve eighty individuals, sixty evaluated generations, up to 120 movements per individual, three shared fixed repeat seeds, and two attempts.
- Use a finite movement sequence as the inherited genome. No neural controller or individual in-flight learning is involved in this game.
- Use a small fixed obstacle course and integer/discrete movement with explicit collision, arrival, and bounds rules. A movement must not tunnel through a wall.
- Use one shared crossover algorithm and uniform parent sampling from the ranked eligible pool. Parent-pool sizes remain forty, twenty, and eight. Keep one unchanged elite.
- Mutation replaces each selected gene with a different legal movement with probability one, five, or twenty percent. The replacement cannot equal the previous movement.
- Start every repeat from scratch. Each competition seed produces the same initial population/course for every team and parameter combination. Use a pinned deterministic generator, stable tie ordering, and versioned simulation configuration.
- Count the initial evaluated population as generation one; use fifty-nine reproduction transitions to obtain sixty evaluated generations.
- Rank arrivals above non-arrivals. Shape non-arrival fitness by traversable progress around the wall rather than distance through it. Arrival counts, not fitness, determine the displayed score.
- Freeze an arrived bat and count it once. The public result is three final-generation arrival counts and their median.
- Permit both parameters to change on the second attempt. Do not continue a previous population.
- Calibrate all nine parameter combinations against the three competition seeds and additional development seeds. Avoid a course on which every setting always fails or always saturates. Do not promise a winning code.
- Separate fast calculation from normal 30–45-second generation-overview playback. Retain actual trajectories for selected generation/seed replays. Show all three counts, initially replay the median-result repeat, and allow another repeat to be selected.

### Scanning and neural inference

- Use the exact printed template payloads and required geometry; the QR is not a sheet/team identifier. Decode orientation metadata and canonical page orientation before reading fields.
- Locate the four registration targets, rectify the page, and extract the known field regions. Validate registration against more than the four fitted centers. Recoverable image-quality problems require a correction/rescan rather than a fabricated confident result.
- Evaluate the existing SmallOMRNet ONNX checkbox classifier first, using its verified artifact, preprocessing, and actual output activation. Keep model inference entirely local. Retain required license/provenance information and pin the artifact checksum.
- Compare it with simple optical mark measurements on identical fixtures. The connected Life grid, faint pencil, partial erasures, border effects, and neighboring marks require explicit evaluation. Do not assume an isolated-checkbox model already solves them.
- Use uncertainty thresholds and independent whole-sheet validation. Multiple or missing option marks require editing. Never infer a team or attempt silently from an invalid selection.
- Keep a model session warm and bound image resolution, field batches, upload size, and CPU concurrency. Report end-to-end and neural-only timings separately.
- Support common phone image formats through a documented capture path. Verify the actual phone/browser rather than claiming universal camera support.

### Synthetic data and optional training

- Build generated copies from unchanged local form rasters and the authoritative field geometry. Never alter the original PDF files.
- Generate legal and illegal whole-sheet inputs plus crop-level labels. Include fills, checks, crosses, scribbles, weak marks, erasures, border contact, and difficult blanks.
- Vary perspective, rotation, paper/background texture, exposure, local shadows, blur, noise, compression, cropping, and target occlusion. Some cases are intentionally unreadable and must carry rejection/ambiguity expectations.
- Split base examples, mark-style families, backgrounds, and generator seeds before augmentation. Keep related crops in the same split and version the generator/manifest.
- Evaluate existing weights first. Supply optional offline Python fine-tuning/export only if adaptation is useful; do not make Python a runtime server dependency.
- Verify exported-output parity against the training runtime. Report complete-sheet reconstruction, identity mistakes, ambiguity/correction burden, and real-photo cases in addition to per-field accuracy.
- Reserve untouched real photos for evaluation; clearly distinguish calibration/training examples. A small real set supports a limited case report, not a broad accuracy claim.

### Demos and visual presentation

- Keep all demos explicitly separate and unscored. They do not consume attempts, modify current runs, or introduce mandatory classroom questions.
- Provide Next, Back, keyboard/clicker navigation, and replay for P1–P6. Reveal P7–P8 only through the free-play section.
- Use the actual Life engine's states. Highlight births, disappearances, repeat cycles, and displacement with short original Russian captions and arrows; pair color with outlines/shapes.
- Save one successful, genuinely evolved bats demonstration with a noncompetition seed. Show initial flights, selected parents, inherited/changed movements, and later success without presenting a guaranteed winning setting.
- Use clear original or appropriately licensed bat silhouettes, simple wing motion, an obstacle/castle scene, and restrained trails. Keep labels and controls readable in the six-panel overview.

### Offline and phone transport

- Normal Mac startup, games, inference, demos, manual editing, state recovery, and local image import must work without internet and without Tailscale.
- Offer private Tailscale HTTPS for phone transfer and an explicit shared-LAN/hotspot upload mode. Do not use public Funnel hosting.
- Provide native photo/file capture/upload as a practical phone path. A custom live camera view requires a trusted HTTPS origin; encrypted Tailscale IP traffic alone does not satisfy browser secure-context rules.
- Do not assume a new Tailscale connection works without internet. Rehearse the actual phone path and local fallback before the session.
- Keep local teacher materials outside static web serving. Do not send photographs to cloud inference.

## Testing Decisions

Confirmed in discovery Q10. Tests will verify observable behavior through public interfaces and independent known examples, not private implementation structure. Follow one failing behavior test → minimal implementation → passing test for each slice.

The proposed automated seams are the application HTTP interface; synthetic-data/model-tool command-line interfaces; and the browser's real user flows. Use the real engine, scanner, router, and a temporary local store. Do not mock internal modules. There are no existing tests in this empty project to reuse.

Coverage includes known Life preset results and edge cases, deterministic bats constraints/results, input/scan equivalence, invalid/unknown QR handling, duplicate confirmations, six independent runner state, restart recovery, synthetic split isolation, model preprocessing/output parity, edit-before-start, and demo controls.

Acceptance also requires an actual release-build workload on this Mac, background-window checks, no-internet startup/recovery, six visible replays alongside photo processing, and a real-phone/real-sheet rehearsal. A synthetic fixture or neural microbenchmark cannot substitute for that rehearsal. Any missing real-photo check must remain explicitly unverified.

## Out of Scope

- Tournament leaderboards, automatic winner tracking, cumulative best-score administration, and mandatory result copying.
- Six direct external monitor outputs from this Mac.
- Cloud inference, a public website, accounts, and remote multi-teacher administration.
- Arbitrary handwritten OCR, altered printed sheets, or changed DB-2 numerical settings.
- Large game engines, complex 3D scenes, or a Node runtime for serving the finished interface without a demonstrated need.
- A guarantee of recognition accuracy before real-sheet evaluation or a guarantee that one mutation/selection code wins.
- Mandatory teaching quizzes, predictions, written explanations, or debrief forms.

## Further Notes

The latest discovery answers override the original brief's tournament-recordkeeping requirements and the earlier batch-queue recommendation. The 45-minute session and rapid teacher operation guide the interface and default playback choices.

Model adoption is conditional on task fit and its license. Record actual measured latency, artifact size, and correction cases instead of treating model-card claims as achieved performance. Initial setup may fetch pinned dependencies and weights; normal classroom use must not fetch them.

The first real photographs are expected during the next preparation day. Complete all synthetic plumbing and local runtime checks beforehand, then use those photographs for the stated limited validation and necessary calibration.
