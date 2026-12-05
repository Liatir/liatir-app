#!/usr/bin/env node

/**
 * Builds Liatir's Linux package archive: the signed apt and rpm repositories behind
 * `sudo apt install liatir`, `sudo dnf install liatir` and `sudo zypper install liatir`, through
 * which a `.deb` or `.rpm` installation also receives every later version with the system's updates.
 *
 * The archive holds one version, the release being published, rebuilt from that release's `.deb`
 * and `.rpm`: nothing from an earlier archive is read back or merged. It only writes a folder;
 * uploading it is the publishing step, authorized separately. See
 * `.context/decisions/linux-package-archive.md`.
 *
 *   LINUX_ARCHIVE_SIGNING_KEY="$(cat private-key.asc)" node scripts/linux-package-archive.mjs \
 *     --deb Liatir_1.1.0_amd64.deb --rpm Liatir-1.1.0-1.x86_64.rpm --out archive \
 *     [--base-url https://updates.liatir.com]
 *
 * The key is an ASCII-armored OpenPGP secret key without a passphrase. The `.rpm` is signed in
 * place, so the file offered for download is the one the archive serves. Needs Linux with gpg,
 * dpkg-deb, apt-ftparchive (apt-utils), rpm and rpmsign (rpm), and createrepo_c.
 *
 * Layout, under --out:
 *   liatir.asc                       the public key
 *   apt/liatir.sources               the one file a Debian or Ubuntu machine adds, key included
 *   apt/dists/stable/…               Release, InRelease, Release.gpg, main/binary-amd64/Packages(.gz)
 *   apt/pool/liatir_<version>_amd64.deb
 *   rpm/liatir.repo                  the one file a Fedora, RHEL or openSUSE machine adds
 *   rpm/packages/<name>.rpm, rpm/repodata/… with repomd.xml.asc
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_BASE_URL = 'https://updates.liatir.com';

/**
 * The deb822 source a Debian or Ubuntu machine adds to `/etc/apt/sources.list.d/`. The public key
 * is embedded in `Signed-By` (apt 2.4 and later, which every distribution with WebKitGTK 4.1 has), so
 * adding the archive is one file, with no key to fetch and place separately.
 */
export function aptSources(baseUrl, publicKey) {
  const key = publicKey.trim().split('\n').map((line) => (line.trim() ? ` ${line.trimEnd()}` : ' .'));
  return [
    'Types: deb',
    `URIs: ${baseUrl}/apt`,
    'Suites: stable',
    'Components: main',
    'Architectures: amd64',
    'Signed-By:',
    ...key,
    '',
  ].join('\n');
}

/**
 * The repository file dnf, yum and zypper all read. `type` and `autorefresh` are zypper's, and dnf
 * ignores them; without `autorefresh`, zypper would never look for a newer version by itself.
 */
export function rpmRepo(baseUrl) {
  return [
    '[liatir]',
    'name=Liatir',
    `baseurl=${baseUrl}/rpm`,
    'type=rpm-md',
    'enabled=1',
    'autorefresh=1',
    'gpgcheck=1',
    'repo_gpgcheck=1',
    `gpgkey=${baseUrl}/liatir.asc`,
    '',
  ].join('\n');
}

function parseArguments(argv) {
  const options = { baseUrl: DEFAULT_BASE_URL };
  for (let index = 0; index < argv.length; index += 1) {
    const [flag, value] = [argv[index], argv[index + 1]];
    if (flag === '--deb') options.deb = value;
    else if (flag === '--rpm') options.rpm = value;
    else if (flag === '--out') options.out = value;
    else if (flag === '--base-url') options.baseUrl = value;
    else throw new Error(`Unknown argument ${flag}`);
    index += 1;
  }
  for (const name of ['deb', 'rpm', 'out']) if (!options[name]) throw new Error(`--${name} is required`);
  if (!/^https?:\/\/[^/]+(\/.*[^/])?$/.test(options.baseUrl)) throw new Error('--base-url must be a URL without a trailing slash');
  return options;
}

function run(command, args, { cwd, env, input } = {}) {
  const result = spawnSync(command, args, { cwd, env: env ?? process.env, input, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (result.error) throw new Error(`${command} could not start: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} exited with ${result.status}:\n${result.stderr}`);
  return result.stdout;
}

function main() {
  const options = parseArguments(process.argv.slice(2));
  const secretKey = process.env.LINUX_ARCHIVE_SIGNING_KEY;
  if (!secretKey?.includes('PRIVATE KEY BLOCK')) throw new Error('LINUX_ARCHIVE_SIGNING_KEY must hold an armored OpenPGP secret key');
  const out = path.resolve(options.out);
  if (fs.existsSync(out) && fs.readdirSync(out).length > 0) throw new Error(`${out} is not empty`);

  // The names `apt install liatir` and `dnf install liatir` look for; the file names say "Liatir".
  const version = run('dpkg-deb', ['--field', options.deb, 'Version']).trim();
  const debName = run('dpkg-deb', ['--field', options.deb, 'Package']).trim();
  const [rpmName, rpmVersion] = run('rpm', ['-qp', '--queryformat', '%{NAME} %{VERSION}', options.rpm]).trim().split(' ');
  for (const [kind, name] of [['.deb', debName], ['.rpm', rpmName]]) {
    if (name !== 'liatir') throw new Error(`The ${kind} is the package "${name}", not "liatir"`);
  }
  if (rpmVersion !== version) throw new Error(`The .deb is version ${version} but the .rpm is ${rpmVersion}`);

  // A keyring of its own, so the signing never touches, or depends on, the keys of the machine.
  const gnupgHome = fs.mkdtempSync(path.join(os.tmpdir(), 'liatir-archive-gnupg-'));
  const env = { ...process.env, GNUPGHOME: gnupgHome };
  try {
    run('gpg', ['--batch', '--import'], { env, input: secretKey });
    const fingerprints = run('gpg', ['--batch', '--with-colons', '--list-secret-keys'], { env })
      .split('\n').filter((line) => line.startsWith('fpr:')).map((line) => line.split(':')[9]);
    if (fingerprints.length === 0) throw new Error('LINUX_ARCHIVE_SIGNING_KEY holds no secret key');
    const signer = fingerprints[0];
    const gpg = (args, cwd) => run('gpg', ['--batch', '--yes', '--pinentry-mode', 'loopback', '--local-user', signer, '--digest-algo', 'SHA512', ...args], { env, cwd });
    const publicKey = run('gpg', ['--batch', '--armor', '--export', signer], { env });

    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'liatir.asc'), publicKey);

    // apt: one pool file, its index, and the signed Release that vouches for the index.
    const apt = path.join(out, 'apt');
    const binary = path.join(apt, 'dists', 'stable', 'main', 'binary-amd64');
    fs.mkdirSync(path.join(apt, 'pool'), { recursive: true });
    fs.mkdirSync(binary, { recursive: true });
    fs.copyFileSync(options.deb, path.join(apt, 'pool', `liatir_${version}_amd64.deb`));
    const packages = run('apt-ftparchive', ['packages', 'pool'], { cwd: apt });
    fs.writeFileSync(path.join(binary, 'Packages'), packages);
    run('gzip', ['--keep', '--best', '--no-name', path.join(binary, 'Packages')]);
    const release = run('apt-ftparchive', [
      '-o', 'APT::FTPArchive::Release::Origin=Liatir',
      '-o', 'APT::FTPArchive::Release::Label=Liatir',
      '-o', 'APT::FTPArchive::Release::Suite=stable',
      '-o', 'APT::FTPArchive::Release::Codename=stable',
      '-o', 'APT::FTPArchive::Release::Architectures=amd64',
      '-o', 'APT::FTPArchive::Release::Components=main',
      'release', '.',
    ], { cwd: path.join(apt, 'dists', 'stable') });
    fs.writeFileSync(path.join(apt, 'dists', 'stable', 'Release'), release);
    gpg(['--clearsign', '--output', 'InRelease', 'Release'], path.join(apt, 'dists', 'stable'));
    gpg(['--armor', '--detach-sign', '--output', 'Release.gpg', 'Release'], path.join(apt, 'dists', 'stable'));
    fs.writeFileSync(path.join(apt, 'liatir.sources'), aptSources(options.baseUrl, publicKey));

    // rpm: the package carries its own signature, which dnf and zypper check, and repomd.xml a
    // detached one, which `repo_gpgcheck` checks.
    const rpm = path.join(out, 'rpm');
    fs.mkdirSync(path.join(rpm, 'packages'), { recursive: true });
    // Signed in a folder of its own: gpg writes its signature to `<package>.sig`, and a release
    // build already holds Tauri's updater signature under that name, which gpg will not replace.
    // Then copied back over the original, so the download and the archive serve the same file.
    const rpmFile = path.join(rpm, 'packages', path.basename(options.rpm));
    fs.copyFileSync(options.rpm, rpmFile);
    // rpmsign starts gpg by absolute path, and with no terminal it must not ask for anything.
    run('rpmsign', [
      '--addsign',
      '--define', `__gpg ${run('sh', ['-c', 'command -v gpg']).trim()}`,
      '--define', `_gpg_name ${signer}`,
      '--define', `_gpg_path ${gnupgHome}`,
      '--define', '_gpg_sign_cmd_extra_args --batch --pinentry-mode loopback',
      rpmFile,
    ], { env });
    fs.copyFileSync(rpmFile, options.rpm);
    run('createrepo_c', ['--general-compress-type=gz', rpm]);
    gpg(['--armor', '--detach-sign', '--output', 'repomd.xml.asc', 'repomd.xml'], path.join(rpm, 'repodata'));
    fs.writeFileSync(path.join(rpm, 'liatir.repo'), rpmRepo(options.baseUrl));

    verify({ out, env, publicKey, rpmFile });
    console.log(`Liatir ${version} package archive for ${options.baseUrl}, signed by ${signer}, in ${out}`);
  } finally {
    fs.rmSync(gnupgHome, { recursive: true, force: true });
  }
}

/** Checks every signature against the exported public key alone, as a machine adding the archive would. */
function verify({ out, env, publicKey, rpmFile }) {
  const keyring = path.join(env.GNUPGHOME, 'public.gpg');
  run('gpg', ['--batch', '--dearmor', '--output', keyring], { env, input: publicKey });
  const dists = path.join(out, 'apt', 'dists', 'stable');
  run('gpgv', ['--keyring', keyring, path.join(dists, 'InRelease')]);
  run('gpgv', ['--keyring', keyring, path.join(dists, 'Release.gpg'), path.join(dists, 'Release')]);
  const repodata = path.join(out, 'rpm', 'repodata');
  run('gpgv', ['--keyring', keyring, path.join(repodata, 'repomd.xml.asc'), path.join(repodata, 'repomd.xml')]);
  const rpmDb = path.join(env.GNUPGHOME, 'rpmdb');
  fs.mkdirSync(rpmDb);
  run('rpm', ['--dbpath', rpmDb, '--import', path.join(out, 'liatir.asc')]);
  // An unsigned package passes with only "digests OK"; the signature counts only when named.
  const checked = run('rpm', ['--dbpath', rpmDb, '--checksig', rpmFile]);
  if (!/ signatures OK$/m.test(checked)) throw new Error(`The .rpm signature does not verify:\n${checked}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
