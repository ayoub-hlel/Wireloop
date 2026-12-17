<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import * as Tabs from '$lib/components/ui/tabs/index.js';
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import User from '@lucide/svelte/icons/user';
  import Mail from '@lucide/svelte/icons/mail';
  import Shield from '@lucide/svelte/icons/shield';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Palette from '@lucide/svelte/icons/palette';
  import Eye from '@lucide/svelte/icons/eye';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';
  import Check from '@lucide/svelte/icons/check';
  import authStore from "../../../stores/auth.store";
  import { authClient } from "$lib/client/auth-client";
  import { onErrorMessage, onSuccess } from "../../../help/alerts";
  import { setTheme as applyTheme, getTheme } from "$lib/theme";

  let name = $state("");
  let email = $state("");
  let image = $state<string | null>(null);

  let editingName = $state(false);
  let nameDraft = $state("");
  let saving = $state(false);

  let theme = $state<"light" | "dark">("light");
  let activeTab = $state("personal");

  let currentPassword = $state("");
  let newPassword = $state("");
  let confirmPassword = $state("");
  let showPassword = $state(false);
  let changingPassword = $state(false);
  let passwordError = $state("");

  let showDeleteNote = $state(false);
  let show2FANote = $state(false);

  authStore.subscribe((auth) => {
    name = auth.user?.name ?? "";
    email = auth.user?.email ?? "";
    image = auth.user?.image ?? null;
  });

  onMount(() => {
    theme = getTheme();
  });

  function getInitials(n: string): string {
    return n.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  }

  function onThemeChange(value: string) {
    theme = value === "dark" ? "dark" : "light";
    applyTheme(theme);
  }

  async function saveName() {
    const value = nameDraft.trim();
    if (!value) return;
    saving = true;
    try {
      await authClient.updateUser({ name: value });
      await authStore.init(true);
      editingName = false;
      onSuccess("Name updated");
    } catch (e) {
      onErrorMessage("Could not update name", e);
    } finally {
      saving = false;
    }
  }

  async function uploadAvatar(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const data = new FormData();
    data.set("avatar", file);
    saving = true;
    try {
      const res = await fetch("/api/upload/avatar", { method: "POST", body: data });
      if (!res.ok) throw new Error(await res.text());
      const { url } = (await res.json()) as { url: string };
      await authClient.updateUser({ image: url });
      await authStore.init(true);
    } catch (err) {
      onErrorMessage("Could not upload avatar", err);
    } finally {
      saving = false;
    }
  }

  async function changePassword() {
    passwordError = "";
    if (newPassword.length < 8) { passwordError = "Password must be at least 8 characters"; return; }
    if (newPassword !== confirmPassword) { passwordError = "Passwords do not match"; return; }
    if (!currentPassword) { passwordError = "Current password required"; return; }
    changingPassword = true;
    try {
      await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: false });
      onSuccess("Password changed");
      currentPassword = "";
      newPassword = "";
      confirmPassword = "";
    } catch {
      passwordError = "Could not change password. Check your current password.";
    } finally {
      changingPassword = false;
    }
  }

  // ── Notification preferences (UI only; no backend yet) ──────────────
  const NOTIF_OPTIONS = [
    { key: "project_activity", label: "Project activity", description: "When someone creates, edits, or deletes a shared project." },
    { key: "invitations", label: "Invitations", description: "When you're invited to an organization or project." },
    { key: "product_updates", label: "Product updates", description: "New features and improvements to Wireloop." },
    { key: "marketing", label: "Marketing emails", description: "Occasional news and offers from the Wireloop team." },
  ] as const;

  type NotifKey = (typeof NOTIF_OPTIONS)[number]["key"];

  function loadNotifPrefs(): Record<NotifKey, boolean> {
    const defaults: Record<NotifKey, boolean> = {
      project_activity: true,
      invitations: true,
      product_updates: true,
      marketing: false,
    };
    if (typeof localStorage === "undefined") return defaults;
    try {
      const raw = localStorage.getItem("wireloop_notif_prefs");
      return raw ? { ...defaults, ...(JSON.parse(raw) as Partial<Record<NotifKey, boolean>>) } : defaults;
    } catch {
      return defaults;
    }
  }

  let notifPrefs = $state<Record<NotifKey, boolean>>(loadNotifPrefs());

  function toggleNotif(key: NotifKey) {
    notifPrefs[key] = !notifPrefs[key];
    try {
      localStorage.setItem("wireloop_notif_prefs", JSON.stringify(notifPrefs));
    } catch { /* non-fatal */ }
  }
</script>

<svelte:head>
  <title>Wireloop - Settings</title>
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
      <button class="wl-btn wl-btn-ghost wl-btn-sm back-btn" onclick={() => goto("/projects")} aria-label="Back to projects">
        <ArrowLeft size={14} />
        <span>Projects</span>
      </button>
      <p class="wl-eyebrow">Account</p>
      <h1 class="wl-h1">Settings</h1>
      <p class="wl-subtitle">Manage your account, notifications, and security.</p>
    </header>

    <Tabs.Root bind:value={activeTab} class="settings-tabs">
      <div class="tab-bar">
        <Tabs.List variant="line" class="settings-tab-list">
          <Tabs.Trigger value="personal" class="settings-tab">Personal</Tabs.Trigger>
          <Tabs.Trigger value="notifications" class="settings-tab">Notifications</Tabs.Trigger>
          <Tabs.Trigger value="security" class="settings-tab">Security</Tabs.Trigger>
        </Tabs.List>
      </div>

      <!-- ── Personal ─────────────────────────────────────────────── -->
      <Tabs.Content value="personal" class="settings-content">
        <section class="wl-panel settings-panel wl-animate-rise">
          <div class="profile-row">
            <Avatar.Root class="settings-avatar">
              {#if image}
                <Avatar.Image src={image} alt={name} />
              {/if}
              <Avatar.Fallback>{getInitials(name || "?")}</Avatar.Fallback>
            </Avatar.Root>
            <div class="profile-info">
              <div class="profile-name">{name || "User"}</div>
              <div class="profile-email">{email}</div>
            </div>
            <label class="avatar-edit-label">
              <button
                type="button"
                class="wl-btn wl-btn-ghost wl-btn-sm"
                disabled={saving}
                onclick={() => document.getElementById("avatar-upload")?.click()}
              >
                Change photo
              </button>
            </label>
            <input id="avatar-upload" type="file" accept="image/jpeg,image/png,image/webp" class="avatar-file-input" onchange={uploadAvatar} />
          </div>
        </section>

        <section class="wl-panel settings-panel wl-animate-rise">
          <div class="settings-row">
            <div class="settings-row-main">
              <span class="row-icon"><User size={16} /></span>
              <div class="row-copy">
                <div class="row-title">Name</div>
                <div class="row-desc">The name shown across your profile and projects.</div>
              </div>
            </div>
            {#if editingName}
              <div class="inline-edit">
                <input class="wl-input" bind:value={nameDraft} placeholder="Your name" aria-label="Name" />
                <button class="wl-btn wl-btn-primary wl-btn-sm" disabled={saving || !nameDraft.trim()} onclick={saveName}>Save</button>
                <button class="wl-btn wl-btn-ghost wl-btn-sm" onclick={() => (editingName = false)}>Cancel</button>
              </div>
            {:else}
              <div class="row-control">
                <span class="row-value">{name || "User"}</span>
                <button class="wl-btn wl-btn-ghost wl-btn-sm" onclick={() => { nameDraft = name; editingName = true; }}>Change name</button>
              </div>
            {/if}
          </div>

          <div class="wl-divider"></div>

          <div class="settings-row">
            <div class="settings-row-main">
              <span class="row-icon"><Mail size={16} /></span>
              <div class="row-copy">
                <div class="row-title">Email</div>
                <div class="row-desc">Used to sign in and receive notifications.</div>
              </div>
            </div>
            <div class="row-control">
              <span class="row-value">{email}</span>
            </div>
          </div>

          <div class="wl-divider"></div>

          <div class="settings-row theme-row">
            <div class="settings-row-main">
              <span class="row-icon"><Palette size={16} /></span>
              <div class="row-copy">
                <div class="row-title">Theme</div>
                <div class="row-desc">Choose how Wireloop looks on this device.</div>
              </div>
            </div>
            <div class="theme-cards" role="radiogroup" aria-label="Theme">
              <button
                type="button"
                class="theme-card"
                class:active={theme === 'light'}
                onclick={() => onThemeChange('light')}
                aria-label="Light theme"
                aria-pressed={theme === 'light'}
              >
                <span class="theme-preview" data-preview="light" aria-hidden="true">
                  <span class="tp-bar"></span>
                  <span class="tp-line"></span>
                  <span class="tp-line short"></span>
                  <span class="tp-chip"></span>
                </span>
                <span class="theme-card-label">
                  <Sun size={14} />
                  <span>Light</span>
                  <span class="theme-check">{#if theme === 'light'}<Check size={13} />{/if}</span>
                </span>
              </button>
              <button
                type="button"
                class="theme-card"
                class:active={theme === 'dark'}
                onclick={() => onThemeChange('dark')}
                aria-label="Dark theme"
                aria-pressed={theme === 'dark'}
              >
                <span class="theme-preview" data-preview="dark" aria-hidden="true">
                  <span class="tp-bar"></span>
                  <span class="tp-line"></span>
                  <span class="tp-line short"></span>
                  <span class="tp-chip"></span>
                </span>
                <span class="theme-card-label">
                  <Moon size={14} />
                  <span>Dark</span>
                  <span class="theme-check">{#if theme === 'dark'}<Check size={13} />{/if}</span>
                </span>
              </button>
            </div>
          </div>
        </section>

        <section class="wl-panel settings-panel wl-animate-rise danger-panel">
          <div class="settings-row">
            <div class="settings-row-main">
              <span class="row-icon danger-icon"><Trash2 size={16} /></span>
              <div class="row-copy">
                <div class="row-title danger-title">Account</div>
                <div class="row-desc">Permanently delete your account and all your projects. This can't be undone.</div>
              </div>
            </div>
            <div class="row-control">
              <button class="wl-btn wl-btn-danger wl-btn-sm" onclick={() => (showDeleteNote = !showDeleteNote)}>
                Delete account
              </button>
            </div>
          </div>
          {#if showDeleteNote}
            <p class="coming-soon">
              Account deletion isn't available yet — we'll let you know when it is.
            </p>
          {/if}
        </section>
      </Tabs.Content>

      <!-- ── Notifications ───────────────────────────────────────── -->
      <Tabs.Content value="notifications" class="settings-content">
        <section class="wl-panel settings-panel wl-animate-rise">
          <div class="panel-heading">
            <div class="settings-row-main">
              <span class="row-icon"><Mail size={16} /></span>
              <div class="row-copy">
                <h2 class="panel-title">Email notifications</h2>
                <div class="row-desc">Choose which updates land in your inbox.</div>
              </div>
            </div>
          </div>
          <div class="wl-divider"></div>
          <div class="switch-list">
            {#each NOTIF_OPTIONS as opt (opt.key)}
              {#if opt.key !== NOTIF_OPTIONS[0].key}
                <div class="wl-divider"></div>
              {/if}
              <div class="switch-row">
                <div class="switch-info">
                  <div class="switch-label">{opt.label}</div>
                  <div class="switch-description">{opt.description}</div>
                </div>
                <button
                  role="switch"
                  aria-checked={notifPrefs[opt.key]}
                  aria-label={opt.label}
                  class="switch"
                  class:on={notifPrefs[opt.key]}
                  onclick={() => toggleNotif(opt.key)}
                >
                  <span class="switch-thumb"></span>
                </button>
              </div>
            {/each}
          </div>
        </section>

        <section class="wl-panel settings-panel wl-animate-rise note-panel">
          <p class="wl-caption">
            You can unsubscribe from Wireloop emails any time. For more information, review our <a class="wl-link" href="/privacy">Privacy Policy</a>.
          </p>
        </section>
      </Tabs.Content>

      <!-- ── Security ─────────────────────────────────────────────── -->
      <Tabs.Content value="security" class="settings-content">
        <section class="wl-panel settings-panel wl-animate-rise form-panel">
          <div class="panel-heading">
            <div class="settings-row-main">
              <span class="row-icon"><Shield size={16} /></span>
              <div class="row-copy">
                <h2 class="panel-title">Change password</h2>
                <div class="row-desc">Use at least 8 characters and don't reuse your old password.</div>
              </div>
            </div>
          </div>

          <div class="wl-field settings-field">
            <label class="wl-label" for="current-pw">Current password</label>
            <div class="password-input-wrapper">
              <input class="wl-input" id="current-pw" type={showPassword ? "text" : "password"} bind:value={currentPassword} />
              <button type="button" class="password-toggle" aria-label="Toggle password visibility" onclick={() => showPassword = !showPassword}>
                {#if showPassword}
                  <EyeOff size={16} />
                {:else}
                  <Eye size={16} />
                {/if}
              </button>
            </div>
          </div>
          <div class="wl-field settings-field">
            <label class="wl-label" for="new-pw">New password</label>
            <input class="wl-input" id="new-pw" type={showPassword ? "text" : "password"} bind:value={newPassword} />
          </div>
          <div class="wl-field settings-field">
            <label class="wl-label" for="confirm-pw">Confirm new password</label>
            <input class="wl-input" id="confirm-pw" type={showPassword ? "text" : "password"} bind:value={confirmPassword} />
          </div>
          {#if passwordError}<p class="wl-alert wl-alert-danger field-error">{passwordError}</p>{/if}
          <div class="settings-actions">
            <button
              class="wl-btn wl-btn-primary wl-btn-sm"
              disabled={changingPassword || newPassword.length < 8 || !currentPassword || newPassword !== confirmPassword}
              onclick={changePassword}
            >
              {changingPassword ? 'Changing...' : 'Change password'}
            </button>
          </div>
        </section>

        <section class="wl-panel settings-panel wl-animate-rise">
          <div class="settings-row">
            <div class="settings-row-main">
              <span class="row-icon"><Shield size={16} /></span>
              <div class="row-copy">
                <div class="row-title">Two-factor authentication</div>
                <div class="row-desc">
                  Add an extra layer of security to your account with an authenticator app.
                </div>
              </div>
            </div>
            <div class="row-control">
              <button class="wl-btn wl-btn-ghost wl-btn-sm" onclick={() => (show2FANote = !show2FANote)}>
                Enable two-factor authentication
              </button>
            </div>
          </div>
          {#if show2FANote}
            <p class="coming-soon">
              Two-factor authentication is coming soon — we'll let you know when you can enable it.
            </p>
          {/if}
        </section>
      </Tabs.Content>
    </Tabs.Root>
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

  .settings-tabs {
    display: flex;
    flex-direction: column;
  }

  .tab-bar {
    display: flex;
    max-width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .tab-bar::-webkit-scrollbar {
    display: none;
  }

  .tab-bar :global([data-slot="tabs-list"]) {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    width: fit-content;
    height: auto;
    min-height: 0;
    padding: 3px;
    border: 1px solid hsl(var(--border));
    border-radius: 999px;
    background: hsl(var(--foreground) / 0.045);
    box-shadow: none;
  }

  .tab-bar :global([data-slot="tabs-trigger"]) {
    flex: 0 0 auto;
    height: 2rem;
    padding: 0 0.875rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    font-size: 13.5px;
    font-weight: 500;
    box-shadow: none;
    opacity: 1;
    transition: background var(--ds-duration-fast) ease, color var(--ds-duration-fast) ease, box-shadow var(--ds-duration-fast) ease;
  }

  .tab-bar :global([data-slot="tabs-trigger"]::after) {
    display: none;
  }

  .tab-bar :global([data-slot="tabs-trigger"]:hover) {
    color: hsl(var(--foreground));
  }

  .tab-bar :global([data-slot="tabs-trigger"]:focus-visible) {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .tab-bar :global([data-slot="tabs-trigger"][data-state="active"]),
  .tab-bar :global([data-slot="tabs-trigger"][aria-selected="true"]) {
    background: hsl(var(--card));
    color: hsl(var(--foreground));
    box-shadow: var(--shadow-card), 0 0 0 1px hsl(var(--border));
  }

  .settings-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    margin-top: 1rem;
  }

  .settings-panel {
    overflow: hidden;
  }
  .settings-panel + .settings-panel {
    margin-top: 0.75rem;
  }

  .profile-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1.25rem;
  }

  :global(.settings-avatar) {
    width: 64px !important;
    height: 64px !important;
    font-size: 1.25rem !important;
    flex-shrink: 0;
  }

  .profile-info {
    flex: 1;
    min-width: 0;
  }

  .profile-name {
    font-size: 0.9375rem;
    font-weight: 500;
    color: hsl(var(--foreground));
    letter-spacing: -0.01em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .profile-email {
    margin-top: 0.125rem;
    font-size: 0.8125rem;
    color: hsl(var(--muted-foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .avatar-file-input {
    display: none;
  }

  .avatar-edit-label {
    flex-shrink: 0;
  }

  .settings-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.25rem;
    padding: 1.125rem 1.25rem;
  }

  .settings-row-main {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    min-width: 0;
    flex: 1;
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

  .row-copy {
    min-width: 0;
  }

  .row-title,
  .panel-title {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 500;
    color: hsl(var(--foreground));
    letter-spacing: -0.01em;
  }

  .row-desc {
    margin-top: 0.15rem;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: hsl(var(--muted-foreground));
  }

  .row-control {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.5rem;
    flex-shrink: 0;
  }

  .row-value {
    font-size: 0.875rem;
    color: hsl(var(--foreground));
    overflow-wrap: anywhere;
  }

  .inline-edit {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex: 1;
    min-width: 0;
  }

  .inline-edit :global(.wl-input) {
    min-width: 120px;
  }

  .theme-row {
    flex-direction: column;
    align-items: stretch;
    gap: 0.875rem;
  }

  .theme-cards {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.625rem;
    width: 100%;
  }

  .theme-card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.375rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--card) / 0.35);
    color: hsl(var(--foreground));
    cursor: pointer;
    text-align: left;
    transition:
      border-color var(--ds-duration-fast) ease,
      background var(--ds-duration-fast) ease,
      box-shadow var(--ds-duration-fast) ease,
      transform var(--ds-duration-fast) var(--ds-ease-out);
  }

  .theme-card:hover {
    border-color: hsl(var(--border-strong));
    background: hsl(var(--card) / 0.6);
    transform: translateY(-1px);
  }

  .theme-card:active {
    transform: scale(0.985);
  }

  .theme-card:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .theme-card.active {
    border-color: hsl(var(--foreground) / 0.65);
    background: hsl(var(--card) / 0.7);
    box-shadow: 0 0 0 1px hsl(var(--foreground) / 0.55), 0 10px 26px -20px hsl(var(--foreground) / 0.55);
  }

  .theme-preview {
    display: flex;
    flex-direction: column;
    gap: 5px;
    height: 68px;
    padding: 0.55rem;
    border-radius: calc(var(--ds-radius-lg) - 3px);
    border: 1px solid hsl(var(--pv-border));
    background: hsl(var(--pv-bg));
    overflow: hidden;
  }

  .theme-preview[data-preview="light"] {
    --pv-bg: 0 0% 100%;
    --pv-fg: 0 0% 4%;
    --pv-border: 0 0% 0% / 0.16;
  }

  .theme-preview[data-preview="dark"] {
    --pv-bg: 0 0% 4%;
    --pv-fg: 0 0% 98%;
    --pv-border: 0 0% 100% / 0.14;
  }

  .tp-bar {
    width: 42%;
    height: 5px;
    border-radius: 999px;
    background: hsl(var(--pv-fg) / 0.8);
  }

  .tp-line {
    width: 80%;
    height: 4px;
    border-radius: 999px;
    background: hsl(var(--pv-fg) / 0.22);
  }

  .tp-line.short {
    width: 54%;
  }

  .tp-chip {
    margin-top: auto;
    width: 34%;
    height: 10px;
    border-radius: 999px;
    background: hsl(var(--pv-fg) / 0.85);
  }

  .theme-card-label {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0 0.25rem 0.125rem;
    font-size: 13.5px;
    font-weight: 500;
    color: hsl(var(--foreground));
  }

  .theme-card-label > svg {
    color: hsl(var(--muted-foreground));
  }

  .theme-check {
    margin-left: auto;
    display: grid;
    place-items: center;
    width: 1.25rem;
    height: 1.25rem;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--accent-foreground));
    transition: background var(--ds-duration-fast) ease;
  }

  .theme-card.active .theme-check {
    background: hsl(var(--foreground));
    color: hsl(var(--background));
  }

  .panel-heading {
    padding: 1.125rem 1.25rem;
  }

  .danger-panel {
    border-color: hsl(var(--destructive) / 0.28);
  }

  .danger-icon {
    color: hsl(var(--destructive));
    border-color: hsl(var(--destructive) / 0.3);
    background: hsl(var(--destructive) / 0.08);
  }

  .danger-title {
    color: hsl(var(--destructive));
  }

  .coming-soon {
    margin: 0;
    padding: 0 1.25rem 1.125rem 4rem;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: hsl(var(--muted-foreground));
  }

  .note-panel {
    padding: 1rem 1.25rem;
  }

  .form-panel {
    padding: 1.125rem 1.25rem 1.25rem;
  }

  .settings-field {
    margin-top: 1rem;
  }

  .settings-field:first-of-type {
    margin-top: 0.25rem;
  }

  .password-input-wrapper {
    position: relative;
  }

  .password-input-wrapper :global(.wl-input) {
    padding-right: 2.5rem;
  }

  .password-toggle {
    position: absolute;
    right: 0.375rem;
    top: 50%;
    transform: translateY(-50%);
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    transition: color var(--ds-duration-fast) ease, background var(--ds-duration-fast) ease;
  }

  .password-toggle:hover {
    color: hsl(var(--foreground));
    background: hsl(var(--foreground) / 0.06);
  }

  .field-error {
    margin: 0.75rem 0 0;
  }

  .settings-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 1rem;
  }

  .switch-list {
    display: flex;
    flex-direction: column;
  }

  .switch-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1rem 1.25rem;
  }

  .switch-info {
    flex: 1;
    min-width: 0;
  }

  .switch-label {
    font-size: 0.875rem;
    font-weight: 500;
    color: hsl(var(--foreground));
  }

  .switch-description {
    margin-top: 0.125rem;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: hsl(var(--muted-foreground));
  }

  .switch {
    position: relative;
    width: 40px;
    height: 24px;
    flex-shrink: 0;
    padding: 0;
    border-radius: 999px;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--secondary));
    cursor: pointer;
    transition: background var(--ds-duration-fast) ease, border-color var(--ds-duration-fast) ease;
  }

  .switch.on {
    background: hsl(var(--primary));
    border-color: hsl(var(--primary));
  }

  .switch-thumb {
    position: absolute;
    top: 50%;
    left: 2px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: hsl(var(--background));
    transform: translateY(-50%);
    transition: transform var(--ds-duration-fast) var(--ds-ease-out);
  }

  .switch.on .switch-thumb {
    transform: translateY(-50%) translateX(16px);
  }

  @media (max-width: 640px) {
    .settings-main {
      width: min(100% - 1.5rem, 720px);
      padding: 5.25rem 0 3rem;
    }

    .settings-row {
      flex-direction: column;
      align-items: stretch;
      gap: 0.875rem;
    }

    .row-control {
      justify-content: flex-start;
      flex-wrap: wrap;
    }

    .inline-edit {
      flex-wrap: wrap;
    }

    .inline-edit :global(.wl-input) {
      flex: 1 1 100%;
    }

    .theme-cards {
      gap: 0.5rem;
    }

    .profile-row {
      flex-wrap: wrap;
    }

    .coming-soon {
      padding-left: 1.25rem;
    }
  }
</style>
