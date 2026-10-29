# DB-2 implementation task graph

> Historical revision-1 document. [Revision 2](classroom-revision-2.md) supersedes attempt/group/persistence, projection, Life free-play, and demo behavior.
Status: software implementation, review fixes, and automated acceptance are complete on `integration/db2-system`. The local app and private HTTPS capture link are running. Specification [#1](https://github.com/JustDust60/ec-games/issues/1) and integration [#6](https://github.com/JustDust60/ec-games/issues/6) remain open for real-paper/actual-phone rehearsal. Root `AGENTS.md` and `docs/agents/` are active.

The specification is [db2-system.md](db2-system.md). This planning document can name concrete development artifacts; the issue specification describes stable behavior instead of source filenames.

## Execution rules

- Use a single integration branch, `integration/db2-system`.
- Create one GitHub specification issue with the `ready-for-agent` label, then child implementation tickets with explicit dependencies.
- Each implementer uses its own branch/worktree based on the current integration branch, reads `AGENTS.md` and the referenced skills, and uses TDD at the approved public seams.
- Merge the integration tip into the implementer's branch before handoff. A separate merger agent merges completed work into integration and runs appropriate combined checks.
- Keep source, generated datasets, model weights, and local runtime state separate. Ignore local datasets/state/tool caches; pin downloadable model provenance and checksums.
- Use existing Rust 1.90.0 explicitly, Rust 1.88.0 rustfmt, and the working nvm Node 24.21.0 path. Do not repair or change global software for this project.
- No remote push or pull request is necessary to close the local implementation task unless requested. Close completed GitHub work after validation; report the integration branch.

## T0 — Approved setup, facts, and specification preparation

Owner: primary agent. Dependencies: none.

- Apply the approved agent-skill files while incorporating the user's latest corrections.
- Preserve the answered discovery file, research notes, and local-only source references.
- Verify existing build toolchains and evaluate the pinned pretrained model artifact without changing global software.
- Confirm public test seams, publish the specification, and create its task graph.
- Create the initial repository commit and integration branch. Record issue links below.

## T1 — Authoritative application and simulation runners

Dependencies: T0. Worktree branch: `implement/db2-runtime`.

- Build the Rust application module and public HTTP interface with six independent slots, group/session identity, typed preview/start/results, minimal transactional recovery, and idempotent confirmation.
- Implement the fast-input grammar, graphical input representation, known Life presets, actual states, all Life metrics, validation, and attempt limits.
- Implement deterministic bats evolution, fixed common starts, actual trajectories, required parameter meanings, median result, and independent calculation/playback.
- Calibrate all nine parameter pairs and pin a usable course/configuration. Save a genuine successful demo run using a separate seed.
- Add bounded calculation workers and clear machine-readable status/errors for the frontend. Keep public error rendering in Russian through the UI.
- Build vertical slices through the approved application interface; record failing/passing commands. Document the stable frontend/scanner contract early so other tickets can start.

Acceptance: public-interface behavior checks pass; known Life metrics match; bats constraints and deterministic repeat results hold; six runs cannot corrupt each other; retries cannot register duplicates; recovery and release-build timing are documented.

## T2 — Phone imports, form recognition, and synthetic/model tools

Dependencies: T1's shared submission/draft contract. Worktree branch: `implement/db2-scanner`.

- Add bounded image upload/import and form recognition using exact QR/geometry, target rectification, explicit quality/identity errors, and editable uncertainties.
- Integrate the verified small ONNX checkbox model locally using its actual preprocessing and one sigmoid. Compare against mark measurement; retain recovery/correction paths.
- Supply a pinned one-time model fetch/setup path and license/provenance notices. No runtime fetches.
- Build deterministic synthetic sheet/crop generation, known labels, split isolation, and evaluation reports. Keep data local and ignored.
- Supply optional offline training/export with parity checks if adaptation is needed.
- Wire photo drafts into the correct team slot without starting it. Reject or hold unassigned/conflicting drafts; never guess the destination.

Acceptance: generated fixtures reach the same typed inputs as manual entry; orientations and exact/unknown/missing QR cases are handled; crop/model semantics are verified; synthetics are reproducible and split correctly; inference works offline. Real-photo validation remains separately reported until examples are available.

## T3 — Six-runner interface, phone page, and annotated demos

Dependencies: T1's published public interface contract. Worktree branch: `implement/db2-interface`.

- Build a small static TypeScript frontend with six simultaneous team runners and dedicated team views.
- Provide Life/bats/demo switching, direct preview editing, one Start button per runner, concise manual input, automatic result display, and reconnect behavior.
- Add the phone photo/file capture page with clear upload state; recognition review stays on the Mac.
- Render real calculated states/trajectories, short configurable playback, median-repeat defaults, pause/replay controls, friendly bats and a simple castle scene.
- Provide keyboard/clicker-operable Life click-through annotations and a genuine saved bats demo. Reserve P7/P8 for free play.
- Use simple Russian for all visible product text and locally bundled assets. No tournament scoreboard.

Acceptance: real browser user flows work against the actual local server; six runners remain independent and visible; preview editing never starts a run; one Start runs only that team; all three modes and annotated controls work; no external assets are required.

## T4 — Integration, review, and rehearsal packaging

Dependencies: T1, T2, T3. Worktree branch for review fixes: `implement/db2-review`.

- Run the `engineering:code-review` skill on the full integration change and fix material findings through an implementer agent.
- Verify release-build startup, offline assets/model use, public-interface checks, browser flows, six-view responsiveness, background/reconnect behavior, and restart recovery.
- Measure photo processing with the synthetic set and actual game loads. Clearly separate neural-only, scanner, upload, and full UI timings.
- Provide a launch helper, one-time setup/model instructions, Tailscale HTTPS and LAN/hotspot transport instructions, manual fallback, and English rehearsal/runbook notes.
- Verify the actual phone path and real-sheet cases when available. Keep unperformed physical checks visible; do not describe them as passed.
- Close completed child tickets and specification, clean implementer worktrees, and report the integration branch and remaining physical-validation limits.

## Graph

```mermaid
flowchart LR
  S[Confirmed specification 1] --> F[Shared foundation 2]
  F --> R[Runtime 3]
  F --> C[Scanner and data tools 4]
  F --> U[Six runners and demos 5]
  R --> I[Integration and review 6]
  C --> I
  U --> I
```

## Issue and validation pointers

- Specification issue: [#1](https://github.com/JustDust60/ec-games/issues/1).
- Shared foundation and HTTP contract: [#2](https://github.com/JustDust60/ec-games/issues/2). The foundation is a separate predecessor so the three implementation tasks can proceed in parallel against a stable interface.
- Runtime: [#3](https://github.com/JustDust60/ec-games/issues/3), blocked by #2.
- Scanner/data: [#4](https://github.com/JustDust60/ec-games/issues/4), blocked by #2.
- Interface/demos: [#5](https://github.com/JustDust60/ec-games/issues/5), blocked by #2.
- Integration/review: [#6](https://github.com/JustDust60/ec-games/issues/6), blocked by #3, #4, and #5.
- Initial setup commit: `768a52c`.
- Integration branch: `integration/db2-system` (created).
- Issues #2–#5: merged, validated, and closed.
- Software code merged through `cb3fa26`; 33 Rust, 4 CLI, and 14 browser checks pass.
- Worktrees: clean/fully-merged checks completed; all temporary implementation worktrees removed.
- Real photos / actual phone-camera rehearsal: not yet performed; tracked in #6.
