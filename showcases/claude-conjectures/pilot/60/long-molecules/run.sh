#!/usr/bin/env bash
# Run every stage in released Liatir on the rented server, after setup.sh and fetch.py of ../other-lines/server.
# Each step starts when its files are verified. A refusal ends the run, and a finished step is not repeated.
set -uo pipefail
export NODE_OPTIONS=--max-old-space-size=48000    # the reads of one stretch need more than the 4 GB Node allows
rec=/data/records; in=/data/inputs; ref=$in/GCA_021613535.1_ASM2161353v1_genomic.fna.gz; mkdir -p $rec
ready() { until grep -q "^OK $1 " /root/fetch.log; do grep -q FETCH-DONE /root/fetch.log && { sleep 2; grep -q "^OK $1 " /root/fetch.log || { echo "STOP $1 not verified"; return 1; }; }; sleep 5; done; }
one() { local n=$1 t=$SECONDS; shift; [ -e "$rec/$n.ok" ] && return 0
  HOME=/root/p0 liatir run "60 Long molecules" --workspace "60 Rotifer" --json --install-xvfb --input scratch=/data/work --input threads=30 "$@" > "$rec/$n.run.json" 2> "$rec/$n.err"
  local code=$?; echo "$(date -u +%FT%TZ) $n exit $code in $((SECONDS - t)) s"; [ $code = 0 ] && touch "$rec/$n.ok" || { tail -c 600 "$rec/$n.err"; tail -c 600 "$rec/$n.run.json"; echo "STOP $n"; }; return $code; }
map() { ready "$2" && one "map-$1" --input stage=map --input "library=$1" --input reference=$ref --input "reads=$in/$2"; }
ready "$(basename $ref)" && map accurate SRR35653256_subreads.fastq.gz &&
map nanopore-2 SRR23306595_1.fastq.gz && map nanopore-1 SRR23306593_1.fastq.gz &&
one lost --input stage=lost && one sites --input stage=sites &&
one molecules-1 --input stage=molecules --input library=nanopore-1 && one molecules-2 --input stage=molecules --input library=nanopore-2 &&
one decide --input stage=decide
echo "END $?"
