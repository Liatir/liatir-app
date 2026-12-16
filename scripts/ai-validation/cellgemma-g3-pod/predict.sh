#!/usr/bin/env bash
# Usage: predict.sh <manifest sha256 recorded in .context> pilot|resume
# The pilot stops after two conditions so the cost decision precedes the remaining work.
set -uo pipefail
cd /root/cg || exit 1
expected=$1
phase=$2
case "$phase" in
  pilot) limit=(--limit 2) ;;
  resume) limit=() ;;
  *) echo "Expected pilot or resume." >&2; exit 2 ;;
esac
log=evidence/$phase
finish() {
  echo "$1" > "$log-exit.txt"
  date -u +%FT%TZ > "$log-ended.txt"
  [[ $1 == 0 ]] || exit 1
  exit 0
}
[[ $expected =~ ^[0-9a-f]{64}$ ]] || finish "manifest"
echo "$expected  /root/g3/prepared/manifest.json" | sha256sum -c - > "$log-manifest-check.txt" 2>&1 || finish "manifest"

P=runtime-boxes/scrolls/cellgemma-e4b/linux-x86_64-cuda12.9/pixi.toml
date -u +%FT%TZ > "$log-started.txt"
nvidia-smi --query-gpu=timestamp,memory.used,memory.total,utilization.gpu --format=csv -l 30 > "$log-gpu-samples.csv" 2>&1 &
sampler=$!
HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 pixi run --frozen --manifest-path "$P" python -B \
  scripts/ai-validation/cellgemma-g3.py predict --prepared /root/g3/prepared --cache /root/cache \
  --out /root/g3/predictions --workers 2 "${limit[@]}" > "$log.log" 2>&1
code=$?
kill "$sampler"
finish "$code"
