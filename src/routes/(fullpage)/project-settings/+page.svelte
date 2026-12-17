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

  function getInitials(name: string): string {
    return name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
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

  <main class="settings-main">
    {#if !hasProject}
      <div class="empty-header wl-animate-rise">
        <a href="/projects" class="wl-btn wl-btn-ghost wl-btn-sm" aria-label="Back to projects">
          <ArrowLeft size={14} />
          <span>Projects</span>
        </a>
      </div>

      <section class="empty-state wl-animate-rise" aria-live="polite">
        <p class="header-kicker">Project settings</p>
        <h1 class="wl-h1 empty-title">No project open</h1>
        <p class="wl-subtitle empty-desc">Open a project from your dashboard or start one in Studio to edit its settings.</p>
        <div class="empty-actions">
          <a href="/studio" class="wl-btn wl-btn-primary wl-btn-sm">
            <ExternalLink size={14} />
            <span>Open Studio</span>
          </a>
        </div>
      </section>
    {:else}
      <header class="settings-header wl-animate-rise">
        <a href="/projects" class="wl-btn wl-btn-ghost wl-btn-sm back-btn" aria-label="Back to projects">
          <ArrowLeft size={14} />
          <span>Projects</span>
        </a>
        <div class="header-row">
          <div class="header-copy">
            <p class="header-kicker">Project settings</p>
            <h1 class="wl-h1">{projectName || "Untitled project"}</h1>
          </div>
          <div class="header-actions">
            {#if saveFeedback}
              <span class="save-feedback wl-animate-fade" role="status">
                <Check size={14} />
                <span>Saved</span>
              </span>
            {/if}
            <a
              href={`/studio?projectid=${encodeURIComponent(projectId)}`}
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

      <section class="wl-panel settings-panel wl-animate-rise" aria-label="Project settings">
        <!-- General -->
        <div class="panel-group">
          <h2 class="group-label">General</h2>
          <div class="setting-row">
            <label class="row-label" for="project-name">Name</label>
            <div class="row-control">
              <input class="wl-input" id="project-name" bind:value={projectName} disabled={!hasProject} />
            </div>
          </div>
          <div class="wl-divider"></div>
          <div class="setting-row">
            <label class="row-label" for="project-desc">Description</label>
            <div class="row-control">
              <input class="wl-input" id="project-desc" bind:value={projectDescription} placeholder="Optional description" disabled={!hasProject} />
            </div>
          </div>
        </div>

        <div class="wl-divider"></div>

        <!-- Circuit settings (absorbs the old circuit-settings route) -->
        <div class="panel-group">
          <h2 class="group-label">Circuit</h2>
          <div class="setting-row">
            <label class="row-label" for="board-type">Board type</label>
            <div class="row-control">
              {#if project}
                <select id="board-type" bind:value={project.boardType} class="wl-input select-input">
                  <option value="uno">Arduino Uno</option>
                  <option value="nano">Arduino Nano</option>
                  <option value="mega">Arduino Mega</option>
                </select>
              {:else}
                <p class="wl-help">Load a project to edit circuit settings.</p>
              {/if}
            </div>
          </div>
        </div>

        <!-- Sharing (personal only) -->
        {#if isPersonal}
          <div class="wl-divider"></div>
          <div class="panel-group">
            <h2 class="group-label">Sharing</h2>
            {#if collaborators.length > 0}
              {#each collaborators as c (c.userId)}
                <div class="setting-row member-row">
                  <div class="member-info">
                    <span class="wl-avatar member-avatar" aria-hidden="true">{getInitials(c.name)}</span>
                    <span class="member-name">{c.name}</span>
                  </div>
                  <div class="row-control">
                    <span class="wl-chip">{c.role === 'edit' ? 'Editor' : 'Viewer'}</span>
                    <button type="button" class="row-text-btn" onclick={() => unshare(c.userId)}>Remove</button>
                  </div>
                </div>
                <div class="wl-divider"></div>
              {/each}
            {:else}
              <div class="setting-row">
                <span class="row-label">Collaborators</span>
                <p class="wl-help row-empty">No collaborators yet.</p>
              </div>
              <div class="wl-divider"></div>
            {/if}
            <div class="setting-row invite-row">
              <label class="row-label" for="share-email">Invite people</label>
              <div class="invite-control">
                <input id="share-email" class="wl-input invite-email" bind:value={shareEmail} placeholder="colleague@example.com" aria-label="Collaborator email" disabled={!hasProject} />
                <select bind:value={shareRole} class="wl-input select-input invite-role" aria-label="Collaborator role" disabled={!hasProject}>
                  <option value="view">Viewer</option>
                  <option value="edit">Editor</option>
                </select>
                <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm invite-btn" onclick={share} disabled={!hasProject}>Invite</button>
              </div>
            </div>
          </div>
        {/if}

        <div class="wl-divider"></div>

        <!-- Export -->
        <div class="panel-group">
          <h2 class="group-label">Export</h2>
          <div class="setting-row">
            <span class="row-label">Files</span>
            <div class="row-control export-actions">
              <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm" onclick={downloadProject} disabled={!hasProject}>
                <Download size={14} />
                <span>Download project</span>
              </button>
              <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm" onclick={downloadCode} disabled={!hasProject}>
                <Code size={14} />
                <span>Download code</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    {/if}
  </main>
</div>
<style>
  .settings-main {
    width: min(100% - 2rem, 680px);
    margin: 0 auto;
    padding: 6.25rem 0 4rem;
  }

  .settings-header {
    margin-bottom: 1.5rem;
  }

  .back-btn {
    margin-bottom: 1.25rem;
  }

  .empty-header {
    margin-bottom: 1rem;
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
    flex: 1 1 280px;
  }

  .header-kicker {
    margin: 0 0 0.375rem;
    font-size: 13px;
    line-height: 1.4;
    color: hsl(var(--muted-foreground));
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .save-feedback {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    height: 2rem;
    padding: 0 0.5rem;
    color: hsl(var(--success));
    font-size: 13px;
    font-weight: 500;
    line-height: 1;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 4.5rem 1rem 0;
  }

  .empty-title {
    margin: 0;
  }

  .empty-desc {
    margin: 0.625rem 0 0;
    max-width: 38ch;
  }

  .empty-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
    margin-top: 1.5rem;
  }

  .settings-panel {
    overflow: hidden;
  }

  .panel-group {
    display: flex;
    flex-direction: column;
  }

  .group-label {
    margin: 0;
    padding: 1rem 1.25rem 0.25rem;
    font-family: var(--font-sans);
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1.4;
    color: hsl(var(--muted-foreground));
  }

  .setting-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    min-height: 44px;
    padding: 0.625rem 1.25rem;
  }

  .row-label {
    flex: 0 0 132px;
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
    flex-wrap: wrap;
  }

  .row-control .wl-input {
    flex: 1;
    min-width: 0;
  }

  .row-empty {
    flex: 1;
    min-width: 0;
  }

  .select-input {
    padding-right: 2rem;
    cursor: pointer;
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

  .member-name {
    min-width: 0;
    font-size: 13.5px;
    font-weight: 500;
    color: hsl(var(--foreground));
    overflow-wrap: anywhere;
  }

  .member-row .row-control {
    flex: 0 0 auto;
    flex-wrap: nowrap;
  }

  .row-text-btn {
    height: 2rem;
    padding: 0 0.625rem;
    border: 0;
    border-radius: var(--ds-radius-pill);
    background: transparent;
    color: hsl(var(--muted-foreground));
    font-family: var(--font-sans);
    font-size: 13px;
    font-weight: 500;
    line-height: 1;
    cursor: pointer;
    transition:
      color var(--ds-duration-fast) ease,
      background var(--ds-duration-fast) ease;
  }

  .row-text-btn:hover {
    color: hsl(var(--destructive));
    background: hsl(var(--destructive) / 0.08);
  }

  .row-text-btn:active {
    background: hsl(var(--destructive) / 0.14);
  }

  .invite-row {
    align-items: flex-start;
  }

  .invite-row .row-label {
    padding-top: 0.6rem;
  }

  .invite-control {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .invite-email {
    flex: 1 1 180px;
    min-width: 0;
  }

  .invite-role {
    flex: 0 0 auto;
    width: auto;
    min-width: 104px;
  }

  .invite-btn {
    flex: 0 0 auto;
  }

  .export-actions {
    justify-content: flex-end;
  }

  @media (max-width: 560px) {
    .wl-nav-pill .badge-halo,
    .wl-nav-right .wl-icon-link {
      display: none;
    }
    .wl-nav-pill {
      padding-left: 0.75rem;
    }
  }
  @media (max-width: 600px) {
    .settings-main {
      width: min(100% - 1.5rem, 680px);
      padding: 5.25rem 0 3rem;
    }

    .header-row {
      align-items: flex-start;
    }

    .group-label {
      padding: 0.875rem 1rem 0.25rem;
    }

    .setting-row {
      flex-direction: column;
      align-items: stretch;
      gap: 0.5rem;
      padding: 0.75rem 1rem;
    }

    .row-label {
      flex: none;
    }

    .member-row {
      flex-direction: row;
      align-items: center;
      flex-wrap: wrap;
    }

    .member-info {
      flex: 1 1 100%;
    }

    .member-row .row-control {
      flex: 1 1 auto;
      justify-content: flex-end;
    }

    .invite-row .row-label {
      padding-top: 0;
    }

    .invite-email {
      flex: 1 1 100%;
    }

    .invite-control {
      width: 100%;
    }

    .export-actions {
      justify-content: flex-start;
    }

    .empty-state {
      padding: 3.5rem 0.5rem 0;
    }
  }
</style>
