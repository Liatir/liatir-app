#!/usr/bin/env bash
# Run only on a fresh two-processor control server with a verified off-host receiver.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
pilot=$PWD/showcases/claude-conjectures/pilot/60
base=/data
cd "$base"
test -e exports/check.verified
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
cd "$pilot"
printf '{"private":true}\n' > package.json
npm install --ignore-scripts --no-audit --no-fund @liatir/cli@2.0.1 @liatir/api@2.0.1
cp package-lock.json "$base/build/"
bash follow-up/controls.sh candidate-enzymes
cp candidate-enzymes/.liatir/*.lia "$base/build/"
cd "$base"
bundle=/data/build/liatir-60-candidate-enzymes.lia
export HOME=/data/profile
sha256sum "$bundle"
liatir plugins import "$bundle" --json --install-xvfb > records/import.json
bash "$pilot/follow-up/export.sh" build records/import.json build/*.lia build/apt.log build/package-lock.json
for number in $(seq 0 60); do
  name=$(printf 'v6-%03d' "$number")
  test ! -e "$name"
  log="records/$name"
  date -u
  rc=0
  /usr/bin/time -v -o "$log.time" liatir run '60 Candidate enzymes' --install-xvfb --json \
    --workspace "60 Models $name" --input scratch=/data --input stage="$name" > "$log.run.json" 2> "$log.err" || rc=$?
  shopt -s nullglob
  bash "$pilot/follow-up/export.sh" "$name" "$log".* "$name"*
  shopt -u nullglob
  test -e "exports/$name.verified" || timeout 450 inotifywait -q -e create --include "/$name[.]verified$" exports
  test -e "exports/$name.verified"
  test "$rc" = 0 && test -e "$name/checked" || exit 1
  cat "$name/index.json"
done
date -u
