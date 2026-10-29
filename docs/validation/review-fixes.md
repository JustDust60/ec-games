# Final review fixes

## P2 — Retain the exclusive state-directory lock

`AppState::open` acquired the OS file lock but stored `None` in its retained handle, releasing the lock before the server started serving requests. Two servers using different ports could consequently write the same snapshot directory.

Added a regression through the public server-startup/HTTP lifecycle. It starts two owned child server processes with different temporary loopback ports and one temporary state directory. The second must exit with the lock error while the first keeps responding successfully to `/api/health`. Each child is killed/waited only by its own RAII guard, including on assertion failure.

- Red: the second server kept running and the regression failed.
- Fix: retain `Some(Arc::new(lock))` for the lifetime of shared application state.
- Green: startup regression passed; all sixteen existing runtime HTTP checks passed.

Normal runner recovery and duplicate protection remain covered. No private lock functions are tested and no internal implementation is mocked.
