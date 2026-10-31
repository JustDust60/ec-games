# Build and classroom operation

The interface text is Russian. These operator/development notes are English.

For the screen-by-screen teaching/operator workflow, read the **[Teacher's user guide](user-guide.md)**. This document covers installation, builds, and network operation.

## One-time setup

From the repository root, while online:

```sh
./scripts/setup.sh
```

Setup installs the pinned frontend/Rust dependencies, fetches the original reference model and native inference runtime, and builds the source checkout. The revised reader uses the selected weights bundled in `assets/scanner/`, while the downloaded original remains available for comparison/training. Setup uses the existing versioned Rust and nvm Node installations on this Mac. It does not repair Homebrew or change global toolchain defaults. Do not run setup/build over an app that is currently serving the checkout.

If a different Node installation is needed, set `EC_GAMES_NODE_BIN` to its `bin` directory. `EC_GAMES_CARGO_HOME` and `EC_GAMES_NPM_CACHE` can select task-specific build caches. Model and generated-data directories are ignored by Git.

## Start locally

```sh
./scripts/run.sh
```

This is the selected reviewed classroom package; see the [current refinement/package evidence](validation/classroom-refinements-handoff.md) and [guide](user-guide.md). Stop the previous server in its own terminal first, then reload every teacher, wall and phone tab after switching. The main `scripts/run.sh` delegates to the unchanged `.local/releases/revision5-classroom-refinements/run.sh` launcher. It selects that package's matching binary, interface and model; a missing package is an explicit error, with no fallback to an older installed binary.

Open `http://127.0.0.1:3000` on the Mac. The package serves its built assets itself; no Node server, cloud inference, or internet connection is required. Keep the terminal running. Stop with Control-C.

Open `/` (or `/teacher`) for teacher control and `/wall` on the extended/projected display. Choose the game, import a sheet or use manual input, check/edit the preview, and press that team's Start button. Large results appear after playback, or use the result control to skip. Runs are unlimited; record the chosen competition results manually. There are no group, attempt, or saved-classroom-state controls.

Expand a pane in the wall and return with **Все 6**. A dedicated URL such as `/team/3` is also available. Use `/capture` on the phone. The phone uploads the sheet; review and Start stay on the Mac.

Use **Поровну** on `/wall` to restore all six panes to equal sizes, including after an expanded view. This changes only layout and focus; current games and playback continue.

## Phone over private Tailscale HTTPS

After the app is running on loopback and both devices are connected to the existing tailnet:

```sh
tailscale serve --bg http://127.0.0.1:3000
tailscale serve status
```

Open the printed private HTTPS URL with `/capture` appended on the phone. This uses Tailscale Serve, not public Funnel. Tailnet HTTPS and access rules must permit it. A new Tailscale connection is not guaranteed during an internet outage; rehearse it before class.

The commands above are an operator procedure. Service configuration is recorded separately in the final validation notes if it is actually performed during development.

## Same Wi-Fi or hotspot fallback

Stop the existing server first, then restart with an explicit LAN listener. A server restart clears the current runners:

```sh
./scripts/run.sh --bind 0.0.0.0:3000
```

Find the Mac's address on the shared network, then open `http://MAC_LAN_IP:3000/capture` on the phone. Shared Wi-Fi may isolate clients; a phone hotspot may be easier to rehearse. This mode exposes the teacher controls to reachable devices on that network, so use the classroom/private network.

The native photo/file picker is the fallback on local HTTP. A custom live browser camera requires trusted HTTPS; Tailscale encryption alone does not make an HTTP IP address a browser secure context. Actual phone behavior remains a physical acceptance check.

## Transient state and fallback

- Each server launch starts empty. A browser reload reconnects to the current server; a server restart clears all runners, previews, map assignments/starts/prepared-map inventory, and demo controls.
- There is no database, attempt history, group selector, or restart recovery. Existing legacy state files are not read or removed. No `--data-dir` is required.
- Intentional identical runs are allowed indefinitely. Preview and Start again; accidental reuse of a consumed draft is rejected.
- If capture or recognition fails, enter the concise command or edit cells/choices directly on the Mac. Saved photos and optional single-page PDFs can be selected with **Выбрать фото или скан** on the phone, or **Загрузить бланк** on the Mac. PDF rasterization uses built-in macOS Core Graphics offline; one page per file, below the existing 15 MB limit. Camera capture remains available.
- Legacy printed attempt boxes are ignored. Team identification and editable preview confirmation remain required. The revised reader recognizes the fixed four-choice A4 bats PDF and its exact versioned QR. Legacy bats scans leave echo/pace unresolved until explicitly reviewed. Global quality failures request a retake; local ambiguity stays unselected and blocks Start until reviewed. Manual input remains independent.
- The bundled twelve-map qualified pool needs no network. Background map preparation evaluates genuine candidates, can take tens of seconds per accepted map, and does not assign them. Explicitly replace one/all maps after preparation; inventory is transient.
- **Новые старты** cycles three disclosed audited triplets. Keep map, starts, hunger and target fixed for a one-choice comparison. Different team maps have raw scores; no normalized cross-map ranking is generated.
- Keep teacher PDFs, the full source JSON, photos, generated data, and model weights out of public issue attachments and static web assets.
- Reopening the wall does not restart a run. Teacher playback and demo commands are shared through the current server.

## Rebuild after a source change

```sh
./scripts/build.sh
```

This rebuild is explicitly offline and expects the setup dependencies already in their caches. It replaces the checkout's browser assets and release binary. Use `./target/release/ec-games` from the repository root when deliberately launching that rebuilt checkout; `scripts/run.sh` continues selecting the reviewed package. To preserve a running installation, use `scripts/stage-release.sh NEW_DIRECTORY PREPARED_MODEL_DIRECTORY`; the model directory must contain the selected weights, matching manifest, native runtime and notices as described in `models/README.md`. Re-run setup online only when dependencies or model artifacts actually change.

## Rehearsal checklist

1. Launch without internet. Open teacher and wall pages on the intended displays; test focus/restore and resizing.
2. Import each form type, verify team/game/fields, correct an input, and press Start.
3. Run identical input repeatedly; no attempt allowance should be consumed. Record selected results manually.
4. Run all six teams and import another photo while replays are visible.
5. Use teacher pause/reset/result controls and confirm the projected wall follows them.
6. Run endless Life past step 40; test pan/zoom, Fit, reset, and stop. Try the glider gun.
7. Open **Паттерны**, select an advanced example, and test fast motion/looping and manual explanation steps.
8. Try **Голод** and **Цель**, shuffle shared bats starts, and replace one team's map or all maps; prepare/cancel additional maps; previous replays must keep their original setup. Confirm the simple teaching demo is unaffected.
9. Stop and restart the server; current slots must be empty. Keep any needed score notes first.
10. Rehearse real phone transfer, dark filled pen/marker squares, room lighting, and the classroom projector. Use the [limited-sheet scanner checklist](trials/scanner-revision5.md); pencil/ticks/erasures are not primary supported marks. Synthetic checks do not establish physical-photo accuracy.

Measured results and unperformed physical checks belong in `docs/validation/`; this checklist does not claim they have passed. The [classroom handoff report](validation/classroom-revision5-handoff.md) records selected-source software/performance evidence, the explicitly waived ranking research gate and pending physical trials. Revision 4 and earlier reports remain historical evidence.
