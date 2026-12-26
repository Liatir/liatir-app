#!/usr/bin/env bash
# Run the stages in released Liatir on a rented server, after ../other-lines/server/setup.sh and server/assembler.sh.
# usage: run.sh assemble <group ...>  build the genome from the first animal of each group, and align its reads
#        run.sh genome <group>        the same, then find its sites and lock them. PARTS searches it in that many pieces at once
#        run.sh look <animal ...>     depth, copies and relatedness only, never segments
#        run.sh read <animal ...>     the same, then the locked sites in other animals
#        run.sh decide <animal,...>
title="60 Single animals"
. "$(dirname "$0")/server/stages.sh"
parts=${PARTS:-8}
file() { awk -v a="$1" '$1==a{print $2}' /root/files/animals.tsv; }      # animal, file
map() { [ -e "$rec/map-$1.ok" ] || { ready "$(file "$1")" && one p0 "map-$1" --input stage=map --input "animal=$1" --input "reads=$in/$(file "$1")" --input threads="$all"; }; }
look() { map "$1" && one p0 "look-$1" --input stage=look --input "animal=$1" --input threads="$all"; }
assemble() { ready "$(file "$1")" && one p0 "assemble-$1" --input stage=assemble --input "animal=$1" --input "reads=$in/$(file "$1")" --input threads="$all" && map "$1"; }
sites() { one "$1" "sites-$a-$2" --input stage=sites --input "animal=$a" --input "part=$2/$parts" --input threads=2; }
case $1 in
  assemble) shift; for g in "$@"; do assemble "$g-a" || break; done ;;
  genome) a=$2-a
    assemble "$a" && look "$a" && together "$parts" sites $(seq "$parts") &&
    one p0 "lock-$a" --input stage=lock --input "animal=$a" --input "parts=$parts" ;;
  look) shift; for a in "$@"; do look "$a" || break; done ;;
  read) shift; for a in "$@"; do look "$a" && one p0 "read-$a" --input stage=read --input "animal=$a" --input threads="$all" || break; done ;;
  decide) one p0 decide --input stage=decide --input "animal=$2" ;;
esac
echo "END $* $?"
