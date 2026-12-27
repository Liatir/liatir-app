#!/usr/bin/env bash
# Only run in an exported build copy. Bundle both implementations inside the Plugin.
set -euo pipefail
node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
const files = ['review.py', 'recount.py', 'screening.py', 'check-screen.py','accessions.py','check-accessions.py','versions.py','coverage.py'];
writeFileSync('src/review.json', JSON.stringify(Object.fromEntries(files.map(f => [f, readFileSync(f, 'utf8')]))));
JS
node node_modules/@liatir/cli/dist/cli.js build
