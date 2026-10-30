# Revision 3 implementation graph

Integration branch: `integration/classroom-revision-3`. Equal-pane reset #12 is already complete. The remaining agreed specification is [branching castle and classic demos](branching-castle-and-classic-demos.md), based on the answered Round3.

Tracker: [parent #13](https://github.com/JustDust60/ec-games/issues/13), [runtime #14](https://github.com/JustDust60/ec-games/issues/14), [gameplay #15](https://github.com/JustDust60/ec-games/issues/15), [demos #16](https://github.com/JustDust60/ec-games/issues/16), and [acceptance #17](https://github.com/JustDust60/ec-games/issues/17). Acceptance has native blocking edges to the three implementations.

1. **Rust challenge engine, calibrated branching family, minimal settings, and simple demo isolation.** Own all Rust source/HTTP tests, new shared contract documentation, and calibration evidence. Publish JSON shapes early to both frontend tasks. Ready now.
2. **Hunger-aware gameplay presentation and teacher controls.** Own main controller, runner, castle renderer, shared TypeScript types, non-demo styles, and new gameplay browser tests. Coordinate API with task1; do not modify the demo component or existing demo tests. Ready now; final checks require runtime.
3. **Classic teaching component and one loop.** Own demo component, a dedicated demo stylesheet, classic-demo browser tests and updates to existing demo-related cases. Preserve shared-clock/error/caption guards. Coordinate types and fixed-demo behavior with tasks1–2. Ready now; final checks require runtime.
4. **Integrated review, acceptance, guide and cleanup.** Blocked by1–3. Root handles final build/rehearsal/docs; independent review is followed by one implementer for all findings. Separate merger integrates every implementation. Close validated tracker issues and remove only clean fully merged worktrees. Leave physical rehearsal issues separate.

Use isolated worktrees based on the integration tip, TDD at the confirmed public seams, and the existing skill pipeline. Root owns AGENTS, discovery answers, specs, overall guide and final integration evidence. No PR is required by tracker convention.
