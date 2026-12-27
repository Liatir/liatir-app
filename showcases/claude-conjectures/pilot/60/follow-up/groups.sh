#!/usr/bin/env bash
# Run only named groups. Each group writes to a new evidence directory and profile.
set -euo pipefail
out=$1
bundle=$2
shift 2
test -s "$bundle"
test "$#" -gt 0
date -u
sha256sum "$bundle"
part() {
  export HOME=/data/profile-$1
  mkdir "$HOME" || return 1
  liatir plugins import "$bundle" --install-xvfb --json > "$out/$1.import.json" || return 1
  /usr/bin/time -v -o "$out/$1.time" liatir run '60 Source checks' --workspace "60 Sources $1" --install-xvfb --json \
    --input "scratch=$out" --input "point=$1" > "$out/$1.run.json" || return 1
  test -s "$out/$1/index.json"
}
pids=()
for point in "$@"; do
  [[ "$point" =~ ^[a-z-]+$ && ! -e "$out/$point" && ! -e "$out/$point.run.json" ]] || exit 1
done
for point in "$@"; do
  part "$point" 2> "$out/$point.err" &
  pids+=("$!")
done
failed=0
for pid in "${pids[@]}"; do wait "$pid" || failed=1; done
date -u
exit "$failed"
