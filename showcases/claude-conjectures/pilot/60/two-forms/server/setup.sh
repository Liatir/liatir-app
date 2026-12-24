#!/usr/bin/env bash
# Prepare the rented server: released Liatir 1.2.0, Node 22.14.0, private profiles and both Plugins.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
mkdir -p /root/liatir /data/inputs /data/work/markers /data/records
cd /root/liatir
apt-get update -qq
curl -fsSL --retry 5 -o liatir.deb https://updates.liatir.com/apt/pool/liatir_1.2.0_amd64.deb &
curl -fsSL --retry 5 -o node.tar.xz https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz &
wait
echo "ecedce8b20d9f624c88d3c8ba953414241a6e8e32d514b6b4cd2752836dffed6  liatir.deb" | sha256sum -c
curl -fsSL https://nodejs.org/dist/v22.14.0/SHASUMS256.txt | grep ' node-v22.14.0-linux-x64.tar.xz$' | sed 's/node-v22.14.0-linux-x64.tar.xz/node.tar.xz/' | sha256sum -c
tar -xJf node.tar.xz -C /usr/local --strip-components=1
apt-get install -qy ./liatir.deb aria2 xvfb psmisc > /root/liatir/apt.log 2>&1 || { tail -20 /root/liatir/apt.log; exit 1; }
sha256sum "$(command -v liatir)"; node --version
echo "cpu limit: $(cat /sys/fs/cgroup/cpu.max 2>/dev/null || cat /sys/fs/cgroup/cpu/cpu.cfs_quota_us) nproc $(nproc)"; free -g | sed -n 2p; df -h / /data | cat
sha256sum -c /root/files/sums.txt
gunzip -c /root/files/snps.tsv.gz > /data/work/markers/snps.tsv
sha256sum /data/work/markers/snps.tsv
p=/root/p0; mkdir -p $p
for b in liatir-60-two-forms liatir-60-chromosome-6; do HOME=$p liatir plugins import /root/files/$b.lia --install-xvfb --json; done
HOME=$p liatir help "60 Two forms" --workspace "60 Rotifer" --json | tail -c 300
echo SETUP-OK
