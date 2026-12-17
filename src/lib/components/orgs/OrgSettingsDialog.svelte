<script lang="ts">
  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import * as Tabs from '$lib/components/ui/tabs/index.js';
  import { getApiClient } from '../../../stores/api.client';
  import { onErrorMessage, onSuccess } from '../../../help/alerts';

  type Member = { userId: string; name: string; email: string; role: string };

  let { open = $bindable(false) } = $props();
  let orgId = $state('');
  let orgName = $state('');
  let orgSlug = $state('');
  let orgDescription = $state('');
  let isOwner = $state(false);
  let isAdmin = $state(false);
  let saving = $state(false);
  let activeTab = $state('info');

  let members = $state<Member[]>([]);
  let loadingMembers = $state(false);
  let inviteEmail = $state('');
  let inviteRole = $state<'admin' | 'user' | 'viewer'>('user');
  let transferUserId = $state('');
  let confirmDelete = $state('');

  export function load(org: { id: string; name: string; slug: string; description?: string | null }, orgRole: string) {
    orgId = org.id;
    orgName = org.name;
    orgSlug = org.slug;
    orgDescription = org.description ?? '';
    isOwner = orgRole === 'owner';
    isAdmin = orgRole === 'owner' || orgRole === 'admin';
    transferUserId = '';
    confirmDelete = '';
    inviteEmail = '';
    inviteRole = 'user';
    activeTab = 'info';
    open = true;
    loadMembers();
  }

  async function loadMembers() {
    if (!orgId) return;
    loadingMembers = true;
    try {
      const res = (await getApiClient().query('org:getMembers', { orgId })) as Member[];
      members = res ?? [];
    } catch {
      members = [];
    } finally {
      loadingMembers = false;
    }
  }

  async function saveInfo() {
    if (!orgId || !isOwner) return;
    saving = true;
    try {
      await getApiClient().mutation('org:update', { orgId, name: orgName, slug: orgSlug, description: orgDescription });
      onSuccess('Organization updated');
    } catch (e) {
      onErrorMessage('Could not update organization', e);
    } finally {
      saving = false;
    }
  }

  async function invite() {
    if (!inviteEmail.trim()) return;
    try {
      await getApiClient().mutation('org:invite', { orgId, email: inviteEmail.trim(), role: inviteRole });
      onSuccess(`Invited ${inviteEmail}`);
      inviteEmail = '';
      inviteRole = 'user';
      loadMembers();
    } catch (e) {
      onErrorMessage('Could not invite', e);
    }
  }

  async function changeRole(userId: string, nextRole: string) {
    try {
      await getApiClient().mutation('org:changeRole', { orgId, userId, role: nextRole });
      members = members.map(m => (m.userId === userId ? { ...m, role: nextRole } : m));
    } catch (e) {
      onErrorMessage('Could not change role', e);
    }
  }

  async function removeMember(userId: string) {
    try {
      await getApiClient().mutation('org:removeMember', { orgId, userId });
      members = members.filter(m => m.userId !== userId);
    } catch (e) {
      onErrorMessage('Could not remove member', e);
    }
  }

  async function transferOwnership() {
    if (!transferUserId) return;
    try {
      await getApiClient().mutation('org:transferOwnership', { orgId, newOwnerId: transferUserId });
      onSuccess('Ownership transferred');
      transferUserId = '';
      await loadMembers();
    } catch (e) {
      onErrorMessage('Could not transfer ownership', e);
    }
  }

  async function leaveOrg() {
    try {
      await getApiClient().mutation('org:leave', { orgId });
      open = false;
      window.location.href = '/projects';
    } catch (e) {
      onErrorMessage('Could not leave organization', e);
    }
  }

  async function deleteOrg() {
    if (confirmDelete !== orgName) return;
    try {
      await getApiClient().mutation('org:delete', { orgId });
      open = false;
      window.location.href = '/projects';
    } catch (e) {
      onErrorMessage('Could not delete organization', e);
    }
  }

  function getInitials(name: string): string {
    return name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="org-settings-dialog">
    <Dialog.Header class="org-dialog-head">
      <div class="org-title-row">
        <span class="org-badge" aria-hidden="true">{getInitials(orgName || '?')}</span>
        <div class="org-title-copy">
          <Dialog.Title class="wl-title">{orgName || 'Organization settings'}</Dialog.Title>
          <Dialog.Description class="wl-caption">Workspace settings and members.</Dialog.Description>
        </div>
      </div>
    </Dialog.Header>

    <Tabs.Root bind:value={activeTab} class="org-tabs">
      <Tabs.List class="org-tabs-list">
        <Tabs.Trigger value="info">General</Tabs.Trigger>
        <Tabs.Trigger value="members">Members</Tabs.Trigger>
      </Tabs.List>

      <Tabs.Content value="info" class="org-tab-pane">
        <div class="org-tab-content">
        {#if !isOwner}
          <p class="wl-help org-readonly-note">Only the owner can edit these settings.</p>
        {/if}
        <div class="wl-field">
          <label class="wl-label" for="org-name">Name</label>
          <input id="org-name" class="wl-input" bind:value={orgName} placeholder="My Organization" disabled={!isOwner} />
        </div>
        <div class="wl-field">
          <label class="wl-label" for="org-slug">Slug</label>
          <input id="org-slug" class="wl-input" bind:value={orgSlug} placeholder="my-org" disabled={!isOwner} />
        </div>
        <div class="wl-field">
          <label class="wl-label" for="org-desc">Description</label>
          <input id="org-desc" class="wl-input" bind:value={orgDescription} placeholder="Optional" disabled={!isOwner} />
        </div>
        {#if isOwner}
          <div class="org-actions">
            <button type="button" class="wl-btn wl-btn-primary wl-btn-sm" disabled={saving || !orgName.trim()} onclick={saveInfo}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        {/if}
        </div>
      </Tabs.Content>

      <Tabs.Content value="members" class="org-tab-pane">
        <div class="org-tab-content">
        {#if isAdmin}
          <div class="org-invite">
            <input class="wl-input" bind:value={inviteEmail} placeholder="colleague@example.com" aria-label="Email address" />
            <select bind:value={inviteRole} class="wl-input org-select" aria-label="Role">
              <option value="admin">Admin</option>
              <option value="user">User</option>
              <option value="viewer">Viewer</option>
            </select>
            <button type="button" class="wl-btn wl-btn-primary wl-btn-sm" onclick={invite}>Invite</button>
          </div>
        {/if}

        {#if loadingMembers}
          <div class="org-member-skeletons" aria-label="Loading members">
            <div class="org-member-skeleton wl-skeleton"></div>
            <div class="org-member-skeleton wl-skeleton"></div>
          </div>
        {:else if members.length > 0}
          <div class="org-members">
            {#each members as m (m.userId)}
              <div class="org-member-row">
                <span class="wl-avatar org-member-avatar" aria-hidden="true">{getInitials(m.name)}</span>
                <div class="org-member-info">
                  <span class="org-member-name">{m.name}</span>
                  <span class="org-member-email">{m.email}</span>
                </div>
                {#if isOwner && m.role !== 'owner'}
                  <select
                    class="org-role-select"
                    aria-label={`Role for ${m.name}`}
                    value={m.role}
                    onchange={(e) => changeRole(m.userId, (e.target as HTMLSelectElement).value)}
                  >
                    <option value="admin">Admin</option>
                    <option value="user">User</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <button type="button" class="org-remove-btn" onclick={() => removeMember(m.userId)} aria-label="Remove {m.name}" title="Remove {m.name}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
                  </button>
                {:else}
                  <span class="org-role-badge">{m.role}</span>
                {/if}
              </div>
            {/each}
          </div>
        {:else}
          <div class="org-empty">
            <span class="wl-eyebrow">No members yet</span>
            <p class="wl-caption">Invite teammates to collaborate in this organization.</p>
          </div>
        {/if}

        {#if isOwner}
          <div class="org-danger">
            <div class="org-danger-head">
              <span class="org-danger-title">Transfer ownership</span>
              <p class="wl-help">Move this workspace to another member. You will become an admin.</p>
            </div>
            <div class="org-danger-row">
              <select bind:value={transferUserId} class="wl-input org-select" aria-label="New owner">
                <option value="">Select a member</option>
                {#each members.filter(m => m.role !== 'owner') as m (m.userId)}
                  <option value={m.userId}>{m.name || m.email}</option>
                {/each}
              </select>
              <button type="button" class="wl-btn wl-btn-danger wl-btn-sm" disabled={!transferUserId} onclick={transferOwnership}>Transfer</button>
            </div>
          </div>
          <div class="org-danger">
            <div class="org-danger-head">
              <span class="org-danger-title">Delete organization</span>
              <p class="wl-help">This permanently deletes the organization, its projects, and its workspace.</p>
            </div>
            <div class="org-danger-row">
              <input class="wl-input" bind:value={confirmDelete} placeholder={`Type "${orgName}" to confirm`} aria-label="Confirm organization name" />
              <button type="button" class="wl-btn wl-btn-danger wl-btn-sm" disabled={confirmDelete !== orgName || !orgName} onclick={deleteOrg}>Delete</button>
            </div>
          </div>
        {:else}
          <div class="org-danger">
            <div class="org-danger-head">
              <span class="org-danger-title">Leave organization</span>
              <p class="wl-help">You will lose access to this organization's projects.</p>
            </div>
            <div class="org-danger-row">
              <button type="button" class="wl-btn wl-btn-danger wl-btn-sm" onclick={leaveOrg}>Leave organization</button>
            </div>
          </div>
        {/if}
        </div>
      </Tabs.Content>
    </Tabs.Root>

    <Dialog.Footer class="org-dialog-footer">
      <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm" onclick={() => (open = false)}>Close</button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

<style>
  :global(.org-settings-dialog[data-slot="dialog-content"]) {
    width: min(100%, 580px);
    max-width: 580px;
    max-height: min(86svh, 720px);
    overflow-y: auto;
    padding: 0 !important;
    gap: 0 !important;
  }

  :global(.org-settings-dialog .org-dialog-head) {
    padding: 1.25rem 1.5rem 1rem;
    border-bottom: 1px solid hsl(var(--border));
    gap: 0;
  }

  .org-title-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding-right: 2rem;
  }

  .org-badge {
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    flex: none;
    border-radius: var(--ds-radius-lg);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--foreground) / 0.05);
    font-size: 13px;
    font-weight: 600;
    color: hsl(var(--foreground));
  }

  .org-title-copy {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    min-width: 0;
  }

  .org-title-copy :global([data-slot="dialog-title"]) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  :global(.org-settings-dialog .org-tabs) {
    display: flex;
    flex-direction: column;
    gap: 0;
  }

  :global(.org-settings-dialog [role="tablist"]) {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0 1.5rem;
    border-bottom: 1px solid hsl(var(--border));
    border-radius: 0;
    height: auto;
    background: transparent;
  }

  :global(.org-settings-dialog [role="tab"]) {
    position: relative;
    flex: none;
    height: 2.5rem;
    padding: 0 0.5rem;
    margin-right: 0.75rem;
    border: 0 !important;
    border-radius: 0 !important;
    background: transparent !important;
    color: hsl(var(--muted-foreground)) !important;
    font-size: 13px;
    font-weight: 500;
    box-shadow: none !important;
    opacity: 1;
  }

  :global(.org-settings-dialog [role="tab"]::after) {
    display: none !important;
  }

  :global(.org-settings-dialog [role="tab"]:hover) {
    color: hsl(var(--foreground)) !important;
  }

  :global(.org-settings-dialog [role="tab"][data-state="active"]),
  :global(.org-settings-dialog [role="tab"][aria-selected="true"]) {
    color: hsl(var(--foreground)) !important;
    box-shadow: inset 0 -2px 0 hsl(var(--foreground)) !important;
  }

  :global(.org-settings-dialog .org-tab-pane) {
    margin: 0;
    padding: 0;
  }

  .org-tab-content {
    display: flex;
    flex-direction: column;
    gap: 0.875rem;
    padding: 1.25rem 1.5rem;
  }

  .org-readonly-note {
    margin: 0;
  }

  .org-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 0.25rem;
  }

  .org-invite {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }

  .org-invite > .wl-input:first-child {
    flex: 1;
    min-width: 0;
  }

  .org-select {
    width: auto;
    min-width: 5.75rem;
    padding-inline: 0.65rem;
  }

  .org-members {
    display: flex;
    flex-direction: column;
  }

  .org-member-row {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    min-height: 3.1rem;
    padding: 0.45rem 0;
    border-bottom: 1px solid hsl(var(--border));
  }

  .org-member-row:last-child {
    border-bottom: 0;
  }

  .org-member-avatar {
    width: 2rem;
    height: 2rem;
    font-size: 11px;
  }

  .org-member-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }

  .org-member-name,
  .org-member-email {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .org-member-name {
    font-size: 13.5px;
    font-weight: 500;
    color: hsl(var(--foreground));
  }

  .org-member-email {
    font-size: 11.5px;
    color: hsl(var(--muted-foreground));
  }

  .org-role-select {
    height: 2rem;
    padding: 0 0.5rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-md);
    background: hsl(var(--background) / 0.7);
    color: hsl(var(--foreground));
    font-size: 12px;
    cursor: pointer;
  }

  .org-role-select:focus-visible {
    outline: none;
    border-color: hsl(var(--ring));
    box-shadow: 0 0 0 3px hsl(var(--ring) / 0.16);
  }

  .org-remove-btn {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    transition: background var(--ds-duration-fast) ease, color var(--ds-duration-fast) ease;
  }

  .org-remove-btn:hover {
    background: hsl(var(--destructive) / 0.1);
    color: hsl(var(--destructive));
  }

  .org-remove-btn:focus-visible {
    outline: 2px solid hsl(var(--ring) / 0.75);
    outline-offset: 2px;
  }

  .org-role-badge {
    display: inline-flex;
    align-items: center;
    height: 1.5rem;
    padding: 0 0.5rem;
    border: 1px solid hsl(var(--border));
    border-radius: 999px;
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: hsl(var(--muted-foreground));
  }

  .org-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
    padding: 1.5rem 1rem;
    border: 1px dashed hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    text-align: center;
  }

  .org-member-skeletons {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .org-member-skeleton {
    height: 3.1rem;
    border-radius: var(--ds-radius-lg);
  }

  .org-danger {
    padding: 0.875rem 1rem;
    border: 1px solid hsl(var(--destructive) / 0.25);
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--destructive) / 0.04);
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }

  .org-danger-head {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .org-danger-title {
    font-size: 13.5px;
    font-weight: 500;
    color: hsl(var(--foreground));
  }

  .org-danger-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .org-danger-row > .wl-input,
  .org-danger-row > .org-select {
    flex: 1;
    min-width: 0;
  }

  :global(.org-settings-dialog .org-dialog-footer) {
    display: flex;
    justify-content: flex-end;
    padding: 0.875rem 1.5rem 1.125rem;
    border-top: 1px solid hsl(var(--border));
    margin-top: 0;
  }

  @media (max-width: 520px) {
    .org-invite {
      flex-wrap: wrap;
    }

    .org-invite > .wl-input:first-child {
      flex-basis: 100%;
    }

    .org-danger-row {
      flex-wrap: wrap;
    }

    .org-danger-row > .wl-input,
    .org-danger-row > .org-select {
      flex-basis: 100%;
    }
  }
</style>
