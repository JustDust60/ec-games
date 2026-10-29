# Final review fixes

## P2 — Retain the exclusive state-directory lock

`AppState::open` acquired the OS file lock but stored `None` in its retained handle, releasing the lock before the server started serving requests. Two servers using different ports could consequently write the same snapshot directory.

Added a regression through the public server-startup/HTTP lifecycle. It starts two owned child server processes with different temporary loopback ports and one temporary state directory. The second must exit with the lock error while the first keeps responding successfully to `/api/health`. Each child is killed/waited only by its own RAII guard, including on assertion failure.

- Red: the second server kept running and the regression failed.
- Fix: retain `Some(Arc::new(lock))` for the lifetime of shared application state.
- Green: startup regression passed; all sixteen existing runtime HTTP checks passed.

Normal runner recovery and duplicate protection remain covered. No private lock functions are tested and no internal implementation is mocked.

## P2 — Ignore state snapshots that span a mutation

A browser regression delays delivery of an actual `/api/state` response for draft A, creates draft B through the real fast-input endpoint, edits B in the runner, then releases A and allows a fresh B poll. The old implementation replaced B with A and then reapplied unedited B, losing the teacher's extra cell.

- Red: the edited E3 cell became unselected after delayed A and fresh B arrived.
- Fix: the shared HTTP client increments a write epoch before and after every mutation. State polls reject snapshots spanning a write and reject revision rollback. This covers preview, file import, assignment, and Start through their existing shared request path.
- Green: the real-response-delay browser regression passed; TypeScript checking and the production frontend build passed.

No fake backend response or private frontend function was used in the regression.
