#!/usr/bin/env bash
# Run from the exported pilot/60 root with the published, separate control input.
set -euo pipefail
pilot=$PWD
root=/data/elegans
test -s /data/worm-files/verified.json || test -s /data/worm-files/index.json
test ! -e "$root"
mkdir -p "$root"/{records,p0,work}
export WORK="$root/work" IN=/data/worm-files HOMES="$root" OUT="$root/records"
bundle="$pilot/other-animals/worm/.liatir/liatir-60-worm-control.lia"
sha256sum "$bundle" > "$OUT/bundle.sha256"
HOME="$root/p0" liatir plugins import "$bundle" --json --install-xvfb > "$OUT/import.json"
title='60 Worm control'
source "$pilot/single-animals/server/stages.sh"
all=8
animal=ELEGANS-a
for stage in assemble map look; do
  args=(--input stage="$stage" --input animal="$animal" --input threads="$all")
  if [ "$stage" != look ]; then args+=(--input reads="$IN/SRR27483171_subreads.fastq.gz"); fi
  one p0 "$stage-$animal" "${args[@]}"
done
# No sites can be evaluated outside the original depth and two-copy masks.
sites() { one "$1" "sites-$animal-$2" --input stage=sites --input animal="$animal" --input part="$2/4" --input threads=2; }
together 4 sites 1 2 3 4
one p0 "lock-$animal" --input stage=lock --input animal="$animal" --input parts=4
test -s "$root/work/single-animals/lock-ELEGANS-a.json"
