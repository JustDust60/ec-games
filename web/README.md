# Browser interface

The interface is local HTML/CSS and a small TypeScript Canvas application. Vite and Node are build tools. Rust serves the finished assets; production has no npm dependencies, CDN requests, external fonts, or analytics.

Use repository setup/build scripts. For frontend development against Rust on port 3000:

```sh
npm ci
npm run dev
```

`npm run build` performs strict TypeScript checks and produces offline assets.

## Routes

- `/` and `/teacher`: teacher controls and six team previews.
- `/wall`: an edge-to-edge six-pane projection wall, with draggable dividers, shared focus, restore, and a separate fullscreen action.
- `/team/1` through `/team/6`: a dedicated projected team view.
- `/demo`: focused demo controls; the wall follows the shared demo state.
- `/capture`: native phone photo/file capture and upload. Review, correction, and Start stay on the teacher page.

All state is transient. No group, attempt, history, browser storage, or persistence UI exists. A deliberate new preview/Start may repeat the same input indefinitely; a consumed draft cannot accidentally start twice. An uncertain team requires explicit assignment.

Scored Life keeps 1–12 starting cells inside the paper area and 40 generations. Endless mode permits large presets and unbounded placement using the same scene canvas; Shift-drag pans, wheel zooms, and “Вместить” fits the live pattern. Rust evolves the actual world beyond 40; the browser retains only the current bounded frame window. The camera follows the population center at readable zoom if every cell leaves view.

Shared playback clocks synchronize teacher and wall. Large colored goal values appear after visual completion or “Результат”. Pause, speed, reset, and endless Stop act through the real server. Bats replay details use a bounded cache keyed by run/repeat/generation. Layout never pauses the underlying simulations.

Demos visibly list all 13 “Паттерны”. Manual Back/Next and Arrow/Page/Space keys show actual births/deaths, neighbor and movement arrows. “Авто” advances annotated stages; “В движении” plays the selected example quickly; “Повторять” controls looping. Manual stepping pauses automatic motion. The bats demo shows genuine evolved trajectories and actual selection/crossover/mutation metadata. Pattern/mode switches discard stale requests, and shared timestamps drive the projected demo.

## Real-browser checks

```sh
npm test
```

The test runner builds static assets, starts the actual transient Rust application on loopback port 3015, and uses the installed Chrome binary. Set `CHROME_PATH` to another executable. `DB2_TEST_URL` uses a separately running isolated test server. Run suites sequentially when sharing a server, because they operate the same classroom state.

Native scanner checks need the local model/runtime setup described at repository level. `EC_GAMES_MODEL` and `ORT_DYLIB_PATH` may point to existing trusted local files. Required synthetic fixture photos are tracked in the repository; tests do not skip missing fixtures.

Tests exercise real browser and HTTP interfaces. File-input automation verifies upload plumbing; physical paper/phone/projector operation still requires rehearsal.
