import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({
  files: new Map<string, string>(),
  invoke: vi.fn(),
}));

vi.stubGlobal('$state', <T>(value: T) => value);
vi.mock('$lib/api', () => ({ liatir: () => ({ invoke: harness.invoke }) }));
vi.mock('$lib/stores/app-storage', () => ({
  appStorage: {
    writeText: vi.fn(async (path: string, content: string) => { harness.files.set(path, content); }),
    readText: vi.fn(async (path: string) => harness.files.get(path) ?? ''),
    exists: vi.fn(async (path: string) => harness.files.has(path)),
  },
}));

const { parseServerAddress, serversStore } = await import('../../frontend/src/lib/stores/servers.svelte');

describe('servers', () => {
  beforeEach(() => { harness.invoke.mockReset(); });

  it.each([
    ['lab.example.org', { host: 'lab.example.org' }],
    [' 10.0.0.4 ', { host: '10.0.0.4' }],
    ['lab.example.org:2222', { host: 'lab.example.org', port: 2222 }],
  ])('reads the address %s', (address, expected) => {
    expect(parseServerAddress(address)).toEqual(expected);
  });

  it('are added only once they let Liatir in, and never with the password', async () => {
    const details = { name: 'Lab', host: 'lab', user: 'ada' };
    harness.invoke.mockRejectedValueOnce({ kind: 'password', message: 'no' });
    await expect(serversStore.add(details)).rejects.toMatchObject({ kind: 'password' });
    expect(harness.files.has('servers.json')).toBe(false);

    await serversStore.add(details, 'secret');
    expect(harness.invoke).toHaveBeenLastCalledWith('lia_remote_connect', {
      server: expect.objectContaining(details),
      password: 'secret',
    });
    expect(JSON.parse(harness.files.get('servers.json')!)).toEqual([{ id: expect.any(String), ...details }]);
    expect(harness.files.get('servers.json')).not.toContain('secret');
  });

  it('stop being where pipelines run when they are removed', async () => {
    const [{ id }] = serversStore.servers;
    serversStore.select(id);
    expect(serversStore.selected?.id).toBe(id);
    await serversStore.remove(id);
    expect(serversStore.selected).toBeNull();
    expect(JSON.parse(harness.files.get('servers.json')!)).toEqual([]);
  });
});
