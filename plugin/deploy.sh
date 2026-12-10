#!/usr/bin/env bash
# Install the built plugin and restart Decky Loader. It stages exactly what the
# ZIP contains (stage.sh) and replaces the whole plugin folder with it, so every
# changed file (package.json, plugin.json, main.py, dist/index.js...) is
# deployed and no stale file stays behind. Build first ("Build Plugin").
#
#   DECK_PWD=... ./deploy.sh deck    # Steam Deck over SSH (DECK_HOST, default deck@steamdeck.local)
#   DECK_PWD=... ./deploy.sh local   # this machine's ~/homebrew/plugins
#
# DECK_PWD is the sudo password (and the SSH password for "deck").
set -euo pipefail
cd "$(dirname "$0")"

target=${1:?usage: deploy.sh deck|local}
: "${DECK_PWD:?DECK_PWD is not set}"
host=${DECK_HOST:-deck@steamdeck.local}

name=$(python3 -c 'import json; print(json.load(open("package.json"))["name"])')
version=$(python3 -c 'import json; print(json.load(open("package.json"))["version"])')

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
bash ./stage.sh "$stage"

# Runs on the target machine as the normal user: bash -c <this> _ <staged folder> <name>.
# The sudo password comes on stdin, so it never shows on a command line.
# Decky is stopped while the folder is swapped, so it never loads half a plugin.
install_script='
set -euo pipefail
src=$1; name=$2
dest="$HOME/homebrew/plugins/$name"
IFS= read -r pw
printf "%s\n" "$pw" | sudo -S -p "" -v
owner=$(stat -c %u:%g "$dest" 2>/dev/null || echo 0:0)
sudo systemctl stop plugin_loader
sudo rm -rf "$dest"
sudo cp -r "$src" "$dest"
sudo chown -R "$owner" "$dest"
rm -rf "$src"
sudo systemctl start plugin_loader
echo "$dest:"
ls -lR "$dest"
'

case $target in
    deck)
        export SSHPASS=$DECK_PWD
        remote_tmp=/tmp/$name-deploy
        tar -C "$stage" -cf - "$name" |
            sshpass -e ssh "$host" "rm -rf $remote_tmp && mkdir -p $remote_tmp && tar -C $remote_tmp -xf -"
        printf '%s\n' "$DECK_PWD" |
            sshpass -e ssh "$host" "bash -c $(printf %q "$install_script") _ $remote_tmp/$name $name"
        echo "Hedatuta: $name $version → $host"
        ;;
    local)
        printf '%s\n' "$DECK_PWD" | bash -c "$install_script" _ "$stage/$name" "$name"
        echo "Hedatuta: $name $version → lokala"
        ;;
    *)
        echo "usage: deploy.sh deck|local" >&2
        exit 1
        ;;
esac
