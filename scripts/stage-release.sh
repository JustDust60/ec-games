#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/build-env.sh"
cd "$ec_games_root"

if [[ $# != 2 ]]; then
  echo 'Usage: ./scripts/stage-release.sh NEW_DIRECTORY PREPARED_MODEL_DIRECTORY' >&2
  echo 'Builds a separate release without changing the running app or installed models.' >&2
  exit 2
fi

ec_games_release_dir="$(python3 -c 'import pathlib,sys; print(pathlib.Path(sys.argv[1]).resolve())' "$1")"
ec_games_model_dir="$(python3 -c 'import pathlib,sys; print(pathlib.Path(sys.argv[1]).resolve())' "$2")"
for ec_games_required_file in omr_model.onnx libonnxruntime.dylib recognizer-v3.json; do
  if [[ ! -f "$ec_games_model_dir/$ec_games_required_file" ]]; then
    echo "Missing prepared model artifact: $ec_games_model_dir/$ec_games_required_file" >&2
    exit 1
  fi
done
python3 - "$ec_games_root" "$ec_games_model_dir" <<'PY'
import hashlib
import json
import pathlib
import sys

root, models = map(pathlib.Path, sys.argv[1:])
expected_path = root / 'assets/scanner/recognizer-v3.json'
if not expected_path.is_file():
    sys.exit('The selected scanner manifest is missing from this source checkout.')
expected = json.loads(expected_path.read_text())
prepared = json.loads((models / 'recognizer-v3.json').read_text())
for key in ['version', 'model_sha256', 'preprocessing', 'decision_policy', 'policy']:
    if prepared.get(key) != expected.get(key):
        sys.exit(f'Prepared model manifest does not match the selected source: {key}')
if hashlib.sha256((models / 'omr_model.onnx').read_bytes()).hexdigest() != expected['model_sha256']:
    sys.exit('Prepared model weights do not match the selected scanner checksum.')
PY
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo 'Commit tracked source changes before staging a reproducible release.' >&2
  exit 1
fi
if [[ -e "$ec_games_release_dir" ]]; then
  echo "Choose a new release directory; this path already exists: $ec_games_release_dir" >&2
  exit 1
fi

mkdir -p "$(dirname "$ec_games_release_dir")"
mkdir "$ec_games_release_dir"
ec_games_stage_target="${EC_GAMES_STAGE_TARGET_DIR:-$ec_games_root/.cache/stage-target}"
cargo +1.90.0 build --release --locked --offline --target-dir "$ec_games_stage_target" --bin ec-games --bin ec-games-scan
npm --prefix web run build -- --outDir "$ec_games_release_dir/web/dist"
mkdir -p "$ec_games_release_dir/bin" "$ec_games_release_dir/models"
cp "$ec_games_stage_target/release/ec-games" "$ec_games_stage_target/release/ec-games-scan" "$ec_games_release_dir/bin/"
cp -R "$ec_games_model_dir/." "$ec_games_release_dir/models/"

python3 - "$ec_games_release_dir/models/omr_model.onnx" "$ec_games_release_dir/model.sha256" <<'PY'
import hashlib
import pathlib
import sys

pathlib.Path(sys.argv[2]).write_text(hashlib.sha256(pathlib.Path(sys.argv[1]).read_bytes()).hexdigest() + '\n')
PY

cat > "$ec_games_release_dir/run.sh" <<'SH'
#!/usr/bin/env bash
set -euo pipefail
ec_games_release_root="$(cd "$(dirname "$0")" && pwd)"
cd "$ec_games_release_root"
export EC_GAMES_MODEL="$ec_games_release_root/models/omr_model.onnx"
export EC_GAMES_MODEL_SHA256="$(cat "$ec_games_release_root/model.sha256")"
export ORT_DYLIB_PATH="$ec_games_release_root/models/libonnxruntime.dylib"
exec "$ec_games_release_root/bin/ec-games" "$@"
SH
chmod +x "$ec_games_release_dir/run.sh"
python3 - "$ec_games_release_dir" <<'PY'
import hashlib
import json
import pathlib
import subprocess
import sys

release = pathlib.Path(sys.argv[1])
files = {
    str(path.relative_to(release)): hashlib.sha256(path.read_bytes()).hexdigest()
    for path in sorted(release.rglob('*')) if path.is_file()
}
manifest = {
    'source_commit': subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip(),
    'files_sha256': files,
}
(release / 'release.json').write_text(json.dumps(manifest, indent=2) + '\n')
PY

echo "Staged release: $ec_games_release_dir"
echo "Launch manually after stopping your previous server: $ec_games_release_dir/run.sh"
