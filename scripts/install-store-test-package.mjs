#!/usr/bin/env node

/**
 * Installs the app the end-to-end tests drive as the Microsoft Store installs it: the Store package
 * (`scripts/desktop-msix.mjs`) around the binary `build-tauri-test-binary.mjs --store` builds, after
 * `npm run prodconf` with `DISTRIBUTION=msix`. Windows then runs the app in its package: its own
 * files in a folder nobody may write to, and what it writes in its user's AppData possibly out of
 * other programs' sight. Only the identity differs from the Store's, and an alias the tests start it
 * through.
 *
 * The package is signed with a certificate made here and trusted by the whole machine, so this runs
 * only on a GitHub machine, which is thrown away afterwards. For the steps after it, it sets how the
 * tests start the app (`LIATIR_TAURI_APP`) and which package it is (`LIATIR_E2E_PACKAGE_FAMILY`).
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { APP_VERSION } from './app-version.mjs';
import { assembleMsix, windowsSdkTool } from './desktop-msix.mjs';

if (process.platform !== 'win32' || process.env.RUNNER_ENVIRONMENT !== 'github-hosted') {
  throw new Error('This trusts a certificate made for the tests on the whole machine, so it runs only on a GitHub Windows machine.');
}

const ROOT = path.resolve(import.meta.dirname, '..');
const IDENTITY = { name: 'Liatir.Tests', publisher: 'CN=Liatir Tests', publisherDisplayName: 'Liatir Tests' };
const ALIAS = 'liatir-tests.exe';

const msix = assembleMsix({
  root: ROOT,
  appVersion: APP_VERSION,
  identity: IDENTITY,
  executable: path.join(ROOT, 'src-tauri', 'target', 'debug', 'liatir.exe'),
  executionAlias: ALIAS,
});
// A debug build falls back to the checkout's Native Tools box when its own folder lacks one, which the
// Store app cannot: without it here, only the package's can be used.
fs.rmSync(path.join(ROOT, 'src-tauri', 'resources', 'native-tools'), { recursive: true, force: true });

// Windows PowerShell, whose Appx module PowerShell 7 reaches only through it.
const packageFamily = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `
  $ErrorActionPreference = 'Stop'
  $certificate = New-SelfSignedCertificate -Type Custom -Subject $env:PUBLISHER -KeyUsage DigitalSignature \`
    -CertStoreLocation Cert:\\CurrentUser\\My -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3', '2.5.29.19={text}')
  $public = Join-Path $env:RUNNER_TEMP 'liatir-tests.cer'
  Export-Certificate -Cert $certificate -FilePath $public | Out-Null
  Import-Certificate -FilePath $public -CertStoreLocation Cert:\\LocalMachine\\TrustedPeople | Out-Null
  & $env:SIGNTOOL sign /fd SHA256 /sha1 $certificate.Thumbprint /s My $env:MSIX | Out-Host
  if ($LASTEXITCODE) { throw "signtool exited with $LASTEXITCODE" }
  # A Windows Server may refuse packages from outside the Store until told to install trusted ones.
  reg.exe add HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\AppModelUnlock /v AllowAllTrustedApps /t REG_DWORD /d 1 /f | Out-Host
  if ($LASTEXITCODE) { throw "reg exited with $LASTEXITCODE" }
  Add-AppxPackage -Path $env:MSIX
  (Get-AppxPackage -Name $env:NAME).PackageFamilyName
`], {
  env: { ...process.env, PUBLISHER: IDENTITY.publisher, NAME: IDENTITY.name, MSIX: msix, SIGNTOOL: windowsSdkTool('signtool.exe') },
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
}).trim().split(/\r?\n/).at(-1);

// An alias is a link that only starting a program follows: reading what it names fails, as
// `fs.existsSync` does on Windows.
const app = path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WindowsApps', ALIAS);
if (!packageFamily || !fs.lstatSync(app, { throwIfNoEntry: false })) {
  const aliases = fs.existsSync(path.dirname(app)) ? fs.readdirSync(path.dirname(app)).join(', ') : 'nothing, as it is missing';
  throw new Error(`The package was installed as "${packageFamily}", but not its alias ${app}. Its folder holds ${aliases}.`);
}
fs.appendFileSync(process.env.GITHUB_ENV, `LIATIR_TAURI_APP=${app}\nLIATIR_E2E_PACKAGE_FAMILY=${packageFamily}\n`);
console.log(`Installed ${msix} as ${packageFamily}; the tests start it as ${app}.`);
