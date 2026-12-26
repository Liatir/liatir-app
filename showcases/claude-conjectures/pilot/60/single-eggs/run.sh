#!/usr/bin/env bash
# Run the stages in released Liatir on rented servers, after ../other-lines/server/setup.sh.
# usage: run.sh long                     align the founding long reads to the published genome
#        run.sh sites                    the same, then find the sites, lock them and confirm them in the founding short reads
#        run.sh screen <library ...>     markers only, never segments. JOBS libraries at once
#        run.sh count <library ...>      the locked and confirmed sites. JOBS libraries at once
#        run.sh regions | decide
# A server that only screens or counts needs lock.json and confirm.json of the first server in its working directory.
title="60 Single eggs"
. "$(dirname "$0")/../single-animals/server/stages.sh"
parts=${PARTS:-8}; jobs=${JOBS:-4}
ref=${REF:-GCA_021613535.1_ASM2161353v1_genomic.fna.gz}; long=${LONG:-SRR35653256_subreads.fastq.gz}
file() { awk -v l="$1" '$1==l{print $2}' /root/files/libraries.tsv; }    # library, run
library() { local r; r=$(file "$3"); ready "${r}_1.fastq.gz" && ready "${r}_2.fastq.gz" &&
  one "$2" "$1-$3" --input stage="$1" --input label="$3" --input readsR1="$in/${r}_1.fastq.gz" --input readsR2="$in/${r}_2.fastq.gz"; }
screen() { library screen "$@"; }
count() { library count "$@"; }
sites() { one "$1" "sites-$2" --input stage=sites --input "part=$2/$parts" --input threads=2; }
align() { ready "$ref" && ready "$long" && one p0 long --input stage=long --input reference="$in/$ref" --input longReads="$in/$long" --input threads="$all"; }
stage=$1; shift
case $stage in
  long) align ;;
  sites) align && together "$parts" sites $(seq "$parts") && one p0 lock --input stage=lock --input parts="$parts" && count p0 ancestor && one p0 confirm --input stage=confirm ;;
  screen | count) together "$jobs" "$stage" "$@" ;;
  regions | decide) one p0 "$stage" --input stage="$stage" ;;
esac
echo "END $stage $* $?"
