# Browser interface

The finished interface is static HTML, CSS, and TypeScript compiled to JavaScript. Rust serves the local `dist/` files; Node and Vite are build tools, not application runtime services. There are no production npm dependencies, external fonts, analytics, or CDN requests.

Use the repository setup/build scripts for normal development. For frontend-only work with an existing Rust server:

```sh
npm ci
npm run dev
```

The development server proxies `/api` to Rust on port 3000. `npm run build` performs strict TypeScript checking and produces the offline assets.

## Routes and operation

- `/`: six independent runner panels, designed to keep their primary controls visible at 1440×900 and larger projector sizes.
- `/team/1` through `/team/6`: a larger dedicated runner view.
- `/capture`: native phone photo/file capture and automatic upload. Review, corrections, and Start stay on the Mac.

The teacher can also import an image on the Mac or use the fast-input form. An unassigned scan requires an explicit team choice. A pending preview's team selector moves it explicitly; it does not start a run. Missing-code scans offer manual form type and orientation, while unknown templates remain rejected by the server.

Life cells are directly editable. A new scan or preview appears in its team slot; ordinary polling never replaces unsaved edits for the same draft. Restored results do not override a pending sheet, the selected game, or local edits. Start validates and confirms one team; repeat/replay never registers another attempt.

Playback uses actual Rust frames and trajectories. Life drawing is skipped when its frame and size have not changed. Bats detail is fetched only for requested repeats/generations and held in a bounded cache. Hidden runners stop drawing; scoring remains independent in Rust.

Demo mode supports Back/Next, Arrow keys, Page Up/Down, and Space. Life annotations use actual births/deaths and neighbor/displacement arrows. The bats example uses a genuine separate-seed run, eligible parents, and actual crossover/mutation data. P7/P8 are behind the free-play control.

## Real-browser checks

```sh
npm test
```

The test runner builds the static assets, starts the actual Rust application on loopback port 3015 with unique temporary state, and uses the installed Chrome binary on this Mac. Set `CHROME_PATH` for another executable. Set `DB2_TEST_URL` to exercise a separately running real server instead; that server must have fresh test state for tests that consume attempts.

Native scanner checks need the one-time local model/runtime setup described at repository level. `EC_GAMES_MODEL` and `ORT_DYLIB_PATH` can point to an existing trusted local setup. Synthetic image fixtures are in the repository tests; alternate paths can be supplied with `DB2_SCAN_IMAGE` and `DB2_AMBIGUOUS_IMAGE`. The photo tests are explicitly skipped only when their fixtures are absent from a partial checkout.

Tests cross the browser and real HTTP interfaces without mocked application modules. File-input automation proves capture/upload plumbing, not operation of a physical phone camera. Real paper, the actual phone/browser, and the projected classroom view still require rehearsal.

Build/test tool references: [Vite](https://vite.dev/guide/), [Playwright configuration](https://playwright.dev/docs/test-configuration).
