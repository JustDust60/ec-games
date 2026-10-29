# Build and classroom operation

The interface text is Russian. These operator/development notes are English.

For the screen-by-screen teaching/operator workflow, read the **[Teacher's user guide](user-guide.md)**. This document covers installation, builds, and network operation.

## One-time setup

From the repository root, while online:

```sh
./scripts/setup.sh
```

Setup installs the pinned frontend/Rust dependencies, fetches the pinned model and native inference runtime, and builds the local release application. It uses the existing versioned Rust and nvm Node installations on this Mac. It does not repair Homebrew or change global toolchain defaults.

If a different Node installation is needed, set `EC_GAMES_NODE_BIN` to its `bin` directory. `EC_GAMES_CARGO_HOME` and `EC_GAMES_NPM_CACHE` can select task-specific build caches. Model and generated-data directories are ignored by Git.

## Start locally

```sh
./scripts/run.sh
```

Open `http://127.0.0.1:3000` on the Mac. The finished app serves its built assets itself; no Node server, cloud inference, or internet connection is required. Keep the terminal running. Stop with Control-C.

The normal flow is: choose the group and game, import a sheet or use manual input, check/edit the preview in its team panel, and press that panel's Start button. Results appear for that run. The teacher records winners separately.

Use a dedicated team URL such as `/team/3` when a larger team view is useful. Use `/capture` on the phone. The phone uploads the sheet; review and Start stay on the Mac.

## Phone over private Tailscale HTTPS

After the app is running on loopback and both devices are connected to the existing tailnet:

```sh
tailscale serve --bg http://127.0.0.1:3000
tailscale serve status
```

Open the printed private HTTPS URL with `/capture` appended on the phone. This uses Tailscale Serve, not public Funnel. Tailnet HTTPS and access rules must permit it. A new Tailscale connection is not guaranteed during an internet outage; rehearse it before class.

The commands above are an operator procedure. Service configuration is recorded separately in the final validation notes if it is actually performed during development.

## Same Wi-Fi or hotspot fallback

Stop the existing server first, then restart with an explicit LAN listener (keep the same data directory to recover the current runners):

```sh
./scripts/run.sh --bind 0.0.0.0:3000
```

Find the Mac's address on the shared network, then open `http://MAC_LAN_IP:3000/capture` on the phone. Shared Wi-Fi may isolate clients; a phone hotspot may be easier to rehearse. This mode exposes the teacher controls to reachable devices on that network, so use the classroom/private network.

The native photo/file picker is the fallback on local HTTP. A custom live browser camera requires trusted HTTPS; Tailscale encryption alone does not make an HTTP IP address a browser secure context. Actual phone behavior remains a physical acceptance check.

## Recovery and fallback

- If capture or recognition fails, enter the concise command or edit cells/choices directly on the Mac.
- Invalid input or an unconfirmed preview must not consume an attempt.
- A duplicate import or repeated confirmation must not start the same registered attempt twice.
- Restart with the same data directory for lightweight current-run recovery. Use `--data-dir` to choose an independent rehearsal store.
- Keep teacher PDFs, the full source JSON, photos, generated data, and model weights out of public issue attachments and static web assets.

For preparation, stop the existing process and start with `./scripts/run.sh --data-dir .local/rehearsal`. To begin the lesson with clean attempts while preserving preparation data, stop it and use a fresh directory, for example `./scripts/run.sh --data-dir .local/classroom-2026-10-31`.

## Rebuild after a source change

```sh
./scripts/build.sh
```

This rebuild is explicitly offline and expects the setup dependencies already in their caches. Re-run setup online only when dependencies or model artifacts actually change.

## Rehearsal checklist

1. Launch without internet; check fonts, six runners, both games, manual input, and demos.
2. Import each form type and verify group, team, attempt, and fields before Start.
3. Check a duplicate scan, an unreadable QR/manual orientation, and an uncertain mark.
4. Run all six teams and import another photo while replays are visible.
5. Hide and restore a dedicated team view; verify the actual result and replay remain available.
6. Restart with the same rehearsal data directory and verify current state and duplicate protection.
7. Rehearse phone transfer on the actual classroom Wi-Fi/hotspot and private Tailscale URL.
8. Check real pencil, pen, marker, shadows, and erasures when real photos are available. Synthetic checks do not establish camera accuracy.

Measured results and unperformed physical checks belong in `docs/validation/`; this checklist does not claim they have passed.
