#!/usr/bin/env bash
# CellGemma G3, step 1 on the Pod: environments, tests, official files, the published screen and the frozen cohort.
# Step 2 (predict.sh) starts only after the manifest checksum is recorded in .context.
set -uo pipefail
cd /root/cg || exit 1
mkdir -p evidence || exit 1
finish() { echo "$1" > evidence/prepare-exit.txt; date -u +%FT%TZ > evidence/prepared-at.txt; touch PREPARED; [[ $1 == 0 ]]; exit $?; }
step() { echo "$(date -u +%FT%TZ) $*"; }
SCREEN=/root/data/K562_essential_raw_singlecell_01.h5ad

step "host"
{ uname -a; nvidia-smi --query-gpu=name,driver_version,memory.total,memory.free --format=csv; free -g; nproc; df -h /; } > evidence/host.txt 2>&1

step "published screen download (in the background)"
mkdir -p /root/data
curl -fsSL --retry 5 -L -o "$SCREEN" https://ndownloader.figshare.com/files/35773219 > evidence/screen-download.log 2>&1 &
screen_pid=$!

step "pixi 0.77.0"
curl -fsSL -o pixi.tar.gz https://github.com/prefix-dev/pixi/releases/download/v0.77.0/pixi-x86_64-unknown-linux-musl.tar.gz || finish "pixi-download"
echo "bff2f77ef23178f0c73c7ddbc90ca57c68f8b75a5bd85ce8e7404f33b32852d5  pixi.tar.gz" | sha256sum -c - || finish "pixi-checksum"
tar -xzf pixi.tar.gz -C /usr/local/bin pixi || finish "pixi-extract"

P=runtime-boxes/scrolls/cellgemma-e4b/linux-x86_64-cuda12.9/pixi.toml
C=scripts/ai-validation/cellgemma-g3-env/pixi.toml
step "locked environments"
pixi install --frozen --manifest-path "$P" > evidence/env-product.log 2>&1 || finish "product-env"
pixi install --frozen --manifest-path "$C" > evidence/env-study.log 2>&1 || finish "study-env"
product() { pixi run --frozen --manifest-path "$P" python -B "$@"; }
study() { pixi run --frozen --manifest-path "$C" python -B "$@"; }
{ pixi --version; product -c "import torch, transformers, numpy, anndata; print(torch.__version__, torch.version.cuda, transformers.__version__, numpy.__version__, anndata.__version__)"; } > evidence/environment.txt 2>&1

step "offline tests"
product -m unittest discover -s scripts/ai-validation/tests -v > evidence/tests-product-env.log 2>&1 || finish "tests-product-env"
study -m unittest discover -s scripts/ai-validation/tests -p test_cellgemma_g3.py -v > evidence/tests-study-env.log 2>&1 || finish "tests-study-env"

step "stage pinned official snapshot"
product scripts/ai-validation/cellgemma-reference.py --cache /root/cache --report evidence/stage-full.json --stage-full > evidence/stage.log 2>&1 || finish "stage"

step "pinned reconstruction"
study -c "from huggingface_hub import snapshot_download; print(snapshot_download('ingenix/cellgemma-reproduction', revision='78083b1141a4c755b004719743bd5495bda8b6f6', local_dir='/root/recon'))" > evidence/reconstruction.log 2>&1 || finish "reconstruction"

step "screen checksum"
wait "$screen_pid" || finish "screen-download"
echo "4f1122ce1c7f13299a68df6459a266d3  $SCREEN" | md5sum -c - > evidence/screen-md5.txt 2>&1 || finish "screen-md5"

step "prepare the cohort"
study scripts/ai-validation/cellgemma-g3.py prepare --reconstruction /root/recon --reference /root/cache \
  --screen "$SCREEN" --out /root/g3/prepared --workers 8 > evidence/prepare.log 2>&1 || finish "prepare"
cp /root/g3/prepared/manifest.json /root/g3/prepared/conditions.tsv evidence/ || finish "copy-manifest"
sha256sum /root/g3/prepared/manifest.json > evidence/manifest.sha256 || finish "hash-manifest"
step "prepared"
finish 0
