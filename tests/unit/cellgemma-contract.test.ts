import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CELLGEMMA_MODEL_ID, CELLGEMMA_PROFILES, CELLGEMMA_RELEASE_CANDIDATE_METADATA, CELLGEMMA_REVISION,
  CELLGEMMA_TABLES, RUNTIME_BOX_AI_MODEL_REGISTRY, cellGemmaDefinition, cellGemmaInputs,
  liatirOutputAvailable, validatedCellGemmaTable,
} from '@liatir/core';

const root = new URL('../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root));
const digest = (data: Buffer) => createHash('sha256').update(data).digest('hex');
const box = 'runtime-boxes/scrolls/cellgemma-e4b';
const valid = {
  referenceProfileId: 'tahoe-a549@1',
  controlSource: 'example',
  sampleId: '95_006_105-lib_1873',
  studyFile: 'study.json',
};

describe('CellGemma candidate contracts', () => {
  it('pins all official assets and matches the Runtime Box runner and candidate identity', () => {
    const inv = JSON.parse(read(`${box}/inventory.json`).toString());
    const scroll = JSON.parse(read(`${box}/linux-x86_64-cuda12.9/scroll.json`).toString());
    const model = CELLGEMMA_RELEASE_CANDIDATE_METADATA;
    expect(inv.revision).toBe(CELLGEMMA_REVISION);
    expect(Object.keys(inv.profiles)).toEqual(Object.keys(CELLGEMMA_PROFILES));
    expect(scroll.sourceRevision).toBe(model.install.revision);
    expect(scroll.labels).toEqual({ model: model.id, runtime: model.install.runtimeId });
    expect(scroll.target).toEqual(model.install.runtimeBox.publishedTargets[0].target);
    expect(scroll.assets).toHaveLength(16);
    expect(scroll.assets.map((asset: { relativePath: string }) => asset.relativePath)).toEqual(
      Object.keys(inv.assets).map(name => `${scroll.cacheSubdir}/${name}`),
    );
    for (const [path, pin] of Object.entries(inv.assets as Record<string, { sizeBytes: number; sha256: string }>)) {
      expect(scroll.assets).toContainEqual({
        url: `https://huggingface.co/google/cellgemma-e4b/resolve/${CELLGEMMA_REVISION}/${path}`,
        relativePath: `${scroll.cacheSubdir}/${path}`,
        ...pin,
      });
    }
    for (const file of scroll.localFiles) expect(digest(read(file.sourcePath))).toBe(file.sha256);
    expect(RUNTIME_BOX_AI_MODEL_REGISTRY.some(model => model.id === CELLGEMMA_MODEL_ID)).toBe(false);
  });

  it('checks supported reference, mode, seed, and exactly one control source', () => {
    expect(cellGemmaInputs(valid)).toMatchObject({ mode: 'ranked', seed: 42 });
    expect(cellGemmaInputs({ ...valid, controlSource: 'anndata', inputFile: 'controls.h5ad', sampleId: '' }))
      .toMatchObject({ inputFile: 'controls.h5ad' });
    for (const patch of [
      { referenceProfileId: 'unverified' }, { mode: 'unknown' }, { seed: '-1' },
      { seed: '4294967296' }, { inputFile: 'controls.h5ad' }, { studyFile: 'study.txt' },
      { controlSource: 'anndata' },
    ]) expect(() => cellGemmaInputs({ ...valid, ...patch })).toThrow();
  });

  it('keeps the quantitative output absent in ranked pipelines and validates table metadata', () => {
    for (const input of [{}, { mode: 'ranked' }, { mode: '@pipe:upstream:mode' }]) {
      expect(liatirOutputAvailable(cellGemmaDefinition, 'predictedExpression', input)).toBe(false);
      expect(liatirOutputAvailable(cellGemmaDefinition, 'rankedGenes', input)).toBe(true);
    }
    expect(liatirOutputAvailable(cellGemmaDefinition, 'predictedExpression', { mode: 'expression' })).toBe(true);
    const sha256 = '6'.repeat(64);
    const artifact = validatedCellGemmaTable('predictedExpression', { sha256, sizeBytes: 100 }, 5,
      { sources: [] }, '2026-12-02T10:00:00Z');
    expect(artifact.qualifiers.table).toMatchObject({ rows: 5, columns: CELLGEMMA_TABLES.predictedExpression.columns });
    expect(artifact.physical.artifactId).toBe(`sha256:${sha256}`);
    expect(() => validatedCellGemmaTable('rankedGenes', { sha256, sizeBytes: 100 }, 0,
      { sources: [] }, '2026-12-02T10:00:00Z')).toThrow();
  });
});
