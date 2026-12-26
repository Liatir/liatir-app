import { createReadStream, createWriteStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import { once } from 'node:events';

const lines = (stream) => createInterface({ input: stream, crlfDelay: Infinity });
const put = async (out, text) => { if (!out.write(text)) await once(out, 'drain'); };
const finish = async (out) => { out.end(); await once(out, 'finish'); };

/** Write the first letters of a library as FASTA, whole reads only. */
export async function firstLetters(from, to, limit) {
  const source = createReadStream(from, { highWaterMark: 4 << 20 });
  const out = createWriteStream(to);
  let [line, name, letters, reads] = [0, '', 0, 0];
  for await (const text of lines(source.pipe(createGunzip({ chunkSize: 1 << 20 })))) {
    if (line % 4 === 0) name = text.slice(1).split(/\s/)[0];
    else if (line % 4 === 1) {
      await put(out, `>${name}\n${text}\n`);
      letters += text.length;
      reads++;
      if (letters >= limit) break;
    }
    line++;
  }
  source.destroy();
  await finish(out);
  return { reads, letters };
}

/** Assembly graph to FASTA: each S line is one piece. */
export async function piecesOf(gfa, fasta) {
  const out = createWriteStream(fasta);
  const hash = createHash('sha256');
  const pieces = [];
  for await (const line of lines(createReadStream(gfa, { highWaterMark: 4 << 20 }))) {
    if (line[0] !== 'S') continue;
    const [, name, seq, ...tags] = line.split('\t');
    const text = `>${name}\n${seq.toUpperCase()}\n`;
    hash.update(text);
    await put(out, text);
    pieces.push({ name, length: seq.length, depth: Number(tags.find((t) => t.startsWith('rd:i:'))?.slice(5) ?? 0) });
  }
  await finish(out);
  return { pieces: pieces.sort((a, b) => b.length - a.length), fastaSha256: hash.digest('hex') };
}
