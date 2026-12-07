import { describe, expect, it } from 'vitest';
import type { LiatirMcpPipelineInputDescriptor } from '@liatir/core';
import {
  describeInputs,
  findByName,
  inputNames,
  inputReports,
  parseInputs,
  resolvePath,
  UsageError,
} from '$lib/headless/inputs';

function descriptor(
  nodeId: string,
  nodeLabel: string,
  fieldKey: string,
  type: LiatirMcpPipelineInputDescriptor['type'],
  extra: Partial<LiatirMcpPipelineInputDescriptor> = {},
): LiatirMcpPipelineInputDescriptor {
  return {
    id: `${nodeId}:node-input:${fieldKey}`,
    nodeId,
    nodeLabel,
    fieldKey,
    label: fieldKey,
    type,
    required: false,
    source: 'node-input',
    ...extra,
  };
}

const reads = descriptor('n1', 'FastQC', 'reads', 'file', { required: true, accept: ['.fastq'] });
const alignReads = descriptor('n2', 'Align', 'reads', 'file');
const threads = descriptor('n2', 'Align', 'threads', 'number');
const paired = descriptor('n2', 'Align', 'paired', 'boolean');
const threshold: LiatirMcpPipelineInputDescriptor = {
  ...descriptor('v1', 'Threshold', 'value', 'number'),
  id: 'v1:variable:value',
  source: 'variable',
};

describe('headless command-line inputs', () => {
  it('names an input by its key, and by its step only when another step shares the key', () => {
    expect([...inputNames([reads, threads, threshold]).values()]).toEqual(['reads', 'threads', 'Threshold']);
    expect([...inputNames([reads, alignReads]).values()]).toEqual(['FastQC.reads', 'Align.reads']);
    const twin = descriptor('n3', 'FastQC', 'reads', 'file');
    expect([...inputNames([reads, twin]).values()]).toEqual(['n1.reads', 'n3.reads']);
  });

  it('turns typed values into the input contract, and file paths into absolute ones', () => {
    const parsed = parseInputs(
      [reads, threads, paired, threshold],
      [
        { name: 'READS', value: 'data/../sample.fastq' },
        { name: 'threads', value: '8' },
        { name: 'paired', value: 'True' },
        { name: 'Threshold', value: '0.5' },
      ],
      '/srv/project',
    );
    expect(parsed.files).toEqual(new Map([[reads.id, '/srv/project/sample.fastq']]));
    expect(parsed.values).toEqual({ [threads.id]: 8, [paired.id]: true, [threshold.id]: 0.5 });
  });

  it('refuses unknown, repeated and malformed inputs as usage errors', () => {
    const parse = (name: string, value: string, twice = false) => () => parseInputs(
      [reads, threads, paired],
      twice ? [{ name, value }, { name, value }] : [{ name, value }],
      '/srv',
    );
    expect(parse('read', 'x')).toThrow(new UsageError('There is no input named "read". The inputs are: reads, threads, paired.'));
    expect(parse('threads', '8', true)).toThrow('was given twice');
    expect(parse('threads', 'eight')).toThrow('must be a number, not "eight"');
    expect(parse('threads', '')).toThrow('must be a number');
    expect(parse('paired', 'yes')).toThrow('must be true or false');
    expect(parse('reads', ' ')).toThrow('needs a file path');
    expect(() => parseInputs([], [{ name: 'x', value: '1' }], '/')).toThrow('this takes none');
  });

  it('resolves paths the way a Linux shell means them', () => {
    expect(resolvePath('/home/me', 'reads.fastq')).toBe('/home/me/reads.fastq');
    expect(resolvePath('/home/me', './a/../b//c.fastq')).toBe('/home/me/b/c.fastq');
    expect(resolvePath('/home/me', '/data/x.vcf')).toBe('/data/x.vcf');
    expect(resolvePath('/', '../x')).toBe('/x');
  });

  it('finds what a name selects, and says when it selects nothing or several things', () => {
    const candidates = [
      { names: ['fastqc', 'FastQC'], description: 'tool FastQC', value: 1 },
      { names: ['QC'], description: 'pipeline QC', value: 2 },
      { names: ['qc'], description: 'script qc', value: 3 },
    ];
    expect(findByName(candidates, ' FASTQC ', 'liatir list')).toBe(1);
    expect(() => findByName(candidates, 'bwa', 'liatir list')).toThrow('Nothing is named "bwa". `liatir list` shows the names.');
    expect(() => findByName(candidates, 'QC', 'liatir list')).toThrow('"QC" names more than one thing: pipeline QC, script qc.');
  });

  const mode = descriptor('n1', 'FastQC', 'mode', 'string', {
    description: 'How thorough.',
    options: [{ value: 'fast', label: 'Fast' }, { value: 'full', label: 'Full' }],
  });

  it('reports each input for `liatir help --json`, by the name `--input` takes', () => {
    expect(inputReports([reads, mode, threshold])).toEqual([
      { name: 'reads', label: 'reads', type: 'file', required: true, step: 'FastQC', accept: ['.fastq'] },
      { name: 'mode', label: 'mode', type: 'string', required: false, step: 'FastQC', description: 'How thorough.', choices: ['fast', 'full'] },
      // A pipeline variable belongs to no step.
      { name: 'Threshold', label: 'value', type: 'number', required: false },
    ]);
  });

  it('describes each input for `liatir help`', () => {
    expect(describeInputs([])).toEqual(['  None.']);
    expect(describeInputs(inputReports([reads, mode]))).toEqual([
      '  reads  reads (FastQC): file, required, .fastq.',
      '  mode   mode (FastQC): text, optional. How thorough. One of: fast, full.',
    ]);
    // The step is not repeated where the name already says it.
    expect(describeInputs(inputReports([reads, alignReads]))).toEqual([
      '  FastQC.reads  reads: file, required, .fastq.',
      '  Align.reads   reads: file, optional.',
    ]);
  });
});
