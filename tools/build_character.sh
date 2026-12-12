#!/usr/bin/env bash
# Rebuild the v10 field sculpt, registered eye surfaces and rose pigment volume.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
output=${1:-"$root/dist/study/hero"}
mkdir -p "$output"
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
python_bin=${PYTHON:-python3}
export OPENBLAS_NUM_THREADS=1
"$python_bin" -B "$root/tools/sculpt/build.py" "$work/shelby.glb"
"$python_bin" -B "$root/tools/bake_mantle.py" "$work/mantle-volume.webp"
cp "$work/shelby.glb" "$work/mantle-volume.webp" "$output/"
