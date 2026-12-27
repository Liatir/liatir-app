#!/usr/bin/env bash
# Run from the root of an exported revision on a fresh Ubuntu 24.04 CPU Pod.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
base=$PWD
src=$base/showcases/claude-conjectures/pilot/60/follow-up
out=/data/sources
mkdir "$out"
exec > >(tee "$out/setup.log") 2>&1
date -u
apt-get update -qq
apt-get install -y -qq curl ca-certificates xz-utils git build-essential xvfb psmisc time > "$out/packages.log"
cd /opt
curl -fsSL --retry 3 https://updates.liatir.com/apt/pool/liatir_1.2.0_amd64.deb -o liatir.deb &
app=$!
curl -fsSL --retry 3 https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz -o node-v22.14.0-linux-x64.tar.xz
curl -fsSL https://nodejs.org/dist/v22.14.0/SHASUMS256.txt | grep ' node-v22.14.0-linux-x64.tar.xz$' | sha256sum -c
tar -xJf node-v22.14.0-linux-x64.tar.xz -C /usr/local --strip-components=1
wait "$app"
echo 'ecedce8b20d9f624c88d3c8ba953414241a6e8e32d514b6b4cd2752836dffed6  liatir.deb' | sha256sum -c
apt-get install -y -qq ./liatir.deb >> "$out/packages.log"
echo "dba329f8a38f4dd299c002163b0278997095c5ad8d560bddf447049835ede43a  $(command -v liatir)" | sha256sum -c
curl -fsSL --retry 3 https://sh.rustup.rs | sh -s -- -y --profile minimal --default-toolchain 1.92.0
source "$HOME/.cargo/env"
bash "$src/connector.sh" "$base/src-tauri/src/bridge/network.rs" &
rust=$!
cd "$src"
npm install --ignore-scripts --no-audit --no-fund @liatir/cli@2.0.1 @liatir/api@2.0.1
node node_modules/@liatir/cli/dist/cli.js build
bundle=$src/.liatir/liatir-60-source-checks.lia
sha256sum "$bundle" node_modules/@liatir/{api/dist/index,cli/dist/cli}.js
cp "$bundle" package-lock.json "$out/"
wait "$rust"
cp /opt/connector/Cargo.lock "$out/"
date -u
# Each profile owns one Plugin import and its own Liatir run.
part() {
  export HOME=/data/profile-$1
  mkdir "$HOME"
  liatir plugins import "$bundle" --install-xvfb --json > "$out/$1.import.json" || return 1
  /usr/bin/time -v -o "$out/$1.time" liatir run '60 Source checks' --workspace "60 Sources $1" --install-xvfb --json \
    --input "scratch=$out" --input "point=$1" > "$out/$1.run.json" || return 1
  test -s "$out/$1/index.json"
}
pids=()
for point in common animals enzymes rna; do
  part "$point" 2> "$out/$point.err" &
  pids+=("$!")
done
failed=0
for pid in "${pids[@]}"; do wait "$pid" || failed=1; done
date -u
exit "$failed"
