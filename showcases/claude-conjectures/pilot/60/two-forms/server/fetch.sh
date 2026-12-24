#!/usr/bin/env bash
# Download one public run file with parallel ranges, then check its published size and MD5. usage: fetch dir url md5 bytes
dir=$1; url=$2; md5=$3; bytes=$4; name=$(basename "$url")
for try in 1 2 3 4 5; do
  aria2c -q -c -x 12 -s 12 -k 20M --max-tries=20 --retry-wait=5 --file-allocation=none -d "$dir" -o "$name" "$url" && break
  sleep 10
done
size=$(stat -c %s "$dir/$name"); got=$(md5sum "$dir/$name" | cut -d' ' -f1)
if [ "$size" = "$bytes" ] && [ "$got" = "$md5" ]; then echo "OK $name $(date -u +%FT%TZ)"; else echo "FAIL $name $size $got"; fi
