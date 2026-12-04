/**
 * Imports the `.lia` files the operating system handed to Liatir: a double-click, "Open with", or a
 * path on the command line.
 *
 * The native side queues them, because they can arrive before any window listens. Only the window
 * that called `listenForOpenedPluginFiles` (the main one) drains that queue, so a second window never
 * takes a file away from it. Plugins are app-wide, so a file is imported even before a workspace is
 * open; its page lives inside a workspace, so it is opened only when one is.
 */
import { goto } from '$app/navigation';
import { liatir } from '$lib/api';
import { liaPluginsStore, type LiatirPlugin } from './lia-plugins.svelte';
import { toast } from './toast.svelte';
import { workspaceStore } from './workspace.svelte';
import { getLastSegmentsStringFromPath, sanitizeLocalPathsForDisplay } from '$lib/utils';

const OPEN_FILES_EVENT = 'app:open-files';

let listening = false;

async function importOpenedPluginFiles(): Promise<void> {
  const api = liatir();
  if (!api || !listening) return;
  let paths: string[];
  try {
    paths = await api.invoke('lia_open_files_take') as string[];
  } catch (error) {
    toast.error(`Could not read the files Liatir was asked to open: ${reasonOf(error)}`);
    return;
  }
  let opened: LiatirPlugin | null = null;
  for (const path of paths) {
    try {
      opened = await liaPluginsStore.importFromPath(path);
      toast.success(`Imported ${opened.name}.`);
    } catch (error) {
      toast.error(`Could not import ${getLastSegmentsStringFromPath(path, 1)}: ${reasonOf(error)}`);
    }
  }
  if (opened && workspaceStore.activeId) await goto(`/plugins/${opened.id}`);
}

function reasonOf(error: unknown): string {
  return sanitizeLocalPathsForDisplay(error instanceof Error ? error.message : String(error));
}

/** Makes this window the one that imports opened files, and imports those already waiting. */
export async function listenForOpenedPluginFiles(): Promise<void> {
  const api = liatir();
  if (!api) return;
  if (!listening) {
    listening = true;
    await api.desktop.events.on(OPEN_FILES_EVENT, () => { void importOpenedPluginFiles(); });
  }
  await importOpenedPluginFiles();
}
