<!--
	The servers this computer can run pipelines on, and the form that adds one.

	The password field appears only once a server asks for it: a key this computer already has may be
	enough. The password is passed on once and not kept (see the servers store).
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import type { LiatirServer } from '@liatir/core';
  import Button from '$lib/components/ui/Button.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import { remoteError } from '$lib/remote/error';
  import { confirm } from '$lib/stores/confirm.svelte';
  import { parseServerAddress, serversStore } from '$lib/stores/servers.svelte';

  const FIELD = 'w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs placeholder:text-text-subtle focus:outline-none focus:ring-2 focus:ring-brand/30';

  let name = $state('');
  let address = $state('');
  let user = $state('');
  let password = $state('');
  let passwordAsked = $state(false);
  let adding = $state(false);
  let error = $state<string | null>(null);

  const complete = $derived(Boolean(name.trim() && address.trim() && user.trim() && (!passwordAsked || password)));

  onMount(() => void serversStore.init());

  async function add(event: SubmitEvent) {
    event.preventDefault();
    if (!complete || adding) return;
    adding = true;
    error = null;
    try {
      await serversStore.add(
        { name: name.trim(), user: user.trim(), ...parseServerAddress(address) },
        password || undefined,
      );
      name = address = user = '';
      passwordAsked = false;
    } catch (cause) {
      const { kind, message } = remoteError(cause);
      if (kind !== 'password') error = message;
      else if (passwordAsked) error = 'The server did not accept this user name and password.';
      if (kind === 'password') passwordAsked = true;
    } finally {
      password = '';
      adding = false;
    }
  }

  async function remove(server: LiatirServer) {
    const confirmed = await confirm({
      title: `Remove ${server.name}?`,
      message: 'Liatir will no longer run pipelines on it. Results of a run still going on there will not come back.',
      confirmLabel: 'Remove',
    });
    if (confirmed) await serversStore.remove(server.id);
  }
</script>

<Card class="p-4 space-y-3" testId="servers-panel">
  <p class="text-[11px] text-text-subtle">
    A server is a Linux computer you can reach over the network, often faster than yours. Add one, and
    you can run pipelines on it: Liatir copies the files there and brings the results back, and you can
    turn this computer off meanwhile. The server needs Liatir installed.
  </p>

  {#if serversStore.servers.length > 0}
    <div class="divide-y divide-border overflow-hidden rounded-xl border border-border">
      {#each serversStore.servers as server (server.id)}
        <div class="flex items-center justify-between gap-3 bg-surface-2 px-3 py-3" data-testid="server-item">
          <div class="min-w-0">
            <p class="truncate text-sm text-text-secondary">{server.name}</p>
            <p class="truncate text-[11px] text-text-subtle">{server.user} on {server.host}{server.port ? `, port ${server.port}` : ''}</p>
          </div>
          <Button size="sm" variant="danger" onclick={() => void remove(server)}>Remove</Button>
        </div>
      {/each}
    </div>
  {/if}

  <form class="space-y-3" onsubmit={add}>
    <div class="grid grid-cols-3 gap-2">
      <label class="space-y-1 text-xs text-text-secondary">
        <span>Name</span>
        <input class={FIELD} data-testid="server-name" bind:value={name} placeholder="Lab server" />
      </label>
      <label class="space-y-1 text-xs text-text-secondary">
        <span>Address</span>
        <input class={FIELD} data-testid="server-address" bind:value={address} placeholder="server.example.org" autocapitalize="off" spellcheck="false" />
      </label>
      <label class="space-y-1 text-xs text-text-secondary">
        <span>User name there</span>
        <input class={FIELD} data-testid="server-user" bind:value={user} autocapitalize="off" spellcheck="false" />
      </label>
    </div>
    {#if passwordAsked}
      <label class="block space-y-1 text-xs text-text-secondary">
        <span>Your password on the server</span>
        <input class={FIELD} type="password" data-testid="server-password" bind:value={password} autocomplete="off" />
        <span class="block text-[11px] text-text-subtle">Liatir uses it once, so that the server lets it in from now on, and does not keep it.</span>
      </label>
    {/if}
    {#if error}
      <p role="alert" data-testid="server-error" class="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">{error}</p>
    {/if}
    <Button type="submit" size="sm" loading={adding} disabled={!complete} testId="server-add">
      {adding ? 'Connecting' : 'Add server'}
    </Button>
  </form>
</Card>
