#!/usr/bin/env bash
# Download the listed files into /data/inputs, a few at a time, and accept each only on its published size and MD5.
# The EBI server can write its own XML error message into the data (see ../../two-forms/README.md); repair.sh replaces those bytes.
# usage: fetch.sh <list: url md5 bytes per line>
list=$1; dir=/data/inputs; here=$(dirname "$(readlink -f "$0")"); mkdir -p $dir
get() {
  local url=$1 md5=$2 bytes=$3; local n; n=$(basename "$url")
  for _ in 1 2 3 4 5; do
    aria2c -q -c -x 8 -s 8 -k 20M --max-tries=20 --retry-wait=5 --file-allocation=none -d $dir -o "$n" "$url" && break; sleep 10
  done
  if [ "$(stat -c %s "$dir/$n")" = "$bytes" ] && [ "$(md5sum "$dir/$n" | cut -d' ' -f1)" = "$md5" ]; then echo "OK $n $(date -u +%FT%TZ)"
  else for _ in 1 2 3; do r=$(bash "$here/repair.sh" $dir "$url" "$md5" 2>/dev/null); echo "$r"; [[ $r == OK* ]] && break; sleep 10; done; fi
}
export -f get; export dir here
xargs -P 6 -L 1 bash -c 'get "$@"' _ < "$list"
echo FETCH-DONE
