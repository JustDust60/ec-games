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

## P2 — Use one photo limit and allow the multipart envelope

The browser accepted photos up to 20 MiB while the server limited the entire multipart request to 15 MiB. A legitimate 15 MiB file therefore exceeded the server limit once form headers/fields were added.

- Red HTTP case: an actual PNG fixture padded to exactly 15 MiB was rejected with HTTP 400.
- Red browser case: a file one byte over 15 MiB was uploaded and produced a server error instead of being rejected locally with the advertised limit.
- Fix: browser file cap and message now use 15 MiB; the server retains the 15 MiB file cap and permits 64 KiB of bounded multipart overhead.
- Green: the at-limit HTTP recognition case and local browser guard passed. An additional HTTP check confirms envelope headroom cannot admit an oversized file.

The shared upload helper covers both phone capture and desktop import. Original printed materials and model behavior are unchanged.

## Combined verification after all three fixes

- 32 Rust HTTP/startup behavior checks passed: one foundation, sixteen runtime, fourteen scanner, and one two-process startup case. The scanner used the existing trusted local ONNX model/runtime.
- Four public Python CLI checks passed, including the one-epoch training/export parity smoke case. Reused `/private/tmp/ec-games-model-evaluation/venv/bin/python` and the existing pinned base model; no packages were installed.
- Fourteen real-browser cases passed, with no skips, against the updated application and fresh temporary state (16.4 seconds).
- Clippy with warnings denied, Rust formatting, strict TypeScript checking, and the production frontend build passed.

Both temporary review servers on ports 3048/3049 and the two-process regression's child servers were stopped. No real phone, paper, projector, or private-network availability claim follows from these automated checks.

## Live wirecheck — Successful HTML status for browser entry routes

The live private HTTPS check exposed `/capture` and dedicated team URLs returning HTML with HTTP 404. The pinned tower-http 0.6.11 primary source confirms `ServeDir::not_found_service` deliberately overrides its fallback response to 404; it is not a successful single-page-app entry handler.

Added a public-process HTTP regression with a known HTML file under a temporary working directory. It starts only its owned server and checks `/capture`, `/capture/`, `/team/3`, and `/team/3/` for HTTP 200, HTML content type, and the literal fixture body. Missing JavaScript assets and unknown API routes must remain 404; the health API remains 200.

- Red: `/capture` returned HTTP 404 with the exact HTML fixture body.
- Fix: explicit `ServeFile` routes for capture and the six valid team entry paths, with optional trailing slashes; ordinary assets retain the plain `ServeDir` fallback.
- Green: both process/startup regressions and all 33 Rust HTTP checks passed, along with Clippy (warnings denied) and formatting.

The frontend source/build was unchanged. The temporary server is cleaned up by its own child-process guard; no live application or Tailscale configuration was changed by this fix. The operator must rebuild/restart the live release before repeating the private HTTPS wirecheck.
