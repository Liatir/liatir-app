#!/usr/bin/env bash
# Sourced by dna.sh on a fresh machine. Every branch leaves its own complete records.
set -euo pipefail
cd /data
packages=(python3-pysam samtools minimap2 ncbi-blast+ python3-openpyxl bowtie2 fastp rna-star seqtk
          python3-ahocorasick python3-biopython python3-numpy hmmer mafft bedtools)
apt-get install -y -qq "${packages[@]}" > extra.log
dpkg-query -W "${packages[@]}" > extra-versions.tsv
(cd "$pilot/other-animals/worm" && node ../../node_modules/@liatir/cli/dist/cli.js build)
cp "$pilot/other-animals/worm"/.liatir/*.lia dna/build/
cp "$pilot/other-animals/evidence/pairs.json" pair-receipts.json
save() { bash "$pilot/follow-up/export.sh" "$@"; }
save bundles dna/build/*.lia dna/build/package-lock.json dna/build/apt.log extra-versions.tsv pair-receipts.json
test -e exports/check.verified
trial() {
  local stage=$1 plugin=$2 title=$3 rc=0
  bash "$pilot/follow-up/trial.sh" "/data/dna/build/liatir-60-$plugin.lia" "60 $title" /data "$stage" > "$stage.log" 2>&1 || rc=$?
  shopt -s nullglob
  save "$stage" "$stage.log" records/"$stage".* "$stage"/*.{json,log,tsv,bed,gz.json,hits.tsv.gz,fa,fa.gz} || return 1
  echo "$(date -u +%FT%TZ) $stage $rc"
  return "$rc"
}
animal() { trial "$1" other-animals "Other animals"; }
rna() { trial "$1" segment-rna "Segment RNA"; }
founders() {
  : > /root/fetch.log
  (cd "$base"
   for f in GCA_021613535.1_ASM2161353v1_genomic.fna.gz GCA_021613535.1_ASM2161353v1_genomic.gff.gz; do
     fetch eggs "$f" || exit 1
   done)
  rna resume-parts
  local rc=0
  bash "$pilot/follow-up/resume.sh" "$pilot" resume-parts > founding.log 2>&1 || rc=$?
  shopt -s nullglob
  save founding founding.log dna/records dna/*.json dna/inputs/*.ranges* dna/work/*.json dna/work/*/*.json dna/work/single-animals/VAGA.fa
  echo "$(date -u +%FT%TZ) founding $rc"
  if [[ -s dna/work/check.json ]]; then rna annotation; fi
  return "$rc"
}
worms() {
  animal worm-files
  animal caps &
  local c=$! rc=0
  (cd "$pilot" && /usr/bin/time -v -o /data/elegans.time bash other-animals/worm.sh) > elegans.log 2>&1 || rc=$?
  shopt -s nullglob
  save elegans elegans.time elegans.log elegans/records elegans/work/single-animals/*.json
  echo "$(date -u +%FT%TZ) elegans $rc"
  wait "$c"
  return "$rc"
}
ciliates() {
  animal pairs
  animal ciliate-files
  animal raw
}
founders & fpid=$!
worms & wpid=$!
ciliates & cpid=$!
bad=0
for process in "$fpid" "$wpid" "$cpid"; do wait "$process" || bad=1; done
date -u
exit "$bad"
