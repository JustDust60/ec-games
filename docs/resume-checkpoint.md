# Classroom revision 2 recovery checkpoint

The user paused work on 2026-10-29 and subsequently resumed with “Ok, proceed”. Development is active again. Keep the user-facing app stopped; isolated temporary test servers remain authorized.

## Current state

- Main checkout: `/Users/melikhov/Repos/ec-games`, branch `integration/classroom-revision-2`.
- Agreed requirements: `docs/specs/classroom-revision-2.md`; task graph `docs/specs/revision-2-plan.md`; user answers in Round 2 of `docs/discovery/questions.md`.
- All primary implementation branches are integrated through `eb452d3`. Runtime/source/tool tests and the initial combined rehearsal passed as described in `docs/validation/revision2-integration.md`.
- Independent review is saved at `docs/validation/revision2-review.md`. Six findings remain to finish; do not claim the revision complete.
- Review-fix worktree `/private/tmp/ec-games-revision2-fixes`, branch `revision2/fixes`, has checkpoint commit `ae32c18`. It is partial, intentionally unmerged. Review its diff and tests before proceeding. Do not overwrite or reset it.
- The previous worker disappeared during a daemon restart after resuming. Its latest integration merge is `fdb9834`, with additional uncommitted runner changes retained. `/root/revision2_fixes_resume` continues the single review-fix implementer role in the same worktree. Preserve the partial work and complete all six findings before merging.
- Source language/docs/conversation English; game-facing UI simple Russian. Exact agreed label is “Паттерны”. Keep main app stopped for manual launch.

## Resume sequence

1. Read AGENTS.md, this checkpoint, the review, and integration report. Inspect both worktrees and commits; retain all saved changes.
2. Reopen the TDD/implement-spec instructions. Existing agreed boundaries remain real application HTTP, public model/data CLI, and real browser flows. No extra approval round is required for those seams.
3. Resume the same review-fix implementer in its isolated worktree. Complete all six findings with red/green regressions. Its initial tests are in `web/tests/review-fixes.spec.ts`; synthetic missing/conflicting bats fixtures are committed there. The borrowed node_modules symlink was removed for a clean checkpoint.
4. Root owns final README/user guide/screenshots/integration evidence. The current illustrated guide and six screenshots are saved; the Pulsar screenshot still demonstrates the caption overlap and must be replaced after the fix.
5. Before merging fixes, commit root-owned docs, then merge the latest integration tip into the fix branch. Have the separate merger integrate the completed branch. Do not merge the partial checkpoint merely to make progress.
6. Run final appropriate tests/build/visual verification, update evidence and guide, close validated #7–#11 work, and remove only clean fully merged implementation worktrees. Existing physical rehearsal #1/#6 remains pending without real evidence.
7. Leave all test servers stopped and report the launch command and guide.

## Local tools and artifacts

- Working Node: `/Users/melikhov/.nvm/versions/node/v24.21.0/bin/node`; source `scripts/build-env.sh` for npm.
- Rust: `cargo +1.90.0`; formatting `cargo +1.88.0 fmt`. Normal Cargo cache now contains the pinned dependencies; older task cache `/private/tmp/ec-games-cargo` also exists.
- Current release binaries: `target/release/ec-games` and `target/release/ec-games-scan`. Built UI is in ignored `web/dist`. It contains the pre-review-fix implementation.
- Training/evaluation Python: `/private/tmp/ec-games-model-evaluation/venv/bin/python`; model `models/omr_model.onnx` and native runtime remain locally installed.
- Preserved measurements and focused review scripts: `docs/validation/revision2-evidence/`. Some helpers use absolute `/private/tmp` paths; inspect/recreate these paths before rerunning. They only use generated data and isolated test processes.
- The user-facing port 3000 was already empty. The last remaining temporary server on port 3018 (verified PID 49594) was stopped during pause. No global Tailscale setting was changed.
- Retain the unmerged fix worktree and implementation branches. Avoid cleaning `/private/tmp` until its fix branch is safely resumed or recreated from its committed work.
