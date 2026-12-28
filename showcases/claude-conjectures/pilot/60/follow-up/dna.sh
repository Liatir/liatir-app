#!/usr/bin/env bash
# Run only the founding DNA controls. Keep the two alignments and profiles separate.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
root=$PWD
pilot=$root/showcases/claude-conjectures/pilot/60
base=/data/dna
mkdir -p "$base"/{inputs,records,build} /root/files
cd "$base/build"
date -u
apt-get update -qq
apt-get install -qy curl ca-certificates aria2 xvfb psmisc xz-utils bzip2 python3 time > apt.log
curl -fsSL --retry 4 https://updates.liatir.com/apt/pool/liatir_1.2.0_amd64.deb -o liatir.deb &
app=$!
curl -fsSL --retry 3 https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz -o node-v22.14.0-linux-x64.tar.xz
curl -fsSL https://nodejs.org/dist/v22.14.0/SHASUMS256.txt | grep ' node-v22.14.0-linux-x64.tar.xz$' | sha256sum -c
tar -xJf node-v22.14.0-linux-x64.tar.xz -C /usr/local --strip-components=1
wait "$app"
echo 'ecedce8b20d9f624c88d3c8ba953414241a6e8e32d514b6b4cd2752836dffed6  liatir.deb' | sha256sum -c
apt-get install -qy ./liatir.deb >> apt.log
echo "dba329f8a38f4dd299c002163b0278997095c5ad8d560bddf447049835ede43a  $(command -v liatir)" | sha256sum -c
bash "$pilot/single-animals/server/assembler.sh"
cd "$pilot"
printf '{"private":true}\n' > package.json
npm install --ignore-scripts --no-audit --no-fund @liatir/cli@2.0.1 @liatir/api@2.0.1
cp package-lock.json "$base/build/"
for plugin in segment-rna other-animals single-animals single-eggs; do
  case "$plugin" in
    single-*) (cd "$plugin" && node ../node_modules/@liatir/cli/dist/cli.js build) ;;
    *) bash follow-up/controls.sh "$plugin" ;;
  esac
  cp "$plugin"/.liatir/*.lia "$base/build/"
done
cd "$base"
sha256sum build/*.lia
for side in animals eggs; do
  mkdir -p "$base/$side/p0" "$base/records/$side"
  for plugin in segment-rna other-animals "single-$side"; do
    HOME="$base/$side/p0" liatir plugins import "$base/build/liatir-60-$plugin.lia" --install-xvfb --json > "$base/records/$side/$plugin.import.json"
  done
done
mkdir -p "$base/work"
printf 'VAGA-a\tSRR35653256_subreads.fastq.gz\n' > /root/files/animals.tsv
printf 'ancestor\tSRR13348929\n' > /root/files/libraries.tsv
fetch() {
  local side=$1 f=$2
  HOME="$base/$side/p0" liatir run '60 Segment RNA' --install-xvfb --json --workspace '60 Controls' \
    --input stage=fetch --input scratch="$base" --input filename="$f" > "records/$side/$f.run.json" || return 1
  test -s "$base/$f.json" || return 1
  echo "OK $f verified" >> /root/fetch.log
}
if [[ ${1:-} == recover ]]; then source "$pilot/follow-up/recover.sh"; exit; fi
: > /root/fetch.log
fetch animals SRR35653256_subreads.fastq.gz &
left=$!
(
  for f in GCA_021613535.1_ASM2161353v1_genomic.fna.gz GCA_021613535.1_ASM2161353v1_genomic.gff.gz SRR13348929_1.fastq.gz SRR13348929_2.fastq.gz; do
    fetch eggs "$f" || exit 1
  done
) &
right=$!
a=0; b=0
wait "$left" || a=$?
wait "$right" || b=$?
echo FETCH-DONE >> /root/fetch.log
cat /root/fetch.log
[ "$a" = 0 ] && [ "$b" = 0 ] || exit 1
export WORK="$base/work" IN="$base/inputs" PARTS=8
sides() {
  local side=$1
  shift
  export OUT="$base/records/$side" HOMES="$base/$side"
  if [[ "$side" == eggs ]]; then export PARTS=14; fi
  /usr/bin/time -v -o "$OUT/time" bash "$pilot/single-$side/run.sh" "$@" > "$OUT/stages.log" 2>&1 || return 1
  local stage
  if [[ "$side" == animals ]]; then
    for stage in assemble-VAGA-a map-VAGA-a look-VAGA-a lock-VAGA-a; do test -e "$OUT/$stage.ok" || return 1; done
    HOME="$HOMES/p0" liatir run '60 Other animals' --workspace '60 Controls' --install-xvfb --json --input scratch="$WORK" \
      --input pilot="$pilot" --input parts="$PARTS" > "$OUT/recheck.run.json" || return 1
    test -s "$WORK/known.json"
  else
    for stage in long lock count-ancestor confirm; do test -e "$OUT/$stage.ok" || return 1; done
    HOME="$HOMES/p0" liatir run '60 Segment RNA' --workspace '60 Controls' --install-xvfb --json --input scratch="$WORK" \
      --input stage=check --input publication="$pilot/single-eggs/results" > "$OUT/recheck.run.json" || return 1
    test -s "$WORK/check.json"
  fi
}
# The two alignments may each create large temporary files. Allocate 16 processors per alignment.
[ "$(nproc)" -ge 32 ]
[ "$(df -BG --output=avail "$base" | tail -1 | tr -dc 0-9)" -ge 320 ]
sed -i 's/all=$(nproc)/all=16/' "$pilot/single-animals/server/stages.sh"
sides animals genome VAGA &
left=$!
sides eggs sites &
right=$!
wait "$left" || a=$?
wait "$right" || b=$?
date -u
echo "Animal stages: $a. Egg stages: $b."
test "$a" = 0 && test "$b" = 0
