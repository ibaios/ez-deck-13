#!/usr/bin/env bash
# Copy every file the installed plugin needs into <dir>/<name>/, the same tree
# Decky Loader keeps in ~/homebrew/plugins/<name>. make-zip.sh and deploy.sh
# both use it, so the ZIP and a deploy always ship exactly the same files.
# Run "Build Plugin" first so dist/index.js is up to date.
#
#   ./stage.sh <dir>
set -euo pipefail

mkdir -p "${1:?usage: stage.sh <dir>}"
dest=$(cd "$1" && pwd)
cd "$(dirname "$0")"

name=$(python3 -c 'import json; print(json.load(open("package.json"))["name"])')

if [[ ! -f dist/index.js ]]; then
    echo "dist/index.js ez dago: exekutatu lehenago 'Build Plugin'." >&2
    exit 1
fi

mkdir -p "$dest/$name/dist"
cp package.json plugin.json main.py "$dest/$name/"
cp dist/index.js "$dest/$name/dist/"

# Optional parts of a Decky plugin, shipped as soon as they exist.
for extra in LICENSE README.md py_modules defaults bin; do
    if [[ -e $extra ]]; then
        cp -r "$extra" "$dest/$name/"
    fi
done
