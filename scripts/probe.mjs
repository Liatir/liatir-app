import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer, SERVER, startSsh, stopSsh } from '../tests/e2e/support/remote-server.mjs';

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-'));
const key = path.join(work, 'key');
const ssh = 'C:/Windows/System32/OpenSSH/ssh.exe';
execFileSync('C:/Windows/System32/OpenSSH/ssh-keygen.exe', ['-q', '-t', 'ed25519', '-N', '', '-f', key]);
console.log(execFileSync(ssh, ['-V'], { stdio: 'pipe' }).toString());
fs.writeFileSync(path.join(work, 'plugin'), 'x');
createServer({ plugin: path.join(work, 'plugin'), password: 'x' });
const root = (script, input = '') => execFileSync('wsl.exe', ['--distribution', 'Ubuntu-24.04', '--user', 'root', '--cd', '/', '--exec', 'bash', '-s'], { input: script, encoding: 'utf8' });
root(`mkdir -p /home/${SERVER.user}/.ssh; echo '${fs.readFileSync(`${key}.pub`, 'utf8').trim()}' > /home/${SERVER.user}/.ssh/authorized_keys; chown -R ${SERVER.user}: /home/${SERVER.user}/.ssh; chmod 700 /home/${SERVER.user}/.ssh\n`);

const begun = Date.now();
const log = (...words) => console.log(`[${((Date.now() - begun) / 1000).toFixed(1)}]`, ...words);
const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

function start(name, command, stdin = 'pipe') {
  const child = spawn(ssh, ['-T', '-o', 'StrictHostKeyChecking=accept-new', '-o', 'ConnectTimeout=15', '-o', 'ServerAliveInterval=15',
    '-o', 'LogLevel=ERROR', '-p', '2222', '-o', 'BatchMode=yes', '-i', key, `${SERVER.user}@127.0.0.1`, command], { stdio: [stdin, 'pipe', 'pipe'] });
  let err = '', out = 0, text = '';
  child.stdout.on('data', (data) => { out += data.length; if (out < 500) text += data; });
  child.stderr.on('data', (data) => { err += data; });
  child.stdin?.on('error', (error) => log(name, 'stdin', error.code));
  log(name, 'started');
  child.ended = new Promise((resolve) => child.on('close', (code, signal) => {
    log(name, 'ended', { code, signal, out, text, err });
    resolve();
  }));
  return child;
}

async function cut(name) {
  log(name, 'before the cut\n' + root('ps -eo pid,ppid,user,args | grep -E "[s]shd|[s]leep 2|[c]at "; ss -tnap | grep 2222\n'));
  stopSsh();
  log(name, 'after the cut\n' + root('ps -eo pid,ppid,user,args | grep -E "[s]shd|[s]leep 2|[c]at "; ss -tnap | grep 2222; true\n'));
  log(name, execFileSync('cmd.exe', ['/c', 'netstat -ano | findstr :2222 & ver >nul']).toString());
}

const first = start('hello', 'echo hello');
first.stdin.end();
await first.ended;

const waiting = start('status', 'sleep 25; echo finished');
waiting.stdin.end();
await wait(4);
await cut('status');
await wait(3);
for (const pause of [0, 8, 8]) {
  await wait(pause);
  const again = start('status again', 'echo hello');
  again.stdin.end();
  await Promise.race([again.ended, wait(30)]);
}
await Promise.race([waiting.ended, wait(60)]);
startSsh();
await wait(3);

const block = Buffer.alloc(1 << 18, 'a');
const upload = start('upload', 'cat > big.part && echo whole || echo partial');
const write = () => { if (upload.exitCode === null && !upload.stdin.destroyed) upload.stdin.write(block, (error) => { if (!error) setTimeout(write, 5); else log('upload write', error.code); }); };
write();
await wait(4);
await cut('upload');
await Promise.race([upload.ended, wait(90)]);
log('upload', root(`ls -l /home/${SERVER.user}`));
startSsh();
await wait(3);

const download = start('download', 'cat /dev/zero', 'ignore');
await wait(4);
await cut('download');
await Promise.race([download.ended, wait(90)]);
startSsh();
process.exit(0);
