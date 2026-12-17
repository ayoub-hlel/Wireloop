<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import authStore from "../../../stores/auth.store";
  import projectStore from "../../../stores/project.store";
  import { getApiClient } from "../../../stores/api.client";
import { onErrorMessage, onSuccess } from "../../../help/alerts";
import { workspaceToXML } from "../../../core/blockly/helpers/workspace.helper";
import codeStore from "../../../stores/code.store";
import type { Project } from "../../../types/models";
import ArrowLeft from '@lucide/svelte/icons/arrow-left';
import Sun from '@lucide/svelte/icons/sun';
import Moon from '@lucide/svelte/icons/moon';
import FolderOpen from '@lucide/svelte/icons/folder-open';
import Settings from '@lucide/svelte/icons/settings';
import Cpu from '@lucide/svelte/icons/cpu';
import Share2 from '@lucide/svelte/icons/share-2';
import Download from '@lucide/svelte/icons/download';
import Code from '@lucide/svelte/icons/code';
import ExternalLink from '@lucide/svelte/icons/external-link';
import Check from '@lucide/svelte/icons/check';
import { setTheme as applyTheme, getTheme } from "$lib/theme";

  let projectName = $state("");
  let projectDescription = $state("");
  let canSave = $state(true);
  let code = $state("");
  let projectId = $state("");

  // Saved baseline + inline save feedback
  let savedName = $state("");
  let savedDescription = $state("");
  let saveFeedback = $state(false);
  let saveTimer: ReturnType<typeof setTimeout> | null = null;

  // Sharing (personal projects only)
  let collaborators = $state<Array<{ userId: string; name: string; role: string }>>([]);
  let shareEmail = $state("");
  let shareRole = $state<'view' | 'edit'>('view');

  let theme = $state<"light" | "dark">("light");

  onMount(() => {
    theme = getTheme();
  });

  function onThemeChange(value: string) {
    theme = value === "dark" ? "dark" : "light";
    applyTheme(theme);
  }

  const unSubProjectStore = projectStore.subscribe((projectInfo) => {
    if (projectInfo.project) {
      projectName = projectInfo.project.name;
      projectDescription = projectInfo.project.description ?? '';
      projectId = projectInfo.projectId ?? '';
      savedName = projectInfo.project.name;
      savedDescription = projectInfo.project.description ?? '';
      loadCollaborators();
    }
  });

  const unsubCodeStore = codeStore.subscribe((newCode) => { code = newCode.code; });

  onDestroy(() => {
    unSubProjectStore();
    unsubCodeStore();
    if (saveTimer) clearTimeout(saveTimer);
  });

  async function loadCollaborators() {
    if (!projectId) return;
    try {
      const proj = $projectStore.project as Record<string, unknown> | null;
      if (proj?.orgId) { collaborators = []; return; } // org projects: sharing disabled
      collaborators = (await getApiClient().query('projects:getSharedMembers', { projectId })) as Array<{ userId: string; name: string; role: string }>;
    } catch { /* non-fatal */ }
  }

  async function saveFile() {
    if (!canSave || !projectId) return;
    canSave = false;
    try {
      const projectToSave = { ...($projectStore.project as object), name: projectName, description: projectDescription };
      await getApiClient().mutation('projects:updateProject', { projectId, name: projectName, description: projectDescription });
      const xml = workspaceToXML() || '';
      await getApiClient().mutation('projects:saveProjectFile', { projectId, userId: $authStore.uid, content: xml, filename: `${projectId}.xml` });
      projectStore.set({ projectId, project: projectToSave as unknown as Project });
      savedName = projectName;
      savedDescription = projectDescription;
      saveFeedback = true;
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => { saveFeedback = false; saveTimer = null; }, 2600);
      onSuccess("Project saved");
      canSave = true;
    } catch {
      onErrorMessage("Please try again");
      canSave = true;
    }
  }

  async function share() {
    if (!shareEmail.trim()) return;
    try {
      await getApiClient().mutation('project:share', { projectId, email: shareEmail.trim(), role: shareRole });
      onSuccess(`Invited ${shareEmail}`);
      shareEmail = '';
      loadCollaborators();
    } catch (e) { onErrorMessage("Could not share", e); }
  }

  async function unshare(userId: string) {
    try {
      await getApiClient().mutation('project:unshare', { projectId, userId });
      collaborators = collaborators.filter(c => c.userId !== userId);
    } catch (e) { onErrorMessage("Could not remove", e); }
  }

  function saveAs(blob: Blob, filename: string) {
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(link.href);
  }

  function downloadCode() {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    saveAs(blob, "arduino_workflow_builder_code.ino");
  }

  function downloadProject() {
    const blob = new Blob([workspaceToXML() || ''], { type: "application/xml;charset=utf-8" });
    saveAs(blob, "arduino_workflow_builder_project.xml");
  }

  // ponytail: models.ts Project is incomplete (no orgId, different boardType enum);
  // the DB row has more fields, so cast for settings access.
  let project = $derived($projectStore.project as Record<string, unknown> | null);
  let isPersonal = $derived(!project?.orgId);
  let hasProject = $derived(!!project && !!projectId);
  let isDirty = $derived(hasProject && (projectName !== savedName || projectDescription !== savedDescription));
</script>

<svelte:head>
  <title>Wireloop - Project Settings</title>
</svelte:head>

<div class="wl-page wl-page-ambient settings-page">
  <nav class="wl-nav-wrap" aria-label="Primary">
    <div class="wl-nav-pill">
      <a href="/projects" class="wl-brand" aria-label="Wireloop home">
        <img src="/LOGO.svg" alt="" class="wl-brand-img" />
        <span class="wl-wordmark">Wireloop</span>
        <span class="badge-halo badge-sm"><span class="badge-halo-in">Beta</span></span>
      </a>
      <div class="wl-nav-right">
        <a
          href="https://github.com/ayoub-hlel/Wireloop"
          target="_blank"
          rel="noopener noreferrer"
          class="wl-icon-link"
          aria-label="GitHub"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" /></svg>
        </a>
        <div class="wl-theme-switch" role="group" aria-label="Theme">
          <button
            class="wl-theme-seg"
            class:active={theme === 'light'}
            onclick={() => onThemeChange('light')}
            aria-label="Light theme"
            aria-pressed={theme === 'light'}
          >
            <Sun size={12} strokeWidth={2} />
          </button>
          <button
            class="wl-theme-seg"
            class:active={theme === 'dark'}
            onclick={() => onThemeChange('dark')}
            aria-label="Dark theme"
            aria-pressed={theme === 'dark'}
          >
            <Moon size={12} strokeWidth={2} />
          </button>
        </div>
        <a href="/" class="wl-btn wl-btn-ghost wl-btn-sm">Home</a>
      </div>
    </div>
  </nav>

  <div class="settings-main">
    <header class="settings-header wl-animate-rise">
      <a href="/projects" class="wl-btn wl-btn-ghost wl-btn-sm back-btn" aria-label="Back to projects">
        <ArrowLeft size={14} />
        <span>Projects</span>
      </a>
      <div class="header-row">
        <div class="header-copy">
          <p class="wl-eyebrow">Project</p>
          <h1 class="wl-h1">{hasProject ? (projectName || "Untitled project") : "Project settings"}</h1>
          <p class="wl-subtitle">Manage general details, circuit defaults, sharing, and exports for this project.</p>
        </div>
        <div class="header-actions">
          <a
            href={projectId ? `/studio?projectid=${encodeURIComponent(projectId)}` : '/studio'}
            class="wl-btn wl-btn-ghost wl-btn-sm"
          >
            <ExternalLink size={14} />
            <span>Open in Studio</span>
          </a>
          <button
            type="button"
            class="wl-btn wl-btn-primary wl-btn-sm"
            disabled={!canSave || !projectId || !isDirty}
            onclick={saveFile}
          >
            {canSave ? 'Save changes' : 'Saving…'}
          </button>
        </div>
      </div>
    </header>

    {#if saveFeedback}
      <div class="wl-alert wl-alert-success save-feedback wl-animate-fade" role="status">
        <Check size={15} />
        <span>Saved</span>
      </div>
    {/if}

    {#if !hasProject}
      <section class="wl-alert wl-alert-info empty-state wl-animate-rise" aria-live="polite">
        <span class="empty-mark" aria-hidden="true"><FolderOpen size={20} strokeWidth={1.75} /></span>
        <div class="empty-copy">
          <p class="wl-eyebrow">No project loaded</p>
          <h2 class="wl-title empty-title">Open a project to edit its settings</h2>
          <p class="wl-help">Pick a project from your dashboard or open Studio to get started. Fields stay disabled until a project is loaded.</p>
          <div class="empty-actions">
            <a href="/projects" class="wl-btn wl-btn-ghost wl-btn-sm">Back to projects</a>
            <a href="/studio" class="wl-btn wl-btn-primary wl-btn-sm">
              <span>Open Studio</span>
              <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </section>
    {/if}

    <div class="settings-content">
      <!-- General -->
      <section class="wl-panel settings-panel wl-animate-rise">
        <div class="section-head">
          <span class="section-icon"><Settings size={16} /></span>
          <div>
            <h2 class="wl-h2 section-title">General</h2>
            <p class="wl-caption">Name and description shown in your project library.</p>
          </div>
        </div>
        <div class="wl-divider"></div>
        <div class="section-body">
          <div class="wl-field">
            <label class="wl-label" for="project-name">Name</label>
            <input class="wl-input" id="project-name" bind:value={projectName} disabled={!hasProject} />
          </div>
          <div class="wl-field">
            <label class="wl-label" for="project-desc">Description</label>
            <input class="wl-input" id="project-desc" bind:value={projectDescription} disabled={!hasProject} />
          </div>
        </div>
      </section>

      <!-- Circuit settings (absorbs the old circuit-settings route) -->
      <section class="wl-panel settings-panel wl-animate-rise">
        <div class="section-head">
          <span class="section-icon"><Cpu size={16} /></span>
          <div>
            <h2 class="wl-h2 section-title">Circuit</h2>
            <p class="wl-caption">Default board for simulation and uploads.</p>
          </div>
        </div>
        <div class="wl-divider"></div>
        <div class="section-body">
          {#if project}
            <div class="wl-field">
              <label class="wl-label" for="board-type">Board Type</label>
              <select id="board-type" bind:value={project.boardType} class="wl-input select-input">
                <option value="uno">Arduino Uno</option>
                <option value="nano">Arduino Nano</option>
                <option value="mega">Arduino Mega</option>
              </select>
            </div>
          {:else}
            <p class="wl-help">Load a project to edit circuit settings.</p>
          {/if}
        </div>
      </section>

      <!-- Sharing (personal only) -->
      {#if isPersonal}
        <section class="wl-panel settings-panel wl-animate-rise">
          <div class="section-head">
            <span class="section-icon"><Share2 size={16} /></span>
            <div>
              <h2 class="wl-h2 section-title">Sharing</h2>
              <p class="wl-caption">Invite people to view or edit this personal project.</p>
            </div>
          </div>
          <div class="wl-divider"></div>
          <div class="section-body">
            {#if collaborators.length > 0}
              <div class="share-list">
                {#each collaborators as c (c.userId)}
                  <div class="share-row">
                    <span class="share-name">{c.name}</span>
                    <span class="wl-chip">{c.role === 'edit' ? 'Editor' : 'Viewer'}</span>
                    <button type="button" class="share-remove" onclick={() => unshare(c.userId)}>Remove</button>
                  </div>
                {/each}
              </div>
            {:else}
              <p class="wl-help">No collaborators yet.</p>
            {/if}
            <div class="share-add">
              <input class="wl-input" bind:value={shareEmail} placeholder="colleague@example.com" aria-label="Collaborator email" disabled={!hasProject} />
              <select bind:value={shareRole} class="wl-input select-input share-role-select" aria-label="Collaborator role" disabled={!hasProject}>
                <option value="view">Viewer</option>
                <option value="edit">Editor</option>
              </select>
              <button class="wl-btn wl-btn-primary wl-btn-sm" onclick={share} disabled={!hasProject}>Invite</button>
            </div>
          </div>
        </section>
      {/if}

      <!-- Export -->
      <section class="wl-panel settings-panel wl-animate-rise">
        <div class="section-head">
          <span class="section-icon"><Download size={16} /></span>
          <div>
            <h2 class="wl-h2 section-title">Export</h2>
            <p class="wl-caption">Download the project file or the generated Arduino sketch.</p>
          </div>
        </div>
        <div class="wl-divider"></div>
        <div class="section-body export-actions">
          <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm" onclick={downloadProject} disabled={!hasProject}>
            <Download size={14} />
            <span>Download project</span>
          </button>
          <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm" onclick={downloadCode} disabled={!hasProject}>
            <Code size={14} />
            <span>Download code</span>
          </button>
        </div>
      </section>
    </div>
  </div>
</div>

<style>
  .settings-main {
    width: min(100% - 2rem, 720px);
    margin: 0 auto;
    padding: 6.25rem 0 4rem;
  }

  .settings-header {
    margin-bottom: 1.5rem;
  }

  .back-btn {
    margin-bottom: 1.25rem;
  }

  .header-row {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .header-copy {
    min-width: 0;
    flex: 1 1 320px;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .save-feedback {
    margin-bottom: 1rem;
  }

  .empty-state {
    margin-bottom: 1rem;
    align-items: flex-start;
    gap: 1rem;
    padding: 1.25rem;
  }

  .empty-mark {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    flex-shrink: 0;
    border-radius: var(--ds-radius-lg);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--foreground) / 0.05);
    color: hsl(var(--foreground));
  }

  .empty-copy {
    min-width: 0;
    flex: 1;
  }

  .empty-title {
    margin: 0.2rem 0 0.25rem;
    font-size: 1rem;
    font-weight: 500;
    color: hsl(var(--foreground));
    letter-spacing: -0.01em;
  }

  .empty-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.875rem;
  }

  .settings-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .settings-panel {
    overflow: hidden;
  }

  .section-head {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 1.125rem 1.25rem;
  }

  .section-icon {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    flex-shrink: 0;
    border-radius: 999px;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--foreground) / 0.04);
    color: hsl(var(--muted-foreground));
  }

  .section-title {
    margin: 0;
  }

  .section-head .wl-caption {
    margin-top: 0.125rem;
  }

  .section-body {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.25rem;
  }

  .select-input {
    padding-right: 2rem;
    cursor: pointer;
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
    padding: 0.625rem 0.75rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--card) / 0.35);
  }

  .share-name {
    flex: 1;
    min-width: 0;
    font-size: 0.875rem;
    font-weight: 500;
    color: hsl(var(--foreground));
    overflow-wrap: anywhere;
  }

  .share-remove {
    height: 2rem;
    padding: 0 0.75rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    font-size: 0.8125rem;
    font-weight: 500;
    cursor: pointer;
    transition: color var(--ds-duration-fast) ease, background var(--ds-duration-fast) ease;
  }

  .share-remove:hover {
    color: hsl(var(--destructive));
    background: hsl(var(--destructive) / 0.08);
  }

  .share-add {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .share-add :global(.wl-input) {
    flex: 1 1 200px;
    min-width: 0;
  }

  .share-add .share-role-select {
    flex: 0 0 auto;
    width: auto;
    min-width: 110px;
  }

  .export-actions {
    flex-direction: row;
    flex-wrap: wrap;
  }

  @media (max-width: 640px) {
    .settings-main {
      width: min(100% - 1.5rem, 720px);
      padding: 5.25rem 0 3rem;
    }

    .header-row {
      align-items: flex-start;
    }

    .share-add {
      flex-direction: column;
      align-items: stretch;
    }

    .share-add :global(.wl-input),
    .share-add .share-role-select {
      width: 100%;
      flex: 1 1 auto;
    }
  }
</style>
