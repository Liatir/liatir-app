#!/usr/bin/env node

/**
 * Publishes the Linux package archive that `scripts/linux-package-archive.mjs` built (the release
 * workflow's `liatir-<version>-linux-archive` artifact) to the R2 bucket behind updates.liatir.com,
 * then reads every file back from the public address.
 *
 * Without `--publish` it only prints what it would upload. Publishing is a release step, taken only
 * when the owner has authorized that release, after its GitHub release is public; it needs a
 * current `wrangler login`.
 *
 *   node scripts/publish-linux-package-archive.mjs --archive path/to/liatir-1.1.0-linux-archive [--publish]
 *
 * Order matters, because machines read the archive while it changes: the packages first, then the
 * indexes that name them, then the signed files that vouch for the indexes, and the files a machine
 * adds last. Earlier versions' packages stay in the bucket; the indexes name only this one.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { DEFAULT_BASE_URL } from './linux-package-archive.mjs';

const BUCKET = 'liatir-updates';
const WRANGLER_PACKAGE = createRequire(import.meta.url).resolve('wrangler/package.json');
const WRANGLER = path.join(path.dirname(WRANGLER_PACKAGE), JSON.parse(fs.readFileSync(WRANGLER_PACKAGE, 'utf8')).bin.wrangler);
// What `wrangler r2 object put` accepts; anything larger needs R2's S3 API.
const WRANGLER_LIMIT_BYTES = 300 * 1024 * 1024;
const FOREVER = 'public, max-age=31536000, immutable';
const ALWAYS_CHECK = 'no-cache';

const argv = process.argv.slice(2);
const archive = path.resolve(argv[argv.indexOf('--archive') + 1] ?? '');
const publish = argv.includes('--publish');
if (!argv.includes('--archive') || !fs.existsSync(path.join(archive, 'liatir.asc'))) {
  throw new Error('--archive must name a folder built by scripts/linux-package-archive.mjs');
}

// An archive built for a test points at localhost; it must never reach the public bucket.
for (const file of ['apt/liatir.sources', 'rpm/liatir.repo']) {
  if (!fs.readFileSync(path.join(archive, file), 'utf8').includes(DEFAULT_BASE_URL)) {
    throw new Error(`${file} does not point at ${DEFAULT_BASE_URL}: this archive was built for a test`);
  }
}

const files = (dir) => fs.readdirSync(path.join(archive, dir)).map((name) => `${dir}/${name}`);
const repodata = files('rpm/repodata');
const signedRepodata = ['rpm/repodata/repomd.xml', 'rpm/repodata/repomd.xml.asc'];
const binary = 'apt/dists/stable/main/binary-amd64';
const uploads = [
  ['liatir.asc', 'application/pgp-keys', ALWAYS_CHECK],
  ...files('apt/pool').map((file) => [file, 'application/vnd.debian.binary-package', FOREVER]),
  ...files('rpm/packages').map((file) => [file, 'application/x-rpm', FOREVER]),
  // createrepo_c names these by their checksum, so a new version never overwrites an old one.
  ...repodata.filter((file) => !signedRepodata.includes(file)).map((file) => [file, 'application/octet-stream', FOREVER]),
  [`${binary}/Packages`, 'text/plain; charset=utf-8', ALWAYS_CHECK],
  [`${binary}/Packages.gz`, 'application/gzip', ALWAYS_CHECK],
  ['apt/dists/stable/Release', 'text/plain; charset=utf-8', ALWAYS_CHECK],
  ['apt/dists/stable/Release.gpg', 'application/pgp-signature', ALWAYS_CHECK],
  ['apt/dists/stable/InRelease', 'text/plain; charset=utf-8', ALWAYS_CHECK],
  ['rpm/repodata/repomd.xml', 'application/xml', ALWAYS_CHECK],
  ['rpm/repodata/repomd.xml.asc', 'application/pgp-signature', ALWAYS_CHECK],
  ['apt/liatir.sources', 'text/plain; charset=utf-8', ALWAYS_CHECK],
  ['rpm/liatir.repo', 'text/plain; charset=utf-8', ALWAYS_CHECK],
];

const listed = new Set(uploads.map(([file]) => file));
const all = ['liatir.asc', ...['apt', 'rpm'].flatMap(function walk(dir) {
  return fs.readdirSync(path.join(archive, dir), { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]));
})];
const unlisted = all.filter((file) => !listed.has(file));
if (unlisted.length) throw new Error(`Files this script does not know how to publish: ${unlisted.join(', ')}`);

for (const [file] of uploads) {
  const size = fs.statSync(path.join(archive, file)).size;
  if (size > WRANGLER_LIMIT_BYTES) throw new Error(`${file} is ${size} bytes, more than wrangler uploads`);
}

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

for (const [file, contentType, cacheControl] of uploads) {
  const local = path.join(archive, file);
  console.log(`${publish ? 'upload' : 'would upload'} ${BUCKET}/${file} (${fs.statSync(local).size} bytes, ${contentType}, ${cacheControl})`);
  if (!publish) continue;
  // Wrangler's own script under this Node, with no shell between: Windows starts `npx` only through
  // cmd.exe, which splits `public, max-age=…` and `text/plain; charset=utf-8` into separate words.
  const result = spawnSync(process.execPath, [WRANGLER, 'r2', 'object', 'put', `${BUCKET}/${file}`, '--remote',
    '--file', local, '--content-type', contentType, '--cache-control', cacheControl], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Uploading ${file} failed; the archive is now partly updated. Fix the cause and run this again.`);
}

if (publish) {
  for (const [file] of uploads) {
    const response = await fetch(`${DEFAULT_BASE_URL}/${file}`, { cache: 'no-store' });
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!response.ok || sha256(bytes) !== sha256(fs.readFileSync(path.join(archive, file)))) {
      throw new Error(`${DEFAULT_BASE_URL}/${file} does not serve the uploaded file (HTTP ${response.status})`);
    }
  }
  console.log(`Every file reads back identical from ${DEFAULT_BASE_URL}.`);
}
