#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/build-env.sh"
cd "$ec_games_root"

echo 'Installing pinned build dependencies and local inference artifacts.'
npm --prefix web ci --no-audit --no-fund
cargo +1.90.0 fetch --locked
python3 tools/model.py fetch --output models/omr_model.onnx --runtime-dir models
"$ec_games_root/scripts/build.sh"
echo 'Setup complete. Start the built checkout with ./target/release/ec-games; ./scripts/run.sh selects the separately installed reviewed classroom package. Normal use needs no internet.'
