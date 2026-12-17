<script lang="ts">
  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import * as Tabs from '$lib/components/ui/tabs/index.js';
  import { Button } from '$lib/components/ui/button/index.js';
  import { Input } from '$lib/components/ui/input/index.js';
  import { Textarea } from '$lib/components/ui/textarea/index.js';
  import { Label } from '$lib/components/ui/label/index.js';
  import { Separator } from '$lib/components/ui/separator/index.js';
  import { getApiClient } from '../../../stores/api.client';
  import { onErrorMessage, onSuccess } from '../../../help/alerts';

  type Collaborator = { userId: string; name: string; email: string; role: 'view' | 'edit' };

  let { open = $bindable(false) }: { open: boolean } = $props();
  let projectId = $state('');
  let projectName = $state('');
  let projectDescription = $state('');
  let boardType = $state<'uno' | 'nano' | 'mega'>('uno');
  let isPublic = $state(false);
  let isPersonal = $state(true);
  let saving = $state(false);

  let collaborators = $state<Collaborator[]>([]);
  let loadingCollaborators = $state(false);
  let shareEmail = $state('');
  let shareRole = $state<'view' | 'edit'>('view');

  export function load(project: { id: string; name: string; description?: string; boardType?: string; isPublic?: boolean; orgId?: string | null }) {
    projectId = project.id;
    projectName = project.name;
    projectDescription = project.description ?? '';
    boardType = (project.boardType as 'uno' | 'nano' | 'mega') ?? 'uno';
    isPublic = project.isPublic ?? false;
    isPersonal = !project.orgId;
    open = true;
    if (isPersonal) loadCollaborators();
  }

  async function loadCollaborators() {
    if (!projectId) return;
    loadingCollaborators = true;
    try {
      const res = (await getApiClient().query('projects:getSharedMembers', { projectId })) as Collaborator[];
      collaborators = res ?? [];
    } catch { collaborators = []; }
    finally { loadingCollaborators = false; }
  }

  async function saveGeneral() {
    if (!projectId) return;
    saving = true;
    try {
      await getApiClient().mutation('projects:updateProject', {
        projectId,
        name: projectName,
        description: projectDescription,
        boardType,
        isPublic: isPersonal ? isPublic : false,
      });
      onSuccess('Project settings saved');
    } catch (e) { onErrorMessage('Could not save settings', e); }
    finally { saving = false; }
  }

  async function share() {
    if (!shareEmail.trim()) return;
    try {
      await getApiClient().mutation('project:share', { projectId, email: shareEmail.trim(), role: shareRole });
      onSuccess(`Invited ${shareEmail}`);
      shareEmail = '';
      shareRole = 'view';
      loadCollaborators();
    } catch (e) { onErrorMessage('Could not share', e); }
  }

  async function removeCollaborator(userId: string) {
    try {
      await getApiClient().mutation('project:unshare', { projectId, userId });
      collaborators = collaborators.filter(c => c.userId !== userId);
    } catch (e) { onErrorMessage('Could not remove', e); }
  }

  async function changeRole(userId: string, role: 'view' | 'edit') {
    try {
      await getApiClient().mutation('project:changeShareRole', { projectId, userId, role });
      collaborators = collaborators.map(c => c.userId === userId ? { ...c, role } : c);
    } catch (e) { onErrorMessage('Could not change role', e); }
  }

  function getInitials(name: string): string {
    return name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="settings-dialog">
    <Dialog.Header class="dialog-head">
      <span class="wl-eyebrow">Project</span>
      <Dialog.Title class="wl-title">Project Settings</Dialog.Title>
      <Dialog.Description class="wl-caption">
        Manage project details, hardware, and sharing.
      </Dialog.Description>
    </Dialog.Header>

    <Tabs.Root value="general" class="settings-tabs">
      <Tabs.List class="settings-tabs-list">
        <Tabs.Trigger value="general">General</Tabs.Trigger>
        <Tabs.Trigger value="circuit">Circuit</Tabs.Trigger>
        {#if isPersonal}
          <Tabs.Trigger value="sharing">Sharing</Tabs.Trigger>
        {/if}
      </Tabs.List>

      <!-- General Tab -->
      <Tabs.Content value="general" class="settings-tab-content">
        <div class="wl-field">
          <Label for="ps-name" class="wl-label">Project name</Label>
          <Input id="ps-name" bind:value={projectName} placeholder="My Arduino project" />
        </div>
        <div class="wl-field">
          <Label for="ps-desc" class="wl-label">Description</Label>
          <Textarea id="ps-desc" bind:value={projectDescription} rows={3} placeholder="Optional description" />
        </div>
        {#if isPersonal}
          <div class="wl-field">
            <Label for="ps-visibility" class="wl-label">Visibility</Label>
            <label class="toggle-row" for="ps-visibility">
              <input type="checkbox" id="ps-visibility" bind:checked={isPublic} />
              <span class="toggle-text">
                <span class="toggle-label">Public (appears in Community)</span>
                <span class="wl-help">Anyone can discover and fork this project.</span>
              </span>
            </label>
          </div>
        {/if}
        <div class="settings-actions">
          <Button size="sm" disabled={saving || !projectName.trim()} onclick={saveGeneral}>
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </Tabs.Content>

      <!-- Circuit Tab -->
      <Tabs.Content value="circuit" class="settings-tab-content">
        <div class="wl-field">
          <Label for="ps-board" class="wl-label">Board Type</Label>
          <select id="ps-board" bind:value={boardType} class="settings-select">
            <option value="uno">Arduino Uno</option>
            <option value="nano">Arduino Nano</option>
            <option value="mega">Arduino Mega</option>
          </select>
        </div>
        <div class="settings-actions">
          <Button size="sm" disabled={saving} onclick={saveGeneral}>
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </Tabs.Content>

      <!-- Sharing Tab (personal only) -->
      {#if isPersonal}
        <Tabs.Content value="sharing" class="settings-tab-content">
          {#if loadingCollaborators}
            <div class="member-skeletons" aria-label="Loading collaborators">
              <div class="member-skeleton wl-skeleton"></div>
              <div class="member-skeleton wl-skeleton"></div>
            </div>
          {:else if collaborators.length > 0}
            <div class="share-list">
              {#each collaborators as c (c.userId)}
                <div class="share-row">
                  <span class="wl-avatar member-avatar" aria-hidden="true">{getInitials(c.name)}</span>
                  <div class="share-info">
                    <span class="share-name">{c.name}</span>
                    <span class="share-email">{c.email}</span>
                  </div>
                  <select
                    class="share-role-select"
                    aria-label={`Role for ${c.name}`}
                    value={c.role}
                    onchange={(e) => changeRole(c.userId, (e.target as HTMLSelectElement).value as 'view' | 'edit')}
                  >
                    <option value="view">Viewer</option>
                    <option value="edit">Editor</option>
                  </select>
                  <button class="share-remove" onclick={() => removeCollaborator(c.userId)} aria-label="Remove {c.name}" title="Remove {c.name}">
                    <svg width="14" height="14" fill="none" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M5.152 5.152a.5.5 0 0 1 .707 0L12 11.293l6.141-6.141a.5.5 0 1 1 .707.707L12.707 12l6.141 6.141a.5.5 0 1 1-.707.707L12 12.707l-6.141 6.141a.5.5 0 1 1-.707-.707L11.293 12 5.152 5.859a.5.5 0 0 1 0-.707" clip-rule="evenodd"/></svg>
                  </button>
                </div>
              {/each}
            </div>
            <Separator />
          {:else}
            <div class="empty-members">
              <span class="wl-eyebrow">No collaborators yet</span>
              <p class="wl-caption">Invite someone by email to collaborate on this project.</p>
            </div>
            <Separator />
          {/if}
          <div class="share-add">
            <Input bind:value={shareEmail} placeholder="colleague@example.com" class="share-email-input" aria-label="Email address" />
            <select bind:value={shareRole} class="share-role-select" aria-label="Role">
              <option value="view">Viewer</option>
              <option value="edit">Editor</option>
            </select>
            <Button size="sm" onclick={share}>Invite</Button>
          </div>
        </Tabs.Content>
      {/if}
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

  .settings-select {
    width: 100%;
    height: 2.5rem;
    padding: 0 0.75rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--background) / 0.7);
    color: hsl(var(--foreground));
    font-size: 14px;
    cursor: pointer;
    transition:
      border-color var(--ds-duration-fast) ease,
      box-shadow var(--ds-duration-fast) ease;
  }

  .settings-select:hover {
    border-color: hsl(var(--border-strong));
  }

  .settings-select:focus-visible {
    outline: none;
    border-color: hsl(var(--ring));
    box-shadow: 0 0 0 3px hsl(var(--ring) / 0.16);
  }

  .toggle-row {
    display: flex;
    align-items: flex-start;
    gap: 0.625rem;
    padding: 0.75rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--foreground) / 0.025);
    cursor: pointer;
    transition: border-color var(--ds-duration-fast) ease;
  }

  .toggle-row:hover {
    border-color: hsl(var(--border-strong));
  }

  .toggle-row input[type="checkbox"] {
    width: 1rem;
    height: 1rem;
    margin-top: 0.1rem;
    accent-color: hsl(var(--primary));
    cursor: pointer;
    flex: none;
  }

  .toggle-text {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .toggle-label {
    font-size: 13.5px;
    font-weight: 500;
    color: hsl(var(--foreground));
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
  }
</style>
