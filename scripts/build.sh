#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/build-env.sh"
cd "$ec_games_root"

npm --prefix web run build
cargo +1.90.0 build --release --locked --offline
