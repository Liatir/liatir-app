#!/usr/bin/env bash
# Publish immutable evidence to a waiting off-host receiver. Input paths start in /data.
set -euo pipefail
cd /data
if [[ ${LIATIR_RESUME_ROOT:-} = continued ]]; then cd continued; fi
name=$1
shift
[[ $name =~ ^[a-z0-9-]+$ && ! -e exports/$name.sha256 ]]
mkdir -p exports
find "$@" -type f -print0 | sort -zu | tar --null -T - -czf "exports/$name.tar.gz"
cd exports
sha256sum "$name.tar.gz" > "$name.pending"
mv "$name.pending" "$name.sha256"
