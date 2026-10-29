#!/usr/bin/env bash
set -euo pipefail
ec_games_root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ec_games_root"

if [[ ! -x target/release/ec-games || ! -f web/dist/index.html ]]; then
  echo 'The local application has not been built. Run ./scripts/setup.sh once while online.' >&2
  exit 1
fi
exec "$ec_games_root/target/release/ec-games" "$@"
