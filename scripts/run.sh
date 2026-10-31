#!/usr/bin/env bash
set -euo pipefail
ec_games_root="$(cd "$(dirname "$0")/.." && pwd)"
ec_games_launcher="$ec_games_root/.local/releases/revision5-classroom-refinements/run.sh"

if [[ ! -x "$ec_games_launcher" ]]; then
  echo 'The reviewed classroom package is missing: .local/releases/revision5-classroom-refinements/run.sh' >&2
  echo 'Restore that package, or launch a deliberately built source checkout with ./target/release/ec-games.' >&2
  exit 1
fi
exec "$ec_games_launcher" "$@"
