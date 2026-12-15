import type {
  JsonValue, LiatirAIToolDefinition, LiatirArtifactDeclaration, LiatirArtifactLineage,
  LiatirScientificArtifactMetadata,
} from './index.js';

export const CELLGEMMA_MODEL_ID = 'google-cellgemma-e4b';
export const CELLGEMMA_TOOL_ID = 'ai-cellular-perturbation-prediction';
export const CELLGEMMA_REVISION = '6212145e0131d3744171739ea5232afc6aaa7c76';
export const CELLGEMMA_PROFILES = {
  'tahoe-a549@1': { label: 'Tahoe A549', exampleId: '95_006_105-lib_1873' },
  'replogle-k562@1': { label: 'Replogle K562', exampleId: 'GGGACCTGTCATGGCC-1' },
} as const;

export type CellGemmaProfile = keyof typeof CELLGEMMA_PROFILES;
export type CellGemmaMode = 'ranked' | 'expression';

export const CELLGEMMA_TABLES = {
  rankedGenes: {
    name: 'ranked-genes.tsv',
    columns: ['control_id', 'condition_id', 'position', 'sign', 'rank_in_sign', 'gene_symbol'],
    profile: 'org.liatir.scientific.ranked-residual-genes',
    units: 'signed residual rank',
  },
  predictedExpression: {
    name: 'predicted-expression.tsv',
    columns: ['control_id', 'condition_id', 'gene_symbol', 'control_expression', 'expected_expression',
      'predicted_residual', 'predicted_expression', 'change_from_control', 'generated'],
    profile: 'org.liatir.scientific.predicted-perturbation-expression',
    units: 'log1p library-size-normalized expression',
  },
} as const;

export function cellGemmaTableArtifact(key: keyof typeof CELLGEMMA_TABLES): LiatirArtifactDeclaration {
  const table = CELLGEMMA_TABLES[key];
  return {
    profile: { id: table.profile, version: '1.0.0' },
    format: 'tsv',
    scientificType: 'predicted-transcriptomic-response',
    qualifiers: { organism: { taxonId: '9606' }, units: table.units, featureNamespace: 'gene-symbol' },
  };
}

export function validatedCellGemmaTable(
  key: keyof typeof CELLGEMMA_TABLES,
  identity: { sha256: string; sizeBytes: number },
  rows: number,
  lineage: LiatirArtifactLineage,
  validatedAt: string,
): LiatirScientificArtifactMetadata {
  const table = CELLGEMMA_TABLES[key];
  if (!/^[a-f0-9]{64}$/.test(identity.sha256) || identity.sizeBytes <= 0 || !Number.isSafeInteger(rows) || rows < 1) {
    throw new Error('CellGemma returned an invalid table identity.');
  }
  return {
    schemaVersion: 1,
    physical: {
      artifactId: `sha256:${identity.sha256}`, sizeBytes: identity.sizeBytes,
      digest: { algorithm: 'sha256', value: identity.sha256 },
      mediaType: 'text/tab-separated-values', format: { id: 'tsv' },
    },
    profile: { id: table.profile, version: '1.0.0' },
    scientificType: 'predicted-transcriptomic-response',
    qualifiers: { ...cellGemmaTableArtifact(key).qualifiers, table: { delimiter: 'tab', rows, columns: [...table.columns] } },
    validation: {
      profile: { id: table.profile, version: '1.0.0' },
      validator: { id: CELLGEMMA_TOOL_ID, version: '1.0.0' },
      validatedAt, status: 'valid', diagnostics: [],
    },
    lineage,
    mutationPolicy: 'immutable-source',
  };
}

export const cellGemmaDefinition: LiatirAIToolDefinition = {
  id: CELLGEMMA_TOOL_ID,
  type: 'ai-tool',
  category: 'AI Tools',
  label: 'Cellular Perturbation Prediction',
  description: 'Predict a published human cell response relative to a matched dataset reference.',
  modelInputKey: 'modelId',
  supportedModelIds: [CELLGEMMA_MODEL_ID],
  supportedCapabilities: ['cellular-perturbation-prediction'],
  inputSchema: {
    modelId: { type: 'string', label: 'AI Model', required: true },
    referenceProfileId: {
      type: 'string', label: 'Reference dataset', required: true, connectable: false,
      options: Object.entries(CELLGEMMA_PROFILES).map(([value, profile]) => ({ value, label: profile.label })),
    },
    controlSource: {
      type: 'string', label: 'Control data', required: true, default: 'example', connectable: false,
      options: [{ value: 'example', label: 'Official example' }, { value: 'anndata', label: 'Prepared AnnData' }],
    },
    sampleId: { type: 'string', label: 'Official control ID' },
    inputFile: { type: 'file', label: 'Prepared AnnData', accept: ['h5ad'] },
    studyFile: {
      type: 'file', label: 'Published study record', accept: ['json'],
      description: 'Leave empty to use the condition from Google’s official example.',
    },
    mode: {
      type: 'string', label: 'Output', required: true, default: 'ranked', connectable: false,
      options: [{ value: 'ranked', label: 'Ranked gene changes' }, { value: 'expression', label: 'Predicted expression' }],
    },
    seed: { type: 'number', label: 'Random seed', default: 42, connectable: false },
  },
  outputSchema: {
    rankedGenes: { type: 'file', label: 'Ranked gene changes', ext: ['tsv'], artifact: cellGemmaTableArtifact('rankedGenes') },
    predictedExpression: {
      type: 'file', label: 'Predicted expression', ext: ['tsv'], artifact: cellGemmaTableArtifact('predictedExpression'),
      availableWhen: { input: 'mode', equals: 'expression' },
    },
    summaryJson: { type: 'file', label: 'Prediction summary', ext: ['json'] },
    provenance: { type: 'json', label: 'Provenance' },
  },
};

export function cellGemmaInputs(values: Record<string, string>) {
  const profile = values.referenceProfileId;
  if (!Object.hasOwn(CELLGEMMA_PROFILES, profile)) throw new Error('Choose a supported reference dataset.');
  const mode = values.mode || 'ranked';
  if (mode !== 'ranked' && mode !== 'expression') throw new Error('Choose a valid prediction output.');
  const controlSource = values.controlSource || 'example';
  if (controlSource !== 'example' && controlSource !== 'anndata') throw new Error('Choose a valid control source.');
  if ((values.studyFile || controlSource === 'anndata') && !values.studyFile?.toLowerCase().endsWith('.json')) {
    throw new Error('Select a published study record (.json).');
  }
  if (controlSource === 'example' && (!values.sampleId?.trim() || values.inputFile)) {
    throw new Error('Enter the official control ID for the selected reference.');
  }
  if (controlSource === 'anndata' && (!values.inputFile?.toLowerCase().endsWith('.h5ad') || values.sampleId)) {
    throw new Error('Select the prepared AnnData file (.h5ad) for the published controls.');
  }
  const seed = values.seed?.trim() || '42';
  if (!/^\d+$/.test(seed) || Number(seed) > 0xffffffff) throw new Error('Enter a whole-number seed from 0 to 4,294,967,295.');
  return {
    referenceProfileId: profile as CellGemmaProfile, mode, controlSource, seed: Number(seed),
    sampleId: values.sampleId?.trim() ?? '', inputFile: values.inputFile ?? '', studyFile: values.studyFile ?? '',
  };
}

export interface CellGemmaRunSummary {
  [key: string]: JsonValue;
  schemaVersion: 1;
  profile: CellGemmaProfile;
  mode: CellGemmaMode;
  modelRevision: string;
  controlCount: number;
  geneCount: number;
  rankCount: number;
  discarded: number;
  duplicates: number;
  /** Controls whose generation reached the 8,192-token limit; their listed genes are used, as in Google's reference. */
  controlsAtTokenLimit: number;
  studySha256: string;
}

export interface CellGemmaResultManifest {
  summary: CellGemmaRunSummary;
  sha256: Record<string, string>;
  preview: [string, number, '+' | '-', number, string][];
  comparison: [string, number, number, number][];
}
