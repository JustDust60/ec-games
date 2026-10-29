# Design questions — round 1

Edit this file in place. Check one option per question or write an answer in your own words. You can add constraints under any question. Leave unanswered questions blank; they will not be treated as approval.

The questions form the current decision frontier. Questions about model selection, course geometry, and test boundaries will follow when the research and these answers make them actionable. Application implementation has not started.

## Already agreed

- Use GitHub Issues in `JustDust60/ec-games`.
- Create `AGENTS.md` for repository instructions.
- Use English for our conversation, code, comments, and technical documentation.
- Use simple Russian for all game UI and demo captions, suitable for children who speak Russian as an additional language.
- Prefer lightweight, efficient Rust/C implementation and existing components where they fit.
- Prefer an existing lightweight neural solution if one actually fits the form-recognition task. Generate synthetic data for training and scanner validation; a few real examples may be available on October 30, but a large real training set will not be available.
- Keep game operation, model inference, assets, and stored results local and usable offline. Phone-to-Mac transfer may use networking; Tailscale is an option.
- Preserve the supplied DB-2 printed forms and numerical contract. The phone scanner must include an editable preview and explicit teacher confirmation.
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
