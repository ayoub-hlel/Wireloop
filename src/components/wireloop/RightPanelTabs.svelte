<script lang="ts">
  import VerticalComponentContainer from './VerticalComponentContainer.svelte';
  import Simulator from './home/Simulator.svelte';
  import Step from './home/Steps.svelte';
  import Debug from './arduino/Debug.svelte';
  import Message from './arduino/Message.svelte';
  import CodeEditor from './home/CodeEditor.svelte';
  import codeStore from '../../stores/code.store';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import { workspaceToXML } from '../../core/blockly/helpers/workspace.helper';
  import { tooltip } from '$lib/tooltip';
  type TabId = 'emulator' | 'code' | 'upload';
  const initialView = get(page).url.searchParams.get('view');
  let activeTab = $state<TabId>(initialView === 'code' ? 'code' : 'emulator');
  // --- Download logic (ported from download/+page.svelte) ---
  function downloadIno() {
    const code = get(codeStore).code || '';
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    saveAs(blob, "arduino_workflow_builder_code.ino");
  }
  function downloadProject() {
    const blob = new Blob([workspaceToXML() || ''], {
      type: "application/xml;charset=utf-8",
    });
    saveAs(blob, "arduino_workflow_builder_project.xml");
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
  function tabClass(tab: TabId) {
    return activeTab === tab ? 'tab-btn wl-segment active' : 'tab-btn wl-segment';
  }
</script>

{#snippet downloadActions()}
  <button
    use:tooltip={{ position: "bottom", theme: "nav-tooltip" }}
    title="Download .ino code"
    aria-label="Download Arduino code"
    onclick={downloadIno}
    class="wl-btn wl-btn-subtle wl-btn-icon panel-action"
  >
    <i class="fa fa-download" aria-hidden="true"></i>
  </button>
  <button
    use:tooltip={{ position: "bottom", theme: "nav-tooltip" }}
    title="Download project file"
    aria-label="Download project file"
    onclick={downloadProject}
    class="wl-btn wl-btn-subtle wl-btn-icon panel-action"
  >
    <i class="fa fa-file-archive-o" aria-hidden="true"></i>
  </button>
{/snippet}

<div class="panel-layout">
  {#if activeTab === 'emulator'}
    <header class="panel-header">
      <div class="panel-heading">
        <span class="panel-icon" aria-hidden="true"><i class="fa fa-microchip"></i></span>
        <div class="panel-heading-text">
          <span class="panel-title">Emulator</span>
          <span class="panel-meta">Live circuit</span>
        </div>
      </div>
      <div class="panel-actions">
        {@render downloadActions()}
      </div>
    </header>
  {/if}

  <!-- Tab Content Area -->
  <div class="tab-content" role="tabpanel" id="studio-panel-{activeTab}" aria-labelledby="studio-tab-{activeTab}" tabindex="0">
    {#if activeTab === 'emulator'}
      <VerticalComponentContainer>
        {#snippet top()}
          <div class="slot-wrapper">
            <Simulator />
          </div>
        {/snippet}
        {#snippet bottom()}
          <div class="slot-wrapper">
            <Step />
          </div>
        {/snippet}
      </VerticalComponentContainer>
    {:else if activeTab === 'code'}
      <CodeEditor {downloadActions} />
    {:else if activeTab === 'upload'}
      <div class="upload-pane h-full overflow-y-auto flex flex-col">
        <Message />
        <Debug />
      </div>
    {/if}
  </div>

  <!-- Tab Bar -->
  <div class="tab-bar">
    <div class="tab-nav wl-segmented" role="tablist" aria-label="Studio views">
      <button id="studio-tab-emulator" role="tab" aria-selected={activeTab === 'emulator'} aria-controls="studio-panel-emulator" class={tabClass('emulator')} onclick={() => activeTab = 'emulator'}>
        <i class="fa fa-microchip" aria-hidden="true"></i>
        <span>Emulator</span>
      </button>
      <button id="studio-tab-code" role="tab" aria-selected={activeTab === 'code'} aria-controls="studio-panel-code" class={tabClass('code')} onclick={() => activeTab = 'code'}>
        <i class="fa fa-code" aria-hidden="true"></i>
        <span>Code</span>
      </button>
      <button id="studio-tab-upload" role="tab" aria-selected={activeTab === 'upload'} aria-controls="studio-panel-upload" class={tabClass('upload')} onclick={() => activeTab = 'upload'}>
        <i class="fa fa-upload" aria-hidden="true"></i>
        <span>Upload</span>
      </button>
    </div>
  </div>
</div>

<style>
  .panel-layout {
    display: flex;
    flex-direction: column;
    height: 100%;
    position: relative;
    min-width: 0;
    background: hsl(var(--card));
  }
  .panel-header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    min-height: 2.875rem;
    padding: 0.4rem 0.75rem 0.4rem 0.875rem;
    border-bottom: 1px solid hsl(var(--border));
    background: hsl(var(--bg-surface) / 0.78);
    backdrop-filter: blur(var(--ds-blur-glass));
    -webkit-backdrop-filter: blur(var(--ds-blur-glass));
  }
  .panel-heading {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    min-width: 0;
  }
  .panel-icon {
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: var(--ds-radius-md);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card) / 0.65);
    color: hsl(var(--accent));
    font-size: 0.75rem;
    flex-shrink: 0;
  }
  .panel-heading-text {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    min-width: 0;
  }
  .panel-title {
    font-family: var(--font-heading);
    font-size: 0.875rem;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: hsl(var(--foreground));
    white-space: nowrap;
  }
  .panel-meta {
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    letter-spacing: 0.03em;
    color: hsl(var(--muted-foreground));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .panel-actions {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    flex-shrink: 0;
  }
  .panel-action {
    width: 2rem;
    height: 2rem;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card) / 0.6);
    color: hsl(var(--foreground));
    font-size: 0.75rem;
    transition:
      background var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease;
  }
  .panel-action:hover {
    background: hsl(var(--foreground) / 0.07);
    border-color: hsl(var(--border-strong));
  }
  .tab-content {
    flex: 1;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
    position: relative;
    display: flex;
    flex-direction: column;
    background: hsl(var(--background));
  }
  .slot-wrapper {
    height: 100%;
    width: 100%;
    overflow: hidden;
  }
  .upload-pane {
    background: hsl(var(--background));
  }
  .tab-bar {
    flex-shrink: 0;
    border-top: 1px solid hsl(var(--border));
    background: hsl(var(--card) / 0.78);
    backdrop-filter: blur(var(--ds-blur-glass));
    -webkit-backdrop-filter: blur(var(--ds-blur-glass));
    padding: 0.5rem 0.75rem;
  }
  .tab-nav {
    display: flex;
    width: 100%;
    border-radius: var(--ds-radius-pill);
  }
  .tab-btn {
    flex: 1;
    min-width: 0;
    height: 2.125rem;
    padding: 0 0.5rem;
    font-size: 13px;
    gap: 0.4rem;
    border-radius: var(--ds-radius-pill);
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      box-shadow var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }
  .tab-btn:active {
    scale: 0.98;
  }
  .tab-btn i {
    font-size: 0.75rem;
    opacity: 0.75;
    transition: color var(--ds-duration-fast) ease, opacity var(--ds-duration-fast) ease;
  }
  .tab-btn[aria-selected="true"] {
    font-weight: 600;
    color: hsl(var(--foreground));
  }
  .tab-btn[aria-selected="true"] i {
    color: hsl(var(--accent));
    opacity: 1;
  }
  .tab-btn:not([aria-selected="true"]):hover i {
    opacity: 1;
  }
  .tab-btn span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  @media (max-width: 400px) {
    .panel-meta {
      display: none;
    }
    .tab-bar {
      padding: 0.4rem 0.5rem;
    }
  }
</style>
