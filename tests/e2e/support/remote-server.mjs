/**
 * The server of the remote-run tests: a user of an Ubuntu machine with Liatir installed, reached
 * through an SSH service of the tests' own, which they can stop to cut the connection. On Linux that
 * machine is this one; on Windows it runs in WSL2, and on macOS in a virtual machine of Lima
 * (`.github/workflows/command-line.yml` makes them).
 *
 * It changes the machine as root, so it is only for one that is thrown away afterwards.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';

export const SERVER = { name: 'Test server', address: '127.0.0.1:2222', user: 'liatir-server' };

const HOME = `/home/${SERVER.user}`;
const PLUGIN = `${HOME}/remote-run-plugin.lia`;
const SSHD_CONFIG = '/etc/ssh/liatir-remote-e2e.conf';

/** What runs a command as root on the server's machine. In WSL2, sudo also finds root's programs. */
const [PROGRAM, ...AS_ROOT] = {
  linux: ['sudo', '-n'],
  darwin: ['limactl', 'shell', '--workdir', '/', 'server', 'sudo', '-n'],
  win32: ['wsl.exe', '--distribution', 'Ubuntu-24.04', '--user', 'root', '--cd', '/', '--exec', 'sudo', '-n'],
}[process.platform];

// sudo passes the display of the app on, and the server's user may not open it.
const { DISPLAY: _, ...environment } = process.env;

function onServer(args, input = '') {
  return execFileSync(PROGRAM, [...AS_ROOT, ...args], {
    encoding: 'utf8',
    input,
    stdio: ['pipe', 'pipe', 'inherit'],
    env: environment,
  });
}

/** Whether a command finds anything on the server. */
function onServerFinds(args) {
  return spawnSync(PROGRAM, [...AS_ROOT, ...args], { env: environment }).status === 0;
}

/** Makes the server's user, and starts its SSH service. */
export function createServer({ plugin, password }) {
  onServer(['useradd', '--create-home', '--shell', '/bin/bash', SERVER.user]);
  // A Node before 22, as Ubuntu's own, took a Plugin's bundle for another kind of module and refused
  // to start it: the Plugin the tests run there proves it starts, if the server keeps an old one.
  const node = onServer(['sudo', '-iu', SERVER.user, 'node', '--version']).trim();
  if (!(Number(/^v(\d+)\./.exec(node)?.[1]) < 22)) {
    throw new Error(`The server's Node is ${node}: the tests need one older than 22, as Ubuntu's own.`);
  }
  onServer(['chpasswd'], `${SERVER.user}:${password}\n`);
  onServer(['dd', `of=${PLUGIN}`, 'status=none'], fs.readFileSync(plugin));
  onServer(['tee', SSHD_CONFIG], [
    'Port 2222',
    'ListenAddress 127.0.0.1',
    'PasswordAuthentication yes',
    'UsePAM yes',
    `AllowUsers ${SERVER.user}`,
    '',
  ].join('\n'));
  startSsh();
}

export function startSsh() {
  // The system removes it when its own SSH service ends.
  onServer(['mkdir', '-p', '/run/sshd']);
  onServer(['/usr/sbin/sshd', '-f', SSHD_CONFIG]);
}

/** Cuts every connection to the server, and lets no new one in. */
export function stopSsh() {
  // Only the tests' own: Lima reaches its machine through another. Again until none is left: one the
  // service was taking in as it was killed lived on, and answered the app (run 48361599996).
  onServer(['sh', '-c', 'while fuser --silent --kill 2222/tcp; do sleep 0.2; done']);
}

/** Imports the test Plugin on the server, as its owner would. */
export function importPluginOnServer() {
  onServer(['sudo', '-iu', SERVER.user, 'liatir', 'plugins', 'import', PLUGIN]);
}

/** Whether the test Plugin runs on the server now, with the delay `delayMs` or, without it, with any. */
export function pluginRunsOnServer(delayMs = '') {
  return onServerFinds(['pgrep', '-u', SERVER.user, '-f', `_runner.mjs.*delayMs[^0-9]*${delayMs}[^0-9]`]);
}

/** The names of the files the server got from the app. One that is not whole yet ends in `.part`. */
export function filesOnServer() {
  const files = `${HOME}/.local/share/app.liatir.app/remote/files`;
  if (!onServerFinds(['test', '-d', files])) return [];
  return onServer(['find', files, '-type', 'f', '-printf', '%f/']).split('/').filter(Boolean);
}

/** The size and the SHA-256 of the server's file called `name`. */
export function fileOnServer(name) {
  const [path] = onServer(['find', HOME, '-type', 'f', '-name', name]).split('\n');
  if (!path) throw new Error(`The server has no file called ${name}`);
  return {
    size: Number(onServer(['stat', '--format', '%s', path])),
    sha256: onServer(['sha256sum', path]).split(' ')[0],
  };
}

export function readOnServer(file) {
  return onServer(['cat', `${HOME}/${file}`]);
}
