<script lang="ts">
  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import * as Tabs from '$lib/components/ui/tabs/index.js';
  import { Button } from '$lib/components/ui/button/index.js';
  import { Input } from '$lib/components/ui/input/index.js';
  import { Label } from '$lib/components/ui/label/index.js';
  import { Separator } from '$lib/components/ui/separator/index.js';
  import { getApiClient } from '../../../stores/api.client';
  import { onErrorMessage, onSuccess } from '../../../help/alerts';

  type Member = { userId: string; name: string; email: string; role: string };

  let { open = $bindable(false) }: { open: boolean } = $props();
  let orgId = $state('');
  let orgName = $state('');
  let orgSlug = $state('');
  let orgDescription = $state('');
  let isOwner = $state(false);
  let saving = $state(false);

  let members = $state<Member[]>([]);
  let loadingMembers = $state(false);
  let inviteEmail = $state('');
  let inviteRole = $state<'admin' | 'user' | 'viewer'>('user');

  export function load(org: { id: string; name: string; slug: string; description?: string | null }, role: string) {
    orgId = org.id;
    orgName = org.name;
    orgSlug = org.slug;
    orgDescription = org.description ?? '';
    isOwner = role === 'owner';
    open = true;
    loadMembers();
  }

  async function loadMembers() {
    if (!orgId) return;
    loadingMembers = true;
    try {
      const res = (await getApiClient().query('org:getMembers', { orgId })) as Member[];
      members = res ?? [];
    } catch { members = []; }
    finally { loadingMembers = false; }
  }

  async function saveInfo() {
    if (!orgId) return;
    saving = true;
    try {
      await getApiClient().mutation('org:update', { orgId, name: orgName, slug: orgSlug, description: orgDescription });
      onSuccess('Organization updated');
    } catch (e) { onErrorMessage('Could not update organization', e); }
    finally { saving = false; }
  }

  async function invite() {
    if (!inviteEmail.trim()) return;
    try {
      await getApiClient().mutation('org:invite', { orgId, email: inviteEmail.trim(), role: inviteRole });
      onSuccess(`Invited ${inviteEmail}`);
      inviteEmail = '';
      inviteRole = 'user';
      loadMembers();
    } catch (e) { onErrorMessage('Could not invite', e); }
  }

  async function changeRole(userId: string, role: string) {
    try {
      await getApiClient().mutation('org:changeRole', { orgId, userId, role });
      members = members.map(m => m.userId === userId ? { ...m, role } : m);
    } catch (e) { onErrorMessage('Could not change role', e); }
  }

  async function removeMember(userId: string) {
    try {
      await getApiClient().mutation('org:removeMember', { orgId, userId });
      members = members.filter(m => m.userId !== userId);
    } catch (e) { onErrorMessage('Could not remove member', e); }
  }

  async function leaveOrg() {
    try {
      await getApiClient().mutation('org:leave', { orgId });
      open = false;
    } catch (e) { onErrorMessage('Could not leave organization', e); }
  }

  async function deleteOrg() {
    try {
      await getApiClient().mutation('org:delete', { orgId });
      open = false;
    } catch (e) { onErrorMessage('Could not delete organization', e); }
  }

  function getInitials(name: string): string {
    return name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="settings-dialog">
    <Dialog.Header class="dialog-head">
      <span class="wl-eyebrow">Organization</span>
      <Dialog.Title class="wl-title">Organization Settings</Dialog.Title>
      <Dialog.Description class="wl-caption">
        Manage workspace details and team access.
      </Dialog.Description>
    </Dialog.Header>

    <Tabs.Root value="info" class="settings-tabs">
      <Tabs.List class="settings-tabs-list">
        <Tabs.Trigger value="info">General</Tabs.Trigger>
        <Tabs.Trigger value="members">Members</Tabs.Trigger>
      </Tabs.List>

      <!-- General Tab -->
      <Tabs.Content value="info" class="settings-tab-content">
        <div class="wl-field">
          <Label for="org-name" class="wl-label">Organization name</Label>
          <Input id="org-name" bind:value={orgName} placeholder="My Organization" />
        </div>
        <div class="wl-field">
          <Label for="org-slug" class="wl-label">Slug</Label>
          <Input id="org-slug" bind:value={orgSlug} placeholder="my-org" />
        </div>
        <div class="wl-field">
          <Label for="org-desc" class="wl-label">Description</Label>
          <Input id="org-desc" bind:value={orgDescription} placeholder="Optional" />
        </div>
        {#if isOwner}
          <div class="settings-actions">
            <Button size="sm" disabled={saving || !orgName.trim()} onclick={saveInfo}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        {/if}
      </Tabs.Content>

      <!-- Members Tab -->
      <Tabs.Content value="members" class="settings-tab-content">
        {#if isOwner || members.find(m => m.userId === '')}
          <div class="share-add">
            <Input bind:value={inviteEmail} placeholder="colleague@example.com" class="share-email-input" aria-label="Email address" />
            <select bind:value={inviteRole} class="share-role-select" aria-label="Role">
              <option value="admin">Admin</option>
              <option value="user">User</option>
              <option value="viewer">Viewer</option>
            </select>
            <Button size="sm" onclick={invite}>Invite</Button>
          </div>
          <Separator />
        {/if}

        {#if loadingMembers}
          <div class="member-skeletons" aria-label="Loading members">
            <div class="member-skeleton wl-skeleton"></div>
            <div class="member-skeleton wl-skeleton"></div>
          </div>
        {:else if members.length > 0}
          <div class="share-list">
            {#each members as m (m.userId)}
              <div class="share-row">
                <span class="wl-avatar member-avatar" aria-hidden="true">{getInitials(m.name)}</span>
                <div class="share-info">
                  <span class="share-name">{m.name}</span>
                  <span class="share-email">{m.email}</span>
                </div>
                {#if isOwner && m.role !== 'owner'}
                  <select class="share-role-select" aria-label={`Role for ${m.name}`} value={m.role} onchange={(e) => changeRole(m.userId, (e.target as HTMLSelectElement).value)}>
                    <option value="admin">Admin</option>
                    <option value="user">User</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <button class="share-remove" onclick={() => removeMember(m.userId)} aria-label="Remove {m.name}" title="Remove {m.name}">
                    <svg width="14" height="14" fill="none" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M5.152 5.152a.5.5 0 0 1 .707 0L12 11.293l6.141-6.141a.5.5 0 1 1 .707.707L12.707 12l6.141 6.141a.5.5 0 1 1-.707.707L12 12.707l-6.141 6.141a.5.5 0 1 1-.707-.707L11.293 12 5.152 5.859a.5.5 0 0 1 0-.707" clip-rule="evenodd"/></svg>
                  </button>
                {:else if m.role === 'owner'}
                  <span class="owner-badge">Owner</span>
                {/if}
              </div>
            {/each}
          </div>
        {:else}
          <div class="empty-members">
            <span class="wl-eyebrow">No members yet</span>
            <p class="wl-caption">Invite teammates to collaborate in this organization.</p>
          </div>
        {/if}

        {#if !isOwner}
          <div class="danger-zone">
            <div class="danger-copy">
              <span class="danger-title">Leave organization</span>
              <p class="wl-help">You will lose access to this organization's projects.</p>
            </div>
            <Button size="sm" variant="destructive" onclick={leaveOrg}>Leave organization</Button>
          </div>
        {:else}
          <div class="danger-zone">
            <div class="danger-copy">
              <span class="danger-title">Delete organization</span>
              <p class="wl-help">This permanently deletes the organization and its workspace.</p>
            </div>
            <Button size="sm" variant="destructive" onclick={deleteOrg}>Delete organization</Button>
          </div>
        {/if}
      </Tabs.Content>
    </Tabs.Root>

    <Dialog.Footer class="dialog-footer">
      <Button variant="outline" size="sm" onclick={() => (open = false)}>Close</Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

<style>
  .settings-dialog {
    max-width: 560px;
  }

  .dialog-head {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    padding-right: 1.75rem;
  }

  .settings-tabs {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .settings-tabs-list {
    display: inline-flex;
    align-self: flex-start;
    gap: 2px;
    padding: 3px;
    margin-bottom: 1rem;
    border: 1px solid hsl(var(--border));
    border-radius: 999px;
    background: hsl(var(--foreground) / 0.045);
    height: auto;
  }

  .settings-tabs-list :global([data-slot="tabs-trigger"]) {
    flex: none;
    height: 2rem;
    padding: 0 0.875rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    font-size: 13px;
    font-weight: 500;
    box-shadow: none;
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease;
  }

  .settings-tabs-list :global([data-slot="tabs-trigger"]:hover) {
    color: hsl(var(--foreground));
  }

  .settings-tabs-list :global([data-slot="tabs-trigger"][data-state="active"]) {
    background: hsl(var(--card));
    color: hsl(var(--foreground));
    box-shadow:
      0 1px 2px hsl(0 0% 0% / 0.12),
      0 0 0 1px hsl(var(--border));
  }

  .settings-tabs-list :global([data-slot="tabs-trigger"]::after) {
    display: none;
  }

  .settings-tab-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .settings-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    margin-top: 0.25rem;
  }

  .share-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .share-row {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    min-height: 3rem;
    padding: 0.5rem 0.625rem;
    background: hsl(var(--card) / 0.4);
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    transition: border-color var(--ds-duration-fast) ease, background var(--ds-duration-fast) ease;
  }

  .share-row:hover {
    border-color: hsl(var(--border-strong));
    background: hsl(var(--card) / 0.6);
  }

  .member-avatar {
    width: 2rem;
    height: 2rem;
    font-size: 11px;
    border-radius: 999px;
  }

  .share-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: 0.125rem;
  }

  .share-name {
    font-size: 13.5px;
    color: hsl(var(--foreground));
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .share-email {
    font-size: 11.5px;
    color: hsl(var(--muted-foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .share-role-select {
    height: 2rem;
    padding: 0 0.5rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-md);
    background: hsl(var(--background) / 0.7);
    color: hsl(var(--foreground));
    font-size: 12px;
    cursor: pointer;
    transition: border-color var(--ds-duration-fast) ease;
  }

  .share-role-select:hover {
    border-color: hsl(var(--border-strong));
  }

  .share-role-select:focus-visible {
    outline: none;
    border-color: hsl(var(--ring));
    box-shadow: 0 0 0 3px hsl(var(--ring) / 0.16);
  }

  .share-remove {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    flex: none;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    transition: color var(--ds-duration-fast) ease, background var(--ds-duration-fast) ease;
  }

  .share-remove:hover {
    background: hsl(var(--destructive) / 0.1);
    color: hsl(var(--destructive));
  }

  .share-remove:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .share-add {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }

  .share-email-input {
    flex: 1;
    min-width: 0;
  }

  .owner-badge {
    display: inline-flex;
    align-items: center;
    height: 1.5rem;
    padding: 0 0.5rem;
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 500;
    color: hsl(var(--muted-foreground));
    border: 1px solid hsl(var(--border));
    border-radius: 999px;
    background: hsl(var(--foreground) / 0.035);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .member-skeletons {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .member-skeleton {
    height: 3.25rem;
    border-radius: var(--ds-radius-lg);
  }

  .empty-members {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 1.125rem 1rem;
    border: 1px dashed hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    text-align: center;
    align-items: center;
  }

  .danger-zone {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.875rem;
    padding: 0.75rem 0.875rem;
    border: 1px solid hsl(var(--destructive) / 0.25);
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--destructive) / 0.045);
  }

  .danger-copy {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
  }

  .danger-title {
    font-size: 13.5px;
    font-weight: 500;
    color: hsl(var(--foreground));
  }

  .dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    padding-top: 0.25rem;
  }

  @media (max-width: 480px) {
    .share-add {
      flex-wrap: wrap;
    }

    .share-email-input {
      flex: 1 1 100%;
    }

    .danger-zone {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
