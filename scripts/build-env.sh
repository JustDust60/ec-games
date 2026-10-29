#!/usr/bin/env bash
# Source from build/setup scripts; the finished application does not need Node.

ec_games_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ec_games_node_bin="${EC_GAMES_NODE_BIN:-$HOME/.nvm/versions/node/v24.21.0/bin}"

if [[ -x "$ec_games_node_bin/node" ]]; then
  export PATH="$ec_games_node_bin:$PATH"
fi
if ! node --version >/dev/null 2>&1; then
  echo 'A working Node.js 24 installation is needed to build the interface.' >&2
  echo 'Set EC_GAMES_NODE_BIN to its bin directory, then rerun setup.' >&2
  return 1
fi
if [[ -n "${EC_GAMES_CARGO_HOME:-}" ]]; then
  export CARGO_HOME="$EC_GAMES_CARGO_HOME"
fi
export npm_config_cache="${EC_GAMES_NPM_CACHE:-$ec_games_root/.cache/npm}"
