<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { fly } from 'svelte/transition';
  import { prefersReducedMotion } from 'svelte/motion';
  import { resetWorkspace, workspaceToXML } from '../../core/blockly/helpers/workspace.helper';
  import { createCurrentProject, saveCurrentProject } from '../../stores/project.store';
  import projectStore from '../../stores/project.store';
  import orgStore from '../../stores/org.store';
  import { getApiClient } from '../../stores/api.client';
  import { onErrorMessage } from '../../help/alerts';
  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import { Button } from '$lib/components/ui/button/index.js';
  import { Input } from '$lib/components/ui/input/index.js';
  import { Label } from '$lib/components/ui/label/index.js';

  let isDropdownOpen = $state(false);
  let saveStatus = $state<'idle' | 'saving' | 'saved' | 'error'>('idle');
  let nameDialogOpen = $state(false);
  let projectNameInput = $state('');
  let resolveProjectName: ((name: string | null) => void) | null = null;
  let confirmDialogOpen = $state(false);
  let confirmMessage = $state('');
  let resolveConfirm: ((confirmed: boolean) => void) | null = null;

  let projectName = $derived($projectStore.project?.name ?? 'Untitled');
  let projectOrgId = $derived($projectStore.project?.orgId ?? $page.url.searchParams.get('orgId'));
  let projectScope = $derived(
    projectOrgId
      ? `Org project · ${$orgStore.orgs.find((org) => org.id === projectOrgId)?.name ?? 'Organization'}`
      : 'Personal project'
  );

  function toggleDropdown() { isDropdownOpen = !isDropdownOpen; }
  function closeDropdown() { isDropdownOpen = false; }

  function requestProjectName(): Promise<string | null> {
    return new Promise((resolve) => {
      resolveProjectName = resolve;
      projectNameInput = '';
      nameDialogOpen = true;
    });
  }

  function finishProjectName(name: string | null) {
    nameDialogOpen = false;
    resolveProjectName?.(name?.trim() || null);
    resolveProjectName = null;
  }

  function requestConfirm(message: string): Promise<boolean> {
    return new Promise((resolve) => {
      confirmMessage = message;
      resolveConfirm = resolve;
      confirmDialogOpen = true;
    });
  }

  function finishConfirm(confirmed: boolean) {
    confirmDialogOpen = false;
    resolveConfirm?.(confirmed);
    resolveConfirm = null;
  }

  async function saveNewProject(xml: string): Promise<boolean> {
    const name = await requestProjectName();
    if (!name) return false;
    await createCurrentProject(name, xml, $page.url.searchParams.get('orgId'));
    return true;
  }

  // ponytail: exit to projects prompts save/cancel. Save → persist then navigate; Cancel → leave unsaved.
  async function handleExit() {
    closeDropdown();
    if (!$projectStore.projectId) {
      const choice = await requestConfirm("Save this project before leaving?");
      if (choice) {
        try {
          await saveNewProject(workspaceToXML() ?? '');
        } catch (e) { onErrorMessage("Error saving project", e); return; }
      }
      await goto('/projects');
      return;
    }
    const choice = await requestConfirm("Save changes before leaving?");
    if (choice) {
      try { await saveCurrentProject(workspaceToXML() ?? ''); } catch (e) { onErrorMessage("Error saving project", e); return; }
    }
    await goto('/projects');
  }

  async function handleNewFile() {
    closeDropdown();
    if (!$projectStore.project) { resetWorkspace(); return; }
    const confirmed = await requestConfirm("Save current project and create a new one?");
    if (!confirmed) return;
    try {
      const xml = workspaceToXML() ?? '';
      await saveCurrentProject(xml);
      projectStore.set({ projectId: null, project: null });
      await goto('/projects');
      resetWorkspace();
    } catch (e) { onErrorMessage("Error saving project", e); }
  }

  async function handleSave() {
    closeDropdown();
    saveStatus = 'saving';
    try {
      const xml = workspaceToXML() ?? '';
      if (!$projectStore.projectId) {
        if (!(await saveNewProject(xml))) {
          saveStatus = 'idle';
          return;
        }
      } else {
        await saveCurrentProject(xml);
      }
      saveStatus = 'saved';
    } catch (e) {
      saveStatus = 'error';
      onErrorMessage("Error saving project", e);
    }
  }

  async function handleFork() {
    closeDropdown();
    if (!$projectStore.projectId) return;
    try {
      const result = (await getApiClient().mutation('projects:forkProject', { projectId: $projectStore.projectId })) as { projectId: string };
      await goto(`/studio?projectid=${result.projectId}`);
    } catch (e) { onErrorMessage("Could not fork project", e); }
  }

  function handleNavigate(path: string) {
    closeDropdown();
    goto(path);
  }
</script>

<div class="left-toolbar">
  <div class="toolbar-header">
    <div class="brand-row">
      <a href="/studio" class="brand-link" aria-label="Wireloop Studio">
        <img src="/LOGO.svg" alt="" class="logo-img" />
        <span class="brand-word">Wireloop</span>
      </a>
      <div class="header-actions">
        <button
          type="button"
          class="icon-btn"
          onclick={() => handleNavigate('/projects')}
          title="All projects"
          aria-label="All projects"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
            <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
            <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
            <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
          </svg>
        </button>
        <button
          type="button"
          onclick={toggleDropdown}
          class="menu-btn"
          title="Project menu"
          aria-label="Open project menu"
          aria-haspopup="menu"
          aria-expanded={isDropdownOpen}
        >
          <span class="chevron {isDropdownOpen ? 'open' : ''}" aria-hidden="true">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
          </span>
        </button>
      </div>
    </div>

    <div class="identity-row">
      <span class="logo-label" title={projectName}>{projectName}</span>
    </div>

    <div class="project-meta" aria-live="polite">
      <span class="project-scope" title={projectScope}>{projectScope}</span>
      <span class="status-line status-{saveStatus}">
        <span class="status-dot" aria-hidden="true"></span>
        {saveStatus === 'saving'
          ? 'Saving…'
          : saveStatus === 'error'
            ? 'Save failed'
            : $projectStore.projectId
              ? 'Saved'
              : 'Not saved'}
      </span>
    </div>

    {#if isDropdownOpen}
      <div
        class="dropdown-menu"
        onmouseleave={closeDropdown}
        transition:fly={{ y: prefersReducedMotion.current ? 0 : 8, duration: prefersReducedMotion.current ? 0 : 150 }}
        role="menu"
        aria-label="Project menu"
        tabindex="-1"
      >
        <div class="dropdown-header">
          <span class="dropdown-eyebrow">Project</span>
          <span class="dropdown-project-name">{projectName}</span>
        </div>
        <button type="button" class="dropdown-item" role="menuitem" onclick={handleSave}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"></path>
            <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"></path>
            <path d="M7 3v4a1 1 0 0 0 1 1h7"></path>
          </svg>
          <span>Save</span>
        </button>
        <button type="button" class="dropdown-item" role="menuitem" onclick={handleNewFile}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
            <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
            <path d="M9 15h6"></path>
            <path d="M12 18v-6"></path>
          </svg>
          <span>New File</span>
        </button>
        <button type="button" class="dropdown-item" role="menuitem" onclick={handleFork}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="18" r="3"></circle>
            <circle cx="6" cy="6" r="3"></circle>
            <circle cx="18" cy="6" r="3"></circle>
            <path d="M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9"></path>
            <path d="M12 12v3"></path>
          </svg>
          <span>Fork</span>
        </button>
        <div class="dropdown-divider" role="separator"></div>
        <button type="button" class="dropdown-item" role="menuitem" onclick={() => handleNavigate('/project-settings')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
          <span>Project Settings</span>
        </button>
        <div class="dropdown-divider" role="separator"></div>
        <button type="button" class="dropdown-item" role="menuitem" onclick={handleExit}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"></path>
          </svg>
          <span>Exit to projects</span>
        </button>
      </div>
    {/if}

  </div>

  <div class="toolbar-divider"></div>

  <div id="blockly-toolbox-host" class="toolbox-host"></div>
</div>

<Dialog.Root open={nameDialogOpen} onOpenChange={(open) => { if (!open) finishProjectName(null); }}>
  <Dialog.Portal>
    <Dialog.Overlay />
    <Dialog.Content class="sm:max-w-md">
      <Dialog.Header>
        <Dialog.Title>Name your project</Dialog.Title>
        <Dialog.Description>Give this workspace a name before saving it.</Dialog.Description>
      </Dialog.Header>
      <form onsubmit={(event) => { event.preventDefault(); finishProjectName(projectNameInput); }}>
        <div class="grid gap-2 py-4">
          <Label for="project-name">Project name</Label>
          <Input id="project-name" bind:value={projectNameInput} placeholder="Untitled" autofocus />
        </div>
        <Dialog.Footer>
          <Button type="button" variant="outline" onclick={() => finishProjectName(null)}>Cancel</Button>
          <Button type="submit" disabled={!projectNameInput.trim()}>Save project</Button>
        </Dialog.Footer>
      </form>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<Dialog.Root open={confirmDialogOpen} onOpenChange={(open) => { if (!open) finishConfirm(false); }}>
  <Dialog.Portal>
    <Dialog.Overlay />
    <Dialog.Content class="sm:max-w-md">
      <Dialog.Header>
        <Dialog.Title>Leave project?</Dialog.Title>
        <Dialog.Description>{confirmMessage}</Dialog.Description>
      </Dialog.Header>
      <Dialog.Footer>
        <Button variant="outline" onclick={() => finishConfirm(false)}>Cancel</Button>
        <Button onclick={() => finishConfirm(true)}>Save and continue</Button>
      </Dialog.Footer>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<style>
  .left-toolbar {
    width: 180px;
    height: 100vh;
    box-sizing: border-box;
    background: hsl(var(--bg-surface));
    border-right: 1px solid hsl(var(--border));
    display: flex;
    flex-direction: column;
    align-items: stretch;
    position: relative;
    flex-shrink: 0;
    z-index: 40;
  }
  .toolbar-header {
    position: relative;
    padding: 12px 10px 10px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    width: 100%;
    box-sizing: border-box;
    background: hsl(var(--bg-surface));
  }
  .brand-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    min-width: 0;
  }
  .brand-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    text-decoration: none;
    color: hsl(var(--foreground));
    border-radius: var(--ds-radius-sm);
  }
  .brand-link:hover { color: hsl(var(--foreground)); }
  .logo-img {
    height: 20px;
    width: auto;
    display: block;
    flex-shrink: 0;
  }
  .brand-word {
    font-family: var(--font-heading);
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: hsl(var(--foreground));
    white-space: nowrap;
  }
  .header-actions {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
  }
  .icon-btn,
  .menu-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    padding: 0;
    background: transparent;
    border: 0;
    border-radius: var(--ds-radius-md);
    cursor: pointer;
    color: hsl(var(--muted-foreground));
    transition:
      background-color var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }
  .icon-btn:hover,
  .menu-btn:hover {
    background: hsl(var(--foreground) / 0.07);
    color: hsl(var(--foreground));
  }
  .icon-btn:active,
  .menu-btn:active { scale: 0.94; }
  .menu-btn:focus-visible,
  .icon-btn:focus-visible {
    outline: 2px solid hsl(var(--ring) / 0.75);
    outline-offset: 2px;
  }
  .chevron {
    display: flex;
    align-items: center;
    justify-content: center;
    color: currentColor;
    transition: transform var(--ds-duration-fast) var(--ds-ease-out);
    flex-shrink: 0;
  }
  .chevron.open { transform: rotate(180deg); }
  .identity-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    min-width: 0;
    width: 100%;
    padding: 0 2px;
  }
  .logo-label {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--font-heading);
    font-size: 15px;
    font-weight: 500;
    line-height: 1.35;
    letter-spacing: -0.01em;
    color: hsl(var(--foreground));
    text-align: left;
  }
  .project-meta {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-start;
    gap: 6px;
    width: 100%;
    min-width: 0;
    padding: 0 2px;
  }
  .project-scope {
    max-width: 100%;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: hsl(var(--muted-foreground));
    font-size: 11px;
    font-weight: 500;
    line-height: 1.4;
    text-align: left;
    letter-spacing: 0.01em;
  }
  .status-line {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex: 0 0 auto;
    padding: 4px 7px 3px;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-pill);
    color: hsl(var(--muted-foreground));
    background: hsl(var(--card) / 0.55);
    font-family: var(--font-mono);
    font-size: 9.5px;
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    transition:
      color var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease,
      background-color var(--ds-duration-fast) ease;
  }
  .status-dot {
    width: 5px;
    height: 5px;
    border-radius: 999px;
    background: hsl(var(--muted-foreground));
    flex-shrink: 0;
  }
  .status-saved {
    color: hsl(var(--success));
    border-color: hsl(var(--success) / 0.3);
    background: hsl(var(--success) / 0.07);
  }
  .status-saved .status-dot { background: hsl(var(--success)); }
  .status-saving {
    color: hsl(var(--accent));
    border-color: hsl(var(--accent) / 0.3);
    background: hsl(var(--accent) / 0.07);
  }
  .status-saving .status-dot {
    background: hsl(var(--accent));
    animation: status-pulse 1s ease-in-out infinite;
  }
  .status-error {
    color: hsl(var(--destructive));
    border-color: hsl(var(--destructive) / 0.35);
    background: hsl(var(--destructive) / 0.08);
  }
  .status-error .status-dot { background: hsl(var(--destructive)); }
  .dropdown-menu {
    position: absolute;
    left: 8px;
    top: calc(100% - 2px);
    width: 212px;
    max-width: calc(100vw - 16px);
    box-sizing: border-box;
    background: hsl(var(--bg-elevated) / 0.94);
    backdrop-filter: blur(var(--ds-blur-glass));
    -webkit-backdrop-filter: blur(var(--ds-blur-glass));
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    box-shadow: var(--shadow-elevated);
    padding: 5px;
    z-index: 100;
    display: flex;
    flex-direction: column;
    gap: 1px;
    transform-origin: top left;
  }
  .dropdown-header {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: 4px 8px 7px;
    margin-bottom: 3px;
    border-bottom: 1px solid hsl(var(--border));
  }
  .dropdown-eyebrow {
    font-family: var(--font-mono);
    font-size: 9.5px;
    font-weight: 500;
    line-height: 1.2;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: hsl(var(--muted-foreground));
  }
  .dropdown-project-name {
    font-family: var(--font-sans);
    font-size: 12.5px;
    font-weight: 600;
    line-height: 1.35;
    letter-spacing: -0.01em;
    color: hsl(var(--foreground));
    overflow-wrap: anywhere;
  }
  .dropdown-item {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 32px;
    box-sizing: border-box;
    padding: 0 8px;
    background: transparent;
    border: none;
    color: hsl(var(--foreground));
    font-family: var(--font-sans);
    font-size: 13px;
    font-weight: 500;
    line-height: 1;
    letter-spacing: -0.005em;
    cursor: pointer;
    border-radius: var(--ds-radius-md);
    width: 100%;
    text-align: left;
    transition:
      background-color var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }
  .dropdown-item:hover,
  .dropdown-item:focus-visible {
    background: hsl(var(--foreground) / 0.06);
    color: hsl(var(--foreground));
  }
  .dropdown-item:focus-visible {
    outline: 2px solid hsl(var(--ring) / 0.75);
    outline-offset: -2px;
  }
  .dropdown-item:active { scale: 0.985; }
  .dropdown-item svg {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    color: hsl(var(--muted-foreground));
    transition: color var(--ds-duration-fast) ease;
  }
  .dropdown-item:hover svg,
  .dropdown-item:focus-visible svg {
    color: hsl(var(--foreground));
  }
  .dropdown-divider {
    height: 1px;
    background: hsl(var(--border));
    margin: 4px 6px;
  }
  .toolbar-divider {
    width: 100%;
    height: 1px;
    background: hsl(var(--border));
    margin: 0;
    flex-shrink: 0;
  }
  .toolbox-host {
    flex: 1;
    width: 100%;
    padding: 4px 0;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-width: thin;
    scrollbar-color: hsl(var(--border)) transparent;
  }
  .toolbox-host::-webkit-scrollbar { width: 4px; }
  .toolbox-host::-webkit-scrollbar-track { background: transparent; }
  .toolbox-host::-webkit-scrollbar-thumb {
    background: hsl(var(--border));
    border-radius: var(--ds-radius-pill);
  }
  .toolbox-host::-webkit-scrollbar-thumb:hover {
    background: hsl(var(--border-strong));
  }
  @keyframes status-pulse { 50% { opacity: 0.35; } }

  @media (max-width: 760px) {
    .left-toolbar {
      width: 100%;
      height: auto;
      min-height: 116px;
      border-right: 0;
      border-bottom: 1px solid hsl(var(--border));
    }
    .toolbar-header { padding: 10px 12px 8px; }
    .brand-row { max-width: 100%; }
    .identity-row { padding: 0; }
    .project-meta { flex-direction: row; align-items: center; flex-wrap: wrap; gap: 6px; padding: 0; }
    .logo-label { max-width: min(48vw, 220px); }
    .toolbar-divider { display: none; }
    .toolbox-host { height: 64px; flex: none; padding: 4px 12px; }
  }
</style>
