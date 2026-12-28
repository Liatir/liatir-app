#!/usr/bin/env bash
# Arguments: released .lia file, display name, independent scratch root, stage.
set -euo pipefail
bundle=$1
title=$2
root=$3
stage=$4
[[ "$stage" =~ ^[a-z0-9-]+$ && "$root" = /* && ! -e "$root/$stage" ]]
export HOME="$root/profile-$stage"
mkdir -p "$root/records"
mkdir "$HOME"
log="$root/records/$stage"
date -u
sha256sum "$bundle" > "$log.sha256"
liatir plugins import "$bundle" --install-xvfb --json > "$log.import.json"
/usr/bin/time -v -o "$log.time" liatir run "$title" --workspace "60 Controls $stage" --install-xvfb --json \
  --input "scratch=$root" --input "stage=$stage" > "$log.run.json" 2> "$log.err"
test -s "$root/$stage/index.json"
du -sb "$root/$stage" > "$log.disk"
date -u
