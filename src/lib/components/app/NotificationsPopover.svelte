<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';
  import { getApiClient } from '../../../stores/api.client';
  import Bell from '@lucide/svelte/icons/bell';
  import BellOff from '@lucide/svelte/icons/bell-off';
  import Check from '@lucide/svelte/icons/check';
  import X from '@lucide/svelte/icons/x';

  interface Notification {
    id: string;
    type: 'org_project_created' | 'org_project_deleted' | 'invite_received' | 'ownership_transferred';
    payload: { projectName?: string; orgName?: string; inviteId?: string; kind?: string; targetId?: string; inviterName?: string; inviter?: string };
    readAt: string | null;
    createdAt: string;
  }

  let open = $state(false);
  let items = $state<Notification[]>([]);
  let loading = $state(false);

  const TYPE_LABEL: Record<string, (n: Notification) => string> = {
    org_project_created: (n) => `New project "${n.payload.projectName}" created`,
    org_project_deleted: (n) => `Project "${n.payload.projectName}" deleted`,
    invite_received: (n) => `${n.payload.inviterName ?? 'Someone'} invited you to a ${n.payload.kind ?? 'project'}`,
    ownership_transferred: (_n) => `Ownership transferred to you`,
  };

  function label(n: Notification): string {
    return (TYPE_LABEL[n.type] ?? (() => 'Notification'))(n);
  }

  async function load() {
    if (!browser) return;
    loading = true;
    try {
      items = (await getApiClient().query('notifications:list', {})) as Notification[];
    } catch { /* non-fatal */ }
    loading = false;
  }

  async function accept(n: Notification) {
    if (!n.payload.inviteId) return;
    try {
      await getApiClient().mutation('invite:accept', { inviteId: n.payload.inviteId });
      items = items.filter(i => i.id !== n.id);
    } catch { /* non-fatal */ }
  }

  async function decline(n: Notification) {
    if (!n.payload.inviteId) return;
    try {
      await getApiClient().mutation('invite:decline', { inviteId: n.payload.inviteId });
      items = items.filter(i => i.id !== n.id);
    } catch { /* non-fatal */ }
  }

  async function markRead() {
    const unread = items.filter(i => !i.readAt);
    if (!unread.length) return;
    try {
      await getApiClient().mutation('notification:markAllRead', {});
      items = items.map(i => ({ ...i, readAt: i.readAt ?? new Date().toISOString() }));
    } catch { /* non-fatal */ }
  }

  let visibilityHandler: (() => void) | null = null;

  onMount(() => {
    load();
    // ponytail: refetch on tab focus instead of 30s polling
    visibilityHandler = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', visibilityHandler);
  });

  onDestroy(() => {
    if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler);
  });

  let unread = $derived(items.filter(i => !i.readAt).length);
</script>

<div class="notif-wrap">
  <button
    type="button"
    class="notif-trigger"
    aria-label="Notifications"
    aria-expanded={open}
    onclick={() => { open = !open; if (open) { load(); markRead(); } }}
  >
    <Bell size={18} strokeWidth={1.8} />
    {#if unread > 0}<span class="notif-badge">{unread}</span>{/if}
  </button>

  {#if open}
    <div class="notif-popover wl-animate-pop" role="menu">
      <div class="notif-header">
        <span class="notif-title">Notifications</span>
        {#if unread > 0}
          <span class="wl-chip notif-count">{unread} new</span>
        {/if}
      </div>
      <div class="notif-list">
        {#if loading && items.length === 0}
          <div class="notif-empty">
            <span class="notif-empty-icon" aria-hidden="true"><Bell size={18} strokeWidth={1.7} /></span>
            <span>Loading…</span>
          </div>
        {:else if items.length === 0}
          <div class="notif-empty">
            <span class="notif-empty-icon" aria-hidden="true"><BellOff size={18} strokeWidth={1.7} /></span>
            <span>No notifications</span>
            <p class="wl-caption">You're all caught up.</p>
          </div>
        {:else}
          {#each items as n (n.id)}
            <div class="notif-item" class:unread={!n.readAt}>
              <span class="notif-dot" aria-hidden="true"></span>
              <div class="notif-content">
                <div class="notif-text">{label(n)}</div>
                {#if n.type === 'invite_received' && !n.readAt}
                  <div class="notif-actions">
                    <button type="button" class="wl-btn wl-btn-primary wl-btn-sm notif-btn notif-btn-accept" onclick={() => accept(n)}>
                      <Check size={13} />
                      <span>Accept</span>
                    </button>
                    <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm notif-btn notif-btn-decline" onclick={() => decline(n)}>
                      <X size={13} />
                      <span>Decline</span>
                    </button>
                  </div>
                {/if}
              </div>
            </div>
          {/each}
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .notif-wrap {
    position: relative;
    display: flex;
  }

  .notif-trigger {
    position: relative;
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid transparent;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease,
      transform var(--ds-duration-fast) var(--ds-ease-out);
  }

  .notif-trigger:hover {
    background: hsl(var(--foreground) / 0.06);
    color: hsl(var(--foreground));
  }

  .notif-trigger:active {
    transform: scale(0.96);
  }

  .notif-trigger:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .notif-trigger[aria-expanded="true"] {
    background: hsl(var(--foreground) / 0.07);
    border-color: hsl(var(--border));
    color: hsl(var(--foreground));
  }

  .notif-badge {
    position: absolute;
    top: 1px;
    right: 0;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: 999px;
    background: hsl(var(--destructive));
    color: hsl(var(--destructive-foreground));
    font-size: 10px;
    font-weight: 600;
    line-height: 16px;
    text-align: center;
    box-shadow: 0 0 0 2px hsl(var(--background));
  }

  .notif-popover {
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    z-index: 50;
    width: min(320px, calc(100vw - 2rem));
    overflow: hidden;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-xl);
    background: hsl(var(--popover) / 0.96);
    color: hsl(var(--popover-foreground));
    box-shadow: var(--shadow-elevated);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }

  .notif-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.625rem 0.75rem;
    border-bottom: 1px solid hsl(var(--border));
  }

  .notif-title {
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: hsl(var(--foreground));
  }

  .notif-count {
    height: 1.375rem;
    font-size: 11px;
  }

  .notif-list {
    max-height: 320px;
    overflow-y: auto;
  }

  .notif-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
    padding: 1.5rem 1rem;
    text-align: center;
    color: hsl(var(--muted-foreground));
    font-size: 0.8125rem;
  }

  .notif-empty .wl-caption {
    font-size: 12px;
  }

  .notif-empty-icon {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    margin-bottom: 0.15rem;
    border: 1px solid hsl(var(--border));
    border-radius: 999px;
    background: hsl(var(--foreground) / 0.04);
    color: hsl(var(--muted-foreground));
  }

  .notif-item {
    display: flex;
    align-items: flex-start;
    gap: 0.625rem;
    padding: 0.75rem;
    border-bottom: 1px solid hsl(var(--border));
    transition: background var(--ds-duration-fast) ease;
  }

  .notif-item:last-child {
    border-bottom: 0;
  }

  .notif-item:hover {
    background: hsl(var(--foreground) / 0.03);
  }

  .notif-item.unread {
    background: hsl(var(--accent) / 0.05);
  }

  .notif-dot {
    width: 6px;
    height: 6px;
    margin-top: 0.35rem;
    flex-shrink: 0;
    border-radius: 999px;
    background: transparent;
  }

  .notif-item.unread .notif-dot {
    background: hsl(var(--accent));
  }

  .notif-content {
    flex: 1;
    min-width: 0;
  }

  .notif-text {
    font-size: 0.8125rem;
    line-height: 1.45;
    color: hsl(var(--foreground));
  }

  .notif-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    margin-top: 0.5rem;
  }

  .notif-btn {
    height: 1.75rem;
    padding: 0 0.625rem;
    font-size: 12.5px;
  }
</style>
