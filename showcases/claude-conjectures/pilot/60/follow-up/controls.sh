#!/usr/bin/env bash
# Run only in an exported build copy beside the installed node_modules from dna.sh.
set -euo pipefail
plugin=$1
case "$plugin" in
  candidate-enzymes|other-animals|segment-rna) ;;
  *) exit 2 ;;
esac
cd "$plugin"
node --input-type=module <<'JS'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const scripts = readdirSync('.').filter(f=>f.endsWith('.py')).sort();
writeFileSync('src/controls.json', JSON.stringify(Object.fromEntries(scripts.map(f=>[f,readFileSync(f,'utf8')]))));
if (scripts.includes('recount.py')) writeFileSync('src/checks.json',JSON.stringify({recount:readFileSync('recount.py','utf8')}));
JS
node ../node_modules/@liatir/cli/dist/cli.js build
sha256sum .liatir/*.lia
