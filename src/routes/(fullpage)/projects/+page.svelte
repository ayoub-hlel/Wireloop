<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';

  import Sidebar from './Sidebar.svelte';
  import GridToolbar from './GridToolbar.svelte';
  import ProjectGrid from './ProjectGrid.svelte';
  import ProjectList from './ProjectList.svelte';
  import OrgSwitcher from './OrgSwitcher.svelte';
  import UserSettingsDialog from '$lib/components/app/UserSettingsDialog.svelte';
  import CreateOrganizationDialog from '$lib/components/orgs/CreateOrganizationDialog.svelte';
  import OrgSettingsDialog from '$lib/components/orgs/OrgSettingsDialog.svelte';
  import SkeletonCard from './SkeletonCard.svelte';
  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import { Button } from '$lib/components/ui/button/index.js';
  import orgStore, { type OrgInfo } from '../../../stores/org.store';
  import authStore from '../../../stores/auth.store';
  import { createDashboard } from './dashboard.svelte.ts';
  import { getApiClient } from '../../../stores/api.client';

  const unSubList: (() => void)[] = [];

  let orgs = $state<OrgInfo[]>([]);
  let selectedOrgId = $state<string | null>(null);
  let isLoggedIn = $state(false);
  let authLoading = $state(true);
  let userName = $state('');
  let userEmail = $state('');
  let userImage = $state<string | null>(null);

  const dashboard = createDashboard();

  let settingsOpen = $state(false);
  let orgSettingsOpen = $state(false);
  let orgSettingsDialog: { load: (org: OrgInfo, role: string) => void } | null = $state(null);
  let orgSettingsAutoOpened = false;
  let createOrgOpen = $state(false);
  let trashConfirmId = $state<string | null>(null);
  let mobileStudioOpen = $state(false);
  // rail state lives here so the content shell can follow the sidebar
  let collapsed = $state(false);

  // ponytail: canCreate = personal (always) OR org where role >= admin.
  // viewers and users can't create; button is hidden.
  let orgRole = $state<string | null>(null);
  let canCreate = $derived(!selectedOrgId || orgRole === 'admin' || orgRole === 'owner');

  let unSubAuth: (() => void) | null = null;
  let unSubOrg: (() => void) | null = null;
  let meId: string | null = null;

  // ponytail: role per org is stable for the page lifetime — cache it so
  // revisiting an org (or the orgStore emit + onSelectOrg double-fire) doesn't
  // re-run org:getMembers (a full member list with profile joins) per selection.
  const roleCache = new SvelteMap<string, string | null>();

  async function fetchOrgRole(orgId: string | null): Promise<string | null> {
    if (!orgId) { orgRole = null; return null; }
    if (roleCache.has(orgId)) { const cached = roleCache.get(orgId) ?? null; orgRole = cached; return cached; }
    try {
      // ponytail: getMembers returns [] if not a member; otherwise infer role from membership.
      const members = (await getApiClient().query('org:getMembers', { orgId })) as Array<{ userId: string; role: string }>;
      const mine = members.find(m => m.userId === meId);
      const role = mine?.role ?? (orgs.find(o => o.id === orgId)?.ownerId === meId ? 'owner' : null);
      roleCache.set(orgId, role);
      orgRole = role;
      return role;
    } catch { orgRole = null; return null; }
  }

  async function openOrgSettings(orgId: string | null = selectedOrgId) {
    if (!orgId) return;
    const org = orgs.find(o => o.id === orgId);
    if (!org) return;
    const role = (await fetchOrgRole(orgId)) ?? 'user';
    orgSettingsDialog?.load(org, role);
  }

  let currentOrgName = $derived(
    selectedOrgId ? orgs.find(o => o.id === selectedOrgId)?.name ?? null : null
  );


  let sectionLabel = $derived.by(() => {
    if (dashboard.filter === 'starred') return 'Starred';
    if (dashboard.filter === 'community') return 'Community';
    if (dashboard.filter === 'trash') return 'Trash';
    return 'Projects';
  });

  let countLabel = $derived.by(() => {
    if (authLoading || dashboard.loading) return 'Loading projects…';
    const n = dashboard.visible.length;
    const noun = n === 1 ? 'project' : 'projects';
    if (dashboard.filter === 'trash') return `${n} ${noun} in trash`;
    if (dashboard.filter === 'starred') return `${n} starred ${noun}`;
    if (dashboard.filter === 'community') return `${n} community ${noun}`;
    return `${n} ${noun}`;
  });
  let headerMeta = $derived(currentOrgName ? `${currentOrgName} · ${countLabel}` : countLabel);


  onMount(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 769 && window.innerWidth < 1200) {
      collapsed = true;
    }
    unSubAuth = authStore.subscribe(async (auth) => {
      isLoggedIn = auth.isLoggedIn;
      authLoading = auth.loading;
      if (auth.isLoggedIn) {
        userName = auth.user?.name ?? '';
        userEmail = auth.user?.email ?? '';
        userImage = auth.user?.image ?? null;
        meId = auth.user?.id ?? null;
        await dashboard.init();
      }
    });

    unSubOrg = orgStore.subscribe(state => {
      orgs = state.orgs;
      selectedOrgId = state.selectedOrgId;
      fetchOrgRole(state.selectedOrgId);
      if (!orgSettingsAutoOpened) {
        const slug = $page.url.searchParams.get('orgSettings');
        const target = slug ? state.orgs.find(o => o.slug === slug) : null;
        if (target) {
          orgSettingsAutoOpened = true;
          onSelectOrg(target.id).then(() => openOrgSettings(target.id));
        }
      }
    });

    unSubList.push(unSubAuth);
    unSubList.push(unSubOrg);
  });

  onMount(() => {
    dashboard.startInvalidation();
  });

  onDestroy(() => {
    dashboard.stopInvalidation();
    unSubList.forEach((s) => s());
  });

  async function openProject(projectId: string) {
    if (!projectId) return;
    // ponytail: no mobile Studio yet — intercept on mobile instead of
    // attempting the desktop editor (which doesn't fit touch screens).
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches) {
      mobileStudioOpen = true;
      return;
    }
    await dashboard.open(projectId);
  }

  async function onSelectOrg(orgId: string | null) {
    selectedOrgId = orgId;
    // orgStore emit drives fetchOrgRole via the subscription — no second call here.
    await dashboard.setOrg(orgId);
  }

  // ponytail: creation happens in the studio, which needs the org scope —
  // carry the selected org in the URL so the save flow can assign it.
  function goCreate() {
    goto(selectedOrgId ? `/studio?orgId=${encodeURIComponent(selectedOrgId)}` : '/studio');
  }

  async function handleSignOut() {
    await authStore.signOut();
    await goto('/login');
  }
</script>

<svelte:head>
  <title>Wireloop - Projects</title>
</svelte:head>

<Sidebar
  {userName}
  {userEmail}
  {userImage}
  {orgs}
  bind:selectedOrgId
  bind:collapsed
  filter={dashboard.filter}
  {canCreate}
  {onSelectOrg}
  onFilterChange={(f) => dashboard.setFilter(f)}
  onSignOut={handleSignOut}
  onOpenSettings={() => (settingsOpen = true)}
   onNewProject={goCreate}
  onCreateOrg={() => (createOrgOpen = true)}
  onOpenOrgSettings={() => openOrgSettings()}
/>

<UserSettingsDialog bind:open={settingsOpen} />
<OrgSettingsDialog bind:open={orgSettingsOpen} bind:this={orgSettingsDialog} />
<CreateOrganizationDialog bind:open={createOrgOpen} onSuccess={(orgId) => dashboard.setOrg(orgId)} />

<!-- Mobile Studio unavailable -->
<Dialog.Root open={mobileStudioOpen} onOpenChange={(o) => { if (!o) mobileStudioOpen = false; }}>
  <Dialog.Content class="sm:max-w-sm">
    <Dialog.Header>
      <Dialog.Title class="wl-title">Mobile Studio is coming soon</Dialog.Title>
      <Dialog.Description class="wl-caption">
        We don't have a mobile version of the Studio yet — we'll let you know as soon as we add one.
      </Dialog.Description>
    </Dialog.Header>
    <Dialog.Footer>
      <Button onclick={() => (mobileStudioOpen = false)}>Got it</Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

<!-- Trash confirmation -->
<Dialog.Root open={trashConfirmId !== null} onOpenChange={(o) => { if (!o) trashConfirmId = null; }}>
  <Dialog.Content class="sm:max-w-md">
    <Dialog.Header>
      <Dialog.Title class="wl-title">Delete project?</Dialog.Title>
      <Dialog.Description class="wl-caption">
        This project will be moved to trash. You can restore it from the Trash section.
      </Dialog.Description>
    </Dialog.Header>
    <Dialog.Footer>
      <Button variant="outline" onclick={() => trashConfirmId = null}>Cancel</Button>
      <Button variant="destructive" onclick={() => { if (trashConfirmId) dashboard.trash(trashConfirmId); trashConfirmId = null; }}>
        Delete
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

<div class="main-area" class:collapsed>
  <header class="main-header">
    <div class="header-left">
      <div class="page-heading desktop-page-title">
        <h1 class="wl-h1 page-title">{sectionLabel}</h1>
        <p class="wl-caption page-subtitle">{headerMeta}</p>
      </div>
      <div class="mobile-scope-switcher">
        <OrgSwitcher
          {orgs}
          bind:selectedOrgId
          {onSelectOrg}
          onCreateOrg={() => (createOrgOpen = true)}
          onOpenOrgSettings={() => openOrgSettings()}
          mobile
        />
      </div>
    </div>
  </header>

  <main class="main-content">
    <div class="mobile-page-heading">
      <div class="mobile-page-titles">
        <h2 class="wl-h2 mobile-section-title">{sectionLabel}</h2>
      </div>
      <p class="wl-caption mobile-count">{headerMeta}</p>
    </div>

    <!-- ponytail: toolbar lives outside the results conditional so search/sort/view
         never vanish while a filter loads or returns zero rows. -->
    <GridToolbar
      view={dashboard.view}
      sort={dashboard.sort}
      search={dashboard.search}
      onViewChange={(v) => dashboard.view = v}
      onSortChange={(s) => dashboard.setSort(s)}
      onSearch={(q) => dashboard.search = q}
    />

    {#if authLoading || dashboard.loading}
      <div class="skeleton-grid wl-project-grid" aria-busy="true" aria-label="Loading projects">
        {#each Array(3) as _, i (i)}
          <SkeletonCard />
        {/each}
      </div>
    {:else if dashboard.visible.length > 0}
      {#if dashboard.view === 'grid'}
        <ProjectGrid
          projects={dashboard.visible}
          starredIds={[...dashboard.starredIds]}
          trashed={dashboard.filter === 'trash'}
          context={dashboard.filter}
          onOpen={(id) => openProject(id)}
          onStar={(id) => dashboard.toggleStar(id)}
          onFork={(id) => dashboard.fork(id)}
          onTrash={(id) => trashConfirmId = id}
          onRestore={(id) => dashboard.restore(id)}
        />
      {:else}
        <ProjectList
          projects={dashboard.visible}
          starredIds={[...dashboard.starredIds]}
          sort={dashboard.sort}
          sortDir={dashboard.sortDir}
          trashed={dashboard.filter === 'trash'}
          onSortChange={(s) => dashboard.setSort(s)}
          onOpen={(id) => openProject(id)}
          onStar={(id) => dashboard.toggleStar(id)}
          onTrash={(id) => dashboard.trash(id)}
          onRestore={(id) => dashboard.restore(id)}
        />
      {/if}
    {:else if isLoggedIn}
      <section class="empty-state">
        {#if dashboard.filter === 'trash'}
          <div class="empty-illustration">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </div>
          <p class="empty-title wl-title">Trash is empty</p>
          <p class="empty-subtitle wl-caption">Deleted projects will appear here.</p>
        {:else if dashboard.filter === 'community'}
          <div class="empty-illustration">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <p class="empty-title wl-title">No community projects yet</p>
          <p class="empty-subtitle wl-caption">Projects shared by others will appear here.</p>
        {:else}
          <div class="empty-illustration">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>
          <p class="empty-title wl-title">No projects yet</p>
          <p class="empty-subtitle wl-caption">Create your first project to get started.</p>
          {#if canCreate}
            <Button class="empty-cta" onclick={goCreate}>
              New project
            </Button>
          {/if}
        {/if}
      </section>
    {/if}
  </main>
</div>

<style>
  /* ── Main area: margin follows sidebar state mathematically ── */
  .main-area {
    margin-left: var(--sb-width);
    display: flex;
    flex-direction: column;
    height: 100dvh;
    min-height: 100dvh;
    overflow: hidden;
    background: hsl(var(--background));
    transition: margin-left 200ms var(--ds-ease-out);
  }

  /* desktop only — collapsed rail shifts content left by exactly (width - rail) */
  @media (min-width: 769px) {
    .main-area.collapsed { margin-left: var(--sb-rail); }
  }

  /* ── Header: generous heading block, aligned with content edge ── */
  .main-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    height: 72px;
    padding: 0 max(var(--layout-header-pad-x), calc((100% - 1280px) / 2 + var(--layout-header-pad-x)));
    border-bottom: 1px solid hsl(var(--border));
    background-color: hsl(var(--background));
    flex-shrink: 0;
  }

  .header-left { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }

  .page-heading {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
    animation: heading-in 460ms var(--ds-ease-out) backwards;
  }

  @keyframes heading-in {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: none; }
  }

  .page-eyebrow {
    line-height: 1.4;
    color: hsl(var(--muted-foreground));
  }

  .page-title {
    line-height: 1.15;
  }

  .page-subtitle {
    margin-top: 0.1875rem;
    font-size: 12.5px;
    line-height: 1.4;
  }

  /* ── Main content: fluid padding, scrollable ── */
  .main-content {
    flex: 1;
    min-height: 0;
    width: 100%;
    max-width: 1280px;
    margin-inline: auto;
    padding: 1.25rem var(--layout-content-pad-x);
    padding-bottom: calc(var(--layout-content-pad-x) + 2.5rem);
    overflow-y: auto;
  }

  .mobile-page-heading { display: none; }

  /* Responsive project grid rules live in app.css (.wl-project-grid). */

  /* ── Empty state ── */
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    max-width: 420px;
    margin: clamp(2.5rem, 12vh, 6rem) auto 0;
    padding: 2rem 1rem;
    text-align: center;
    animation: empty-in 400ms var(--ds-ease-out) backwards;
  }

  @keyframes empty-in {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: none; }
  }

  .empty-illustration {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: var(--ds-radius-lg);
    color: hsl(var(--muted-foreground));
    margin-bottom: 0.875rem;
  }

  .empty-title {
    margin: 0 0 0.375rem;
    font-size: 18px;
  }

  .empty-subtitle {
    margin: 0;
    max-width: 22rem;
    font-size: 13px;
    line-height: 1.6;
  }

  :global(.empty-cta) {
    margin-top: 1.5rem;
  }

  .mobile-scope-switcher { display: none; }

  /* ── Mobile: sidebar hidden, full-width content ── */
  @media (max-width: 768px) {
    .main-area { margin-left: 0; }

    .main-header {
      height: auto;
      min-height: 3.5rem;
      padding: 0.5rem 0.75rem;
      gap: 0.5rem;
      background-color: hsl(var(--background));
    }

    .desktop-page-title { display: none; }

    .header-left,
    .mobile-scope-switcher { display: flex; min-width: 0; flex: 1; }

    .mobile-page-heading {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 0.75rem;
      margin: 0.25rem 0 0.75rem;
    }

    .mobile-page-titles {
      display: flex;
      flex-direction: column;
      gap: 0.0625rem;
      min-width: 0;
    }

    .mobile-section-title {
      font-size: 22px;
      line-height: 1.2;
    }

    .mobile-count {
      font-size: 12px;
      white-space: nowrap;
      padding-bottom: 0.15rem;
    }

    .main-content {
      padding: 0.75rem 0.75rem calc(4.75rem + env(safe-area-inset-bottom, 0px));
    }

    .main-content {
      padding-inline: 0.75rem;
    }
  }
</style>
