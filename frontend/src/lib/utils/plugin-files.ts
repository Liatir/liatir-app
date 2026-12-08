import { runWorkspacePrefix } from '$lib/execution/run-ownership';
import { saveRunOutput } from '$lib/execution/run-storage';
import { liatir } from '$lib/api';
import { dataFiles } from '$lib/stores/dataFiles.svelte';
import { safeResultName } from './results';
import { detectFileExtension } from './file-extensions';
import type { LiatirFileOutputValue, LiatirOutputFieldSchema, RunOutputFile } from '@liatir/core';

/**
 * Bridge for persisting/removing files produced by .lia plugins.
 *
 * Files are written in the run that produced them and registered in the Data
 * store under `Results/<plugin>`, exactly like native-tool outputs.
 */

export interface PluginSaveResult extends RunOutputFile {
  virtualFolder: string;
}

/** Delete a plugin output file (from disk + Data store). */
export async function deletePluginOutput(path: string): Promise<void> {
  const api = liatir();
  if (!api) return;

  await api.invoke('lia_plugin_delete_output', { path });

  const f = dataFiles.files.find((x) => x.path === path);
  if (f) await dataFiles.remove(f.id).catch(() => {});
}

/**
 * Shape a plugin may return for a file-typed output. Kept as an alias to the
 * shared core contract so callers do not invent local variants.
 */
export type PluginFileValue = LiatirFileOutputValue;

async function registerPluginOutput(
  pluginName: string,
  path: string,
  opts: { label: string; fieldKey: string; workspacePrefix: string }
): Promise<PluginSaveResult> {
  const api = liatir();
  if (!api) throw new Error('Liatir API not available');

  await api.invoke('lia_file_size', { path });

  const virtualFolder = `Results/${safeResultName(pluginName)}`;
  await dataFiles.registerOutputs([{ path }], virtualFolder, opts.workspacePrefix);

  return {
    label: opts.label,
    path,
    virtualFolder,
    ext: detectFileExtension(path),
    fieldKey: opts.fieldKey,
  };
}

function getDefaultOutputExtension(field: Pick<LiatirOutputFieldSchema, 'accept' | 'ext'>): string {
  return (field.ext?.[0] ?? field.accept?.[0] ?? 'txt').replace(/^\./, '');
}

function getFilePath(raw: LiatirFileOutputValue): string | null {
  if (typeof raw === 'string') return raw.trim() || null;
  if (raw && typeof raw === 'object' && 'path' in raw && typeof raw.path === 'string') {
    return raw.path.trim() || null;
  }
  return null;
}

function getFileContent(raw: LiatirFileOutputValue): { content: string; fileName?: string; base64?: boolean } | null {
  if (raw && typeof raw === 'object' && 'content' in raw && typeof raw.content === 'string') {
    return {
      content: raw.content,
      fileName: raw.fileName,
      base64: raw.base64,
    };
  }
  return null;
}

/**
 * Persist all file-typed outputs declared in a plugin's outputSchema from its
 * structured `result`. Returns the saved entries (for UI display).
 */
export async function savePluginResultFiles(
  pluginName: string,
  outputSchema: Record<string, LiatirOutputFieldSchema>,
  result: unknown,
  runId: string
): Promise<PluginSaveResult[]> {
  if (!result || typeof result !== 'object') return [];
  const obj = result as Record<string, unknown>;
  const saved: PluginSaveResult[] = [];

  for (const [key, field] of Object.entries(outputSchema)) {
    if (field.type !== 'file') continue;
    const raw = obj[key] as LiatirFileOutputValue | undefined;
    if (raw == null) continue;

    let path = getFilePath(raw);
    if (!path) {
      const file = getFileContent(raw);
      if (!file) continue;
      const fileName = file.fileName ?? `${key}-${runId}.${getDefaultOutputExtension(field)}`;
      path = await saveRunOutput(runId, fileName, file.content, file.base64 ?? false);
    }
    saved.push(await registerPluginOutput(pluginName, path, {
      label: field.label ?? key,
      fieldKey: key,
      workspacePrefix: runWorkspacePrefix(runId),
    }));
  }

  return saved;
}
