#!/usr/bin/env bash
# Inspect and render a model using Emilio Dominguez's pinned asset tools.
# ./review_glb.sh MODEL.glb OUTPUT_DIR [BASELINE.glb]
set -euo pipefail
if (( $# < 2 || $# > 3 )); then
  echo 'Usage: review_glb.sh model.glb output_dir [baseline.glb]' >&2
  exit 2
fi
asset=$(realpath "$1")
mkdir -p "$2"
output=$(realpath "$2")
baseline=""
if (( $# == 3 )); then
  baseline=$(realpath "$3")
fi
cache=${PET_REVIEW_CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/pixel-rhythms/glb-review-186}
mkdir -p "$cache"
cache=$(realpath "$cache")
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)'; then
  echo "Install Node 22 or newer to run the model reviewer." >&2
  exit 1
fi
revision=ac4464c88ea395fc7df938de8db912b81d18c768
upstream="$cache/threejs-skills-$revision"
if [[ ! -e "$upstream/.git" ]]; then
  git init -q "$upstream"
  git -C "$upstream" remote add origin https://github.com/emiliodominguez/threejs-skills.git
fi
if ! git -C "$upstream" rev-parse --verify HEAD >/dev/null 2>&1; then
  git -C "$upstream" fetch -q --depth=1 origin "$revision"
  git -C "$upstream" checkout --detach -q FETCH_HEAD
fi
test "$(git -C "$upstream" rev-parse HEAD)" = "$revision"
three_manifest="$cache/node_modules/three/package.json"
if [[ ! -f "$three_manifest" ]] || ! node -e 'process.exit(require(process.argv[1]).version==="0.186.1"?0:1)' "$three_manifest"; then
  npm install --prefix "$cache" --no-save --no-package-lock --ignore-scripts --no-audit --no-fund three@0.186.1
fi
# Prefer an existing working browser. The standalone Linux fallback never alters a system install.
if [[ -z "${CHROME_PATH:-}" ]]; then
  for name in google-chrome chromium; do
    if candidate=$(command -v "$name") && "$candidate" --version >/dev/null 2>&1; then
      CHROME_PATH="$candidate"
      break
    fi
  done
fi
if [[ -z "${CHROME_PATH:-}" ]]; then
  if [[ "$(uname -sm)" != "Linux x86_64" ]]; then
    echo 'Provide CHROME_PATH to your Chrome-family browser on this platform.' >&2
    exit 1
  fi
  CHROME_PATH="$cache/chrome-headless-shell-linux64/chrome-headless-shell"
  if [[ ! -x "$CHROME_PATH" ]]; then
    archive="$cache/chrome-headless-shell-158.0.8127.88.zip"
    curl -fL --retry 2 'https://storage.googleapis.com/chrome-for-testing-public/158.0.8127.88/linux64/chrome-headless-shell-linux64.zip' -o "$archive"
    echo "63401333cc587645bfaeea7f0c90958b327d249251e23954a47f30112ca23d5b  $archive" | sha256sum -c -
    unzip -oq "$archive" -d "$cache"
  fi
fi
export CHROME_PATH
script="$upstream/skills/threejs-model-inspect/scripts"
cd "$cache"
node "$script/inspect.mjs" "$asset" --json > "$output/asset.json"
node "$script/render.mjs" "$asset" --size 360 --out "$output/six-views.png"
if [[ -n "$baseline" ]]; then
  node "$script/render.mjs" "$baseline" --compare "$asset" --size 320 --out "$output/registered-comparison.png"
fi
