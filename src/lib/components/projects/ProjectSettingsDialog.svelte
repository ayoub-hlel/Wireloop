<script lang="ts">
  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import * as Tabs from '$lib/components/ui/tabs/index.js';
  import { getApiClient } from '../../../stores/api.client';
  import { onErrorMessage, onSuccess } from '../../../help/alerts';
  import X from '@lucide/svelte/icons/x';

  type Collaborator = { userId: string; name: string; email: string; role: 'view' | 'edit' };

  let { open = $bindable(false) }: { open: boolean } = $props();
  let projectId = $state('');
  let projectName = $state('');
  let projectDescription = $state('');
  let boardType = $state<'uno' | 'nano' | 'mega'>('uno');
  let isPublic = $state(false);
  let isPersonal = $state(true);
  let saving = $state(false);
  let activeTab = $state('general');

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
    activeTab = 'general';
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
      <Dialog.Title class="wl-title">Project settings</Dialog.Title>
      <Dialog.Description class="wl-caption">
        Manage project details, hardware, and sharing.
      </Dialog.Description>
    </Dialog.Header>

    <Tabs.Root bind:value={activeTab} class="settings-tabs">
      <Tabs.List class="settings-tabs-list">
        <Tabs.Trigger value="general">General</Tabs.Trigger>
        <Tabs.Trigger value="circuit">Circuit</Tabs.Trigger>
        {#if isPersonal}
          <Tabs.Trigger value="sharing">Sharing</Tabs.Trigger>
        {/if}
      </Tabs.List>

      <!-- General Tab -->
      <Tabs.Content value="general" class="settings-tab-content">
        <div class="dialog-rows">
          <div class="dialog-row">
            <label class="row-label" for="ps-name">Name</label>
            <div class="row-control">
              <input id="ps-name" class="wl-input" bind:value={projectName} placeholder="My Arduino project" />
            </div>
          </div>
          <div class="wl-divider"></div>
          <div class="dialog-row row-top">
            <label class="row-label" for="ps-desc">Description</label>
            <div class="row-control">
              <textarea id="ps-desc" class="wl-textarea dialog-textarea" bind:value={projectDescription} rows={3} placeholder="Optional description"></textarea>
            </div>
          </div>
          {#if isPersonal}
            <div class="wl-divider"></div>
            <div class="dialog-row row-top">
              <span class="row-label">Visibility</span>
              <div class="row-control">
                <label class="switch-row" for="ps-visibility">
                  <span class="switch-copy">
                    <span class="toggle-title">Public (appears in Community)</span>
                    <span class="wl-help">Anyone can discover and fork this project.</span>
                  </span>
                  <span class="switch-control">
                    <input type="checkbox" id="ps-visibility" class="switch-input" bind:checked={isPublic} />
                    <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
                  </span>
                </label>
              </div>
            </div>
          {/if}
        </div>
      </Tabs.Content>

      <!-- Circuit Tab -->
      <Tabs.Content value="circuit" class="settings-tab-content">
        <div class="dialog-rows">
          <div class="dialog-row">
            <label class="row-label" for="ps-board">Board type</label>
            <div class="row-control">
              <select id="ps-board" bind:value={boardType} class="wl-input dialog-select">
                <option value="uno">Arduino Uno</option>
                <option value="nano">Arduino Nano</option>
                <option value="mega">Arduino Mega</option>
              </select>
            </div>
          </div>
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
            <div class="dialog-rows">
              {#each collaborators as c (c.userId)}
                <div class="dialog-row member-row">
                  <div class="member-info">
                    <span class="wl-avatar member-avatar" aria-hidden="true">{getInitials(c.name)}</span>
                    <div class="member-copy">
                      <span class="member-name">{c.name}</span>
                      <span class="member-email">{c.email}</span>
                    </div>
                  </div>
                  <div class="row-control member-control">
                    <select
                      class="wl-input member-role"
                      aria-label={`Role for ${c.name}`}
                      value={c.role}
                      onchange={(e) => changeRole(c.userId, (e.target as HTMLSelectElement).value as 'view' | 'edit')}
                    >
                      <option value="view">Viewer</option>
                      <option value="edit">Editor</option>
                    </select>
                    <button
                      type="button"
                      class="icon-btn"
                      onclick={() => removeCollaborator(c.userId)}
                      aria-label="Remove {c.name}"
                      title="Remove {c.name}"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
                <div class="wl-divider"></div>
              {/each}
            </div>
          {:else}
            <div class="dialog-rows">
              <div class="dialog-row">
                <span class="row-label">Collaborators</span>
                <p class="wl-help row-empty">No collaborators yet. Invite someone by email to collaborate on this project.</p>
              </div>
              <div class="wl-divider"></div>
            </div>
          {/if}
          <div class="dialog-row invite-row">
            <label class="row-label" for="ps-share-email">Invite people</label>
            <div class="invite-control">
              <input id="ps-share-email" bind:value={shareEmail} placeholder="colleague@example.com" class="wl-input invite-email" aria-label="Email address" />
              <div class="invite-actions">
                <select bind:value={shareRole} class="wl-input invite-role" aria-label="Role">
                  <option value="view">Viewer</option>
                  <option value="edit">Editor</option>
                </select>
                <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm" onclick={share}>Invite</button>
              </div>
            </div>
          </div>
        </Tabs.Content>
      {/if}
    </Tabs.Root>

    <Dialog.Footer class="dialog-footer">
      <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm" onclick={() => (open = false)}>Close</button>
      <button
        type="button"
        class="wl-btn wl-btn-primary wl-btn-sm"
        disabled={saving || !projectName.trim()}
        onclick={saveGeneral}
      >
        {saving ? 'Saving...' : 'Save changes'}
      </button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

<style>
  :global([data-slot="dialog-content"].settings-dialog) {
    max-width: min(560px, calc(100vw - 2rem));
  }

  :global([data-slot="dialog-header"].dialog-head) {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding-right: 1.75rem;
  }

  :global(.settings-tabs) {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  :global([data-slot="tabs-list"].settings-tabs-list) {
    display: inline-flex;
    align-self: flex-start;
    gap: 2px;
    width: fit-content;
    height: auto;
    padding: 3px;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-pill);
    background: hsl(var(--foreground) / 0.045);
  }

  :global(.settings-tabs-list [data-slot="tabs-trigger"]) {
    flex: none;
    height: 2rem;
    padding: 0 0.875rem;
    border: 0;
    border-radius: var(--ds-radius-pill);
    background: transparent;
    color: hsl(var(--muted-foreground));
    font-size: 13px;
    font-weight: 500;
    opacity: 1;
    box-shadow: none;
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      box-shadow var(--ds-duration-fast) ease;
  }

  :global(.settings-tabs-list [data-slot="tabs-trigger"]:hover) {
    color: hsl(var(--foreground));
  }

  :global(.settings-tabs-list [data-slot="tabs-trigger"]:focus-visible) {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  :global(.settings-tabs-list [data-slot="tabs-trigger"][data-state="active"]) {
    background: hsl(var(--card));
    color: hsl(var(--foreground));
    box-shadow: var(--shadow-card), 0 0 0 1px hsl(var(--border));
  }

  :global(.settings-tabs-list [data-slot="tabs-trigger"]::after) {
    display: none;
  }

  :global([data-slot="tabs-content"].settings-tab-content) {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .dialog-rows {
    display: flex;
    flex-direction: column;
  }

  .dialog-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    min-height: 44px;
    padding: 0.625rem 0;
  }

  .dialog-row.row-top {
    align-items: flex-start;
  }

  .dialog-row.row-top > .row-label {
    padding-top: 0.6rem;
  }

  .row-label {
    flex: 0 0 112px;
    font-size: 13px;
    line-height: 1.4;
    color: hsl(var(--muted-foreground));
  }

  .row-control {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.5rem;
  }

  .row-control .wl-input,
  .row-control .wl-textarea {
    flex: 1;
    min-width: 0;
    width: 100%;
  }

  .dialog-textarea {
    min-height: 4.5rem;
    resize: vertical;
  }

  .dialog-select {
    padding-right: 2rem;
    cursor: pointer;
  }

  .row-empty {
    flex: 1;
    min-width: 0;
  }

  .switch-row {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    cursor: pointer;
  }

  .switch-copy {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
  }

  .toggle-title {
    font-size: 13px;
    font-weight: 500;
    line-height: 1.4;
    color: hsl(var(--foreground));
  }

  .switch-control {
    position: relative;
    flex: none;
    width: 38px;
    height: 22px;
  }

  .switch-input {
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .switch-track {
    position: absolute;
    inset: 0;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-pill);
    background: hsl(var(--secondary));
    transition:
      background var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease;
  }

  .switch-thumb {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: hsl(var(--background));
    box-shadow: var(--shadow-card);
    transition: transform var(--ds-duration-fast) var(--ds-ease-out);
  }

  .switch-input:checked + .switch-track {
    border-color: hsl(var(--primary));
    background: hsl(var(--primary));
  }

  .switch-input:checked + .switch-track .switch-thumb {
    transform: translateX(16px);
  }

  .switch-input:focus-visible + .switch-track {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .member-row {
    align-items: center;
  }

  .member-info {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 0.625rem;
  }

  .member-avatar {
    width: 1.75rem;
    height: 1.75rem;
    font-size: 11px;
  }

  .member-copy {
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: 1px;
  }

  .member-name {
    font-size: 13px;
    font-weight: 500;
    color: hsl(var(--foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .member-email {
    font-size: 11.5px;
    color: hsl(var(--muted-foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .member-control {
    flex: 0 0 auto;
    gap: 0.25rem;
  }

  .member-control .member-role {
    flex: none;
    width: auto;
    height: 2rem;
    min-width: 88px;
    padding: 0 1.75rem 0 0.625rem;
    font-size: 12px;
    cursor: pointer;
  }

  .icon-btn {
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    flex: none;
    border: 0;
    border-radius: var(--ds-radius-pill);
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    transition:
      color var(--ds-duration-fast) ease,
      background var(--ds-duration-fast) ease;
  }

  .icon-btn:hover {
    color: hsl(var(--destructive));
    background: hsl(var(--destructive) / 0.1);
  }

  .icon-btn:active {
    background: hsl(var(--destructive) / 0.16);
  }

  .icon-btn:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .invite-row {
    align-items: flex-start;
  }

  .invite-row > .row-label {
    padding-top: 0.6rem;
  }

  .invite-control {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .invite-control .invite-email {
    width: 100%;
  }

  .invite-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .invite-actions .invite-role {
    flex: 1;
    min-width: 0;
    padding-right: 2rem;
    cursor: pointer;
  }

  .member-skeletons {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.25rem 0;
  }

  .member-skeleton {
    height: 2.5rem;
    border-radius: var(--ds-radius-lg);
  }

  :global([data-slot="dialog-footer"].dialog-footer) {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    margin: 0;
    padding: 0.25rem 0 0;
    border: 0;
    border-radius: 0;
    background: transparent;
  }

  @media (max-width: 520px) {
    .dialog-row {
      flex-direction: column;
      align-items: stretch;
      gap: 0.4rem;
      padding: 0.625rem 0;
    }

    .dialog-row.row-top {
      align-items: stretch;
    }

    .dialog-row.row-top > .row-label,
    .invite-row > .row-label {
      padding-top: 0;
    }

    .row-label {
      flex: none;
    }

    .row-control {
      justify-content: flex-start;
    }

    .member-row {
      flex-direction: row;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .member-info {
      flex: 1 1 100%;
    }

    .member-control {
      flex: 1 1 auto;
      justify-content: flex-end;
    }
  }
</style>
