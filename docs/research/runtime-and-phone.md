# Local runtime, displays, and phone capture

Research date: 2026-10-29. Target: the existing Apple M1 Pro Mac with 16 GB RAM. This is a proposal for discussion, not an approved architecture or a performance result. No software was installed, services enabled, or benchmarks run for this research.

## Recommendation

Start with one Rust executable containing the authoritative simulation engine, an `axum` HTTP service, and SQLite storage. Serve a small static HTML/CSS/Canvas interface for the teacher, team views, and phone. Keep browser code limited to input, drawing, camera capture, and replay controls. Do not run the scoring simulation in browser animation callbacks. This is the simplest proposed way to share the interface across the Mac and phone while keeping expensive and correctness-sensitive work in Rust.

This recommendation depends on a small amount of JavaScript being acceptable. If the user requires the desktop interface itself to be Rust, choose native `egui`/`eframe` plus the same small HTTP phone endpoint instead. Treat six independent views, six native windows, and six physical monitors as different requirements and settle which is intended before implementation.

`axum` provides routing, extractors, shared state, and Tower middleware, and is designed around Tokio and Hyper. Its published documentation currently identifies release 0.8.9; its repository is MIT-licensed. Pin a released version rather than following `main`. [axum documentation](https://docs.rs/axum/0.8.9/axum/), [repository and license](https://github.com/tokio-rs/axum/blob/main/axum/README.md), [release history](https://github.com/tokio-rs/axum/releases)

## Framework comparison

The suitability judgments in the final column are engineering inferences, not comparative measurements.

| Option | Verified capabilities and licenses | Fit for this project |
| --- | --- | --- |
| Rust + axum + static Canvas/JS | Rust HTTP service on Tokio/Hyper; MIT. The browser supplies the drawing and camera APIs. | Recommended if a thin JS client is acceptable: one UI delivery path, no desktop packaging requirement, phone can open the same server. Requires testing actual browser window behavior. |
| Tauri + Wry + web interface | Tauri combines a Rust backend with HTML in the system webview, and uses TAO/Wry for native windows/webviews. Tauri is MIT or Apache-2.0; it does not bundle a complete browser engine. | Useful if a packaged `.app`, native window control, or kiosk integration is required. It still uses web UI technology, and the phone needs an HTTP endpoint. Do not add it solely to accelerate these simulation sizes. |
| Native egui/eframe + small phone web endpoint | eframe supports native macOS and Wasm targets. Native eframe supports multiple operating-system viewports; web eframe does not. egui is dual MIT/Apache-2.0. | Best alternative for a predominantly Rust desktop UI. Requires two presentation surfaces: native desktop and browser phone. Verify Cyrillic font rendering and projected text sizes. |
| Bevy | Rust game engine, dual MIT/Apache-2.0. | A reasonable option for substantial game scenes, animation tooling, or richer visuals. For small 2D boards and replay controls, its engine abstractions are additional work without a demonstrated requirement. No claim is made about measured binary size or speed. |

Sources: [Tauri architecture](https://v2.tauri.app/concept/architecture/), [Tauri repository and license](https://github.com/tauri-apps/tauri), [eframe README](https://github.com/emilk/egui/blob/main/crates/eframe/README.md), [native multi-viewport implementation](https://github.com/emilk/egui/blob/main/crates/egui/src/viewport.rs), [egui repository and license](https://github.com/emilk/egui), [Bevy repository and license](https://github.com/bevyengine/bevy).

The inspected eframe release/changelog shows 0.37.0 on 2026-10-15, including current macOS and text/font work. This provides evidence of current maintenance, not a guarantee that a particular release is suitable without testing. Match code to the pinned version: recent eframe APIs have changed. [eframe changelog](https://github.com/emilk/egui/blob/main/crates/eframe/CHANGELOG.md), [egui releases](https://github.com/emilk/egui/releases)

### What “all Rust” means in a browser

Rust/Wasm can implement application logic and drawing, but browser DOM, camera, and network APIs remain browser APIs. `wasm-bindgen` and `web-sys` provide bindings and JavaScript interoperation; Wasm does not remove that boundary. A Rust frontend is possible, but adds a Wasm build/delivery layer and still needs HTML/browser integration. A small JS adapter is a scope choice, not evidence that the compute engine is slow. [wasm-bindgen guide and web-sys examples](https://rustwasm.github.io/docs/wasm-bindgen/)

## One authoritative engine, independent replay

Proposed structure:

1. Parse keyboard input or the reviewed scan into the same typed submission.
2. Produce an editable preview without reserving or consuming an attempt.
3. Confirm through one server operation that validates session/group, team, game, attempt, and uniqueness before registering work.
4. Calculate on bounded worker threads independently of any display connection.
5. Commit the result and replay metadata, then notify views.
6. Render a replay from computed data. Pause, speed, next-step, and demo annotations change presentation, not scores.

Keep this modular inside one application initially. Separate deployable services, a GPU simulation pipeline, or an ECS are not justified by the stated workload alone.

From the provided budgets, a full bats attempt has at most `80 × 60 × 120 × 3 = 1,728,000` individual movement evaluations; six such attempts have at most `10,368,000`, before collision and fitness costs. These are operation-count calculations, not elapsed-time estimates. Benchmark the actual engine and complete application on this Mac before promising latency.

For Life, an implementation can use a bounded internal board with a proven empty margin for the 40-step horizon while preserving the required effectively unbounded/no-wrap behavior. Keep world coordinates distinct from the 8×8 paper coordinates. For bats, record the course, evolution settings, seeds, scoring version, and simulation version with each attempt. Store enough to replay the actual run; do not replace it with a visually convenient independent run.

CPU-heavy work must not run uninterrupted inside an async request future. Tokio recommends limiting concurrent CPU work submitted through `spawn_blocking`, for example with a semaphore; a dedicated worker pool is another option. Start with a small bounded pool and measure rather than creating a thread for every team/seed combination. Cancellation of already-running `spawn_blocking` work is not automatic, so define shutdown/recovery behavior explicitly. [Tokio spawn_blocking documentation](https://docs.rs/tokio/latest/tokio/task/fn.spawn_blocking.html)

### Browser background behavior

Browsers commonly stop `requestAnimationFrame` callbacks in background tabs and throttle timers. Losing focus is distinct from a page becoming hidden. Therefore, neither authoritative simulation progress nor persistence may depend on browser timers. A hidden team page may stop drawing while the Rust computation completes; when shown again it should fetch the current result and support replay from a known point. Test minimized, covered, and nonfocused windows separately on the actual browser. A webview wrapper should not be assumed to remove lifecycle restrictions. [MDN Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)

For a single projected overview, a 3×2 layout gives six continuously visible team panels without hidden tabs. Separate team URLs can also be opened in independent windows. The exact arrangement is a user decision. If “six screens” means physical monitors directly connected to this Mac, Apple lists support for only two external displays for M1 Pro; six direct external outputs are not a software-only requirement. Browser clients on separate devices are a different arrangement. [Apple 14-inch 2021 MacBook Pro specifications, Display Support](https://support.apple.com/en-us/111902)

## Phone capture through Tailscale

Recommended path:

`phone browser → private HTTPS Tailscale Serve URL → localhost axum service → scan preview → teacher confirmation → engine`

Tailscale Serve proxies a local service to other permitted devices in the tailnet. Funnel is the separate public-internet feature and is unnecessary here. Serve requires HTTPS to be enabled for the tailnet; access-control rules still apply. [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve), [local development server setup](https://tailscale.com/docs/use-cases/application-testing/share-local-dev-server-with-team)

An illustrative command to run later, after the app exists and the network choice is settled, is `tailscale serve --bg http://127.0.0.1:3000`. It has **not** been run. The CLI supports a local port proxy, and macOS App Store/Standalone variants can share ports even though their file/directory serving is restricted. The app should bind to loopback when accessed only through Serve. [Serve CLI](https://tailscale.com/docs/reference/tailscale-cli/serve), [Serve examples and macOS limitation](https://tailscale.com/docs/reference/examples/serve)

Use a valid HTTPS URL for an in-page camera. `getUserMedia()` requires a secure context and user camera permission. A plain `http://100.x.y.z` Tailscale address does not become a browser secure context merely because Tailscale encrypts its traffic. `localhost` exceptions apply to the device running the browser, so phone `localhost` is not the Mac. [MDN getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia), [secure-context rules](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts), [Tailscale HTTPS explanation](https://tailscale.com/docs/how-to/set-up-https-certificates)

Provide file/photo upload as an alternative to a live camera preview, and retain the required keyboard/graphical input when capture is unavailable. This research has not verified the particular phone's browser, camera permission behavior, Tailscale connection, or classroom connectivity. These must be checked with the real phone. Keep photos on the Mac by default and never serve the local teacher-material directory as a static website.

### Offline operation and a direct local phone fallback

The user clarified that normal operation, apart from transferring the phone photo, should ideally be fully offline. Make the Mac executable, scoring, demos, storage, manual input, and local file import independent of internet access and of a running Tailscale client. Start and serve the teacher interface on loopback immediately; do not block startup waiting for tailnet authentication, certificates, a network probe, or a model download.

Bundle every required HTML/JS/CSS file, Cyrillic font, icon, demo asset, and approved model/runtime with the installed application. Resolve assets from the local package or embedded bytes. Have no runtime CDNs, remote fonts, analytics, external APIs, or automatic downloads. Fetch any selected pretrained weights during development/setup, then pin their version/checksum and retain their license alongside the package. Which model, if any, belongs in that package remains the form-scanning research decision.

Tailscale remains a convenient optional transport, not an offline guarantee. Its documentation says pre-established communication can survive coordination-server unavailability using cached keys/policies, with limits such as expiry and inability to add devices or refresh configuration. Connections can also use internet-hosted DERP relays when a direct route fails. Establish and test the phone-to-Mac path before the session, but do not assume first connection, a network change, or a restart will work without internet. [Coordination-server outage behavior](https://tailscale.com/docs/reference/coordination-server-down), [control/data-plane responsibilities](https://tailscale.com/kb/1508/control-data-planes), [direct and relayed connection types](https://tailscale.com/docs/reference/connection-types)

Proposed fallback choices, in order of implementation simplicity:

| Situation | Proposed path | Limits to verify |
| --- | --- | --- |
| Mac alone, no networking | Open the local teacher UI, type/click the submission, or import an image already on the Mac. | Must work from a fresh normal launch with internet and Tailscale unavailable. |
| Phone and Mac on a reachable shared Wi-Fi or hotspot | An explicit local-network mode serves an upload form on the selected Mac LAN address. Use a file input to upload a photo; on supporting phones, `accept="image/*" capture="environment"` requests the rear-camera capture control. | Browser/OS capture behavior varies. Wi-Fi client isolation, hotspot routing, and the Mac firewall must be tested on the actual setup. Do not call `getUserMedia()` on an HTTP LAN page. |
| Offline phone with a trusted local HTTPS origin already provisioned | The same LAN endpoint over HTTPS can offer a custom live `getUserMedia()` preview. | The phone must trust the certificate and resolve/reach its hostname without internet. This adds setup and is unnecessary if the native photo/file picker is sufficient. |
| Phone cannot reach the server | Transfer the image to the Mac through an available local OS/file-transfer method, then import it in the teacher UI; otherwise use the preserved manual input. | Choose and rehearse a method supported by the actual phone. |

HTML Media Capture extends the file-upload control and is distinct from continuous camera streaming through `getUserMedia()`. The specification defines native capture selection via `capture`, and MDN marks the attribute as having limited availability; ordinary file selection is the fallback. Thus a local HTTP upload page with photo/file selection is a practical candidate without provisioning HTTPS, but direct camera capture on that page must be verified on the actual phone. A secure-context requirement applies to `getUserMedia()`, including when the LAN itself has no internet. [W3C HTML Media Capture](https://www.w3.org/TR/html-media-capture/), [MDN file input](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file), [MDN capture attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture), [MDN getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)

## Persistence and reproducibility

`rusqlite` supplies SQLite bindings in Rust under MIT; its `bundled` feature compiles a vendored SQLite, avoiding dependence on the system SQLite version. SQLite itself is public domain. A single local database is a practical starting point. [rusqlite README and bundled dependency details](https://github.com/rusqlite/rusqlite)

Use transactions to register an attempt, change its status, and commit its result. Enforce the submission identity with a database uniqueness constraint, not only a UI check. Preserve separate session/group identities, so changing from the first group to the second creates clean standings while retaining history. On restart, recover completed attempts from storage and handle interrupted attempts explicitly; replay and browser reconnection must not register a new attempt.

SQLite provides atomic transactions. WAL allows readers alongside a writer but still has only one writer, and requires local same-host storage. WAL with `synchronous=FULL` is a reasonable proposed durability setting for these small result writes; `NORMAL` can lose recent committed transactions after a power failure. Keep writes off render callbacks. Test process termination and application restart; do not claim a tested power-loss guarantee. [SQLite atomic commit](https://www.sqlite.org/atomiccommit.html), [WAL behavior](https://www.sqlite.org/wal.html), [synchronous modes](https://www.sqlite.org/pragma.html#pragma_synchronous)

Use a named deterministic PRNG such as `ChaCha8Rng`, fixed-width sampled integers, stable iteration/tie-breaking, and stored seeds. The `rand_chacha` documentation describes its generators as deterministic and portable. `StdRng` and `SmallRng` are explicitly nonportable in the Rand reproducibility policy; named generators alone do not freeze the behavior of changing sampling distributions or the rest of the simulation. Pin dependency versions and record engine/configuration versions. For replay across builds, use recorded trajectories or a versioned deterministic engine; integer/fixed-point movement can reduce floating-point variability if the chosen model permits it. [rand_chacha](https://docs.rs/rand_chacha/latest/rand_chacha/), [Rand reproducibility policy](https://rust-random.github.io/book/crate-reprod.html)

## Measurements to agree before implementation

These are proposed acceptance measurements, not achieved results or agreed thresholds:

- Measure release-build elapsed time for Life and all nine bats parameter combinations with the same three seeds, first sequentially and then with six team runs queued/running.
- Measure photo-to-editable-preview latency on the actual phone, separating image upload, decode/rectification, mark reading, response transfer, and display time. Report cold and warm results, median and high percentiles.
- Measure interface response time, memory, CPU, and visible replay smoothness while scans and six computations run together. Use the actual projected/window configuration.
- Hide/minimize a team window during a run, restore it, and verify identical scores and usable replay. Confirm the teacher interface stays responsive.
- Confirm that simultaneous duplicate confirmations, upload retries, reconnects, and rescans do not consume or rerun an attempt twice.
- Terminate/restart after confirmation and after result completion; verify recorded history, in-progress handling, and distinct first/second-group standings.
- Launch normally with internet unavailable and Tailscale stopped; verify manual input, simulations, Cyrillic fonts, demos, persistence, image import, and restart recovery. Confirm the application makes no required requests outside loopback and any explicitly selected phone-transport connection.
- Test phone transfer in the intended classroom network, then test the chosen same-Wi-Fi/hotspot or local-file fallback without internet. Verify the actual phone's native capture/file picker separately from the HTTPS live-preview path.

## Decisions still needed from the user

1. Six panels in a shared overview, six independent OS windows, or six separate client devices? Which display arrangement is actually available?
2. Is a small browser JS layer acceptable if all simulation/scanning/scoring stays native Rust/C?
3. Does confirmation happen on the phone, on the Mac, or on either, and should accepted runs start immediately or wait for a coordinated round?
4. What latency and animation-duration targets make the classroom flow comfortable?
5. Is the phone already on the same tailnet, and what offline/network fallback is acceptable?
6. Should the bats result replay show all three seeds, the seed corresponding to the median, or another explicitly labeled selection?

The project-level design and test seams should be agreed through the requested grilling/spec workflow before code is written.
