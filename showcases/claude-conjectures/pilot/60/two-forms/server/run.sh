#!/usr/bin/env bash
# Run the fixed stages in released Liatir on the rented server. usage: server-run.sh control|main|descendants
# Liatir allows one run per profile, so independent runs use separate private profiles.
set -uo pipefail
rec=/data/records; mkdir -p $rec
data=.local/share/app.liatir.app
ready() { for f in "$@"; do until grep -q "^OK $f " /root/fetch.log; do grep -q "^FAIL $f " /root/fetch.log && { echo "STOP $f failed its check"; exit 1; }; sleep 5; done; done; }
profile() {  # new private profile from p0
  [ -d "/root/$1" ] && return; mkdir -p "/root/$1/$data"
  cp -al "/root/p0/$data/native-tools" "/root/$1/$data/"
  (cd /root/p0 && tar cf - --exclude="$data/native-tools" .) | tar xf - -C "/root/$1"
}
one() {  # profile, plugin, record, inputs...
  local p=$1 plugin=$2 name=$3; shift 3; local t=$SECONDS
  HOME=/root/$p liatir run "$plugin" --workspace "60 Rotifer" --json --install-xvfb "$@" > "$rec/$name.run.json" 2> "$rec/$name.err"
  local code=$?; echo "$(date -u +%FT%TZ) $name exit $code in $((SECONDS - t)) s"; [ $code = 0 ] || { tail -c 600 "$rec/$name.err"; tail -c 600 "$rec/$name.run.json"; }
  return $code
}
count() { one "$1" "60 Two forms" "count-$2" --input stage=count --input "label=$2" --input scratch=/data/work --input "readsR1=$3_1.fastq.gz" --input "readsR2=$3_2.fastq.gz"; }
ref=/data/inputs/GCA_021613535.1_ASM2161353v1_genomic.fna.gz
case $1 in
control)   # step 1 library aligned again with the same settings as at home, to prove that the machine changes nothing
  profile pc; ready SRR23282499_1.fastq.gz SRR23282499_2.fastq.gz; mkdir -p /root/control
  one pc "60 Chromosome 6" control-H3C4-68 --input stage=map --input label=H3C4-68 --input threads=6 --input scratch=/root/control --input reference=$ref \
    --input readsR1=/root/in/SRR23282499_1.fastq.gz --input readsR2=/root/in/SRR23282499_2.fastq.gz ;;
main)
  ready SRR35653256_subreads.fastq.gz
  one p0 "60 Two forms" long --input stage=long --input threads=30 --input scratch=/data/work --input reference=$ref --input longReads=/data/inputs/SRR35653256_subreads.fastq.gz &&
  one p0 "60 Two forms" sites --input stage=sites --input threads=8 --input scratch=/data/work &&
  { ready SRR13348929_1.fastq.gz SRR13348929_2.fastq.gz; count p0 ancestor /data/inputs/SRR13348929; } &&
  one p0 "60 Two forms" confirm --input stage=confirm --input scratch=/data/work ;;
descendants)
  for i in 1 2 3; do profile p$i; done
  count p0 D5C3-45 /data/inputs/SRR23282504 & count p1 D5C3-81 /data/inputs/SRR23282503 &
  count p2 H3C4-68 /root/in/SRR23282499 & count p3 H3C4-133 /data/inputs/SRR23282498 & wait
  one p0 "60 Two forms" decide --input stage=decide --input scratch=/data/work ;;
esac
echo "END $1"
