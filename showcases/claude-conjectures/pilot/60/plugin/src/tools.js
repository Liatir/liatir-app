import { createReadStream, createWriteStream, promises as fs } from 'node:fs';
import { createHash } from 'node:crypto';
import { createGunzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { basename } from 'node:path';

/** A refusal whose message is safe and useful to show in Jobs. */
export class Guard extends Error {}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Refuse a file unless its name, size and MD5 match the published record. */
export async function checkFile(path, expected) {
  if (basename(path) !== expected.name) throw new Guard(`Unexpected file ${basename(path)}, wanted ${expected.name}`);
  const { size } = await fs.stat(path);
  if (size !== expected.bytes) throw new Guard(`${expected.name}: ${size} bytes, published ${expected.bytes}`);
  const hash = createHash('md5');
  for await (const chunk of createReadStream(path, { highWaterMark: 8 << 20 })) hash.update(chunk);
  const md5 = hash.digest('hex');
  if (md5 !== expected.md5) throw new Guard(`${expected.name}: MD5 ${md5}, published ${expected.md5}`);
  return { name: expected.name, bytes: size, md5 };
}

/** Decompress a gzip file and return the SHA-256 of the decompressed bytes. */
export async function gunzipTo(src, dest) {
  const hash = createHash('sha256');
  const gunzip = createGunzip();
  gunzip.on('data', (chunk) => hash.update(chunk));
  await pipeline(createReadStream(src), gunzip, createWriteStream(dest));
  return hash.digest('hex');
}

export async function exists(path) {
  return fs.access(path).then(() => true, () => false);
}

/**
 * Run one bundled tool through Liatir and wait for it. Polling only the status keeps a
 * multi-hour alignment cheap; the full output is read once, when the process has ended.
 */
export async function runTool(Liatir, cmd, args, { cwd, label } = {}) {
  const started = Date.now();
  const { jobId } = await Liatir.jobs.spawn(cmd, args, { cwd, label });
  let entry;
  for (;;) {
    await sleep(3000);
    entry = await Liatir.jobs.status(jobId);
    if (entry.status.type !== 'running') break;
  }
  const out = await Liatir.jobs.getOutput(jobId, 0);
  const record = {
    cmd, args, seconds: Math.round((Date.now() - started) / 100) / 10,
    status: entry.status.type, exitCode: entry.status.exitCode ?? null
  };
  if (entry.status.type !== 'done' || (entry.status.exitCode ?? 0) !== 0) {
    throw new Guard(`${cmd} ${args[0]} ended ${entry.status.type}: ${out.stderr.slice(-4).join(' | ')}`);
  }
  return { stdout: out.stdout, stderr: out.stderr, record };
}
