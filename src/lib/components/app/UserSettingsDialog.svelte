<script lang="ts">
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import authStore from "../../../stores/auth.store";
  import { authClient } from "$lib/client/auth-client";
  import { getApiClient } from "../../../stores/api.client";
  import { onErrorMessage } from "../../../help/alerts";
  import { setTheme as applyTheme, getTheme } from "$lib/theme";
  import User from "@lucide/svelte/icons/user";
  import Mail from "@lucide/svelte/icons/mail";
  import AtSign from "@lucide/svelte/icons/at-sign";
  import Palette from "@lucide/svelte/icons/palette";
  import Camera from "@lucide/svelte/icons/camera";
  import Sun from "@lucide/svelte/icons/sun";
  import Moon from "@lucide/svelte/icons/moon";

  // ponytail: single Account tab only — Figma's Community/Notifications/Security
  // tabs have no backing features yet; add tabs when one does.
  let { open = $bindable(false) }: { open: boolean } = $props();

  let uid = $state("");
  let name = $state("");
  let email = $state("");
  let image = $state<string | null>(null);

  let username = $state("");
  let bio = $state("");

  let editingName = $state(false);
  let nameDraft = $state("");
  let saving = $state(false);

  let theme = $state<"light" | "dark">("light");

  authStore.subscribe((auth) => {
    uid = auth.uid ?? "";
    name = auth.user?.name ?? "";
    email = auth.user?.email ?? "";
    image = auth.user?.image ?? null;
  });

  // Load profile + current theme each time dialog opens
  $effect(() => {
    if (!open) return;
    theme = getTheme();
    if (!uid) return;
    getApiClient()
      .query("users:getUserProfile", { userId: uid })
      .then((p) => {
        const profile = p as { username?: string; bio?: string } | null;
        username = profile?.username ?? "";
        bio = profile?.bio ?? "";
      })
      .catch(() => {});
  });

  function getInitials(n: string): string {
    return n.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  }

  async function saveName() {
    const value = nameDraft.trim();
    if (!value) return;
    saving = true;
    try {
      await authClient.updateUser({ name: value });
      await authStore.init();
      editingName = false;
    } catch (e) {
      onErrorMessage("Could not update name.", e);
    } finally {
      saving = false;
    }
  }

  async function saveProfile() {
    saving = true;
    try {
      await getApiClient().mutation("users:updateUserProfile", { username, bio });
    } catch (e) {
      onErrorMessage("Could not update profile.", e);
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
      await authStore.init();
    } catch (err) {
      onErrorMessage("Could not upload avatar.", err);
    } finally {
      saving = false;
    }
  }

  function onThemeChange(value: string) {
    theme = value === "dark" ? "dark" : "light";
    applyTheme(theme);
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="user-settings-dialog sm:max-w-2xl">
    <Dialog.Header class="dialog-head">
      <p class="wl-eyebrow">Account</p>
      <Dialog.Title class="wl-h2 dialog-title">Settings</Dialog.Title>
      <p class="wl-caption">Update your profile, photo, and appearance.</p>
    </Dialog.Header>

    <div class="settings-body">
      <aside class="settings-avatar-col">
        <Avatar.Root class="settings-avatar">
          {#if image}
            <Avatar.Image src={image} alt={name} />
          {/if}
          <Avatar.Fallback>{getInitials(name || "?")}</Avatar.Fallback>
        </Avatar.Root>
        <div class="avatar-info">
          <div class="avatar-name">{name || "User"}</div>
          <div class="avatar-email">{email}</div>
        </div>
        <button
          type="button"
          class="wl-btn wl-btn-ghost wl-btn-sm avatar-edit-btn"
          disabled={saving}
          onclick={() => document.getElementById("avatar-upload")?.click()}
        >
          <Camera size={14} />
          <span>Change photo</span>
        </button>
        <input id="avatar-upload" type="file" accept="image/jpeg,image/png,image/webp" class="avatar-file-input" onchange={uploadAvatar} />
        <p class="wl-help avatar-hint">JPG, PNG or WebP.</p>
      </aside>

      <div class="settings-rows">
        <section class="settings-section">
          <div class="section-head">
            <span class="section-icon"><User size={16} /></span>
            <h3 class="section-title">Name</h3>
          </div>
          {#if editingName}
            <div class="settings-inline-edit">
              <input class="wl-input" bind:value={nameDraft} placeholder="Your name" aria-label="Name" />
              <button type="button" class="wl-btn wl-btn-primary wl-btn-sm" disabled={saving || !nameDraft.trim()} onclick={saveName}>Save</button>
              <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm" onclick={() => (editingName = false)}>Cancel</button>
            </div>
          {:else}
            <div class="value-row">
              <div class="settings-value">{name || "User"}</div>
              <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm" onclick={() => { nameDraft = name; editingName = true; }}>Change name</button>
            </div>
          {/if}

          <div class="wl-divider"></div>

          <div class="email-row">
            <div class="row-label">
              <Mail size={15} />
              <span>Email</span>
            </div>
            <div class="settings-value settings-email">{email}</div>
          </div>
        </section>

        <section class="settings-section">
          <div class="section-head">
            <span class="section-icon"><AtSign size={16} /></span>
            <h3 class="section-title">Profile</h3>
          </div>
          <div class="profile-fields">
            <div class="wl-field">
              <label class="wl-label" for="dialog-username">Username</label>
              <input id="dialog-username" class="wl-input" bind:value={username} placeholder="username" />
            </div>
            <div class="wl-field">
              <label class="wl-label" for="dialog-bio">Bio</label>
              <textarea id="dialog-bio" class="wl-textarea" bind:value={bio} rows={3} placeholder="Tell us about yourself"></textarea>
            </div>
          </div>
          <div class="settings-actions">
            <button type="button" class="wl-btn wl-btn-primary wl-btn-sm" disabled={saving} onclick={saveProfile}>Save profile</button>
          </div>
        </section>

        <section class="settings-section">
          <div class="section-head">
            <span class="section-icon"><Palette size={16} /></span>
            <h3 class="section-title">Theme</h3>
          </div>
          <div class="wl-segmented theme-options" role="radiogroup" aria-label="Theme">
            <button
              type="button"
              class="wl-segment"
              class:active={theme === 'light'}
              onclick={() => onThemeChange('light')}
              aria-label="Light theme"
              aria-pressed={theme === 'light'}
            >
              <Sun size={14} />
              <span>Light</span>
            </button>
            <button
              type="button"
              class="wl-segment"
              class:active={theme === 'dark'}
              onclick={() => onThemeChange('dark')}
              aria-label="Dark theme"
              aria-pressed={theme === 'dark'}
            >
              <Moon size={14} />
              <span>Dark</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  </Dialog.Content>
</Dialog.Root>

<style>
  :global(.user-settings-dialog) {
    max-height: calc(100svh - 2rem);
    overflow-y: auto;
  }

  .dialog-head {
    gap: 0.35rem;
    padding-right: 2rem;
  }

  .dialog-title {
    font-size: 1.375rem;
    line-height: 1.3;
  }

  .settings-body {
    display: flex;
    gap: 1.5rem;
    min-height: 280px;
    max-height: min(70vh, 620px);
    overflow-y: auto;
    padding-right: 0.125rem;
  }

  .settings-avatar-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    width: 10.5rem;
    flex-shrink: 0;
    padding: 1rem 0.75rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-xl);
    background: hsl(var(--foreground) / 0.025);
    text-align: center;
  }

  :global(.settings-avatar) {
    width: 84px !important;
    height: 84px !important;
    font-size: 1.5rem !important;
    border-color: hsl(var(--border));
    background: hsl(var(--foreground) / 0.07);
  }

  .avatar-info {
    min-width: 0;
    max-width: 100%;
  }

  .avatar-name {
    font-size: 0.875rem;
    font-weight: 500;
    color: hsl(var(--foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .avatar-email {
    margin-top: 0.1rem;
    font-size: 0.75rem;
    color: hsl(var(--muted-foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .avatar-edit-btn {
    margin-top: 0.25rem;
    width: 100%;
  }

  .avatar-hint {
    margin: 0;
    font-size: 11.5px;
  }

  .avatar-file-input {
    display: none;
  }

  .settings-rows {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-width: 0;
  }

  .settings-section {
    padding: 0.875rem 1rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-xl);
    background: hsl(var(--card) / 0.4);
  }

  .section-head {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.625rem;
  }

  .section-icon {
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 999px;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--foreground) / 0.04);
    color: hsl(var(--muted-foreground));
  }

  .section-title {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: hsl(var(--foreground));
  }

  .value-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .settings-value {
    font-size: 0.875rem;
    color: hsl(var(--foreground));
  }

  .settings-email {
    color: hsl(var(--muted-foreground));
    overflow-wrap: anywhere;
  }

  .settings-section .wl-divider {
    margin: 0.75rem 0;
  }

  .email-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .row-label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.8125rem;
    color: hsl(var(--muted-foreground));
  }

  .profile-fields {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .settings-inline-edit {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    flex-wrap: wrap;
  }

  .settings-inline-edit :global(.wl-input) {
    flex: 1 1 140px;
    min-width: 0;
  }

  .settings-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 0.75rem;
  }

  .theme-options {
    width: fit-content;
  }

  @media (max-width: 640px) {
    .settings-body {
      flex-direction: column;
      align-items: stretch;
      gap: 1rem;
      max-height: min(72vh, 560px);
    }

    .settings-avatar-col {
      width: 100%;
      flex-direction: row;
      flex-wrap: wrap;
      justify-content: flex-start;
      text-align: left;
      padding: 0.75rem;
    }

    .avatar-info {
      flex: 1;
    }

    .avatar-edit-btn {
      width: auto;
    }

    .avatar-hint {
      flex-basis: 100%;
    }

    .settings-rows {
      width: 100%;
    }
  }
</style>
