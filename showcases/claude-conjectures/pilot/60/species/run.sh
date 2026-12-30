#!/usr/bin/env bash
# Run the stages in released Liatir on a rented server, after ../other-lines/server/setup.sh. The working directory must hold
# the records of ../single-animals (assemble, look and sites of the animals that find), and IN their genomes as <species>.fasta.gz.
# usage: run.sh prepare <species ...>            take the genome that the test on single animals built
#        run.sh places <species:species ...>     the same places in the other species, both ways, from the letters beside them
#        run.sh compare <species:species ...>    the segments, both ways, only after the rules are public
#        run.sh decide <species:species ...>     the verdict of each pair
#        run.sh learn <species>                  the pattern at the ends of its segments
#        run.sh ends <species:species ...>       does the first have the pattern learned in the second?
#        run.sh figure <species:species> <species,species,...>   the picture of a decision, with the ends of these animals
title="60 Species"
. "$(dirname "$0")/../single-animals/server/stages.sh"
jobs=${JOBS:-4}
prepare() { one "$1" "prepare-$2" --input stage=prepare --input one="$2" --input genome="$in/$2.fasta.gz"; }
learn() { one "$1" "learn-$2" --input stage=learn --input one="$2"; }
pair() { one "$2" "$1-${3/:/-}" --input stage="$1" --input one="${3%:*}" --input two="${3#*:}" --input threads=4; }
places() { pair places "$1" "$2"; }
compare() { pair compare "$1" "$2"; }
decide() { pair decide "$1" "$2"; }
ends() { pair ends "$1" "$2"; }
stage=$1; shift
case $stage in
  prepare | learn | decide | ends) together "$jobs" "$stage" "$@" ;;
  figure) one p0 "figure-${1/:/-}" --input stage=figure --input one="${1%:*}" --input two="${1#*:}" --input wild="$2" ;;
  places | compare) both=(); for p in "$@"; do both+=("$p" "${p#*:}:${p%:*}"); done; together "$jobs" "$stage" "${both[@]}" ;;
esac
echo "END $stage $* $?"
