<script lang="ts">
  import * as Popover from "$lib/components/ui/popover/index.js";
  import * as Command from "$lib/components/ui/command/index.js";
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import type { OrgInfo } from "../../../stores/org.store";

  type Props = {
    orgs?: OrgInfo[];
    selectedOrgId?: string | null;
    collapsed?: boolean;
    mobile?: boolean;
    onSelectOrg?: (orgId: string | null) => void;
    onCreateOrg?: () => void;
    onOpenOrgSettings?: () => void;
  };

  let {
    orgs = [] as OrgInfo[],
    selectedOrgId = $bindable(null as string | null),
    collapsed = false,
    mobile = false,
    onSelectOrg = () => {},
    onCreateOrg = () => {},
    onOpenOrgSettings = () => {},
  }: Props = $props();

  let open = $state(false);
  let search = $state("");

  let filtered = $derived(
    search
      ? orgs.filter(o => o.name.toLowerCase().includes(search.toLowerCase()))
      : orgs
  );

  let currentOrg = $derived(
    selectedOrgId ? orgs.find(o => o.id === selectedOrgId) : null
  );

  function selectOrg(orgId: string | null) {
    onSelectOrg(orgId);
    open = false;
    search = "";
  }

  function getInitials(name: string): string {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map(w => w[0])
      .join("")
      .toUpperCase();
  }
</script>

{#snippet orgTrigger({ props }: { props: Record<string, unknown> })}
  <Popover.Trigger
    {...props}
    type="button"
    role="combobox"
    aria-expanded={open}
    class="org-trigger"
  >
    {#if currentOrg}
      <span class="org-icon">{getInitials(currentOrg.name)}</span>
    {:else}
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="org-icon-svg"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
    {/if}
    <span class="org-name">{currentOrg ? currentOrg.name : 'Personal'}</span>
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="org-chevron"><path d="m6 9 6 6 6-6"/></svg>
  </Popover.Trigger>
{/snippet}

{#if mobile}
  <Dialog.Root open={open} onOpenChange={(value) => { open = value; if (!value) search = ""; }}>
    <Dialog.Trigger class="mobile-org-trigger" aria-label="Switch workspace">
      <span class="mobile-org-title">{currentOrg ? currentOrg.name : 'Personal'}</span>
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
    </Dialog.Trigger>
    <Dialog.Content class="mobile-org-sheet">
        <Dialog.Header>
          <Dialog.Title class="text-title font-medium">Switch workspace</Dialog.Title>
          <Dialog.Description class="wl-caption">Choose where your projects live.</Dialog.Description>
        </Dialog.Header>
        <div class="mobile-org-list">
          <button class="mobile-org-item" class:selected={selectedOrgId === null} onclick={() => selectOrg(null)}>
            <span class="mobile-org-item-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </span>
            <span>Personal</span>
            {#if selectedOrgId === null}<span class="mobile-org-check">✓</span>{/if}
          </button>
          {#each orgs as org (org.id)}
            <button class="mobile-org-item" class:selected={selectedOrgId === org.id} onclick={() => selectOrg(org.id)}>
              <span class="mobile-org-item-icon">{getInitials(org.name)}</span>
              <span class="mobile-org-name">{org.name}</span>
              {#if selectedOrgId === org.id}<span class="mobile-org-check">✓</span>{/if}
            </button>
          {/each}
        </div>
        <button class="mobile-org-create" onclick={() => { open = false; onCreateOrg(); }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
          <span>Create organization</span>
        </button>
        {#if currentOrg}
          <button class="mobile-org-create" onclick={() => { open = false; onOpenOrgSettings(); }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
            <span>Organization settings</span>
          </button>
        {/if}
    </Dialog.Content>
  </Dialog.Root>
{:else}

<div class="org-row" class:collapsed>
  <Popover.Root bind:open>
    <Tooltip.Root>
      <Tooltip.Trigger child={orgTrigger} />
      {#if collapsed}
        <Tooltip.Content side="right">{currentOrg ? currentOrg.name : 'Personal'}</Tooltip.Content>
      {/if}
    </Tooltip.Root>

  <Popover.Content class="w-[232px] p-0 org-popover">
    <Command.Root>
      <Command.Input bind:value={search} placeholder="Search organizations..." />
      <Command.List>
        <Command.Empty>No organizations found.</Command.Empty>
        <Command.Group>
          <Command.Item
            onSelect={() => selectOrg(null)}
            class={`org-item cursor-pointer ${selectedOrgId === null ? "selected-org" : ""}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mr-2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <span>Personal</span>
            {#if selectedOrgId === null}
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="ml-auto org-check"><path d="M20 6 9 17l-5-5"/></svg>
            {/if}
          </Command.Item>
        </Command.Group>
        <Command.Separator />
        <Command.Group heading="Organizations">
          {#each filtered as org (org.id)}
            <Command.Item
              onSelect={() => selectOrg(org.id)}
              class={`org-item cursor-pointer ${selectedOrgId === org.id ? "selected-org" : ""}`}
            >
              <span class="org-item-icon">
                {getInitials(org.name)}
              </span>
              <span class="truncate">{org.name}</span>
              {#if selectedOrgId === org.id}
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="ml-auto org-check"><path d="M20 6 9 17l-5-5"/></svg>
              {/if}
            </Command.Item>
          {/each}
        </Command.Group>
      </Command.List>
    </Command.Root>
    {#if currentOrg}
      <button
        class="org-create-btn org-settings-link"
        onclick={() => {
          open = false;
          onOpenOrgSettings();
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
        <span>Organization settings</span>
      </button>
    {/if}
    <button
      class="org-create-btn"
      onclick={() => {
        open = false;
        onCreateOrg();
      }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
      <span>Create organization</span>
    </button>
  </Popover.Content>
  </Popover.Root>

</div>
{/if}

<style>
  .org-row {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }

  :global(.org-popover) {
    background: hsl(var(--popover) / 0.9);
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-2xl);
    backdrop-filter: blur(22px) saturate(150%);
    -webkit-backdrop-filter: blur(22px) saturate(150%);
    box-shadow:
      0 1px 0 hsl(var(--background) / 0.35) inset,
      0 18px 48px hsl(0 0% 0% / 0.16);
    overflow: hidden;
  }

  :global(.org-popover [data-slot="command-input"]) {
    background: transparent;
  }
  :global(.org-popover [data-slot="command-input-wrapper"]) {
    padding: 0.5rem 0.5rem 0.25rem;
  }
  :global(.org-popover [data-slot="input-group"]) {
    height: 2.25rem !important;
    border-radius: var(--ds-radius-md) !important;
    border: 1px solid hsl(var(--border)) !important;
    background: hsl(var(--foreground) / 0.04) !important;
    box-shadow: none !important;
    outline: none !important;
    transition: border-color var(--ds-duration-fast) ease, box-shadow var(--ds-duration-fast) ease, background var(--ds-duration-fast) ease;
  }
  :global(.org-popover [data-slot="input-group"]:focus-within),
  :global(.org-popover [data-slot="input-group"]:has([data-slot="command-input"]:focus-visible)) {
    border-color: hsl(var(--border-strong)) !important;
    background: hsl(var(--foreground) / 0.06) !important;
    box-shadow: 0 0 0 3px hsl(var(--foreground) / 0.08) !important;
    outline: none !important;
  }
  :global(.org-popover [data-slot="command-input"]:focus),
  :global(.org-popover [data-slot="command-input"]:focus-visible) {
    outline: none !important;
    box-shadow: none !important;
    border: 0 !important;
  }
  :global(.org-popover input:focus-visible) {
    outline: none !important;
    box-shadow: none !important;
  }

  :global(.org-popover [data-slot="command-item"]) {
    border-radius: var(--ds-radius-md);
    padding: 0.45rem 0.5rem;
    font-size: 13px;
  }

  :global(.org-popover [data-slot="command-group"] [cmdk-group-heading]) {
    font-family: var(--font-mono);
    font-size: 10.5px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: hsl(var(--muted-foreground));
  }

  :global(.org-trigger) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex: 1;
    width: 100%;
    min-width: 0;
    height: var(--sb-item);
    padding: 0 0.5rem;
    border: 1px solid transparent;
    border-radius: 10px;
    background: transparent;
    color: hsl(var(--foreground) / 0.9);
    cursor: pointer;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: -0.005em;
    text-align: left;
    transition:
      background var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease;
  }

  :global(.org-row.collapsed .org-trigger) {
    justify-content: center;
    gap: 0;
    padding-inline: 0;
  }

  :global(.org-trigger:hover) {
    background-color: hsl(var(--foreground) / 0.05);
    border-color: hsl(var(--border));
    color: hsl(var(--foreground));
  }

  :global(.org-trigger:focus-visible) {
    outline: 2px solid hsl(var(--ring));
    outline-offset: -1px;
  }

  :global(.org-item) {
    cursor: pointer;
    border-radius: 8px;
    transition: background var(--ds-duration-fast) ease, color var(--ds-duration-fast) ease;
  }

  .org-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 7px;
    border: 1px solid hsl(var(--border));
    background-color: hsl(var(--foreground) / 0.06);
    font-size: 9.5px;
    font-weight: 600;
    letter-spacing: 0.02em;
    flex-shrink: 0;
    color: hsl(var(--foreground));
  }

  .org-icon-svg {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    color: hsl(var(--muted-foreground));
  }

  .org-item-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    margin-right: 0.5rem;
    border-radius: 5px;
    border: 1px solid hsl(var(--border));
    background-color: hsl(var(--foreground) / 0.06);
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.02em;
    flex-shrink: 0;
  }

  .org-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: opacity var(--ds-duration-fast) ease;
  }

  .org-row.collapsed {
    justify-content: center;
  }

  .org-row.collapsed .org-name {
    display: none;
  }

  .org-chevron {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
    opacity: 0.45;
    margin-left: auto;
    transition: opacity var(--ds-duration-fast) ease;
  }

  .org-row.collapsed .org-chevron {
    display: none;
  }

  .org-settings-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    border: 1px solid transparent;
    border-radius: 10px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    transition:
      color var(--ds-duration-fast) ease,
      background var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease;
  }

  .org-settings-btn:hover {
    color: hsl(var(--foreground));
    background-color: hsl(var(--foreground) / 0.05);
    border-color: hsl(var(--border));
  }

  .org-settings-btn:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: -1px;
  }

  :global(.mobile-org-trigger) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    width: 100%;
    min-width: 0;
    height: 2.5rem;
    padding: 0 0.75rem;
    border: 1px solid hsl(var(--border));
    border-radius: 999px;
    background: hsl(var(--card) / 0.4);
    color: hsl(var(--foreground));
    cursor: pointer;
    transition:
      background var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease;
  }

  :global(.mobile-org-trigger:hover) {
    background: hsl(var(--card) / 0.62);
    border-color: hsl(var(--border-strong));
  }

  :global(.mobile-org-trigger:focus-visible) {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  :global(.mobile-org-trigger svg) {
    flex-shrink: 0;
    color: hsl(var(--muted-foreground));
  }

  .mobile-org-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 14px;
    font-weight: 500;
    letter-spacing: -0.01em;
  }

  :global(.mobile-org-sheet) {
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;
    width: 100%;
    max-width: none;
    max-height: 85dvh;
    overflow-y: auto;
    transform: none;
    translate: none;
    border: 1px solid hsl(var(--border));
    border-bottom: 0;
    border-radius: 24px 24px 0 0;
    background: hsl(var(--card) / 0.96);
    backdrop-filter: blur(24px) saturate(140%);
    -webkit-backdrop-filter: blur(24px) saturate(140%);
    box-shadow: 0 -16px 48px hsl(0 0% 0% / 0.18);
    padding-bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
  }

  .mobile-org-list {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin-top: 0.75rem;
  }

  .mobile-org-item,
  .mobile-org-create {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    width: 100%;
    min-height: 3rem;
    padding: 0.5rem 0.625rem;
    border: 1px solid transparent;
    border-radius: 12px;
    background: transparent;
    color: hsl(var(--foreground));
    font-size: 13.5px;
    text-align: left;
    cursor: pointer;
    transition:
      background var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease;
  }

  .mobile-org-item:hover,
  .mobile-org-item:focus-visible {
    border-color: hsl(var(--border));
    background: hsl(var(--foreground) / 0.05);
  }

  .mobile-org-item.selected {
    border-color: hsl(var(--accent) / 0.35);
    background: hsl(var(--accent) / 0.08);
  }

  .mobile-org-item-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 2rem;
    width: 2rem;
    height: 2rem;
    border-radius: 9px;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--foreground) / 0.06);
    color: hsl(var(--foreground));
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  .mobile-org-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 500;
  }

  .mobile-org-check {
    margin-left: auto;
    color: hsl(var(--accent));
    font-weight: 600;
  }

  .mobile-org-create {
    margin-top: 0.5rem;
    border-color: hsl(var(--border));
    background: hsl(var(--card) / 0.4);
    font-weight: 500;
  }

  .mobile-org-create + .mobile-org-create {
    margin-top: 0.375rem;
  }

  .mobile-org-create:hover,
  .mobile-org-create:focus-visible {
    background: hsl(var(--foreground) / 0.05);
    border-color: hsl(var(--border-strong));
  }

  .mobile-org-create svg {
    flex-shrink: 0;
    color: hsl(var(--muted-foreground));
  }

  :global(.selected-org) {
    background-color: hsl(var(--accent) / 0.08);
    color: hsl(var(--foreground));
  }

  :global(.org-check) {
    color: hsl(var(--accent));
  }

  .org-create-btn {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    padding: 0.625rem 0.75rem;
    margin-top: 0;
    border: none;
    border-top: 1px solid hsl(var(--border));
    border-radius: 0 0 10px 10px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    font-size: 12.5px;
    font-weight: 500;
    cursor: pointer;
    transition: color var(--ds-duration-fast) ease, background var(--ds-duration-fast) ease;
  }

  .org-create-btn:hover {
    color: hsl(var(--foreground));
    background: hsl(var(--foreground) / 0.04);
  }

  .org-create-btn:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: -2px;
  }
</style>
