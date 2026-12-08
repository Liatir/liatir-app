/**
 * The server of the remote-run tests: a second user of this machine, with Liatir installed, reached
 * through an SSH service of the tests' own, which they can stop to cut the connection.
 *
 * It changes the machine as root, so it is only for one that is thrown away afterwards.
 */
import { execFileSync, spawnSync } from 'node:child_process';

export const SERVER = { name: 'Test server', address: '127.0.0.1:2222', user: 'liatir-server' };

const HOME = `/home/${SERVER.user}`;
const PLUGIN = `${HOME}/remote-run-plugin.lia`;
const SSHD_CONFIG = '/etc/ssh/liatir-remote-e2e.conf';

function sudo(args, input) {
  return execFileSync('sudo', ['-n', ...args], {
    encoding: 'utf8',
    input: input ?? '',
    stdio: ['pipe', 'pipe', 'inherit'],
    // sudo passes the display of the app on, and the server's user may not open it.
    env: { PATH: process.env.PATH },
  });
}

/** Creates the server, with the Liatir in `binary`, and starts its SSH service. */
export function createServer({ binary, plugin, password }) {
  sudo(['useradd', '--create-home', '--shell', '/bin/bash', SERVER.user]);
  sudo(['chpasswd'], `${SERVER.user}:${password}\n`);
  sudo(['install', '-m', '755', binary, '/usr/local/bin/liatir']);
  sudo(['install', '-o', SERVER.user, '-m', '644', plugin, PLUGIN]);
  sudo(['tee', SSHD_CONFIG], [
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
  sudo(['mkdir', '-p', '/run/sshd']);
  sudo(['/usr/sbin/sshd', '-f', SSHD_CONFIG]);
}

/** Cuts every connection to the server, and lets no new one in. */
export function stopSsh() {
  sudo(['pkill', '--signal', 'KILL', 'sshd']);
}

/** Imports the test Plugin on the server, as its owner would. */
export function importPluginOnServer() {
  sudo(['-iu', SERVER.user, 'liatir', 'plugins', 'import', PLUGIN]);
}

/** Whether the test Plugin runs on the server now, with the delay `delayMs` or, without it, with any. */
export function pluginRunsOnServer(delayMs = '') {
  return spawnSync('pgrep', ['-u', SERVER.user, '-f', `_runner.mjs.*delayMs[^0-9]*${delayMs}[^0-9]`]).status === 0;
}

/** The files the server got from the app. */
export function filesOnServer() {
  const found = spawnSync('sudo', ['-n', 'find', `${HOME}/.local/share/app.liatir.app/remote/files`, '-type', 'f'], { encoding: 'utf8' });
  return found.stdout.split('\n').filter(Boolean);
}

export function readOnServer(file) {
  return sudo(['cat', `${HOME}/${file}`]);
}
