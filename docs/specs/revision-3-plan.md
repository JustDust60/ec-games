# Revision 3 implementation graph

Integration branch: `integration/classroom-revision-3`. **Complete on 2026-10-30**; final app merge `8ed507e`, acceptance evidence `cfd0d08`. Equal-pane reset #12 remains complete. The agreed specification is [branching castle and classic demos](branching-castle-and-classic-demos.md), based on the answered Round 3. See [final acceptance](../validation/revision3-integration.md).

Tracker: [parent #13](https://github.com/JustDust60/ec-games/issues/13), [runtime #14](https://github.com/JustDust60/ec-games/issues/14), [gameplay #15](https://github.com/JustDust60/ec-games/issues/15), [demos #16](https://github.com/JustDust60/ec-games/issues/16), and [acceptance #17](https://github.com/JustDust60/ec-games/issues/17). Acceptance has native blocking edges to the three implementations.

1. **Rust challenge engine, calibrated branching family, minimal settings, and simple demo isolation — complete, #14 closed.** Rust source/HTTP tests, contract and calibration merged as `361c82c`. The early JSON contract enabled both frontend tracks.
2. **Hunger-aware gameplay presentation and teacher controls — complete, #15 closed.** Controller, runner, castle renderer, shared types, non-demo styles and gameplay browser cases merged as `449ad54`.
3. **Classic teaching component and one loop — complete, #16 closed.** Demo component, dedicated stylesheet and browser coverage merged as `14168d7`; current correctness guards remain intact.
4. **Integrated review, acceptance, guide and cleanup — complete, #17 closed.** Independent reviews, one implementer for all fixes, separate merger, offline build/rehearsal and illustrated guide are complete. All four implementation worktrees were checked clean and fully merged before removal; branches/commits remain. Parent #13 is closed. Physical rehearsal #1/#6 remains open.

Use isolated worktrees based on the integration tip, TDD at the confirmed public seams, and the existing skill pipeline. Root owns AGENTS, discovery answers, specs, overall guide and final integration evidence. No PR is required by tracker convention.
