# DB-2 classroom games

A local Rust application for six teams playing Conway's Game of Life and a genetic-algorithm bats game. A small TypeScript interface shows six independent runners, accepts editable paper-form scans from a phone, and provides annotated Russian demos. The teacher records winners manually; there is no tournament scoreboard.

Conversation, code, and technical documentation are English. Every game-facing message is simple Russian.

For launch instructions and a complete walkthrough of the controls, phone scanning, both games, demos, rehearsal data, and recovery, read the **[Teacher's user guide](docs/user-guide.md)**.

## Setup and start

Run once while online:

```sh
./scripts/setup.sh
```

Then start locally, including without internet:

```sh
./scripts/run.sh
```

Open `http://127.0.0.1:3000`. Node and Python are not application servers; the Rust executable serves the built interface and performs simulation and native model inference. Setup fetches pinned dependencies and local inference artifacts. Normal operation does not download models, scripts, fonts, or other assets.

See [operations](docs/operations.md) for private Tailscale HTTPS, same-Wi-Fi/hotspot capture, independent rehearsal data, and offline fallback. The phone route is `/capture`; dedicated team views use `/team/1` through `/team/6`.

## Teacher flow

1. Choose the group and game on the Mac.
2. Photograph the entire DB-2 sheet on the phone or enter a concise command on the Mac.
3. Check the reconstructed input in its team runner. Edit cells or choices directly if needed.
4. Press that runner's Start button. Its simulation starts immediately and displays the result automatically.

Manual examples:

```text
3 L 2 C4 D5 E3 E4 E5
3 L 2 P6
3 E 1 2 1
```

The printed QR identifies the form template only. It does not identify the team or attempt and never starts a simulation by itself. Recognition requires a teacher-confirmed preview; uncertain or conflicting marks must remain correctable.

## Scanning, synthetic data, and training

The scanner uses the unchanged DB-2 form geometry and a small pretrained checkbox model with native local inference. The model's exact artifact and output semantics were independently inspected; see [evaluation](docs/research/model-evaluation.md). Pretrained confidence alone is insufficient for faint pencil and erasures, so scanner quality checks and manual correction remain part of the flow.

Synthetic-data and optional model-adaptation tools are under `tools/`. Generated data, downloaded weights/runtime libraries, and classroom state stay local and are ignored by Git. Follow their command-line help and the scanner's tooling documentation for reproducible generation, split isolation, and export/evaluation. Synthetic results do not establish real-photo accuracy.

## Development

The repository pins Rust 1.90.0 and the existing Node 24.21.0 installation. The build helper avoids this Mac's unrelated broken Homebrew Node installation without changing global software.

```sh
source scripts/build-env.sh
cargo +1.90.0 test --locked --offline
cargo +1.88.0 fmt --all --check
npm --prefix web test
```

Tests exercise the agreed public application HTTP interface, public data/model tools, and real-browser user flows. See [development verification](docs/validation/development.md) and subsequent files in `docs/validation/` for actual results and physical checks still outstanding.

The agreed behavior is in the [specification](docs/specs/db2-system.md), with a [shared HTTP contract](docs/specs/http-interface.md) and [implementation task graph](docs/specs/implementation-plan.md). Repository skill configuration lives in `docs/agents/` and can be edited directly.
