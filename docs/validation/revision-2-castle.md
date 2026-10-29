# Revision 2 castle renderer validation

Worktree baseline: integration `bf60b1b`, before the new runtime/interface are merged. The renderer preserves `drawBats(canvas, replay, tick, time, parents)` and leaves Life drawing functions unchanged.

## Red → green evidence

At the confirmed real-browser seam, added `castle.spec.ts` verifies that the deployed local PNGs decode in Chrome and remain usable after switching the context offline. It first failed with `EncodingError: The source image cannot be decoded` because the files were absent. After the selected CC0 subset was exported, it passed (1 test, no skips).

An additional real-app visual check opened the existing actual evolved bats demo on an isolated server at port 3026. Its torch-color check failed before implementation (0 warm orange pixels). After implementation, the same scene had 355 warm orange pixels and 5,354 bright lavender pixels; those broad color observations are visual smoke evidence, not exact screenshot snapshots or claims of optical readability. The screenshot was inspected: bats separate from the floor, torches appear on the stone wall, and the exit is labeled in Russian. Inspection also caught an unsuitable door-frame assembly; the final export uses the pack's genuine open-door sprite instead.

The existing UI at this baseline is revision 1. Full viewport coverage and six-up/new-maze visual acceptance must be checked after the interface/runtime merge; this report does not claim those were already inspected.

## Checks

- `npm --prefix web run build`: TypeScript and Vite passed.
- `DB2_TEST_URL=http://127.0.0.1:3026 npx playwright test castle.spec.ts`: passed, no skips.
- CC0 publisher declarations, exact original archive names, exported frames and source/output SHA-256 hashes recorded in the asset documentation and manifest.
- Three PNGs total 2,458 bytes; runtime art directory including legal/provenance files totals 10,792 bytes.
- Runtime image paths are all local `/art/...`; no external image request is needed.
- Temporary server is stopped after checks; no user-facing app is started.
