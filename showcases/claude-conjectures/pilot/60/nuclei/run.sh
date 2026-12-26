#!/usr/bin/env bash
# Run the stages in released Liatir on a rented server, after ../other-lines/server/setup.sh.
# usage: run.sh lists                  align the founding long reads, find the segments and ordinary insertions, keep the words that name one place
#        run.sh trial [library ...]    contacts without the words of the rare segments. Artificial libraries have names
#        run.sh contacts [library ...] contacts with them, only after the rules are public
#        run.sh foresee [library ...]  from the trial: how many meetings of segments to expect
#        run.sh decide [library ...]   the verdict
#        run.sh pairs [library ...]    where the two segments of every meeting lie, and the count for parts of the list
title="60 Nuclei"
. "$(dirname "$0")/../single-animals/server/stages.sh"
parts=${PARTS:-8}; jobs=${JOBS:-3}
ref=${REF:-GCA_021613535.1_ASM2161353v1_genomic.fna.gz}; long=${LONG:-SRR35653256_subreads.fastq.gz}; run=${RUN:-SRR13348925}
find() { one "$1" "find-$2" --input stage=find --input "part=$2/$parts" --input threads=2; }
where() { one "$1" "where-$2" --input stage=where --input "part=$2/$parts" --input parts="$parts" --input threads=2; }
walk() { local f=${3:-$run}; ready "${f}_1.fastq.gz" && ready "${f}_2.fastq.gz" && one "$1" "$2${3:+-$3}" --input stage="$2" --input label="${3:-}" --input readsR1="$in/${f}_1.fastq.gz" --input readsR2="$in/${f}_2.fastq.gz"; }
trial() { walk "$1" trial "$2"; }
contacts() { walk "$1" contacts "$2"; }
foresee() { one "$1" "foresee${2:+-$2}" --input stage=foresee --input label="$2"; }
decide() { one "$1" "decide${2:+-$2}" --input stage=decide --input label="$2"; }
pairs() { one "$1" "pairs${2:+-$2}" --input stage=pairs --input label="$2"; }
stage=$1; more=(); shift
case $stage in
  lists) ready "$ref" && { [ -e "$work/single-eggs/long.bam" ] || { ready "$long" && more=(--input longReads="$in/$long"); }; } &&
    one p0 long --input stage=long --input reference="$in/$ref" "${more[@]}" --input threads="$all" &&
    together "$parts" find $(seq "$parts") && together "$parts" where $(seq "$parts") && one p0 lock --input stage=lock --input parts="$parts" ;;
  trial | foresee | contacts | decide | pairs) together "$jobs" "$stage" "${@:-}" ;;
esac
echo "END $stage $* $?"
