#!/usr/bin/env bash
# Ubuntu 24.04, in the exported source root. Restore public controls only.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
base=$PWD/showcases/claude-conjectures/pilot/60
cd /data
mkdir -p build exports records
echo '374d4ba9f4b7af93b23a0152f47d15ac87cb78d0e4efa28c393753e9539b335b  annotation.tar.gz
961d2960e09484bda45aac2f0425474f745400cde6b9c6e920a2edc9d5b27050  assay.tar.gz
23df039aa8537c7df0497a477d56dcb1471305f9b1a706fb554e7f579a2ea13f  bundles.tar.gz' | sha256sum -c
tar xzf annotation.tar.gz annotation
tar xzf assay.tar.gz assay/index.json assay/genome.fa assay/design.json assay/families.fa
tar -xOzf bundles.tar.gz dna/build/package-lock.json > "$base/package-lock.json"
sed 's/\r$//' "$base/small-rna/inputs.tsv" > inputs.tsv
echo 'bd96fc31a516ba78773444de4ff6b3511ea88758c4bdd2b8794462d9ac5e94d5  inputs.tsv' | sha256sum -c
cd build
apt-get update -qq
apt-get install -qy curl ca-certificates xvfb psmisc xz-utils bzip2 python3 time python3-pysam \
  python3-biopython python3-ahocorasick python3-scipy > apt.log
curl -fsSL --retry 4 https://updates.liatir.com/apt/pool/liatir_1.2.0_amd64.deb -o liatir.deb &
app=$!
curl -fsSL --retry 3 https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz -o node-v22.14.0-linux-x64.tar.xz
curl -fsSL https://nodejs.org/dist/v22.14.0/SHASUMS256.txt | grep ' node-v22.14.0-linux-x64.tar.xz$' | sha256sum -c
tar -xJf node-v22.14.0-linux-x64.tar.xz -C /usr/local --strip-components=1
wait "$app"
echo 'ecedce8b20d9f624c88d3c8ba953414241a6e8e32d514b6b4cd2752836dffed6  liatir.deb' | sha256sum -c
apt-get install -qy ./liatir.deb >> apt.log
echo "dba329f8a38f4dd299c002163b0278997095c5ad8d560bddf447049835ede43a  $(command -v liatir)" | sha256sum -c
dpkg-query -W python3 python3-pysam python3-biopython python3-ahocorasick python3-scipy > packages.tsv
dpkg-deb -f liatir.deb Package Version >> packages.tsv
cd "$base"
printf '{"private":true,"dependencies":{"@liatir/cli":"2.0.1","@liatir/api":"2.0.1"}}\n' > package.json
npm ci --ignore-scripts --no-audit --no-fund
bash follow-up/controls.sh small-rna
sha256sum small-rna/.liatir/*.lia > /data/records/bundle.sha256
cat /data/build/packages.tsv
