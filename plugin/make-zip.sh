#!/usr/bin/env bash
# Package the Decky plugin as out/<name>-<version>.zip, ready to install from
# Decky's developer settings ("Install plugin from ZIP file").
# Run "Build Plugin" first so dist/index.js is up to date.
set -euo pipefail

cd "$(dirname "$0")"

name=$(python3 -c 'import json; print(json.load(open("package.json"))["name"])')
version=$(python3 -c 'import json; print(json.load(open("package.json"))["version"])')

if [[ ! -f dist/index.js ]]; then
    echo "dist/index.js ez dago: exekutatu lehenago 'Build Plugin'." >&2
    exit 1
fi

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

mkdir -p "$stage/$name/dist"
cp package.json plugin.json main.py "$stage/$name/"
cp dist/index.js "$stage/$name/dist/"

mkdir -p out
zipfile="$PWD/out/$name-$version.zip"
rm -f "$zipfile"
(cd "$stage" && zip -qr "$zipfile" "$name")

echo "Sortuta: $zipfile"
unzip -l "$zipfile"
