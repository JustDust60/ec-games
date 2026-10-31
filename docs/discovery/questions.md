# Design questions

**Current work: implementation authorized.** Rounds 4 and 5 are answered. Follow the [agreed prototype specification](../specs/procedural-bats-prototype.md). The teacher trial still precedes paper/scanner changes.

Edit this file in place. Check one option per question or write an answer in your own words. You can add constraints under any question. Leave unanswered questions blank; they will not be treated as approval.

Each round records its decision frontier at that time. Revision 3 is implemented. Rounds 4–5 reopen the controller/parameter/map design; blank follow-up answers are not approval to implement a particular design. Existing confirmed HTTP/browser/model-CLI test boundaries carry forward.

## Already agreed

- Use GitHub Issues in `JustDust60/ec-games`.
- Create `AGENTS.md` for repository instructions.
- Use English for our conversation, code, comments, and technical documentation.
- Use simple Russian for all game UI and demo captions, suitable for children who speak Russian as an additional language.
- Prefer lightweight, efficient Rust/C implementation and existing components where they fit.
- Prefer an existing lightweight neural solution if one actually fits the form-recognition task. Generate synthetic data for training and scanner validation; a few real examples may be available on October 30, but a large real training set will not be available.
- Keep game operation, model inference, assets, and stored results local and usable offline. Phone-to-Mac transfer may use networking; Tailscale is an option.
- Preserve the current DB-2 forms during the new prototype and teacher trial. Round 4 reopens bats form redesign afterward and asks whether numerical budgets may change. The phone scanner must retain an editable preview and explicit teacher confirmation.
- Keep keyboard and graphical input usable independently of the camera/model.

## Q1 — How will the six teams see the game?

**Recommendation:** one large classroom screen or projector showing a 2 × 3 overview, with a dedicated team view available in a separate window when needed.

- [X] **A — Recommended:** one classroom screen/projector; six team panels and optional separate team windows.
- [ ] **B:** six separate devices, each opening its team's view in a browser, plus the teacher's overview.
- [ ] **C:** six physical monitors connected to the Mac.
- [ ] **D:** another arrangement; describe it below.

**Answer / equipment available:**

Note: six windows and six physical monitor outputs are different requirements. The M1 Pro supports up to two external displays natively; see the [Apple hardware specification](https://support.apple.com/en-us/111902).

## Q2 — When should a scored round start?

**Recommendation:** collect and confirm the six sheets first, then start the six team simulations together. Also allow an individual confirmed attempt to start independently when needed. A duplicate scan must never rerun a registered attempt automatically.

- [ ] **A — Recommended:** queue confirmed attempts, start the round together, retain an individual-start control.
- [X] **B:** each team starts as soon as the teacher confirms its sheet.
- [ ] **C:** another round flow; describe it below.

**Answer / exceptions:**
Each team should have their own dedicated runner window essentially, but it should run as soon as we import the solution for speed's sake, the lesson is only 45 minutes overall. Speed is a huge priority for everything.

## Q3 — Where is Rust/C required?

**Recommendation:** Rust for the authoritative simulation engine, server, persistence, and scanner integration; a small browser JavaScript layer for camera controls and rendering; Python only for offline model training/export. Bundle all browser assets locally.

- [X] **A — Recommended:** Rust runtime, minimal browser JavaScript, offline Python training/export.
- [ ] **B:** native Rust/C desktop UI, a minimal browser page only for the phone, offline Python training/export.
- [ ] **C:** Rust/C for everything, including training tools; accept the narrower library choices.
- [ ] **D:** another boundary; describe it below.

**Answer / language constraints:**
I'd do rendering out of browser maybe ... or not. But if we're doing a frontend kind of webapp approach, use NextJS, or maybe some more light-weight TypeScript way of doing it - once again speed, light-weightness, efficiency

## Q4 — What should the demos reveal?

**Recommendation:** keep demos separate from scored attempts. Cover the six patterns on the children's reference sheet (P1–P6) with Next/Back controls, simple Russian captions, arrows, and highlights for cells appearing, disappearing, and moving. Save P7–P8 for after scoring. Show one successful bats evolution using a separate demo seed, with short annotated stages and replay; this does not promise a universally winning parameter choice.

- [X] **A — Recommended:** P1–P6 before play; P7–P8 after scoring; a separate annotated bats demo.
- [ ] **B:** all eight Life patterns may be shown before scoring; a separate annotated bats demo.
- [ ] **C:** a shorter Life selection; list the patterns below.
- [ ] **D:** another demo sequence; describe it below.

**Answer / approximate demo duration:**
Scoring shouldn't be a separate step though, each simulation should show scores on all of the tasks as it finishes running, and we need a way to toggle between demo, game of life, bats, but we don't need to keep track of scores - I can do that manually

## Q5 — Where should the teacher review and confirm a photo?

**Recommendation:** on the phone: take the photo, edit uncertain cells or choices, check the active group/team/attempt, then confirm. The Mac receives the confirmed attempt and queues or runs it according to Q2. Keep the same editing and manual-entry controls on the Mac.

- [ ] **A — Recommended:** capture, review, correct, and confirm on the phone.
- [X] **B:** capture on the phone; review, correct, and confirm on the Mac.
- [ ] **C:** support both flows with an explicit choice.

**Answer / phone model and browser, if known:**
Ehhh, it should really be, take a pic - pattern appears in the according window (and we need to be displaying 6 windows at once), single button press for that window simulation starts to run (and clickable fill/unfill edits right in that same window if it's wrong, but we should aim for that not to be the case) because once again - speed, speed, speed

## Q6 — What network will be available in the classroom?

**Recommendation:** support phone-to-Mac transfer on a shared local network or hotspot, with private Tailscale HTTPS available when appropriate. The game and stored attempts should work without internet. Do not rely exclusively on a new Tailscale connection succeeding during an internet outage.

- [X] **A — Recommended:** the phone and Mac can share Wi-Fi or a hotspot; include a local-transfer fallback.
- [ ] **B:** they will be on different networks; plan around Tailscale and available internet for transfer.
- [ ] **C:** network conditions are uncertain; reliable Mac-only manual input is the rehearsal fallback.

**Answer / known Wi-Fi restrictions / hotspot availability:**
We should have wi-fi, but might have to use hotspot, both devices have tailscale, though, so we can use that as a way to connect them to the same virtual network

## Q7 — Approve the repository setup draft?

The full proposed contents of `AGENTS.md`, `docs/agents/issue-tracker.md`, and `docs/agents/domain.md` are in [agent-setup-draft.md](agent-setup-draft.md). This approval covers repository configuration only. The implementation design and test boundaries still need their own answers.

- [X] **A — Recommended:** approve the draft and write the three configuration files.
- [ ] **B:** approve with the edits listed below (or edit the draft directly).
- [ ] **C:** hold the setup until we discuss the changes below.

**Answer / edits:**

The [setup skill](/Users/melikhov/.agents/skills/setup-matt-pocock-skills/SKILL.md) explicitly requires: “Show the user a draft” and “Let them edit before writing.” This is the reason for this configuration approval.

## Q8 — How long should the scored animations take?

**Recommendation:** approximately 30 seconds for a 40-step Life attempt and 30–45 seconds for a bats overview, with pause, speed, and detailed replay controls. For bats, calculate all three starts, show all three arrival counts and the median, and initially replay the start whose result is the median. The teacher can select either of the other starts. Computation and scoring must be independent of playback speed.

- [X] **A — Recommended:** short scored animations and selectable detail as described.
- [ ] **B:** faster rounds; show results promptly and play animations only on request.
- [ ] **C:** longer continuous playback; specify the desired duration below.
- [ ] **D:** another presentation; describe it below.

**Answer / preferred Life and bats durations:**

## Q9 — What did “find some nice” for the bats refer to?

**Recommendation:** a clear 2D castle/exit scene, friendly bat silhouettes with simple wing animation and optional flight trails, large readable Russian labels, and arrows in demo mode. Use original or suitably licensed local assets. Avoid visual clutter across six team views.

- [X] **A — Recommended:** this simple visual style; the missing phrase referred to artwork/animation.
- [ ] **B:** I meant finding existing bats/evolution demos or simulation code to build on; the proposed visual style is fine.
- [ ] **C:** I want a different visual style; describe references below.
- [ ] **D:** I meant something else; complete the request below.

**Answer / visual references / missing phrase:**

## Additional constraints or corrections

Write any other decisions here.

## Round 1 outcome

Answers above, including free-text corrections, are accepted. The user's instruction to proceed confirms shared understanding of this round. In particular:

- Show six team runners together; allow a dedicated window for each runner.
- Import a phone photo into its matching runner immediately. Keep edit controls and one Start button in that same runner; Start confirms and runs immediately, without a batch queue.
- Use a small TypeScript browser frontend with the Rust runtime. Next.js was offered as one possibility, not a requirement; a bundled static TypeScript frontend avoids a second application server.
- Display the result of every simulation as it finishes. Do not build a tournament scoreboard or require a separate scoring step; the teacher records winners manually.
- Keep short, adjustable animations and separate click-through demos. Reserve P7–P8 until free play.
- Use the shared Wi-Fi/hotspot or existing Tailscale connection for phone transfer; local computation remains offline.
- Apply the approved repository configuration, adjusted to these answers.

## Q10 — Confirm the test seams for TDD

**Recommendation:** put automated behavior tests at the following public interfaces, using real implementations and independent expected examples. Do not test private functions or mock our own modules.

1. **Application HTTP interface**, used by the real TypeScript client: preview keyboard/graphical/photo input, retrieve the six runner states, confirm/start an attempt, retrieve its result/replay, and reconnect after a restart. This exercises parsing, Life/evolution rules and scores, scan-to-input translation, duplicate protection, and minimal runner recovery through one high seam. It does not prove camera quality on real paper or browser layout.
2. **Synthetic-data and model-tool command-line interfaces**: generate a reproducible labeled dataset and evaluate/export a local model. Check known labels and geometry against independent examples, split isolation, and exported-output parity. This catches broken data/tool plumbing; synthetic metrics do not prove real-photo accuracy.
3. **Browser user interface**, through a running local app: six independent visible runners, edit-before-start, mode switching, result presentation, and click-through demo controls. This catches integration/rendering failures. Actual phone capture, classroom projection, and a rehearsal with real sheets remain manual acceptance checks.

The draft specification and task graph will be in `docs/specs/db2-system.md` and `docs/specs/implementation-plan.md`. The existing project has no prior tests to reuse.

- [X] **A — Recommended:** approve these test seams and proceed with specification publication and TDD implementation.
- [ ] **B:** approve with the edits written below.
- [ ] **C:** use different seams; describe them below.

**Answer / edits:**

This question is required by the [TDD skill](/Users/melikhov/.agents/skills/tdd/SKILL.md): “No test is written at an unconfirmed seam.” The [to-spec skill](/Users/melikhov/.agents/skills/to-spec/SKILL.md) also says to check the seams with the user before publishing. Setup, source research, model evaluation, and preparation of the draft can continue while this answer is pending.

**Confirmation recorded:** the user's explicit instruction “Answered, go ahead” confirms proceeding with the proposed seams. No additional edits were supplied in the file.

## Round 2

The app remains stopped. Answer here by checking an option or writing a different choice. **A is the recommendation in every question.** You can accept all A choices and note only exceptions. Blank answers are not decisions.

### Confirmed changes — no need to approve again

- Unlimited intentional runs. Remove attempt numbers/limits, Pi1/Pi2 groups, saved state, and restart recovery. The teacher chooses and records the three scored runs manually.
- Keep per-run goal calculations. Results should be much larger and colorful.
- Replace the single bats obstacle with a simple labyrinth and a Halloween castle scene using locally bundled assets.
- Give simulation panes the desktop space. Remove branding, repeated instructions, and unnecessary permanent controls. Panes must expand.
- Life needs an unbounded editor/view and an endless-run option. The underlying Life rules already use unbounded coordinates; editor, camera, and duration need changes.
- Demos need looping and an obvious way to choose advanced patterns. Keep useful explanation arrows/text in demos.
- English conversation/code/docs, simple Russian product text, Rust runtime, small TypeScript frontend, offline operation, phone scanning and Mac-side edit/Start remain in scope.
- Existing printed forms stay unchanged; their attempt boxes become irrelevant. Team identification still routes a scan to the right pane.
- The previously confirmed HTTP, tool-CLI, and browser test interfaces carry forward. Tests for obsolete bookkeeping will be replaced with unlimited-run/transient-state checks; this is not another test-permission gate.
- You still want to launch the app yourself. We will build and test using temporary servers, then leave the main app stopped.

Research: [interface critique and references](../research/revision-2-interface.md), [free castle/bat assets](../research/revision-2-assets.md), [Life/maze behavior and feasibility](../research/revision-2-simulations.md).

### ❓ Q11 — How should panes fill and expand?

➡️ **Recommended: six equal edge-to-edge panes (3×2), thin separators, no card padding/header/footer rows. Expand one pane inside the same window; “Все 6” restores the grid. Other runners keep operating. Browser fullscreen is a separate explicit control.**

- [X] **A — Recommended:** equal six-pane wall; one pane can fill the whole viewport.
- [ ] **B:** expand one pane but keep five small live thumbnails visible.
- [ ] **C:** choose 1/2/4/6 visible panes and automatically divide all space between them.

**Answer / target screen resolution, if known:**
Also like dragging and expanding one of the windows maybe should downsize the other ones

### ❓ Q12 — Where should operator controls live?

➡️ **Recommended: a compact floating “Управление” trigger opens a drawer for game choice, import, text input, and settings. Each pane keeps its number/expand affordance and only its relevant primary action (Start, pause, or rerun). No permanent instruction copy.**

- [] **A — Recommended:** operator drawer plus contextual controls over the same display.
- [ ] **B:** a very small toolbar stays visible; less-used controls open a drawer.
- [X] **C:** a separate teacher-control window on the Mac and a clean projected wall on an extended display.

**Answer / controls that must always be visible:**
I like option C with separate pages and routing basically

### ❓ Q13 — When and where should the big results appear?

➡️ **Recommended: at the end of that pane's visual playback, place large colored goal numbers across its top, with short Russian labels and the final scene underneath. Keep them until the next run. Provide a way to jump to the result immediately. Life shows all three goals; bats shows its arrival median.**

- [X] **A — Recommended:** per-pane results after playback finishes; hold until the next run.
- [ ] **B:** per-pane results as soon as calculation finishes, while playback continues.
- [ ] **C:** a shared results strip at the top of the entire desktop; describe its contents below.

**Answer / labels or timing changes:**

### ❓ Q14 — What sort of labyrinth?

➡️ **Recommended: one shared fixed castle labyrinth with broad passages and two or three clear alternating turns. Calibrate it so evolution visibly improves and some settings produce escapes within the current 80 bats / 60 generations / 120 movements. Keep the same map for everyone.**

Research confirms candidate two/three-gate routes fit in 37/45 movements; that proves reachability, not that evolution will solve them. Calibration comes after choosing the task.

- [X] **A — Recommended:** one readable medium labyrinth with a few turns.
- [ ] **B:** one harder labyrinth with branches and dead ends; occasional no-escape runs are acceptable.
- [ ] **C:** two or three selectable labyrinths/difficulties, with one shared choice for all teams.

**Answer / how challenging should it feel?:**
If you think it could train reasonably quickly, maybe procedurally generated labyrinths with some simple rules could be cool as well

### ❓ Q15 — Which Halloween art direction?

➡️ **Recommended: dark pixel-art stone castle using [0x72 DungeonTileset II](https://0x72.itch.io/dungeontileset-ii), animated warm-orange torches, clearly visible purple/bright bats, and restrained Halloween accents. Selected assets will be bundled locally with provenance.**

- [X] **A — Recommended:** dark castle pixel art, animated wings/flames, friendly-spooky mood.
- [ ] **B:** brighter, friendlier [Kenney Tiny Dungeon](https://kenney.nl/assets/tiny-dungeon) style with the same animations.
- [ ] **C:** crisp illustrated/vector art instead of pixel art; describe a reference below.

**Answer / palette or visual reference:**


### ❓ Q16 — How should finite and endless Life runs work?

➡️ **Recommended: a simple “40 шагов / Без конца” choice. The normal run finishes at 40 with the existing goal scores. Endless mode evolves the actual world until stopped; its displayed population/peak are for free play, not a 40-step competition result. Pause, reset to the seed, and stop remain available.**

- [X] **A — Recommended:** fixed 40-step runs plus a separate endless option.
- [ ] **B:** an editable finite step limit (40 by default) plus endless mode.
- [ ] **C:** start with 40 steps and offer “Продолжить” to continue that same world indefinitely.

**Answer / what numbers should endless mode show?:**

### ❓ Q17 — Should software enforce the 12-cell starting limit?

➡️ **Recommended: remove that software cap and allow painting anywhere in the unbounded editor. Printed scans still cover their existing 8×8 area. You enforce any competition seed rules manually; large presets also work for free exploration.**

- [ ] **A — Recommended:** no 12-cell software limit; unbounded manual placement and larger presets.
- [X] **B:** keep 1–12 cells within the paper area for 40-step runs; allow larger/unbounded seeds in endless/free mode.

**Answer / starting-pattern restrictions:**

### ❓ Q18 — How should the Life camera follow the world?

➡️ **Recommended: fit the finite 40-step run to a stable view. In endless mode, keep a readable zoom and let the teacher pan/zoom, with a clear fit-to-pattern control. Cells continue evolving outside the viewport. This keeps a glider gun readable as emitted gliders travel far away.**

- [X] **A — Recommended:** stable fit for finite runs; manual pan/zoom plus Fit in endless mode.
- [ ] **B:** always auto-fit all living cells, accepting that spreading patterns become smaller.
- [ ] **C:** automatically follow the moving pattern, with manual pan/zoom override.

**Answer / preferred mouse or trackpad gestures:**
If all active cells are exiting the viewport, however I'd have the pan follow their "center of mass" essentially

### ❓ Q19 — What should a looping demo do?

➡️ **Recommended: the current annotated example fills the window; Play advances its explanatory stages every ~2 seconds, pauses briefly at the end, then repeats while Loop is enabled. Manual Next/Back pauses autoplay. Bats loops its genuine example; Life's real endless evolution is the separate mode in Q16.**

- [ ] **A — Recommended:** repeat the currently chosen annotated example.
- [ ] **B:** automatically cycle a chosen playlist of examples, then repeat it.
- [ ] **C:** show six examples simultaneously in the pane wall, each looping, with individual expansion.
- [ ] **D:** provide both a focused annotated loop and a six-example gallery; describe priorities below.

**Answer / automatic pace / captions:**
For each of the exampels there should be a button I could press for it to start cycling through the animations relatively quickly so that kids can see it in motion

### ❓ Q20 — Which advanced patterns should be easy to find?

➡️ **Recommended: a clearly labeled “Узоры” picker showing all available patterns, with obvious basic/advanced sections. Include P7/P8 and add Pulsar, pentadecathlon, Acorn, Diehard, and the Gosper glider gun. No hidden “Свободная игра” reveal link.**

These add a larger oscillator, a 15-step cycle, long-lived changing seeds, and a continuously emitting gun. Some exceed the original paper dimensions/cell cap; Q17 settles their use as normal inputs.

- [X] **A — Recommended:** existing eight plus these five advanced examples.
- [ ] **B:** existing P1–P8 only, all immediately discoverable.
- [ ] **C:** a smaller/additional selection; name the patterns below.

**Answer / examples you especially want:**
Don't call them "Узоры", call them "Паттерны"

### ❓ Q21 — Should repeated bats settings give the same outcome?

➡️ **Recommended: retain three shared fixed starting seeds for every run and team. Repeating the same settings on the same maze gives the same result; changing settings is directly comparable. Unlimited runs still let teams explore freely.**

- [X] **A — Recommended:** shared fixed starts; identical input is reproducible.
- [ ] **B:** fresh random starts on each run; keep the median of three repeats.
- [ ] **C:** a teacher “new shared starts” control changes the common seed set for everyone.

**Answer / randomness and fairness preferences:**
Let's add a "shuffle seed" button, though

### Next step

After this round, I will synthesize the agreed replacement specification, publish its GitHub task graph, implement it in isolated worktrees with TDD, review it, update the guide, and leave the main app stopped. Research facts are recorded in the linked notes; implementation details that do not change these decisions can be resolved during development.

The [grilling skill](/Users/melikhov/.codex/skills/grilling/SKILL.md) requires: “Do not act on it until the user confirms you have reached a shared understanding.” Your answers and go-ahead supply that confirmation; there is no additional approval round merely for the already-agreed test interfaces.

## Round 3

Research date: 2026-10-30. Check an option or write your answer below each question. **A is recommended throughout.** You can write “all A” and list exceptions. Your existing HTTP/browser/model-CLI test approvals remain valid; this round asks about product behavior rather than permission to test.

### Already settled

- Bats need actual branching routes and dead ends; the current two-gate slalom is insufficient.
- The challenge should distinguish useful parameter choices rather than merely look more complicated.
- Investigate meaningful help/hurt mechanics and additional parameters, preserving the lightweight offline Rust runtime and castle theme.
- Restore the intended older demo experience with a per-example loop button. The exact scope/reference is resolved below.
- Add **Поровну** to the main wall: restore equal columns and rows, return from focus to all six, preserve runs/results/playback/fullscreen. The existing **Все 6** can still return without changing divider sizes. This independent, fully specified feature is being implemented separately; no answer is required for it.
- Unlimited runs, no attempts/groups/persistence, manual scorekeeping, separate teacher/wall pages, and simple Russian UI remain.
- Keep the existing printed forms. Their two bats choices are mutation and parent selection; they cannot encode a new trait automatically. Q25 resolves any additional manual input.
- Baseline simulation budgets remain 80 bats, 60 generations, 120 movements, and three shared repeats unless you explicitly choose a change. Reject/calibrate unsuitable maps rather than quietly raising those budgets.

Research: [maze patterns and mechanics](../research/revision-3-maze-and-mechanics.md), [demo history and wall reset](../research/revision-3-demo-and-layout-history.md). Primary visual references: [Buck's maze gallery](https://www.jamisbuck.org/mazes/), [Growing Tree examples](https://weblog.jamisbuck.org/2011/1/27/maze-generation-growing-tree-algorithm), and [Pullen's maze types](https://www.astrolog.org/labyrnth/algrithm.htm).

### ❓ Q22 — What should “smarter” mean during a flight?

The current bat follows an inherited movement plan. It does not see a wall and decide what to do next; a collision ends its flight. Evolution improves plans **between generations**. Making it sense a dead end and turn around deliberately is a different controller, not just a new maze. The camera-recognition neural network is unrelated.

➡️ **Recommended: keep the genetic movement-plan lesson. Add meaningful wrong branches, detours and resources, and show failed plans improving across generations. A successful inherited plan can include turning back before a collision.**

- [X] **A — Recommended:** better evolved plans and meaningful route choices; preserve the current genetic-game concept.
- [ ] **B:** bats must sense nearby obstacles and react/backtrack during the same flight; discuss a new evolving controller.
- [ ] **C:** the main issue is presentation: make existing progress/failed routes clearer, with only modest rule changes.

**Answer / what would make them feel smarter to you:**

### ❓ Q23 — What sort of branching castle?

All choices include real dead ends. These are layout proposals, not maps already proven to evolve successfully.

➡️ **Recommended: a small, readable castle with a longer safe route, a shorter risky route, and several dead-end side corridors—including a tempting wrong turn near the exit. Generate/filter a family rather than accept arbitrary random mazes. This gives resources in Q24 a useful purpose.**

- [X] **A — Recommended:** forked castle: safe/risky routes, some loops, and several dead ends.
- [ ] **B:** traditional branching maze with one correct route and many wrong branches; broad passages so it remains readable six-up.
- [ ] **C:** a few hand-designed teaching mazes with distinct challenges instead of procedural variants initially.

**Answer / a reference from the linked galleries, if one matches your idea:**

### ❓ Q24 — Which help/hurt system should be added first?

➡️ **Recommended: one energy-and-food system. Movement consumes “Силы”; red rune zones consume extra energy; food restores some once per bat per flight. Food is independent for each bat, so one bat cannot deprive the other 79. Running out of energy stops the bat. Torches stay decorative. No extra score for collecting items: the goal remains getting out.**

An initial prototype could use 100 energy, a 120 cap, normal cost 1, dangerous-ground cost 3, and food restoring 15. These are transparent calibration starting values, not measured final balance. The 120-gene maximum remains. New rules/items are snapshotted per run.

- [X] **A — Recommended:** energy-draining runes plus one-time food; visible energy and exhaustion.
- [ ] **B:** lethal floor traps plus a collectible shield that absorbs one trap hit; no energy system.
- [ ] **C:** first make the branching mazes good; postpone objects/resources to a later iteration.

**Answer / another concrete help-or-hurt interaction you prefer:**
Call it "Голод", though

### ❓ Q25 — Who chooses the extra parameters?

The current paper only has mutation and parent-selection fields. This is a workflow choice; a new parameter must have a real effect and a clear input route.

➡️ **Recommended: keep the children's two paper choices and put shared environment presets on the teacher page: maze difficulty plus resource/hazard strength. If Q24 chooses energy, expose starting energy there too. A few named presets keep setup quick and all teams comparable.**

- [X] **A — Recommended:** teacher-global environment parameters; children keep the two existing paper choices.
- [ ] **B:** also let each team choose one new trait; I will enter it manually on the teacher page. Define the exact tradeoff after Q24.
- [ ] **C:** give teams several additional manual parameters; I accept the extra explanation/input work.

**Answer / which choices should the children themselves experiment with:**
I forgot about the blank inputs, yeah maybe let's not do too many extra parameters then and I can tell kids that this is some extra stuff that they can do, if they so choose (so indeed let's not add too many parameters)

### ❓ Q26 — What should count as solving the harder task?

The raw result is the median number of arrivals out of 80. One arrival and 40 arrivals currently both show a large green number, which can make both feel like “solved”. The new maze still needs genuine calibration; neither extra walls nor a target number proves good difficulty.

➡️ **Recommended: preserve the raw median and add a shared visible target, initially 30/80, adjustable by the teacher. Use the result color to distinguish below-target/partial/target reached. Calibrate normal courses so weak choices fail or get very few out, while good choices show clear improvement and can reach the target. Do not regard one escape as completion. You still decide which runs count.**

- [X] **A — Recommended:** a meaningful escaped-flock target plus the original median; aim for useful failures and substantial success.
- [X] **B:** just finding one escape route should be hard and count as success; make arrivals rare rather than adding a target.
- [ ] **C:** keep only the raw median with no completion threshold; harder routes/resources should create the separation.

**Answer / desired difficulty or target (30 is only the proposed default):**
Either A or B depending how you setup the problem

### ❓ Q27 — Which old demo should return?

These are exact screenshots of the original implementation:

- [Original Life demo](images/revision3-demo-v1-life.png)
- [Original bats demo](images/revision3-demo-v1-bats.png)

Compare the [current Life demo](../images/user-guide-life-demo.png) and [current bats demo](../images/user-guide-bats-demo.png). The examples/stages differ, so use these to identify layout/style rather than compare the simulated result.

The old design had a light sidebar with miniature pattern cards, manual Back/Next/reset, and separate explanations. Bats flights were also slower (about 8 seconds rather than about 2 seconds per repeating scene). The old groups/header in the archived pictures would **not** return. The 13 discoverable patterns, label **Паттерны**, teacher/wall separation and correctness fixes would remain.

➡️ **Recommended: restore the original teaching layout/manual flow for both demos, with one clear button that starts/stops repeated motion of the selected example. Manual steps retain the explanations/arrows. This carries forward your earlier request to press a button and see a chosen example moving; remove the current competing “Авто”/motion/loop-control combination.**

- [X] **A — Recommended:** original teaching presentation for both Life and bats, with a simple per-example motion-loop button.
- [ ] **B:** restore only the bats demonstration; keep the current Life presentation, adding/simplifying its loop button as needed.
- [ ] **C:** keep the current visual layout; I mean restoring the original manual behavior and readable pace, with a loop button.

**Answer / which pictured version or specific feature you meant:**

### ❓ Q28 — Should the bats demo use a simpler teaching map?

Layout and teaching-course difficulty are separate decisions. Currently the demo follows the shared team maze. A harder resource maze could obscure the simple inheritance/selection explanation and require a successful demo for every setup.

➡️ **Recommended: restore a fixed simple teaching course for the five original bats explanation stages, separate from team challenge mazes. Use a genuine evolved successful run. Team maze/seed changes would not rewrite this lesson. Keep the castle artwork while making the route easy to explain.**

- [X] **A — Recommended:** a fixed simple teaching course, like the original single-wall explanation; harder mazes belong to team runs.
- [ ] **B:** demonstrate the currently selected harder team maze and its active mechanics; find a genuine successful demo for that setup.

**Answer / teaching-course or animation-pace preferences:**

### What follows

These are the current independent decisions. Detailed sensing/fitness/trait questions depend on your choices and will only be asked if needed; accepting the recommended preserved-controller package avoids a new controller-design round. Proposed harder maps and resources have not been calibrated yet and are not being implemented before this agreement. The wall-reset task is independent and already fully specified.

After your answers and go-ahead, I will publish the agreed maze/demo specification, implement through isolated worktrees with TDD, calibrate real outcomes, review, update the guide and leave test processes stopped. The [grilling skill](/Users/melikhov/.codex/skills/grilling/SKILL.md) says: “Do not act on it until the user confirms you have reached a shared understanding.” It is why the new maze rules and exact demo restoration wait for this design round; it is not another test-permission request.

## Round 4

**Status: answered; the user says to proceed.** Selected: Q29 A, Q30 B, Q31 A, Q32 B, Q33 A. Checkmarks and written answers below are the source of truth. Round 5 settles the consequences before implementation; these choices concern the prototype rather than the final paper layout.

### Confirmed by your latest request

- Keep the castle presentation and interesting branching levels.
- Reconsider the current fixed movement-plan model; adding controls alone is insufficient.
- Allow more parameter choices with real effects.
- Generate genuinely different problems for which different choices can work best. Rotating/reflection variants and cosmetic wall changes do not establish that.
- Build and test the game prototype first, using editable manual controls. You must be able to run it yourself and assess it before paper redesign proceeds.
- After your trial and agreement on the final choices, redesign the bats sheet and its scanner/template/data pipeline. Evaluate whether the existing mark classifier still works before deciding that new weights are necessary. The simulation controller and paper-recognition NN are separate systems.
- Keep offline Rust operation, six independent runners, English collaboration/docs, simple Russian game UI, no attempts/groups/persistence, and user-controlled launch. Do not start the user-facing app automatically.

### What diagnosis has established

The current installed release reproduces the previous default-start calibration, including 37 arrivals on map 0 for M1/O2. That does **not** establish reliable success for all new starts.

A new real-HTTP sweep found a reproducible counterexample: after five shared-start shuffles, map 0 with normal hunger and target 30 gives medians **0, 15, 29, 0, 0, 3, 0, 0, 0** across all nine choices. No available choice reaches the target. Map 2 has the same issue. Across 270 checked runs, no run reaches all 80. This supports your report of a setup with no passing choice; it does not recover your exact last run because current runs are deliberately transient and the server is stopped.

The current model executes a fixed sequence of directions. It cannot observe a wrong turn, remember a junction and change its action during that flight. A richer controller is a real behavior change, not an extra display setting. The new prototype must validate usable success rates and different useful parameter regions on held-out generated problems; physical reachability alone is insufficient.

Evidence and alternatives: [reproducible current-engine diagnosis](../research/revision-4-current-engine-diagnosis.md), [controller and procedural-map research](../research/revision-4-controller-and-procedural-challenges.md).

### ❓ Q29 — What should “passing” mean in the new prototype?

➡️ **Recommended: keep a visible adjustable flock target and the actual median arrival count. Start calibration around 30/80, but require a broad usable region of choices that reaches it reliably across shared starting populations. Keep some weaker choices and harder problems. Do not quietly lower the target to make a failing setup look solved.**

- [X] **A — Recommended:** a substantial flock reaches the target; retain the median-of-three count. Thirty is a calibration starting point, not a guarantee already achieved by the new model.
- [ ] **B:** one escaped bat is the main achievement; use that as completion and show the count as additional information.
- [ ] **C:** aim for nearly all/all bats to escape; accept that this changes difficulty and required calibration substantially.

**Answer / desired success rate or target:**

**Optional diagnosis detail:** in the runs you tried, did no bats escape, did some escape but miss the target, or did they fail to follow the path in the animation? If you remember the shared maze/start/hunger setup, add it here; this is helpful evidence, not a prerequisite for the redesign.

### ❓ Q30 — What should the children's choices teach?

➡️ **Recommended: keep the genetic-learning lesson. Children choose how learning explores and keeps good solutions; a richer bat controller can sense/remember without requiring children to understand neural-network layers. Exact choices will be selected after controller research and calibration.**

- [ ] **A — Recommended:** evolution/learning settings, such as how often/how strongly candidate solutions change, selection pressure and preserving variety. Use simple child-facing names and short explanations.
- [X] **B:** a mixture of learning settings and visible bat abilities/behavior, such as sensing or caution, with explicit costs so larger values are not free advantages.
- [ ] **C:** primarily visible bat abilities/strategies; evolution runs behind the scenes and technical learning settings stay teacher-only.

**Answer / what you want a child to reason about when comparing mazes:**

### ❓ Q31 — How many choices should the first hands-on prototype expose?

➡️ **Recommended: four meaningful team choices with three named levels each, keeping exact numerical values inspectable by the teacher. That gives 81 combinations without requiring children to manage a large settings panel. The prototype remains manual; the paper subset is decided only after your trial.**

- [X] **A — Recommended:** four choices × three levels; keep the main teacher editor compact.
- [ ] **B:** up to six choices × three levels, with advanced choices in a disclosure; accept the larger 729-combination search space.
- [ ] **C:** first explore several expert controls in the teacher prototype, then choose a smaller child-facing subset from measured usefulness and your trial.

**Answer / your preferred upper limit:**

### ❓ Q32 — How should generated problems be shared fairly?

➡️ **Recommended: generate one seeded problem for all six teams, show it before choices are submitted, and use the same evaluation starts for comparisons. You generate the next shared problem when ready. Rotate among genuinely different challenge families, and verify that parameter rankings change across families rather than declaring every random seed educationally useful.**

- [ ] **A — Recommended:** one common visible generated problem at a time; a new-problem button changes it for future runs, preserving old replays.
- [X] **B:** each team receives a different generated problem; raw arrival counts across teams are not directly comparable without an agreed normalization.
- [ ] **C:** each submission is evaluated on a small common set of problems, with an aggregate result; this emphasizes robust solutions and takes longer to explain/run.

**Answer / when you would change the problem:**

### ❓ Q33 — May the original simulation budgets change to support the new controller?

The current 80 bats / 60 generations / 120 movements / three repeats are historical defaults. A reactive controller may need different amounts of search and flight time. More population, more generations or longer sight should not be unrestricted free child advantages if we want meaningful tradeoffs.

➡️ **Recommended: let engineering retune the global budgets after measuring the new controller on this Mac, keep compute allowance comparable between team choices, and initially target roughly one second of calculation per team during six-team operation. Retain three shared repeats unless measurement gives a reason to propose otherwise. This is a prototype performance target to test, not a benchmark already achieved.**

- [X] **A — Recommended:** permit measured budget changes under a shared cost/latency allowance; prioritize useful learning and quick classroom operation.
- [ ] **B:** preserve all original numerical budgets strictly; the controller and generator must fit them.
- [ ] **C:** allow several seconds per team (roughly 3–5 seconds) if the richer model and generated problems benefit; keep choices comparable in cost.

**Answer / acceptable wait for a six-team calculation:**

### What follows

These are the current independent decisions. Detailed controller type, sensory information, memory, collision/recovery rules, exact hyperparameters and how to teach their inheritance depend on the answers. They will be resolved before application implementation. Research and reproducible diagnosis can continue now.

After design agreement: publish the prototype specification/task graph, implement with TDD at the already-approved boundaries, test parameter effects on held-out maps/starts, independently review, and provide a launchable trial plus a short Markdown trial checklist. **Your actual trial comes before freezing new paper fields, changing the printed sheets or changing the scanner/model.** Trial notes are manual; this does not add attempt/history persistence to the app.

The [grilling skill](/Users/melikhov/.codex/skills/grilling/SKILL.md) says: “Do not act on it until the user confirms you have reached a shared understanding.” The missing controller/product choices are why implementation waits for answers here. Your instruction to proceed authorizes the ongoing diagnosis/research; it does not answer blank design choices.

## Round 5

**Status: answered; all A selected and the user says to proceed.** The prototype frontier is settled. Exact network size, numeric trait levels and global population/generation/horizon budgets are delegated to measurement without another product-choice round. Existing HTTP/browser/model-CLI test approvals carry forward.

### Already settled by your answers

- A substantial escaped-flock target and the median of three repeats remain; start calibration around 30/80.
- Four three-level team choices combine learning settings with visible abilities/behavior and real costs.
- Each team gets its own generated problem. This replaces the previous common-map rule.
- Engineering may retune global budgets while keeping team choices comparable in computation and aiming for roughly one second per team under six-run operation. This remains an unmeasured target.
- Manual teacher prototype and your hands-on trial come before paper redesign or scanner/model changes.

Research and current-engine diagnosis are complete. A small reactive policy can receive local observations and keep bounded state; a larger fixed movement plan cannot do that. A neural policy is one implementation, and compact evolved rules with memory are another. Neither architecture guarantees learnability within a short run. The [research note](../research/revision-4-controller-and-procedural-challenges.md) records primary sources and limitations.

### ❓ Q34 — What behavior must replace the fixed flight plan?

➡️ **Recommended: bats sense nearby walls, food/danger and their hunger, have a compass pointing toward the exit and limited memory, and can recover from a costly wall bump. They do not receive a shortest route or a prepared winning plan. Evolution improves their inherited controller between generations. Let engineering benchmark a small recurrent neural controller against compact evolved rules and choose the simplest implementation that actually meets the success/speed criteria.**

The same sensor information and physical rules must apply to compared controllers. A bump stays in place, consumes time/hunger, and supplies feedback; it does not silently teleport or grant a free turn. Controller weights/rules stay fixed during one flight, while the bat's memory may change. Exact costs and bounded memory size will be documented after measurement. Map-aware selection guidance, if retained, must be disclosed separately from what a bat can sense.

- [X] **A — Recommended:** require this reactive, bounded-memory/recoverable-bump behavior; delegate the neural-versus-rule implementation to measured results.
- [ ] **B:** require a small evolving recurrent neural controller specifically, with the same sensing/memory/bump behavior; do not substitute a rule controller.
- [ ] **C:** require an explainable evolving rule controller with bounded memory and the same flight behavior; do not add a neural flight model.

**Answer / change the compass, memory or wall-bump behavior if desired:**

### ❓ Q35 — Which four choices should children experiment with?

➡️ **Recommended: two learning choices—Изменения and Родители—and two abilities—Эхо and Темп. Longer-range echo costs more hunger per decision. Faster movement covers more ground before the flight limit but costs more hunger per distance and is harder to maneuver through turns. Slower/shorter sensing therefore has real benefits, rather than merely being worse. Choose three calibrated levels for each; retain inspectable teacher numbers.**

“Изменения” controls a documented mutation schedule/strength; “Родители” controls selection pressure while preserving some diversity. Exact levels are calibration work. Every trait must be reflected in real sensing/movement/resource rules and replay evidence. Faster movement requires checking the complete swept path, including walls/runes/food; it must not jump through walls. Controller computation must remain within the common allowance.

- [X] **A — Recommended:** learning: Изменения + Родители; abilities: Эхо + Темп, with the costs above.
- [ ] **B:** three learning choices (mutation frequency, mutation strength, parent selection) plus one ability (Эхо with hunger cost); no selectable movement pace.

**Answer / preferred child-facing terms or another concrete four-choice set:**

### ❓ Q36 — How should results be interpreted across different team maps?

➡️ **Recommended: keep each map in a calibrated classroom difficulty band, display its raw median out of 80 and the common target, and leave cross-team awards to your manual judgment. Show the map/family/seed in teacher details for reproducibility. Do not invent a normalized leaderboard while the prototype is still being tested.**

Equal difficulty bands help comparison but do not prove two distinct problems equally difficult. A relative score would require a reference policy or baseline distribution, its failure handling and an explanation for the children. It is additional product behavior, not a change that follows automatically from choosing individual maps.

- [X] **A — Recommended:** raw count + common visible target; calibrated difficulty band and manual teacher decisions, without automatic cross-map ranking.
- [ ] **B:** also calculate normalized points against a disclosed per-map reference distribution; settle that formula before implementation.

**Answer / what you want to compare or award between teams:**

### ❓ Q37 — How should genuinely generated maps be admitted for classroom use?

➡️ **Recommended: generate new topology/resource layouts from a seed, then validate both physical feasibility and a usable region of learning/ability choices before offering them as classroom problems. Prepare an initial qualified set offline; additional generation/calibration is an explicit teacher preparation action with visible progress. A team keeps its current map until you replace it. Normal runs stay quick; creating and qualifying new problems may take longer and must be measured.**

This is not a cycle through six hand-coded arrangements. Keep varied families and multiple useful recipes: do not accept maps only because one favorite preset wins. Freeze the generator/parameter choices before held-out evaluation and report failures/rejection rates. Measured reliability across unseen search starts is still not a mathematical guarantee for every random population. Exact acceptance thresholds will be published with the prototype spec and cannot be relaxed silently after failures.

- [X] **A — Recommended:** real seeded generation plus explicit qualification/preparation, with an initial varied qualified pool and further generated problems when requested. Accept preparation time separate from ordinary run time.
- [ ] **B:** only sample from a larger procedurally generated pool qualified before the lesson; keep the classroom app's map changes immediate and defer runtime qualification/new seeds.
- [ ] **C:** generate arbitrary fresh seeds immediately, checking physical feasibility only; accept that an occasional problem may have no attainable flock target within the runtime budget.

**Answer / acceptable preparation delay, desired pool size or regeneration workflow:**

### ❓ Q38 — How should the bats demonstration explain the richer controller?

➡️ **Recommended: preserve the classic manual teaching layout and Повторять button, but make the inheritance example truthful to the new controller. Show what a bat senses/remembers, how two inherited controllers produce a child and how a change affects behavior. Use a fixed simple course and a genuine evolved success, separate from team maps.**

An arrow-per-time-step genome is the current plan model. Showing that diagram as if it were the new reactive controller's genome would be misleading. The exact visual can use colored rule/weight groups and real reproduction metadata without requiring children to read neural-network equations.

- [X] **A — Recommended:** adapt the existing five-stage bats lesson to the actual new controller, keeping its classic presentation and one loop control.
- [ ] **B:** retain the current fixed-plan lesson explicitly labeled as a different/simple model, with the new controller taught separately; accept the additional distinction for children.

**Answer / a teaching point you especially want to keep:**

### Implementation and trial after these answers

After answers and go-ahead, publish the agreed prototype spec/task graph and implement through the existing skill pipeline. Choose numeric settings and the simplest capable controller from a measured pilot, then freeze them before disjoint-map/start evaluation. Tests must check actual trait costs/effects, sensor limits, memory resets, collision/resource ordering, per-team immutable map/settings snapshots, meaningful parameter tradeoffs and existing Life/scanner/demo/wall behavior. Keep the approved real HTTP/browser/model-CLI boundaries.

The trial handoff must include reproducible attainable cases, useful weak choices, and parameter changes that help different problem families; also report difficult cases and actual six-team latency. You then run several cases yourself and record acceptance/corrections. Only afterward do we finalize paper fields, layout, template/QR transition, synthetic training data and any scanner retraining justified by evaluation.

[Zoetrope task/outcome tracking](../resume-checkpoint.md#tasks) follows this same plan. All six proposed outcomes remain unverified until actual evidence supports them; a task's status cannot verify an outcome.

The [grilling skill](/Users/melikhov/.codex/skills/grilling/SKILL.md) requires: “Do not act on it until the user confirms you have reached a shared understanding.” Your Round 4 choices are accepted; the different per-team maps and mixed abilities make these remaining behavior/scoring choices necessary before application implementation.

### Subsequent printshop request, 2026-10-30

The user explicitly requested a new bats blank immediately because their printshop closes in 30 minutes. This advances the paper design ahead of the previously agreed trial-first ordering. It does not reopen the answered four-choice decisions or authorize claims about scanner readiness. The delivered one-page A4 design uses the approved labels, parent pools 40/20/8, six teams, four three-level settings and no attempts/groups/history. Its versioned QR and exact geometry are retained for subsequent scanner work. Use manual entry until that work is validated. Original supplied forms and model weights are preserved.

## Round 6 — reliable defaults, graded scores and stronger bats

**Status: answered by the user.** Q39 A with written minimum three solutions on every presented problem; Q40 A for initial score bands, with the stronger written three-solution minimum also applying to additional assigned levels; Q41 A ideal/C hard limit; Q42 conditional on measured benefit. Do not ask these decisions again. The user reports further failures and requests useful default configurations, ideally one very good result, one middle result and one barely passing result. They permit fixed seeds, require at least one unique level per team and prefer more evolution or smarter evolving controllers over restricting level variety. These directions supersede the old prototype's broad-menu-only acceptance. The current four printed choices and parent counts 40/20/8 are already on paper; preserve them unless explicitly agreed otherwise.

### Facts established before asking

- The four controls initialize to `2222`; there is no complete-recipe preset picker. On the initial six maps/default starts, that recipe scores 80/0/77/75/76/76. Passing recipes in a hidden 81-choice menu did not guarantee the displayed default would pass.
- The user's latest team 2 run is `3332`, repeats 0/0/0; team 3 is `1222`, repeats 0/0/78, median 0. Their failure is real; those live results were inspected read-only.
- Across the bundled 12 maps × 81 recipes × 3 audited triplets, 1,748/2,916 medians are 0 and 1,007 are 70–80. Only 9 are 30–39 and 26 are 40–59. Existing behavior is too bimodal for reliable three-band examples; picking different recipes alone is insufficient.
- The four corridor routes require at least 106/146/117/104 unit moves. At pace 1, the 96-decision flight limit makes them physically impossible. Extra evolution generations alone cannot fix that. Flight time, hunger/resource feasibility and controller capacity need evaluation too.
- All 12 current physical maps are distinct. The 48-map cap is a resident cache limit; it does not limit how many new procedural maps can be generated. The revision must preserve at least six genuinely distinct initial maps and continued generation, rather than shrink to a tiny allowed catalogue.
- Fixed declared RNG starts remain compatible with genuine evolution: all initial controllers are random, reproduction is real, and no winning route/genome or fabricated arrival count is inserted. Extending generations changes the current annealing schedule and invalidates old qualification evidence; fresh calibration is required.

### ❓ Q39 — What should the three “default configurations” mean?

➡️ **Recommended: three verified complete recipes for each level, recorded for the teacher; load a known passing recipe in a fresh team editor. Children still choose the existing four independent settings on paper. Keep the projected wall clean.**

Per-level recipes can differ so that a memorized combination does not win everywhere. They are combinations of the four actual choices, not extra abilities or prepared successful populations. A scanned sheet still overrides them and needs explicit review; never silently fill an uncertain scan from a default.

- [X] **A — Recommended:** per-level teacher benchmarks (good / middle / passing) and a known-passing initial editor; no extra preset buttons on the main display.
- [ ] **B:** three explicit recipe buttons in the teacher's expanded level details, plus the four normal controls. Children still submit four paper choices.
- [ ] **C:** specifically use the obvious `1111`, `2222`, `3333` combinations as the three benchmarks. Their rank may change between levels; changing the available recipes per level is not allowed.

**Answer / what you meant by defaults:**
Yeah, I just want to ensure that there exists at least 3 solutions to each of the presented problems. Kids shouldn't know them but the problem should always have those solutions because currently it doesn't seem to be the case. The blank system should remain as you made it in the previous round

### ❓ Q40 — What score bands and guarantee scope should we require?

➡️ **Recommended: on fixed declared starts, each of the six initial team levels must have genuine benchmark medians of 30–44 (passing), 45–64 (middle), 65–80 (very good). Every additional generated classroom level must have at least one verified passing default; report any additional benchmark bands it actually has.**

Keep 80 bats, median of 3 repeats, common target 30 and raw scores/manual awards. Other child-chosen settings may fail. No artificial score caps, forced bad individuals or selected easy repeat may manufacture a band. Qualification must test the defaults the teacher actually receives. Fixed starts make these checks reproducible; they do not prove arbitrary random starts will work.

- [X] **A — Recommended:** the three bands on all six initial levels; at least one passing default on every additional generated level, with its measured benchmark results disclosed.
- [ ] **B:** require all three bands on every assigned/generated level, accepting potentially much slower preparation and genuine rejection of a candidate that cannot satisfy them after capacity improvements.
- [ ] **C:** use different numerical bands; write the desired passing/middle/very-good ranges below and whether they apply to initial or all generated levels.

**Answer / bands and scope:**

### ❓ Q41 — How much calculation time may stronger evolution use?

➡️ **Recommended: allow up to about 3 seconds per team while all six calculate together, with visible progress. Engineering can increase both training generations and per-flight decisions, improve controllers and measure the best capable configuration. Keep animation independent.**

The old optimized batch took 56–100 ms per team, leaving room beyond the original 32 generations/96 decisions. More generations do not guarantee improvement when a flight is too short, too hungry or the policy cannot express the needed behavior. Compare genuine candidates and retain bounded work/memory rather than running forever until a preferred score appears.

- [X] **A — Recommended:** target at most 3 seconds per team during six simultaneous runs; a longer preparation job is separate.
- [ ] **B:** retain the approximate 1 second target and accept a smaller search/controller budget if needed.
- [X] **C:** allow up to 10 seconds per team with progress if that is what the measured capability needs.

**Answer / acceptable wait:**
A is ideal, but C should be the limit per run

### ❓ Q42 — May bats in one flock have slightly different starting conditions?

➡️ **Recommended: yes, add small, visible, seeded variation in starting position within the entrance area and/or initial heading. Evolve policies that work across that variation. Keep it reproducible and introduce no new paper setting.**

Currently identical inherited policies starting from the same point follow identical deterministic flights. Combined with convergence, this encourages scores near 0 or 80. Increasing generations can make that convergence stronger. Genuine individual starting variation can make partial flocks measure robustness rather than an intentionally weak final population. It still needs calibration; it does not automatically guarantee the desired middle scores.

- [X] **A — Recommended:** seeded individual starting variation, shown honestly in replay/demo; keep 80 bats and genuine genetic evolution.
- [ ] **B:** keep identical starting conditions for every bat and obtain graded outcomes from actual inherited population diversity and calibrated search/controller behavior alone.

**Answer / any variation you want or want to exclude:**
If you think this ensures better chances for completion - yes, otherwise why?

### Recorded interpretation of the written answers

- Every classroom level presented to a team, including future generated levels, needs at least **three distinct genuinely passing complete recipes**. The written “at least 3 solutions to each” takes precedence over Q40 A’s weaker one-solution allowance for additional levels. Initial six levels must additionally have the agreed passing/middle/very-good bands. Children are not shown solutions.
- Preserve the printed four-choice blank system and parent counts 40/20/8. No child-visible preset picker is requested. Fresh teacher editors may use verified passing settings as in Q39 A; uncertain scans must never be silently filled from them.
- Calculation target is 3 seconds per team during six concurrent runs, with 10 seconds the hard per-run limit and visible progress. Preparation is separate.
- Q42 is conditional: individual variation is a pilot candidate, not a guaranteed improvement or a mandatory way to lower scores. Adopt it only if measurements support useful completion/robustness. Do not add failure noise just to manufacture a middle score.

### What follows these answers

Bats choices are answered and shared understanding is recorded above. Publish the revised specification/task graph, pilot controllers/search/flight budgets, freeze the actual engine and declared starts, then run fresh qualification on the exact default recipes and new held-out cases. Use the established public HTTP/Chrome/model-tool seams and separate implementer/merger/review workflow. Preserve printed fields, offline operation, six panes, demos, unlimited runs and manual records. Leave the user's currently running server and teams untouched until they choose to restart a validated build.

Scanner work is still open: the existing Life reader has a separately reproduced real-photo failure; see `docs/research/real-photo-scanner-diagnosis.md`. It must not be lost while revising bats. The new bats paper layout remains a distinct pending scanner migration.

## Round 7 — scanner repair, marking rules and real-photo acceptance

**Status: answered; the user explicitly says to proceed.** Q43 A (dark fills primary; other conventions only if evidence supports them), Q44 A (global retake/local non-selection and focused review), Q45 C (current photo only now; provisional candidate followed by fresh real testing). No required scanner product decision remains open. This is a required scanner workstream alongside bats, not a task to defer until all bat simulations are finished. The user explicitly requests action on the network/training/marking approach. The printed Life form and new four-choice bats layout are already fixed; preserve their geometry and paper fields. Existing editable previews, explicit team assignment/Start and local offline inference remain required.

### What the investigation already established

`IMG_3794.HEIC` is a readable Life sheet with team 1 and 9 solid black fills. The native reader finds the team and all 9 fills, adds A2/G3/H4 and emits 43 warnings. The final selection is currently controlled by a permissive ink-area rule; the NN mainly adds warnings. The NN by itself calls 22/55 empty grid cells marked. White-point normalization reduced that to 6 in one controlled experiment; naive masking made it worse. These results do not justify deploying either experiment as a fix.

Your photographed marks already satisfy the proposed simple filling rules. We must fix the reader regardless of which marking policy you choose. Better filling instructions alone are insufficient.

Engineering will compare robust local contrast/ink processing with corrected training inputs, fine-tuning the existing tiny network, and a tiny replacement if it performs better. Exact architecture, thresholds and dataset sizes are engineering decisions measured on the same disjoint cases. Most training data will be synthetic; a small real set calibrates/evaluates the actual camera domain. No cloud runtime, large vision model, new paper layout or silent wrong-team selection is proposed. Existing HTTP/Chrome/model-data CLI seams remain approved.

### ❓ Q43 — Which marks must work reliably in the lesson?

➡️ **Recommended: make clearly filled black/dark-blue pen or marker squares the supported primary protocol. Children fill most of the interior, as in your photo. Treat faint pencil, ticks/crosses and heavy erasures as correction/rescan cases until separately validated. No reprint is needed.**

This gives the first repaired release a concrete, teachable target. The synthetic generator should still include partial fills, nearby filled cells, paper texture and erasures as hard examples; it must not pretend every unclear stroke has an obvious intended meaning.

- [X] **A — Recommended:** reliable dark filled squares first; other styles may be flagged for review. I can tell children to use this protocol.
- [ ] **B:** pencil, pen, ticks and crosses must all be supported reliably from the first repaired release; include them in the real validation set.
- [ ] **C:** specify another required writing tool or marking convention below, keeping the existing printed fields.

**Answer / tools the children will actually use:**
I wanted to do dark filled squares, but if X's or ticks work better for some reason - I can tell the kids to do that

### ❓ Q44 — What should happen when a cell genuinely remains ambiguous?

➡️ **Recommended: use a conservative reader. Clear valid sheets need zero cell corrections and one Start. For genuinely unclear cells, show only the affected fields as unresolved and require correction or a retake rather than silently guessing. Team ambiguity always requires explicit assignment.**

This must not turn normal sheets into 43 warnings. The model/quality calibration is responsible for keeping ordinary solid fills automatic. This choice concerns the exceptional case after that repair.

- [X] **A — Recommended:** prefer a small number of explicit corrections/retakes over confidently wrong patterns; unresolved fields block Start until reviewed.
- [ ] **B:** return the best-guess cell pattern with localized warnings; one Start confirms the entire preview without requiring each warned cell to be separately resolved. Team ambiguity still requires explicit assignment.

**Answer / tolerance for rare correction versus retake:**
The whole idea is speed, so too many corrections is bad - as is a sheet filled completely wrong. So I'd do some confidence level stuff. Like global confidence - if it's too low - retake the picture, local confidence - bellow a certain level of confidence we don't call a cell filled

### ❓ Q45 — What small real-photo pack can we use for validation?

➡️ **Recommended: about 8–12 additional photos across Life and the new bats form, using the agreed writing tools, different teams/patterns and ordinary desk lighting/angles. I will annotate clear photos and keep related views together; reserve independent sheets/photos before tuning. You do not need to produce the training set.**

Use the existing photo for development. A fresh angle of that same marked sheet is useful, but is not an independent validation sheet. The acceptance goal is exact team and full-sheet reconstruction on clear supported cases, plus correctly surfaced ambiguity on difficult cases; average crop accuracy alone is insufficient. Synthetic data supplies the bulk of training and hard negative coverage. With fewer real cases, report exact case outcomes and correction counts rather than claim general real-camera accuracy.

- [ ] **A — Recommended:** I can provide roughly 8–12 additional photos; use separate real cases for final validation.
- [ ] **B:** I can provide 2–4 additional photos; repair and compare candidates now, but clearly label real-photo reliability as provisional until more validation is available.
- [X] **C:** only the current photo is available now; proceed with synthetic development and a provisional candidate, then I will test fresh phone photos before we call recognition ready.

**Answer / local filenames when available (no need to upload a training set):**
Realistically I have 6 spare sheets for life and like 3 spare sheets for bats, so that's all we can use in the end. Right now it's night time and I can use artifical lighting/my phone's flashlight, but the lesson will be during daylight

### Next steps

Bats Round 6 is answered and can proceed independently. After the scanner answers, publish its explicit acceptance contract/task graph and implement the repair through the same TDD/separate-merger/review pipeline. Fix the existing Life-photo failure and connect the already-printed four-choice bats geometry; evaluate old/fine-tuned/replacement models with identical deployed preprocessing. Keep a versioned checksum and export parity checks for any promoted model. Never claim the current photo is held out after using it for development, or that synthetic success proves classroom-camera accuracy.

The running server, teams and current scans belong to the user and stay untouched during development. Test candidates use isolated stopped-afterward servers. Deploy/restart only as a concrete reviewed handoff under the existing manual-launch preference.

### Recorded scanner agreement

Dark fills remain the primary target. The supplied photo already satisfies that protocol and must be read exactly. Use quality-aware global retake and local unselected/unresolved fields; clear sheets stay one Start with zero corrections. Engineering compares preprocessing/data/model candidates. Proceed provisionally on synthetic data plus the current development photo; preserve a few of the six Life/three bats spare sheets for fresh daylight validation. Existing paper fields/layouts remain fixed. No additional design or test-seam permission round is required.

## Round 8 — classroom guarantee versus research consistency

**Status: answered; Q46 A is checked and the user explicitly says to finish the build.** The classroom handoff is authorized. One solution means one complete four-choice configuration whose actual median reaches the existing target **30/80**, on the problem's fixed declared starts. It can differ between maps or start triplets. This does not mean one escaped bat or success on arbitrary unchecked seeds.

The retained reviewed build already has **three** verified passing configurations per offered map/start profile, and passing/middle/strong examples on all six initial maps. It meets the measured Mac runtime budget: six concurrent runs completed in 0.38–1.21 seconds, with the local photo preview in 1.09 seconds and server RSS 93 MB in one quiet rehearsal. A PC is not required for those guarantees.

The unresolved release condition is different: the same competing strategies must repeatedly rank near the best across several maps and random starts, with different families favoring different strategies. That strong research test has failed. Lowering the number of required passing configurations alone does not remove it. The current complete B-only experiment can supply further evidence; no later tuning or source selection will assume your answer here.

### ❓ Q46 — Should verified classroom solvability and score examples be sufficient for this handoff?

➡️ **Recommended: yes. Finish the reviewed classroom build with a known passing configuration on every offered problem, keep the stronger guarantees and initial score-band examples already demonstrated, and report strategy variability honestly. Treat the strict repeated near-best family-ranking test as research rather than a release blocker.**

- [X] **A — Recommended: classroom handoff.** Require at least one verified passing configuration per offered map/current audited start triplet. Keep the existing three where already certified and the existing initial passing/middle/strong examples. Keep real trait costs, actual evolution, raw scores, six unique levels, offline operation and the Mac runtime limits. Remove the strict repeated near-best ranking requirement as a release blocker, while retaining its failed reports. Finalize the reviewed build and guides; park further controller tuning. Fresh physical scanner/teacher observations remain explicitly unverified until performed.
- [ ] **B — Keep the research consistency gate.** One passing configuration per problem is the minimum, but also retain the original repeated near-best cross-family ranking requirement before final handoff. Continue the bounded full B-only verification; after any failure, agree a concrete next design before more tuning. The reviewed provisional build stays available for your own trials meanwhile.

**Answer / any correction to the definition of one solution:**

**Recorded agreement:** Q46 A selects the reviewed classroom runtime and parks further controller tuning. The minimum is one passing recipe per offered map/audited start triplet; retain the existing stronger three-recipe certificates and initial score bands. Strict repeated near-best cross-family ranking is research, not a release blocker. Preserve its failed reports without relabeling them. Fresh physical scanner and teacher observations remain unverified. This does not authorize launching or restarting the user's server.

## Round 9 — Life minimum, bat transitions and Apple scans

**Confirmed from current trial feedback:** Life requires at least one live cell and no twelve-cell cap; keep the existing 8×8 paper seed and forty-step scored run. All five bat flights remain full, smooth eight-second flights; generation changes should be brief. These changes are authorized. Existing game/scanner rules, layouts, raw scores and manual launch remain.

### Q47 — Full flights or brief early examples?

- [ ] Brief early examples and one full final flight.
- [X] All five full flights, with very brief generation transitions.

**User answer:** “All five full flights, just keep transitions really brief.” No further playback product decision is open. Engineering will measure/remove boundary loading waits without shortening flights or increasing flight speed.

### Q48 — Optional: what happens on a failed first scan?

This is diagnosis, not a prerequisite for the Life/playback changes or optional Apple-scan import. A corrected input format does not by itself prove recognition improved.

- [X] The phone says the QR/corner targets cannot be found.
- [ ] It asks for a retake because of blur, glare, framing or low quality.
- [ ] A preview arrives but has wrong cells, choices or team.

**Exact message / what happens:** The user reports corner/QR or wrong-angle failures. Whenever those checks passed, cells were correct in every observed trial. One sheet was fully refused; the user will provide that file and announce it. This is useful observed feedback, not a measured general accuracy estimate.

**Optional existing local filename of a failed photo, if one has been saved:** `~/Downloads/IMG_3800.HEIC` supplied. The unchanged frozen reader, with normal macOS decoder access, reads it exactly as team6/eight cells/no warnings; the reported phone rejection is not reproduced from that saved file. Native model/code were unchanged. A sandboxed native decode produced a black image and is recorded separately as a test-environment artifact.

Apple-native document scanning is being checked against primary documentation. Keep the ordinary photo path and existing paper unchanged. An optional one-page PDF import is an engineering option; a one-tap native Shortcut must not be promised until its actual action output is verified. Fresh real reliability remains unverified until the user tests it.
