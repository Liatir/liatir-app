#!/usr/bin/env bash
# Liatir has no genome assembler. Install hifiasm 0.25.0 (MIT license) from bioconda on the server's path, on its published SHA-256.
set -euo pipefail
cd "$(mktemp -d)"
curl -fsSL --retry 5 -o hifiasm.tar.bz2 https://conda.anaconda.org/bioconda/linux-64/hifiasm-0.25.0-h5ca1c30_0.tar.bz2
echo "4aa2e4b2ceedb193b31ae07dc30ea5d166f63b0db20ee64492328c9533bd0dcb  hifiasm.tar.bz2" | sha256sum -c
tar -xjf hifiasm.tar.bz2 bin/hifiasm
install bin/hifiasm /usr/local/bin/hifiasm
echo "hifiasm $(hifiasm --version)"
