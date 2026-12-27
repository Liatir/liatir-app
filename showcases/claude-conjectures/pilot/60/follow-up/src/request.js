import { createHash, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export const hash = data => createHash('sha256').update(data).digest('hex');
export const url = (base, params) => base + '?' + new URLSearchParams(params);

function send(request) {
  return new Promise((resolve, reject) => {
    const child = execFile('/usr/local/bin/study-connector', [], { maxBuffer: 128 << 20, timeout: 150000 },
      (err, stdout) => {
        if (err) return reject(err);
        try { resolve(JSON.parse(stdout)); } catch (e) { reject(e); }
      });
    child.stdin.on('error', reject);
    child.stdin.end(JSON.stringify(request));
  });
}

// Never persist response cookies. Keep error bodies for independent review.
export async function collect(dir, requests) {
  await mkdir(dir, { recursive: false });
  const ledger = [];
  for (const [label, address] of requests) {
    if (!/^[\w.-]+$/.test(label) || !address.startsWith('https://')) throw Error('Invalid request');
    for (let attempt = 1; attempt <= 2; attempt++) {
      const request = { requestId: randomUUID(), method: 'GET', url: address, timeoutMs: 90000 };
      const at = new Date().toISOString();
      const { Ok: response, Err: error } = await send(request);
      const { body = '', status = 0, durationMs, headers = {} } = response || {};
      const file = label + '-' + attempt + '.txt';
      await writeFile(join(dir, file), body, { flag: 'wx' });
      const row = { label, attempt, request, at, status, durationMs, error, file, size: Buffer.byteLength(body),
        sha256: hash(body), type: headers['content-type'], etag: headers.etag, modified: headers['last-modified'],
        version: headers['x-uniprot-release'] || headers['x-api-version'] };
      ledger.push(row);
      await writeFile(join(dir, 'requests.json'), JSON.stringify(ledger, null, 2) + '\n');
      await delay(500);
      if (attempt === 2 || (status > 0 && status < 500 && status !== 429)) break;
      await delay(4000);
    }
  }
  return ledger;
}
