# Shared by the run.sh of single-animals and single-eggs. Source it after setting title, and IN, OUT, WORK and
# EXTRA="--input synthetic=true" for artificial data. HOMES holds the profiles, p0 first.
# Two tests on one server need a different OUT each, or a step whose name both use is taken for finished.
# Each step starts when its files are verified by fetch.py. A refusal ends the run, and a finished step is not repeated.
set -uo pipefail
export NODE_OPTIONS=--max-old-space-size=48000    # the reads of one stretch need more than the 4 GB Node allows
rec=${OUT:-/data/records}; in=${IN:-/data/inputs}; work=${WORK:-/data/work}; all=$(nproc); mkdir -p "$rec"
homes=${HOMES:-/root}; data=.local/share/app.liatir.app
ready() { until grep -q "^OK $1 " /root/fetch.log; do grep -q FETCH-DONE /root/fetch.log && { sleep 2; grep -q "^OK $1 " /root/fetch.log || { echo "STOP $1 not verified"; return 1; }; }; sleep 5; done; }
one() { local p=$1 n=$2 t=$SECONDS; shift 2; [ -e "$rec/$n.ok" ] && return 0
  HOME=$homes/$p liatir run "$title" --workspace "60 Rotifer" --json --install-xvfb --input scratch="$work" ${EXTRA:-} "$@" > "$rec/$n.run.json" 2> "$rec/$n.err"
  local code=$?; echo "$(date -u +%FT%TZ) $n exit $code in $((SECONDS - t)) s"; [ $code = 0 ] && touch "$rec/$n.ok" || { tail -c 600 "$rec/$n.err"; tail -c 600 "$rec/$n.run.json"; echo "STOP $n"; }; return $code; }
# Liatir allows one run per profile, so steps that run at the same time use private profiles that share the unpacked tools.
profile() { [ -d "$homes/$1" ] && return; mkdir -p "$homes/$1/$data"; cp -al "$homes/p0/$data/native-tools" "$homes/$1/$data/"; (cd "$homes/p0" && tar cf - --exclude="$data/native-tools" .) | tar xf - -C "$homes/$1"; }
# together <jobs> <function> <item ...>: call the function with a private profile and one item, that many at once
together() { local n=$1 f=$2 i bad=0 pids=(); shift 2
  for i in $(seq "$n"); do profile "p-$i"; done
  for i in $(seq "$n"); do ( bad=0; k=0; for item in "$@"; do k=$((k + 1)); [ $(((k - 1) % n + 1)) = "$i" ] && { $f "p-$i" "$item" || bad=1; }; done; exit $bad ) & pids+=($!); done
  for i in "${pids[@]}"; do wait "$i" || bad=1; done; return $bad; }
