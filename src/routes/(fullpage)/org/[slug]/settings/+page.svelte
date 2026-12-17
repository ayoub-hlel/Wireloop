<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { initializeApiClient, getApiClient } from '../../../../../stores/api.client';
  import { onErrorMessage, onSuccess } from '../../../../../help/alerts';
  import { authClient } from '$lib/client/auth-client';
  import { setTheme as applyTheme, getTheme } from '$lib/theme';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';
  import Building2 from '@lucide/svelte/icons/building-2';
  import Users from '@lucide/svelte/icons/users';
  import Settings from '@lucide/svelte/icons/settings';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';

  let orgId = $state("");
  let orgName = $state("");
  let orgSlug = $state("");
  let orgDescription = $state("");
  let members = $state<Array<{ userId: string; role: string; name: string; username: string; email: string }>>([]);
  let myRole = $state<string | null>(null);
  let loading = $state(true);
  let saving = $state(false);
  let notFound = $state(false);
  let theme = $state<"light" | "dark">("light");

  // Invite
  let inviteEmail = $state("");
  let inviteRole = $state<'admin' | 'user' | 'viewer'>('user');

  // Transfer
  let transferUserId = $state("");
  let confirmDelete = $state("");

  onMount(async () => {
    initializeApiClient();
    theme = getTheme();
    const slug = $page.params.slug;
    try {
      const orgs = (await getApiClient().query('org:getUserOrgs', {})) as Array<{ id: string; slug: string; name: string; description: string | null; ownerId: string }>;
      const org = orgs.find(o => o.slug === slug);
      if (!org) { notFound = true; return; }
      orgId = org.id;
      orgName = org.name;
      orgSlug = org.slug;
      orgDescription = org.description ?? '';
      await loadMembers();
    } catch { notFound = true; }
    finally { loading = false; }
  });

  function onThemeChange(value: string) {
    theme = value === "dark" ? "dark" : "light";
    applyTheme(theme);
  }

  async function loadMembers() {
    const rows = (await getApiClient().query('org:getMembers', { orgId })) as Array<{ userId: string; role: string; name: string; username: string; email: string }>;
    members = rows;
    const { data: session } = await authClient.getSession();
    const me = session?.user?.id;
    const mine = members.find(m => m.userId === me);
    // owner may not be in org_members rows — check org ownerId
    const org = (await getApiClient().query('org:getUserOrgs', {}) as Array<{ id: string; ownerId: string }>).find(o => o.id === orgId);
    if (org?.ownerId === me) myRole = 'owner';
    else myRole = mine?.role ?? null;
  }

  async function saveGeneral() {
    if (myRole !== 'owner') return;
    saving = true;
    try {
      await getApiClient().mutation('org:update', { orgId, name: orgName, slug: orgSlug, description: orgDescription });
      onSuccess("Organization updated");
    } catch (e) { onErrorMessage("Could not update", e); }
    finally { saving = false; }
  }

  async function invite() {
    if (!inviteEmail.trim()) return;
    try {
      await getApiClient().mutation('org:invite', { orgId, email: inviteEmail.trim(), role: inviteRole });
      onSuccess(`Invited ${inviteEmail}`);
      inviteEmail = '';
      await loadMembers();
    } catch (e) { onErrorMessage("Could not invite", e); }
  }

  async function changeRole(userId: string, role: string) {
    try {
      await getApiClient().mutation('org:changeRole', { orgId, userId, role });
      await loadMembers();
    } catch (e) { onErrorMessage("Could not change role", e); }
  }

  async function removeMember(userId: string) {
    try {
      await getApiClient().mutation('org:removeMember', { orgId, userId });
      members = members.filter(m => m.userId !== userId);
    } catch (e) { onErrorMessage("Could not remove", e); }
  }

  async function leaveOrg() {
    try {
      await getApiClient().mutation('org:leave', { orgId });
      window.location.href = '/projects';
    } catch (e) { onErrorMessage("Could not leave", e); }
  }

  async function transferOwnership() {
    if (!transferUserId) return;
    try {
      await getApiClient().mutation('org:transferOwnership', { orgId, newOwnerId: transferUserId });
      onSuccess("Ownership transferred");
      await loadMembers();
    } catch (e) { onErrorMessage("Could not transfer", e); }
  }

  async function deleteOrg() {
    if (confirmDelete !== orgName) return;
    try {
      await getApiClient().mutation('org:delete', { orgId });
      window.location.href = '/projects';
    } catch (e) { onErrorMessage("Could not delete", e); }
  }

  let isOwner = $derived(myRole === 'owner');
  let isAdmin = $derived(myRole === 'owner' || myRole === 'admin');
  let roleLabel = $derived(myRole ? myRole.charAt(0).toUpperCase() + myRole.slice(1) : "");
</script>

<svelte:head>
  <title>Wireloop - Organization Settings</title>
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
      <p class="wl-eyebrow">Organizations / {orgName || $page.params.slug || 'Organization'} / Settings</p>
      <div class="title-row">
        <h1 class="wl-h1">Organization Settings</h1>
        {#if myRole}
          <span class="wl-chip role-chip">{roleLabel}</span>
        {/if}
      </div>
      <p class="wl-subtitle">Manage organization details, members, and access.</p>
    </header>

    {#if loading}
      <section class="wl-panel state-panel loading-panel wl-animate-fade" aria-busy="true">
        <div class="wl-skeleton skeleton-line"></div>
        <div class="wl-skeleton skeleton-line short"></div>
        <p class="wl-caption">Loading…</p>
      </section>
    {:else if notFound}
      <section class="wl-alert wl-alert-info not-found-panel wl-animate-rise" role="status">
        <span class="not-found-mark" aria-hidden="true"><Building2 size={20} strokeWidth={1.75} /></span>
        <div class="not-found-copy">
          <p class="wl-title">Organization not found or you don't have access</p>
          <p class="wl-caption">Check the link or ask an organization owner to invite you.</p>
          <div class="not-found-actions">
            <a href="/projects" class="wl-btn wl-btn-ghost wl-btn-sm">Back to projects</a>
          </div>
        </div>
      </section>
    {:else}
      <div class="settings-content">
        <!-- General (owner only) -->
        <section class="wl-panel settings-panel section-panel wl-animate-rise">
          <div class="section-head">
            <span class="row-icon"><Settings size={16} /></span>
            <div>
              <h2 class="wl-h2 section-title">General</h2>
              <p class="row-desc">Organization details shown across Wireloop.</p>
            </div>
          </div>
          <div class="section-body form-stack">
            {#if !isOwner}
              <p class="wl-help">Only the owner can edit these settings</p>
            {/if}
            <div class="wl-field">
              <label class="wl-label" for="org-name">Name</label>
              <input class="wl-input" id="org-name" bind:value={orgName} disabled={!isOwner} />
            </div>
            <div class="wl-field">
              <label class="wl-label" for="org-slug">Slug</label>
              <input class="wl-input" id="org-slug" bind:value={orgSlug} disabled={!isOwner} />
            </div>
            <div class="wl-field">
              <label class="wl-label" for="org-desc">Description</label>
              <input class="wl-input" id="org-desc" bind:value={orgDescription} disabled={!isOwner} />
            </div>
            {#if isOwner}
              <div class="settings-actions">
                <button class="wl-btn wl-btn-primary wl-btn-sm" disabled={saving || notFound || !orgId} onclick={saveGeneral}>Save</button>
              </div>
            {/if}
          </div>
        </section>

        <!-- Members (admin+) -->
        <section class="wl-panel settings-panel section-panel wl-animate-rise">
          <div class="section-head">
            <span class="row-icon"><Users size={16} /></span>
            <div>
              <h2 class="wl-h2 section-title">Members</h2>
              <p class="row-desc">{members.length} {members.length === 1 ? 'member' : 'members'}</p>
            </div>
          </div>
          <div class="section-body members-body">
            {#if members.length === 0}
              <div class="member-empty">
                <span class="member-empty-icon" aria-hidden="true"><Users size={16} /></span>
                <p class="wl-caption">No members yet</p>
              </div>
            {:else}
              <div class="member-list">
                {#each members as m (m.userId)}
                  <div class="member-row">
                    <span class="member-avatar">{(m.name || '?').slice(0, 1).toUpperCase()}</span>
                    <div class="member-info">
                      <span class="member-name">{m.name}</span>
                      <span class="member-email">{m.email}</span>
                    </div>
                    {#if isAdmin && m.role !== 'owner'}
                      <select
                        value={m.role}
                        class="wl-input select-input role-select"
                        aria-label="Role for {m.name}"
                        onchange={(e) => changeRole(m.userId, (e.target as HTMLSelectElement).value)}
                      >
                        <option value="viewer">Viewer</option>
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button class="wl-btn wl-btn-ghost wl-btn-sm share-remove" onclick={() => removeMember(m.userId)}>Remove</button>
                    {:else}
                      <span class="wl-chip member-role">{m.role}</span>
                    {/if}
                  </div>
                {/each}
              </div>
            {/if}

            {#if isAdmin}
              <div class="invite-row">
                <input class="wl-input" bind:value={inviteEmail} placeholder="colleague@example.com" aria-label="Invite email" />
                <select bind:value={inviteRole} class="wl-input select-input invite-role" aria-label="Invite role">
                  <option value="viewer">Viewer</option>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
                <button class="wl-btn wl-btn-primary wl-btn-sm" onclick={invite}>Invite</button>
              </div>
            {/if}
          </div>
        </section>

        <!-- Danger zone -->
        <section class="wl-panel settings-panel section-panel danger-panel wl-animate-rise">
          <div class="section-head">
            <span class="row-icon danger-icon"><CircleAlert size={16} /></span>
            <div>
              <h2 class="wl-h2 section-title">Danger zone</h2>
              <p class="row-desc">Irreversible actions. Proceed with care.</p>
            </div>
          </div>
          <div class="danger-list">
            {#if isOwner}
              <div class="danger-row">
                <div class="danger-copy">
                  <p class="danger-title">Transfer ownership</p>
                  <p class="danger-desc">Hand this organization over to another member.</p>
                </div>
                <div class="danger-control">
                  <select bind:value={transferUserId} class="wl-input select-input danger-select" aria-label="New owner">
                    <option value="">Select member…</option>
                    {#each members.filter(m => m.role !== 'owner') as m (m.userId)}
                      <option value={m.userId}>{m.name}</option>
                    {/each}
                  </select>
                  <button class="wl-btn wl-btn-danger wl-btn-sm" disabled={!transferUserId} onclick={transferOwnership}>Transfer</button>
                </div>
              </div>
              <div class="wl-divider"></div>
              <div class="danger-row">
                <div class="danger-copy">
                  <p class="danger-title">Delete organization</p>
                  <p class="danger-desc">Permanently delete this organization and its projects. This can't be undone.</p>
                </div>
                <div class="danger-control">
                  <input class="wl-input danger-input" bind:value={confirmDelete} placeholder="Type org name to confirm" aria-label="Confirm organization name" />
                  <button class="wl-btn wl-btn-danger wl-btn-sm" disabled={confirmDelete !== orgName} onclick={deleteOrg}>Delete</button>
                </div>
              </div>
            {:else}
              <div class="danger-row">
                <div class="danger-copy">
                  <p class="danger-title">Leave organization</p>
                  <p class="danger-desc">You will lose access to this organization and its projects.</p>
                </div>
                <div class="danger-control">
                  <button class="wl-btn wl-btn-danger wl-btn-sm" onclick={leaveOrg}>Leave</button>
                </div>
              </div>
            {/if}
          </div>
        </section>
      </div>
    {/if}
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

  .title-row {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    flex-wrap: wrap;
  }

  .role-chip {
    height: 1.5rem;
    font-size: 0.6875rem;
    text-transform: capitalize;
  }

  .state-panel {
    padding: 1.5rem;
  }

  .loading-panel {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .skeleton-line {
    height: 0.875rem;
    width: 100%;
  }

  .skeleton-line.short {
    width: 45%;
  }

  .not-found-panel {
    display: flex;
    align-items: flex-start;
    gap: 1rem;
    padding: 1.25rem;
  }

  .not-found-mark {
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

  .not-found-copy {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .not-found-copy .wl-title {
    font-size: 0.9375rem;
  }

  .not-found-copy .wl-caption {
    margin: 0;
  }

  .not-found-actions {
    display: flex;
    gap: 0.5rem;
    margin-top: 0.5rem;
  }

  .settings-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .section-panel {
    padding: 1.25rem;
  }

  .section-head {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  .row-icon {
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
    font-size: 1.125rem;
    line-height: 1.35;
  }

  .row-desc {
    margin: 0.15rem 0 0;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: hsl(var(--muted-foreground));
  }

  .form-stack {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .settings-actions {
    display: flex;
    justify-content: flex-end;
  }

  .select-input {
    cursor: pointer;
  }

  .members-body {
    padding: 0;
  }

  .member-empty {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    margin: 0 0 0.5rem;
    padding: 0.875rem 1rem;
    border: 1px dashed hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--foreground) / 0.02);
  }

  .member-empty-icon {
    display: grid;
    place-items: center;
    color: hsl(var(--muted-foreground));
  }

  .member-list {
    display: flex;
    flex-direction: column;
  }

  .member-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 0;
  }

  .member-row + .member-row {
    border-top: 1px solid hsl(var(--border));
  }

  .member-avatar {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    flex-shrink: 0;
    border-radius: 999px;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--foreground) / 0.06);
    color: hsl(var(--foreground));
    font-size: 0.75rem;
    font-weight: 600;
  }

  .member-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .member-name {
    font-size: 0.875rem;
    font-weight: 500;
    color: hsl(var(--foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .member-email {
    font-size: 0.75rem;
    color: hsl(var(--muted-foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .role-select {
    width: auto;
    min-width: 108px;
    flex-shrink: 0;
  }

  .member-role {
    height: 1.5rem;
    font-size: 0.6875rem;
    text-transform: capitalize;
  }

  .share-remove {
    flex-shrink: 0;
    color: hsl(var(--muted-foreground));
  }

  .share-remove:hover {
    color: hsl(var(--destructive));
  }

  .invite-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-top: 1rem;
    padding-top: 1rem;
    border-top: 1px solid hsl(var(--border));
  }

  .invite-role {
    width: auto;
    min-width: 110px;
    flex-shrink: 0;
  }

  .danger-panel {
    border-color: hsl(var(--destructive) / 0.28);
  }

  .danger-icon {
    color: hsl(var(--destructive));
    border-color: hsl(var(--destructive) / 0.3);
    background: hsl(var(--destructive) / 0.08);
  }

  .danger-list {
    display: flex;
    flex-direction: column;
  }

  .danger-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    padding: 0.25rem 0 0.75rem;
  }

  .danger-row + .wl-divider {
    margin-bottom: 0.75rem;
  }

  .danger-copy {
    flex: 1 1 220px;
    min-width: 0;
  }

  .danger-title {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 500;
    color: hsl(var(--foreground));
  }

  .danger-desc {
    margin: 0.125rem 0 0;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: hsl(var(--muted-foreground));
  }

  .danger-control {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
    flex: 1 1 240px;
    justify-content: flex-end;
  }

  .danger-select {
    width: auto;
    min-width: 160px;
  }

  .danger-input {
    width: auto;
    min-width: 190px;
    flex: 1 1 180px;
    max-width: 260px;
  }

  @media (max-width: 640px) {
    .settings-main {
      width: min(100% - 1.5rem, 720px);
      padding: 5.25rem 0 3rem;
    }

    .invite-row {
      flex-direction: column;
      align-items: stretch;
    }

    .invite-role,
    .role-select {
      width: 100%;
    }

    .member-row {
      flex-wrap: wrap;
    }

    .member-info {
      flex: 1 1 140px;
    }

    .danger-control {
      justify-content: flex-start;
    }

    .danger-select,
    .danger-input {
      width: 100%;
      max-width: none;
      min-width: 0;
      flex: 1 1 100%;
    }
  }
</style>
