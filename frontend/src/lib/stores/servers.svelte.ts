/**
 * The servers the app can run pipelines on. They belong to this computer, not to a workspace.
 *
 * No password is kept: one is only passed on while a server is added, so that it lets Liatir in by
 * itself from then on (`src-tauri/src/bridge/remote.rs`).
 */
import type { LiatirServer } from '@liatir/core';
import { liatir } from '$lib/api';
import { appStorage } from './app-storage';
import { createAsyncStoreInitializer } from './async-store-initializer';

const FILE = 'servers.json';

/** What the user types for a server's address: `host`, or `host:port`. */
export function parseServerAddress(address: string): Pick<LiatirServer, 'host' | 'port'> {
  const [, host, port] = /^(.*?)(?::(\d{1,5}))?$/.exec(address.trim())!;
  return port ? { host, port: Number(port) } : { host };
}

function createServersStore() {
  let servers = $state<LiatirServer[]>([]);
  let selectedId = $state<string | null>(null);
  const initializer = createAsyncStoreInitializer();

  async function save(next: LiatirServer[]): Promise<void> {
    await appStorage.writeText(FILE, JSON.stringify(next, null, 2));
    servers = next;
  }

  return {
    get servers() { return servers; },

    /** Where the user runs pipelines at the moment: a server, or `null` for this computer. */
    get selected(): LiatirServer | null { return servers.find((server) => server.id === selectedId) ?? null; },

    select(id: string | null) { selectedId = id; },

    byId(id: string): LiatirServer | null {
      return servers.find((server) => server.id === id) ?? null;
    },

    async init(): Promise<void> {
      await initializer.run(async (isCurrent) => {
        if (!liatir() || !await appStorage.exists(FILE)) return;
        const loaded = JSON.parse(await appStorage.readText(FILE)) as LiatirServer[];
        if (isCurrent()) servers = loaded;
      });
    },

    /** Adds a server once it lets Liatir in. Fails with a `LiatirRemoteError`. */
    async add(details: Omit<LiatirServer, 'id'>, password?: string): Promise<void> {
      await this.init();
      const server: LiatirServer = { id: crypto.randomUUID(), ...details };
      await liatir()!.invoke('lia_remote_connect', { server, password: password ?? null });
      await save([...servers, server]);
    },

    async remove(id: string): Promise<void> {
      await save(servers.filter((server) => server.id !== id));
    },
  };
}

export const serversStore = createServersStore();
