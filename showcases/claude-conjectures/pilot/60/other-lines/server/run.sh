#!/usr/bin/env bash
# Run every stage in released Liatir. Each step starts when its files are verified; a refusal ends the run.
# usage: run.sh          the test
#        run.sh second   the second analysis, from the founding clone on, with the libraries that lost a copy
# TITLE and FOLDER name another Plugin with the same stages: TITLE="60 One copy" FOLDER=one-copy run.sh
# Liatir allows one run per profile, so libraries counted at the same time (at most 8) use separate private profiles.
set -uo pipefail
title=${TITLE:-60 Other lines}
# Node gives a Plugin 4 GB by default; the long reads of the largest stretch (5.6 million letters) need more.
export NODE_OPTIONS=--max-old-space-size=48000
rec=/data/records; mkdir -p $rec; data=.local/share/app.liatir.app; in=/data/inputs; runs=/root/files/runs.tsv   # label, run
ref=$in/GCA_021613535.1_ASM2161353v1_genomic.fna.gz
ready() { for f in "$@"; do until grep -q "^OK $f " /root/fetch.log; do grep -q FETCH-DONE /root/fetch.log && { sleep 2; grep -q "^OK $f " /root/fetch.log || { echo "STOP $f not verified"; return 1; }; }; sleep 5; done; done; }
# A finished step is not repeated when the script is started again.
one() { local p=$1 n=$2; shift 2; local t=$SECONDS; [ -e "$rec/$n.ok" ] && return 0
  HOME=/root/$p liatir run "$title" --workspace "60 Rotifer" --json --install-xvfb --input scratch=/data/work "${extra[@]}" "$@" > "$rec/$n.run.json" 2> "$rec/$n.err"
  local code=$?; echo "$(date -u +%FT%TZ) $n exit $code in $((SECONDS - t)) s"; [ $code = 0 ] && touch "$rec/$n.ok" || { tail -c 600 "$rec/$n.err"; tail -c 600 "$rec/$n.run.json"; echo "STOP $n"; }; return $code; }
library() { ready "$3_1.fastq.gz" "$3_2.fastq.gz" && one "p-$2" "$1-$2" --input "stage=$1" --input "label=$2" --input "readsR1=$in/$3_1.fastq.gz" --input "readsR2=$in/$3_2.fastq.gz"; }
each() { local bad=0 pids=(); while read -r label run; do [ "$label" = "${2:-}" ] && continue; while [ "$(jobs -rp | wc -l)" -ge 8 ]; do sleep 2; done; library "$1" "$label" "$run" & pids+=($!); done < $runs; for p in "${pids[@]}"; do wait "$p" || bad=1; done; return $bad; }
# The first run makes p0 unpack the tools; the other profiles then link to them.
profiles() { while read -r label _; do
  [ -d "/root/p-$label" ] && continue; mkdir -p "/root/p-$label/$data"
  cp -al "/root/p0/$data/native-tools" "/root/p-$label/$data/"; (cd /root/p0 && tar cf - --exclude="$data/native-tools" .) | tar xf - -C "/root/p-$label"
done < $runs; }
extra=()
if [ "${1:-}" = second ]; then
  extra=(--input followUp=true); used=$(node -p 'JSON.parse(fs.readFileSync("/data/work/'${FOLDER:-other-lines}'/regions.json")).events.filter((e) => e.usable).flatMap((e) => e.used).join("|")')
  grep -E "^($used)\b" $runs > /root/files/used.tsv; runs=/root/files/used.tsv; profiles &&
  one p0 confirm-follow-up --input stage=confirm && each count && one p0 decide-follow-up --input stage=decide
  echo "END $?"; exit
fi
clone=$(awk '$1=="ancestor"{print $2}' $runs)
ready "$(basename $ref)" SRR35653256_subreads.fastq.gz &&
one p0 long --input stage=long --input threads=16 --input reference=$ref --input longReads=$in/SRR35653256_subreads.fastq.gz && profiles &&
one p0 markers --input stage=markers --input threads=8 &&
each screen &&
one p0 regions --input stage=regions &&
one p0 sites --input stage=sites --input threads=8 &&
library count ancestor "$clone" &&
one p0 confirm --input stage=confirm &&
each count ancestor &&
one p0 decide --input stage=decide
echo "END $?"
