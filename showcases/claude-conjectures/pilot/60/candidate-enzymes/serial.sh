#!/usr/bin/env bash
# Run only on a fresh two-processor control server with a verified off-host receiver.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
pilot=$PWD/showcases/claude-conjectures/pilot/60
base=/data
cd "$base"
test -e exports/check.verified
first=${1:-0}
[[ "$first" == 0 || "$first" == 6 || "$first" == 45 || "$first" == 49 ]]
if [[ "$first" == 45 ]]; then
  test -f exports/v6-044.verified && test -f exports/v6-045.verified && test -f exports/resume-check.verified || exit 1
  (cd exports && sha256sum -c v6-045.sha256)
  test -e v6-044/checked
  base=/data/continued
  mkdir "$base"
  cd "$base"
  ln -s ../access ../v6-044 ../exports .
  ln -s ../exports/v6-045.tar.gz interrupted.tar.gz
  export LIATIR_RESUME_ROOT=continued
  mkdir records profile
  export HOME=$base/profile
  bundle=$pilot/candidate-enzymes/.liatir/liatir-60-candidate-enzymes.lia
  sha256sum "$bundle" > records/continued.sha256
  liatir plugins import "$bundle" --json --install-xvfb > records/import.json
else
if [[ "$first" != 0 ]]; then
  previous=$(printf 'v6-%03d' "$((first-1))")
  test -f "$previous/checked" && test -s "$previous/index.json" || exit 1
  if [[ "$first" == 6 ]]; then
    echo '030b8d1a46bec58f490eb6dc46b76bc648e72fcd53154f3be4c2c88760484105  v6-005.tar.gz' | sha256sum -c
    echo 'b4e3e433e08839001b1723bef3b3a2507fd6483f3e7cd11c01e4bd8807196a51  v6-005/index.json' | sha256sum -c
  fi
  echo 'cbdea42e7ccb3368e00ba3b1c8185f1b21f4b4d9b9855868ba216868f184e9a8  build/liatir-60-candidate-enzymes.lia' | sha256sum -c
  echo '74a2635f3e98299d99263137513543f0e39ae96bf0ea0712bf736613b95ddbc4  access/accessions.tsv' | sha256sum -c
fi
mkdir -p build records profile
cd build
apt-get install -qy curl ca-certificates xvfb psmisc xz-utils python3 python3-biopython time > apt.log
curl -fsSL --retry 4 https://updates.liatir.com/apt/pool/liatir_1.2.0_amd64.deb -o liatir.deb
echo 'ecedce8b20d9f624c88d3c8ba953414241a6e8e32d514b6b4cd2752836dffed6  liatir.deb' | sha256sum -c
apt-get install -qy ./liatir.deb >> apt.log
echo "dba329f8a38f4dd299c002163b0278997095c5ad8d560bddf447049835ede43a  $(command -v liatir)" | sha256sum -c
curl -fsSL --retry 3 https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz -o node-v22.14.0-linux-x64.tar.xz
curl -fsSL https://nodejs.org/dist/v22.14.0/SHASUMS256.txt | grep ' node-v22.14.0-linux-x64.tar.xz$' | sha256sum -c
tar -xJf node-v22.14.0-linux-x64.tar.xz -C /usr/local --strip-components=1
if [[ "$first" == 0 ]]; then
cd "$pilot"
printf '{"private":true}\n' > package.json
npm install --ignore-scripts --no-audit --no-fund @liatir/cli@2.0.1 @liatir/api@2.0.1
cp package-lock.json "$base/build/"
bash follow-up/controls.sh candidate-enzymes
cp candidate-enzymes/.liatir/*.lia "$base/build/"
fi
cd "$base"
bundle=/data/build/liatir-60-candidate-enzymes.lia
export HOME=/data/profile
sha256sum "$bundle"
liatir plugins import "$bundle" --json --install-xvfb > records/import.json
bash "$pilot/follow-up/export.sh" build records/import.json build/*.lia build/apt.log build/package-lock.json
fi
for number in $(seq "$first" 60); do
  name=$(printf 'v6-%03d' "$number")
  test ! -e "$name"
  log="records/$name"
  date -u
  rc=0
  /usr/bin/time -v -o "$log.time" liatir run '60 Candidate enzymes' --install-xvfb --json \
    --workspace "60 Models $name" --input scratch="$base" --input stage="$name" > "$log.run.json" 2> "$log.err" || rc=$?
  shopt -s nullglob
  copy=$name
  if [[ "$number" == 45 && "$first" == 45 ]]; then copy=fixed-045; fi
  bash "$pilot/follow-up/export.sh" "$copy" "$log".* "$name"*
  shopt -u nullglob
  test -e "exports/$copy.verified" || timeout 3600 inotifywait -q -e create --include "/$copy[.]verified$" exports/
  test -e "exports/$copy.verified"
  test "$rc" = 0 && test -e "$name/checked" || exit 1
  cat "$name/index.json"
done
date -u
