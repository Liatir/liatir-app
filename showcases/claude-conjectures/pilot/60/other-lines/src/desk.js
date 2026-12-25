import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { Guard, exists, runTool } from '../../plugin/src/tools.js';
import { loadReads } from '../../two-forms/src/reads.js';

/** The records and tools of one test: a stage runs tools through Liatir and trusts only records made with its own rules. */
export function openDesk({ Liatir, dir, title, rules, synthetic, threads }) {
  const steps = [];
  const run = async (cmd, args, label) => {
    const result = await runTool(Liatir, cmd, args, { label: `${title} ${label}` });
    steps.push(result.record);
    return result;
  };
  const saved = (name) => join(dir, `${name}.json`);
  const load = async (name) => {
    if (!(await exists(saved(name)))) throw new Guard(`Missing ${name}; run its stage first`);
    const value = JSON.parse(await fs.readFile(saved(name), 'utf8'));
    if (Boolean(value.synthetic) !== synthetic) throw new Guard(`${name} mixes artificial and real data`);
    if (JSON.stringify(value.rules) !== JSON.stringify(rules)) throw new Guard(`${name} was made with other rules`);
    return value;
  };
  const passed = async (name) => {
    const value = await load(name);
    if (value.verdict !== 'continue') throw new Guard(`The ${name} stage ended the test: ${value.problems.join('; ')}`);
    return value;
  };
  const readsOf = async (bam, { contig, start, stop }) => {
    const sam = join(dir, 'stretch.sam');
    // 0x104 drops unmapped and secondary records; supplementary pieces of a read are kept and joined.
    await run('samtools', ['view', '-@', threads, '-q', String(rules.minMapQ), '-F', '0x104', '-o', sam, bam, `${contig}:${start + 1}-${stop}`], `${contig} ${start}`);
    const reads = await loadReads(sam, contig);
    await fs.rm(sam);
    return reads;
  };
  return { steps, run, saved, load, passed, readsOf };
}
