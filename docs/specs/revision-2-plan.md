# Revision 2 task graph

The parent specification is `classroom-revision-2.md`, published as [GitHub #7](https://github.com/JustDust60/ec-games/issues/7). Integration branch: `integration/classroom-revision-2`, starting from the completed revision-1 branch. Each implementer uses its own worktree and TDD at previously confirmed HTTP/browser/CLI seams. A separate merger integrates finished branches.

1. **Transient runtime, shared controls, endless Life, and calibrated mazes.** Own Rust, existing Rust HTTP tests, scanner/API changes, current API contract and runtime calibration report. Remove persistence/attempts/groups without deleting old files. Publish the final API shapes to the interface implementer early. Ready immediately.
2. **Teacher/wall interface, scalable layouts, free editing, results, and demos.** Own browser application except castle renderer/assets. Use the current revision spec and coordinate API changes with runtime implementer. Rewrite browser checks as vertical behavior slices. Ready immediately, final checks blocked by runtime integration.
3. **Offline Halloween castle renderer/assets.** Own castle rendering module, selected public art/provenance, and focused browser evidence. Preserve drawing public functions so interface work can proceed. Ready immediately, rendered integration checks depend on runtime/interface.
4. **Integrated acceptance, guide, and review fixes.** Blocked by 1–3. Independent code review of integration, fix findings in one implementer worktree, finish acceptance/English docs/screenshots, close tracker work, clean worktrees, and leave app stopped.

No PR is required by tracker convention. Close validated issues explicitly and report the integration branch. Issue 6's physical rehearsal remains open unless actual phone/photo evidence is supplied.

Tracker mapping: runtime [#8](https://github.com/JustDust60/ec-games/issues/8), interface [#9](https://github.com/JustDust60/ec-games/issues/9), castle [#10](https://github.com/JustDust60/ec-games/issues/10), integrated acceptance [#11](https://github.com/JustDust60/ec-games/issues/11). Issue 11 has native blocking edges to 8, 9, and 10; the parent issue records the task checklist.

## Completion

All four tasks are implemented and verified. Runtime merged at `d552017`, castle assets at `fcfb46e`, interface at `eb452d3`, synthetic-tool updates at `eb0bdee`, and the single review-fix implementation at `da44a1a`. Final acceptance totals 68 behavior checks, an offline release build, and the six-run/upload rehearsal. See [current acceptance](../validation/revision2-integration.md) and [teacher guide](../user-guide.md). Physical rehearsal remains separate under #1/#6.
