<script lang="ts">
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu/index.js";
  import * as Tooltip from "$lib/components/ui/tooltip/index.js";
  import OrgSwitcher from "./OrgSwitcher.svelte";
  import Folder from '@lucide/svelte/icons/folder';
  import Star from '@lucide/svelte/icons/star';
  import Users from '@lucide/svelte/icons/users';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Plus from '@lucide/svelte/icons/plus';
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';
  import PanelLeftClose from '@lucide/svelte/icons/panel-left-close';
  import PanelLeftOpen from '@lucide/svelte/icons/panel-left-open';
  import Settings from '@lucide/svelte/icons/settings';
  import LogOut from '@lucide/svelte/icons/log-out';
  import { toggleTheme } from "$lib/theme";
  import type { OrgInfo } from "../../../stores/org.store";
  import type { DashboardFilter } from './dashboard.svelte.ts';

  type Props = {
    userName?: string;
    userEmail?: string;
    userImage?: string | null;
    orgs?: OrgInfo[];
    selectedOrgId?: string | null;
    filter?: DashboardFilter;
    canCreate?: boolean;
    collapsed?: boolean;
    onSelectOrg?: (orgId: string | null) => void;
    onFilterChange?: (filter: DashboardFilter) => void;
    onSignOut?: () => Promise<void>;
    onOpenSettings?: () => void;
    onNewProject?: () => void;
    onCreateOrg?: () => void;
    onOpenOrgSettings?: () => void;
  };

  let {
    userName = "",
    userEmail = "",
    userImage = null as string | null,
    orgs = [] as OrgInfo[],
    selectedOrgId = $bindable(null as string | null),
    filter = 'projects' as DashboardFilter,
    canCreate = true,
    collapsed = $bindable(false),
    onSelectOrg = () => {},
    onFilterChange = () => {},
    onSignOut = async () => {},
    onOpenSettings = () => {},
    onNewProject = () => {},
    onCreateOrg = () => {},
    onOpenOrgSettings = () => {},
  }: Props = $props();

  function getInitials(name: string): string {
    return name.split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  }

  const filterItems: { id: DashboardFilter; label: string; icon: typeof Folder }[] = [
    { id: 'projects', label: 'Projects', icon: Folder },
    { id: 'starred', label: 'Starred', icon: Star },
    { id: 'community', label: 'Community', icon: Users },
    { id: 'trash', label: 'Trash', icon: Trash2 },
  ];
</script>

{#snippet userTrigger({ props }: { props: Record<string, unknown> })}
  <DropdownMenu.DropdownMenuTrigger
    {...props}
    class="sidebar-user-trigger"
    aria-label="Account menu"
  >
    <Avatar.Root class="sidebar-avatar wl-avatar">
      {#if userImage}<Avatar.Image src={userImage} alt={userName} />{/if}
      <Avatar.Fallback class="sidebar-avatar-fallback">{getInitials(userName || '?')}</Avatar.Fallback>
    </Avatar.Root>
    <span class="sidebar-user-meta">
      <span class="sidebar-user-name">{userName || 'User'}</span>
    </span>
  </DropdownMenu.DropdownMenuTrigger>
{/snippet}

<!-- ═══════════════════════════════════════════════════════════════
     DESKTOP SIDEBAR — collapsible, narrow
     ═══════════════════════════════════════════════════════════════ -->
<aside class="sidebar" class:collapsed>
  <div class="sidebar-inner">
    <!-- Brand band -->
    <div class="sidebar-top">
      <a href="/" class="wl-brand sidebar-brand" aria-label="Wireloop home">
        <img src="/LOGO.svg" alt="" class="wl-brand-img" />
        <span class="wl-wordmark sidebar-wordmark">Wireloop</span>
      </a>
    </div>

    <!-- User (top) -->
    <div class="sidebar-user">
      <DropdownMenu.DropdownMenu>
        <Tooltip.Root>
          <Tooltip.Trigger child={userTrigger} />
          {#if collapsed}
            <Tooltip.Content side="right">{userName || 'User'}</Tooltip.Content>
          {/if}
        </Tooltip.Root>
        <DropdownMenu.DropdownMenuContent class="w-52" side="bottom" align="start">
          <DropdownMenu.DropdownMenuGroup>
            <div class="menu-user-header">
              <Avatar.Root class="menu-user-avatar">
                {#if userImage}<Avatar.Image src={userImage} alt={userName} />{/if}
                <Avatar.Fallback>{getInitials(userName || '?')}</Avatar.Fallback>
              </Avatar.Root>
              <div class="menu-user-info">
                <div class="menu-user-name">{userName || 'User'}</div>
                <div class="menu-user-email">{userEmail}</div>
              </div>
            </div>
          </DropdownMenu.DropdownMenuGroup>
          <DropdownMenu.DropdownMenuSeparator />
          <DropdownMenu.DropdownMenuGroup>
            <DropdownMenu.DropdownMenuItem onclick={onOpenSettings}>
              <Settings size={14} />
              <span>Settings</span>
            </DropdownMenu.DropdownMenuItem>
          </DropdownMenu.DropdownMenuGroup>
          <DropdownMenu.DropdownMenuSeparator />
          <DropdownMenu.DropdownMenuItem variant="destructive" onclick={onSignOut}>
            <LogOut size={14} />
            <span>Log out</span>
          </DropdownMenu.DropdownMenuItem>
        </DropdownMenu.DropdownMenuContent>
      </DropdownMenu.DropdownMenu>
    </div>

    <!-- General: global filters -->
    <div class="sidebar-section">
      <span class="sidebar-section-label wl-eyebrow">General</span>
      <nav class="sidebar-nav">
        {#each filterItems.filter(i => i.id === 'starred' || i.id === 'community') as item (item.id)}
          <Tooltip.Root>
            <Tooltip.Trigger
              class={filter === item.id ? 'sidebar-nav-item active' : 'sidebar-nav-item'}
              onclick={() => onFilterChange(item.id)}
              aria-label={item.label}
            >
              <item.icon size={20} />
              <span class="sidebar-nav-label">{item.label}</span>
            </Tooltip.Trigger>
            {#if collapsed}
              <Tooltip.Content side="right">{item.label}</Tooltip.Content>
            {/if}
          </Tooltip.Root>
        {/each}
      </nav>
    </div>

    <!-- Org switcher -->
    <div class="sidebar-section sidebar-org-section">
      <span class="sidebar-section-label wl-eyebrow">Workspace</span>
      <OrgSwitcher {orgs} bind:selectedOrgId {onSelectOrg} onCreateOrg={onCreateOrg} onOpenOrgSettings={onOpenOrgSettings} {collapsed} />
    </div>

    <!-- Org-scoped filters -->
    <div class="sidebar-section sidebar-section-main">
      <nav class="sidebar-nav">
        {#each filterItems.filter(i => i.id === 'projects' || i.id === 'trash') as item (item.id)}
          <Tooltip.Root>
            <Tooltip.Trigger
              class={filter === item.id ? 'sidebar-nav-item active' : 'sidebar-nav-item'}
              onclick={() => onFilterChange(item.id)}
              aria-label={item.label}
            >
              <item.icon size={20} />
              <span class="sidebar-nav-label">{item.label}</span>
            </Tooltip.Trigger>
            {#if collapsed}
              <Tooltip.Content side="right">{item.label}</Tooltip.Content>
            {/if}
          </Tooltip.Root>
        {/each}
      </nav>
    </div>

    <!-- New project -->
    {#if canCreate}
      <Tooltip.Root>
        <Tooltip.Trigger
          class="sidebar-new-btn wl-btn wl-btn-ghost wl-btn-sm"
          onclick={onNewProject}
          aria-label="New project"
        >
          <Plus size={16} />
          <span class="sidebar-nav-label">New project</span>
        </Tooltip.Trigger>
        {#if collapsed}
          <Tooltip.Content side="right">New project</Tooltip.Content>
        {/if}
      </Tooltip.Root>
    {/if}

    <!-- Spacer -->
    <div class="sidebar-spacer"></div>

    <!-- Bottom section -->
    <div class="sidebar-bottom">
      <div class="wl-divider sidebar-divider"></div>
      <div class="sidebar-foot-row">
        <Tooltip.Root>
          <Tooltip.Trigger
            class="sidebar-foot-btn wl-icon-link"
            onclick={toggleTheme}
            aria-label="Toggle theme"
          >
            <Sun size={18} class="theme-icon-sun" />
            <Moon size={18} class="theme-icon-moon" />
          </Tooltip.Trigger>
          <Tooltip.Content side={collapsed ? 'right' : 'top'}>Toggle theme</Tooltip.Content>
        </Tooltip.Root>

        <Tooltip.Root>
          <Tooltip.Trigger
            class="sidebar-foot-btn wl-icon-link"
            onclick={() => collapsed = !collapsed}
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
          >
            {#if collapsed}
              <PanelLeftOpen size={18} />
            {:else}
              <PanelLeftClose size={18} />
            {/if}
          </Tooltip.Trigger>
          <Tooltip.Content side={collapsed ? 'right' : 'top'}>
            {collapsed ? 'Expand menu' : 'Collapse menu'}
          </Tooltip.Content>
        </Tooltip.Root>
      </div>
    </div>
  </div>
</aside>

<!-- ═══════════════════════════════════════════════════════════════
     MOBILE BOTTOM NAV — icon-only
     ═══════════════════════════════════════════════════════════════ -->
<nav class="mobile-nav" aria-label="Dashboard">
  {#each filterItems as item (item.id)}
    <button
      class="mobile-nav-item"
      class:active={filter === item.id}
      onclick={() => onFilterChange(item.id)}
      aria-label={item.label}
    >
      <item.icon size={21} />
    </button>
  {/each}
  <button class="mobile-nav-item" onclick={onOpenSettings} aria-label="Settings">
    {#if userImage}
      <img src={userImage} alt="" class="mobile-nav-avatar" />
    {:else}
      <span class="mobile-nav-avatar mobile-nav-avatar-fallback">{getInitials(userName || '?')}</span>
    {/if}
  </button>
</nav>

<style>
  /* ── Desktop sidebar ──────────────────────────────────────── */
  .sidebar {
    position: fixed;
    top: 0;
    left: 0;
    width: var(--sb-width);
    height: 100dvh;
    border-right: 1px solid hsl(var(--border));
    background-color: hsl(var(--background));
    z-index: 40;
    transition: width var(--ds-duration) var(--ds-ease-out);
  }

  /* collapsed rail = hit-target + 2 gutters — icons center exactly. */
  .sidebar.collapsed {
    width: var(--sb-rail);
  }

  .sidebar-inner {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 0 var(--sb-pad) 0.75rem;
    overflow: hidden;
  }

  /* Brand band */
  .sidebar-top {
    display: flex;
    align-items: center;
    height: 72px;
    flex-shrink: 0;
    margin-inline: calc(var(--sb-pad) * -1);
    padding-inline: var(--sb-pad);
    border-bottom: 1px solid hsl(var(--border));
  }

  .sidebar-brand {
    height: var(--sb-item);
    padding: 0 0.375rem;
    gap: 0.5rem;
    border-radius: 10px;
    min-width: 0;
    transition: background var(--ds-duration-fast) ease;
  }

  .sidebar-brand:hover {
    background-color: hsl(var(--foreground) / 0.05);
  }

  .sidebar-wordmark {
    font-size: 15px;
  }

  .collapsed .sidebar-brand {
    width: 100%;
    justify-content: center;
    padding: 0;
    gap: 0;
  }

  .collapsed .sidebar-wordmark {
    display: none;
  }

  /* User row */
  .sidebar-user {
    padding-top: 0.5rem;
  }

  :global(.sidebar-user-trigger) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    height: var(--sb-item);
    padding: 0 0.375rem;
    border: 1px solid transparent;
    border-radius: 10px;
    background: transparent;
    color: hsl(var(--foreground));
    cursor: pointer;
    text-align: left;
    min-width: 0;
    transition:
      background var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease;
  }

  :global(.sidebar-user-trigger:hover) {
    background-color: hsl(var(--foreground) / 0.05);
    border-color: hsl(var(--border));
  }

  :global(.sidebar-user-trigger:focus-visible) {
    outline: 2px solid hsl(var(--ring));
    outline-offset: -2px;
  }

  .sidebar-user-meta {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.25;
    transition: opacity var(--ds-duration-fast) ease;
  }

  .sidebar-user-name {
    font-size: 13px;
    font-weight: 500;
    letter-spacing: -0.005em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: hsl(var(--foreground));
  }

  .sidebar-user-email {
    font-size: 11px;
    color: hsl(var(--muted-foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .collapsed .sidebar-user-meta {
    display: none;
  }

  .collapsed :global(.sidebar-user-trigger) {
    justify-content: center;
    padding-inline: 0;
    gap: 0;
  }

  :global(.sidebar-avatar) {
    width: 30px !important;
    height: 30px !important;
    flex-shrink: 0;
    font-size: 11px;
    font-weight: 600;
    border: 1px solid hsl(var(--border));
    background-color: hsl(var(--foreground) / 0.06);
    color: hsl(var(--foreground));
  }

  /* User dropdown */
  .menu-user-header {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    padding: 0.5rem;
  }

  :global(.menu-user-avatar) {
    width: 36px !important;
    height: 36px !important;
    flex-shrink: 0;
  }

  .menu-user-info {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .menu-user-name {
    font-size: 13px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .menu-user-email {
    font-size: 11.5px;
    color: hsl(var(--muted-foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Sections */
  .sidebar-section {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-top: 0.25rem;
  }

  .sidebar-section-label {
    padding: 0.5rem 0.625rem 0.25rem;
    color: hsl(var(--muted-foreground));
  }

  .collapsed .sidebar-section-label {
    display: none;
  }

  .sidebar-org-section {
    margin-top: 0.5rem;
    margin-inline: calc(var(--sb-pad) * -1);
    padding: 0.625rem var(--sb-pad) 0.5rem;
    border-top: 1px solid hsl(var(--border));
    border-bottom: 1px solid hsl(var(--border));
  }

  .sidebar-section-main {
    padding-top: 0.5rem;
  }

  /* Nav items */
  .sidebar-nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  :global(.sidebar-nav-item) {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    width: 100%;
    height: var(--sb-item);
    padding: 0 0.625rem;
    border: 1px solid transparent;
    border-radius: 10px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: -0.005em;
    text-align: left;
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease;
  }

  :global(.sidebar-nav-item:hover) {
    background-color: hsl(var(--foreground) / 0.05);
    color: hsl(var(--foreground));
  }

  :global(.sidebar-nav-item.active) {
    background-color: hsl(var(--foreground) / 0.07);
    border-color: hsl(var(--border));
    color: hsl(var(--foreground));
    font-weight: 500;
  }

  :global(.sidebar-nav-item:focus-visible),
  :global(.sidebar-new-btn:focus-visible) {
    outline: 2px solid hsl(var(--ring));
    outline-offset: -2px;
  }

  :global(.sidebar-nav-item svg),
  :global(.sidebar-new-btn svg) {
    width: var(--sb-icon);
    height: var(--sb-icon);
    flex: 0 0 var(--sb-icon);
  }

  .sidebar-nav-label {
    overflow: hidden;
    white-space: nowrap;
  }

  .collapsed .sidebar-nav-label {
    display: none;
  }

  .collapsed :global(.sidebar-nav-item) {
    justify-content: center;
    gap: 0;
    padding-inline: 0;
  }

  /* New project */
  :global(.sidebar-new-btn) {
    margin-top: 0.5rem;
    width: 100%;
    height: 2.5rem;
    padding: 0 0.75rem;
    justify-content: flex-start;
    gap: 0.5rem;
    font-size: 13px;
    box-shadow: none;
  }

  .collapsed :global(.sidebar-new-btn) {
    width: var(--sb-item);
    height: var(--sb-item);
    padding: 0;
    margin-inline: auto;
    justify-content: center;
    gap: 0;
  }

  /* Spacer */
  .sidebar-spacer {
    flex: 1;
  }

  /* Bottom section */
  .sidebar-bottom {
    flex-shrink: 0;
    padding-top: 0.25rem;
  }

  .sidebar-divider {
    margin-inline: calc(var(--sb-pad) * -1);
    width: auto;
    margin-bottom: 0.5rem;
  }

  .sidebar-foot-row {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }

  .collapsed .sidebar-foot-row {
    flex-direction: column;
    align-items: center;
  }

  :global(.sidebar-foot-btn) {
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 10px;
    color: hsl(var(--muted-foreground));
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease;
  }

  :global(.sidebar-foot-btn:hover) {
    background-color: hsl(var(--foreground) / 0.06);
    color: hsl(var(--foreground));
  }

  :global(.theme-icon-sun) { display: none; }
  :global([data-theme="dark"] .theme-icon-sun) { display: block; }
  :global([data-theme="dark"] .theme-icon-moon) { display: none; }

  /* ── Mobile bottom nav ─────────────────────────────────────── */
  .mobile-nav {
    display: none;
  }

  @media (max-width: 768px) {
    .sidebar {
      display: none;
    }

    .mobile-nav {
      display: flex;
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      height: calc(56px + env(safe-area-inset-bottom, 0px));
      padding: 0 0.5rem env(safe-area-inset-bottom, 0px);
      background-color: hsl(var(--background) / 0.86);
      backdrop-filter: blur(18px) saturate(140%);
      -webkit-backdrop-filter: blur(18px) saturate(140%);
      border-top: 1px solid hsl(var(--border));
      z-index: 50;
      align-items: center;
      justify-content: space-around;
    }

    .mobile-nav-item {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border: none;
      border-radius: 999px;
      background: transparent;
      color: hsl(var(--muted-foreground));
      cursor: pointer;
      transition:
        background var(--ds-duration-fast) ease,
        color var(--ds-duration-fast) ease,
        scale var(--ds-duration-fast) ease;
    }

    .mobile-nav-item:active {
      scale: 0.94;
    }

    .mobile-nav-item:hover {
      color: hsl(var(--foreground));
    }

    .mobile-nav-item.active {
      color: hsl(var(--foreground));
      background-color: hsl(var(--foreground) / 0.07);
    }

    .mobile-nav-item.active::after {
      content: "";
      position: absolute;
      bottom: 3px;
      width: 4px;
      height: 4px;
      border-radius: 999px;
      background-color: hsl(var(--accent));
    }

    .mobile-nav-avatar {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      object-fit: cover;
      background-color: hsl(var(--foreground) / 0.06);
      color: hsl(var(--foreground));
      font-size: 10.5px;
      font-weight: 600;
      border: 1px solid hsl(var(--border));
    }
  }
</style>
