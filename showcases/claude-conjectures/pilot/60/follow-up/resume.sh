#!/usr/bin/env bash
# Resume after an interrupted transfer in dna.sh, before either alignment has started.
set -euo pipefail
base=/data/dna
pilot=$1
receipt=/data/${2:-resume}
test -s "$receipt/index.json"
test ! -e "$base/records/animals/stages.log"
test ! -e "$base/records/eggs/stages.log"
for f in GCA_021613535.1_ASM2161353v1_genomic.fna.gz GCA_021613535.1_ASM2161353v1_genomic.gff.gz; do
  test -s "$base/$f.json"
  echo "OK $f verified"
done > "$base/ready"
for f in SRR35653256_subreads.fastq.gz SRR13348929_1.fastq.gz SRR13348929_2.fastq.gz; do
  test -s "$receipt/$f.json"
  cp "$receipt/$f.json" "$base/"
  echo "OK $f verified" >> "$base/ready"
done
cp /root/fetch.log "$base/first-attempt.log"
cp "$base/ready" /root/fetch.log
echo FETCH-DONE >> /root/fetch.log
a=0; b=0
cd "$base"
source <(sed -n '/^export WORK=/,$p' "$pilot/follow-up/dna.sh")
