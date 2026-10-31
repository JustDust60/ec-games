# DB-2 classroom games

A local Rust application for six teams playing Conway's Game of Life and a genetic-algorithm bats game. A small TypeScript interface separates teacher controls from a full-screen six-team projection, accepts editable paper-form scans from a phone, and provides classic annotated Russian demos. Bats explore branching castle routes with an optional hunger/food challenge. Runs are unlimited and transient; the teacher chooses scored runs and records results manually.

Conversation, code, and technical documentation are English. Every game-facing message is simple Russian.

For launch instructions and a complete walkthrough of the controls, phone scanning, both games, demos, free play, and troubleshooting, read the **[Teacher's user guide](docs/user-guide.md)**.

## Launch the classroom build on this Mac

After stopping any previous server yourself, launch the selected classroom package:

```sh
cd /Users/melikhov/Repos/ec-games
./scripts/run.sh
```

Reload teacher, wall and phone tabs. The [three quick bats runs](docs/trials/bats-revision5-2.md) reproduce passing, middle and strong scores. Every offered map/audited start profile has three certified passing recipes. Q46 A selects this classroom build and parks stricter ranking research; its failed studies remain recorded. Follow the [limited-sheet scanner checklist](docs/trials/scanner-revision5.md); fresh physical recognition remains unverified. This package stays unchanged. See the [current refinement/package evidence](docs/validation/classroom-refinements-handoff.md).

## Development setup

The selected application source includes the reviewed Life, transition, Apple-PDF and simple teaching refinements; game/scanner code and certificates retain their reviewed identities. Later controller experiments are archived in Git history. The commands below build/install the source checkout; they replace its separate installed files. The main `scripts/run.sh` delegates to the unchanged reviewed package at `.local/releases/revision5-classroom-refinements/run.sh`, selecting its binary, interface and model together. It refuses to launch an older checkout if that package is missing.

Run once while online:

```sh
./scripts/setup.sh
```

To deliberately run that newly built source checkout, including without internet:

```sh
./target/release/ec-games
```

Open `http://127.0.0.1:3000` for teacher controls and `http://127.0.0.1:3000/wall` on the projector. Stop with Control-C in the server terminal. Each server launch starts with empty team slots; there are no saved attempts or groups. Node and Python are not application servers; the Rust executable serves the built interface and performs simulation and native model inference. Setup fetches pinned dependencies and local inference artifacts. Normal operation does not download models, scripts, fonts, or other assets.

See [operations](docs/operations.md) for private Tailscale HTTPS, same-Wi-Fi/hotspot capture, offline fallback, and rebuilding. The phone route is `/capture`; dedicated team views use `/team/1` through `/team/6`.

## Teacher flow

1. Choose the game on the teacher page; place the wall page on the extended display.
2. Photograph the entire DB-2 sheet on the phone or enter a concise command on the Mac.
3. Check the reconstructed input in its team runner. Edit cells or choices directly if needed.
4. Press that runner's Start button. Its simulation starts immediately; large goal results appear after playback. Repeat as often as you like.

Manual examples:

```text
3 L C4 D5 E3 E4 E5
3 L P6
3 E 3 3 3 2
```

For bats, the four option numbers are Изменения / Родители / Эхо / Темп, each 1–3. The [historical revision 4 teacher-trial cases](docs/trials/bats-prototype.md) retain that old engine's scores and comparisons; they do not describe the current checkout or staged candidate. Use the [current revision 5 examples](docs/trials/bats-revision5-2.md) for this build. Each team has a different qualified generated castle; raw results and awards remain under teacher control.

The [four-choice A4 bats sheet](output/pdf/bats-form-v4.pdf) is integrated into the revised scanner. Keep the already printed sheets; no reprint is needed. Legacy two-choice bats scans leave echo and pace explicitly unselected until corrected.

The printed QR identifies the form template only. It does not identify the team and never starts a simulation by itself. Recognition requires a teacher-confirmed preview; uncertain or conflicting marks must remain correctable.

## Scanning, synthetic data, and training

The scanner uses the fixed DB-2 form geometry, corrected optical processing and a small checkbox network with native inference. Its weights were adapted using synthetic data; the supplied real photo was used to develop optical rules and now reads exactly. Corrected optics and the hybrid tied on whole-sheet evaluation, so no extra neural benefit is claimed. See the [scanner measurements](docs/validation/revision5-scanner.md). Global quality rejection, local unresolved fields and teacher review remain part of the flow; fresh real-photo readiness is provisional.

Synthetic-data and optional model-adaptation tools are under `tools/`. Generated data and downloaded weights/runtime libraries stay local and are ignored by Git. Classroom runners live only in memory; legacy state files are left untouched. Follow their command-line help and the scanner's tooling documentation for reproducible generation, split isolation, and export/evaluation. Synthetic results do not establish real-photo accuracy.

## Development

The repository pins Rust 1.90.0 and the existing Node 24.21.0 installation. The build helper avoids this Mac's unrelated broken Homebrew Node installation without changing global software.

```sh
source scripts/build-env.sh
cargo +1.90.0 test --locked --offline
cargo +1.88.0 fmt --all --check
npm --prefix web test
```

Tests exercise the agreed public application HTTP interface, public data/model tools, and real-browser user flows. See the [current classroom handoff](docs/validation/classroom-revision5-handoff.md) for measured results and physical checks still outstanding. Earlier development and revision reports remain historical evidence.

The current classroom revision follows the [reliable bats specification and Q46 amendment](docs/specs/reliable-bats-defaults.md), [scanner specification](docs/specs/robust-local-form-recognition.md) and [maintained task graph](docs/resume-checkpoint.md#tasks). The [research archive](docs/validation/revision5-research-archive.md) preserves unselected experiments and failed ranking studies. Earlier specifications/reports are historical context; revision 2 supersedes original attempt, group, persistence, display and demo rules. Repository skill configuration lives in `docs/agents/`.
