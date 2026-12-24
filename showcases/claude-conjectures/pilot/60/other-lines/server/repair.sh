#!/usr/bin/env bash
# The EBI server can write its own XML error message into the data when its storage drops a connection.
# Fetch the bytes around each message again; the published MD5 of the whole file decides. usage: repair dir url md5
f=$1/$(basename "$2"); url=$2; n=$(basename "$2")
LC_ALL=C grep -a -b -o -F '<Error><Code>' "$f" | cut -d: -f1 > "/root/$n.bad"
while read -r at; do
  from=$((at > 1024 ? at - 1024 : 0)); t=$(mktemp)
  for try in 1 2 3 4 5; do
    curl -fsS --retry 5 -r "$from-$((from + 8191))" -o "$t" "$url" && ! grep -aqF '<Error><Code>' "$t" && break; sleep 2
  done
  dd if="$t" of="$f" bs=64K seek="$from" oflag=seek_bytes conv=notrunc status=none; rm "$t"
done < "/root/$n.bad"
got=$(md5sum "$f" | cut -d' ' -f1)
if [ "$got" = "$3" ]; then echo "OK $n $(date -u +%FT%TZ) repaired at $(wc -l < "/root/$n.bad") places"; else echo "BAD $n $got after $(wc -l < "/root/$n.bad") repairs"; fi
