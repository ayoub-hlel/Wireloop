<script lang="ts">
  import { tick } from "svelte";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import X from "@lucide/svelte/icons/x";
  import Sun from "@lucide/svelte/icons/sun";
  import Moon from "@lucide/svelte/icons/moon";
  import Eye from "@lucide/svelte/icons/eye";
  import EyeOff from "@lucide/svelte/icons/eye-off";
  import authStore from "../../../stores/auth.store";
  import { authClient } from "$lib/client/auth-client";
  import { getApiClient } from "../../../stores/api.client";
  import { onErrorMessage, onSuccess } from "../../../help/alerts";
  import { setTheme as applyTheme, getTheme } from "$lib/theme";

  let {
    active = true,
    modal = false,
    onclose,
  }: { active?: boolean; modal?: boolean; onclose?: () => void } = $props();

  const baseId = $props.id();

  const TABS = [
    { id: "account", label: "Account" },
    { id: "notifications", label: "Notifications" },
    { id: "security", label: "Security" },
  ] as const;
  type TabId = (typeof TABS)[number]["id"];

  let activeTab = $state<TabId>("account");
  let scrollEl = $state<HTMLDivElement | null>(null);
  let avatarInput = $state<HTMLInputElement | null>(null);

  let uid = $state("");
  let name = $state("");
  let email = $state("");
  let image = $state<string | null>(null);

  let username = $state("");
  let bio = $state("");

  let editingName = $state(false);
  let nameDraft = $state("");
  let nameInput = $state<HTMLInputElement | null>(null);
  let changeNameBtn = $state<HTMLButtonElement | null>(null);
  let saving = $state(false);

  let theme = $state<"light" | "dark">("light");

  let currentPassword = $state("");
  let newPassword = $state("");
  let confirmPassword = $state("");
  let showPassword = $state(false);
  let changingPassword = $state(false);
  let passwordError = $state("");

  let showDeleteNote = $state(false);
  let show2FANote = $state(false);

  // ── Notification preferences (UI only; no backend yet) ──────────────
  const NOTIF_OPTIONS = [
    { key: "project_activity", label: "Project activity", description: "When someone creates, edits, or deletes a shared project." },
    { key: "invitations", label: "Invitations", description: "When you're invited to an organization or project." },
    { key: "product_updates", label: "Product updates", description: "New features and improvements to Wireloop." },
    { key: "marketing", label: "Marketing emails", description: "Occasional news and offers from the Wireloop team." },
  ] as const;

  type NotifKey = (typeof NOTIF_OPTIONS)[number]["key"];

  const notifOptionsFor = (...keys: NotifKey[]) =>
    NOTIF_OPTIONS.filter((opt) => keys.includes(opt.key));

  const NOTIF_GROUPS = [
    { id: "activity", label: "Activity", options: notifOptionsFor("project_activity", "invitations") },
    { id: "updates", label: "Updates & offers", options: notifOptionsFor("product_updates", "marketing") },
  ];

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

  $effect(() => {
    const unsubscribe = authStore.subscribe((auth) => {
      uid = auth.uid ?? "";
      name = auth.user?.name ?? "";
      email = auth.user?.email ?? "";
      image = auth.user?.image ?? null;
    });
    return unsubscribe;
  });

  // Load profile + current theme whenever the panel becomes active or the user resolves.
  $effect(() => {
    if (!active) return;
    theme = getTheme();
    if (!uid) return;
    const requestedUid = uid;
    getApiClient()
      .query("users:getUserProfile", { userId: requestedUid })
      .then((p) => {
        if (uid !== requestedUid) return;
        const profile = p as { username?: string; bio?: string } | null;
        username = profile?.username ?? "";
        bio = profile?.bio ?? "";
      })
      .catch(() => {});
  });

  function getInitials(n: string): string {
    return n.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  }

  function tabId(id: TabId) {
    return `${baseId}-tab-${id}`;
  }

  function panelId(id: TabId) {
    return `${baseId}-panel-${id}`;
  }

  function selectTab(id: TabId) {
    if (activeTab === id) return;
    activeTab = id;
    if (scrollEl) scrollEl.scrollTop = 0;
  }

  function onTabKeydown(e: KeyboardEvent, index: number) {
    let next = index;
    if (e.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else return;
    e.preventDefault();
    const nextTab = TABS[next];
    selectTab(nextTab.id);
    document.getElementById(tabId(nextTab.id))?.focus();
  }

  function onThemeChange(value: string) {
    theme = value === "dark" ? "dark" : "light";
    applyTheme(theme);
  }

  async function startNameEdit() {
    nameDraft = name;
    editingName = true;
    await tick();
    nameInput?.focus();
    nameInput?.select();
  }

  async function cancelNameEdit() {
    editingName = false;
    await tick();
    changeNameBtn?.focus();
  }

  function onNameKeydown(e: KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      saveName();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelNameEdit();
    }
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
      onErrorMessage("Could not update name.", e);
    } finally {
      saving = false;
    }
  }

  async function saveProfile() {
    saving = true;
    try {
      await getApiClient().mutation("users:updateUserProfile", { username, bio });
      onSuccess("Profile updated");
    } catch (e) {
      onErrorMessage("Could not update profile.", e);
    } finally {
      saving = false;
    }
  }

  async function uploadAvatar(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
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
      onSuccess("Photo updated");
    } catch (err) {
      onErrorMessage("Could not upload avatar.", err);
    } finally {
      saving = false;
      input.value = "";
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
</script>

<div class="sp-root" class:sp-modal={modal}>
  <div class="sp-tabbar">
    <div class="sp-tabs" role="tablist" aria-label="Settings">
      {#each TABS as tab, i (tab.id)}
        <button
          type="button"
          role="tab"
          id={tabId(tab.id)}
          class="sp-tab"
          class:active={activeTab === tab.id}
          aria-selected={activeTab === tab.id}
          aria-controls={panelId(tab.id)}
          tabindex={activeTab === tab.id ? 0 : -1}
          onclick={() => selectTab(tab.id)}
          onkeydown={(e) => onTabKeydown(e, i)}
        >
          {tab.label}
        </button>
      {/each}
    </div>
    {#if onclose}
      <button type="button" class="sp-close" aria-label="Close settings" onclick={onclose}>
        <X size={17} />
      </button>
    {/if}
  </div>

  <div class="sp-scroll" bind:this={scrollEl}>
    {#key activeTab}
      <div
        class="sp-panel"
        role="tabpanel"
        id={panelId(activeTab)}
        aria-labelledby={tabId(activeTab)}
      >
        {#if activeTab === "account"}
          <div class="sp-identity">
            <div class="sp-avatar-col">
              <Avatar.Root class="sp-avatar">
                {#if image}
                  <Avatar.Image src={image} alt={name || "Profile photo"} />
                {/if}
                <Avatar.Fallback>{getInitials(name || "?")}</Avatar.Fallback>
              </Avatar.Root>
              <button
                type="button"
                class="sp-link-btn sp-photo-btn"
                disabled={saving}
                onclick={() => avatarInput?.click()}
              >
                Change photo
              </button>
              <input
                bind:this={avatarInput}
                id={`${baseId}-avatar-upload`}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="sp-file-input"
                onchange={uploadAvatar}
              />
              <p class="sp-hint">JPG, PNG, WebP</p>
            </div>

            <div class="sp-fields">
              <div class="sp-field">
                <div class="sp-field-label">Name</div>
                {#if editingName}
                  <div class="sp-inline-edit">
                    <input
                      bind:this={nameInput}
                      class="wl-input sp-inline-input"
                      bind:value={nameDraft}
                      placeholder="Your name"
                      aria-label="Name"
                      onkeydown={onNameKeydown}
                    />
                    <div class="sp-inline-actions">
                      <button
                        type="button"
                        class="wl-btn wl-btn-primary wl-btn-sm"
                        disabled={saving || !nameDraft.trim()}
                        onclick={saveName}
                      >
                        Save
                      </button>
                      <button type="button" class="wl-btn wl-btn-ghost wl-btn-sm" onclick={cancelNameEdit}>
                        Cancel
                      </button>
                    </div>
                  </div>
                {:else}
                  <div class="sp-value-line">
                    <span class="sp-field-value">{name || "User"}</span>
                    <button type="button" bind:this={changeNameBtn} class="sp-link-btn" onclick={startNameEdit}>Change name</button>
                  </div>
                {/if}
              </div>

              <div class="sp-field">
                <div class="sp-field-label">Email</div>
                <div class="sp-value-line">
                  <span class="sp-field-value sp-field-muted">{email}</span>
                </div>
              </div>
            </div>
          </div>

          <hr class="sp-rule" />

          <section class="sp-section">
            <h3 class="sp-section-title">Profile</h3>
            <div class="sp-form">
              <div class="wl-field">
                <label class="wl-label" for={`${baseId}-username`}>Username</label>
                <input
                  id={`${baseId}-username`}
                  class="wl-input"
                  bind:value={username}
                  placeholder="username"
                />
              </div>
              <div class="wl-field">
                <label class="wl-label" for={`${baseId}-bio`}>Bio</label>
                <textarea
                  id={`${baseId}-bio`}
                  class="wl-textarea"
                  bind:value={bio}
                  rows={3}
                  placeholder="Tell us about yourself"
                ></textarea>
              </div>
            </div>
            <div class="sp-actions">
              <button type="button" class="wl-btn wl-btn-primary wl-btn-sm" disabled={saving} onclick={saveProfile}>
                Save profile
              </button>
            </div>
          </section>

          <hr class="sp-rule" />

          <div class="sp-row">
            <div class="sp-row-copy">
              <h3 class="sp-row-title">Theme</h3>
              <p class="sp-row-desc">Choose how Wireloop looks on this device.</p>
            </div>
            <div class="wl-segmented sp-theme" role="radiogroup" aria-label="Theme">
              <button
                type="button"
                class="wl-segment"
                class:active={theme === "light"}
                onclick={() => onThemeChange("light")}
                aria-label="Light theme"
                aria-pressed={theme === "light"}
              >
                <Sun size={14} />
                <span>Light</span>
              </button>
              <button
                type="button"
                class="wl-segment"
                class:active={theme === "dark"}
                onclick={() => onThemeChange("dark")}
                aria-label="Dark theme"
                aria-pressed={theme === "dark"}
              >
                <Moon size={14} />
                <span>Dark</span>
              </button>
            </div>
          </div>
        {:else if activeTab === "notifications"}
          {#each NOTIF_GROUPS as group (group.id)}
            <section class="sp-section" aria-labelledby={`${baseId}-group-${group.id}`}>
              <h3 class="sp-group-title" id={`${baseId}-group-${group.id}`}>{group.label}</h3>
              <div class="sp-toggle-list">
                {#each group.options as opt, i (opt.key)}
                  {#if i > 0}<hr class="sp-rule" />{/if}
                  <div class="sp-toggle-row">
                    <div class="sp-toggle-copy">
                      <span class="sp-toggle-label" id={`${baseId}-notif-${opt.key}`}>{opt.label}</span>
                      <span class="sp-toggle-desc" id={`${baseId}-notif-${opt.key}-desc`}>{opt.description}</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifPrefs[opt.key]}
                      aria-labelledby={`${baseId}-notif-${opt.key}`}
                      aria-describedby={`${baseId}-notif-${opt.key}-desc`}
                      class="sp-switch"
                      class:on={notifPrefs[opt.key]}
                      onclick={() => toggleNotif(opt.key)}
                    >
                      <span class="sp-switch-thumb"></span>
                    </button>
                  </div>
                {/each}
              </div>
            </section>
          {/each}
          <p class="wl-caption sp-footnote">
            Notification preferences are saved on this device. For more information, review our
            <a class="wl-link" href="/privacy">Privacy Policy</a>.
          </p>
        {:else}
          <section class="sp-section" aria-labelledby={`${baseId}-password-title`}>
            <div class="sp-section-head">
              <h3 class="sp-section-title" id={`${baseId}-password-title`}>Password</h3>
              <p class="sp-row-desc">Use at least 8 characters and don't reuse your old password.</p>
            </div>
            <div class="sp-form">
              <div class="wl-field">
                <label class="wl-label" for={`${baseId}-current-pw`}>Current password</label>
                <div class="sp-pw-wrap">
                  <input
                    id={`${baseId}-current-pw`}
                    class="wl-input sp-pw-input"
                    type={showPassword ? "text" : "password"}
                    bind:value={currentPassword}
                  />
                  <button
                    type="button"
                    class="sp-pw-toggle"
                    aria-label="Toggle password visibility"
                    aria-pressed={showPassword}
                    onclick={() => (showPassword = !showPassword)}
                  >
                    {#if showPassword}
                      <EyeOff size={16} />
                    {:else}
                      <Eye size={16} />
                    {/if}
                  </button>
                </div>
              </div>
              <div class="wl-field">
                <label class="wl-label" for={`${baseId}-new-pw`}>New password</label>
                <input
                  id={`${baseId}-new-pw`}
                  class="wl-input"
                  type={showPassword ? "text" : "password"}
                  bind:value={newPassword}
                />
              </div>
              <div class="wl-field">
                <label class="wl-label" for={`${baseId}-confirm-pw`}>Confirm new password</label>
                <input
                  id={`${baseId}-confirm-pw`}
                  class="wl-input"
                  type={showPassword ? "text" : "password"}
                  bind:value={confirmPassword}
                />
              </div>
            </div>
            {#if passwordError}
              <p class="wl-alert wl-alert-danger sp-error" role="alert">{passwordError}</p>
            {/if}
            <div class="sp-actions">
              <button
                type="button"
                class="wl-btn wl-btn-primary wl-btn-sm"
                disabled={changingPassword || newPassword.length < 8 || !currentPassword || newPassword !== confirmPassword}
                onclick={changePassword}
              >
                {changingPassword ? "Changing..." : "Change password"}
              </button>
            </div>
          </section>

          <hr class="sp-rule" />

          <div class="sp-row">
            <div class="sp-row-copy">
              <h3 class="sp-row-title">Two-factor authentication</h3>
              <p class="sp-row-desc">Add an extra layer of security to your account with an authenticator app.</p>
            </div>
            <button
              type="button"
              class="wl-btn wl-btn-ghost wl-btn-sm sp-nowrap"
              aria-expanded={show2FANote}
              onclick={() => (show2FANote = !show2FANote)}
            >
              Enable two-factor authentication
            </button>
          </div>
          {#if show2FANote}
            <p class="sp-note" role="status">
              Two-factor authentication is coming soon — we'll let you know when you can enable it.
            </p>
          {/if}

          <hr class="sp-rule" />

          <section class="sp-danger" aria-labelledby={`${baseId}-danger-title`}>
            <h3 class="sp-section-title" id={`${baseId}-danger-title`}>Danger zone</h3>
            <div class="sp-row">
              <div class="sp-row-copy">
                <p class="sp-row-desc">Permanently delete your account and all your projects. This can't be undone.</p>
              </div>
              <button
                type="button"
                class="wl-btn wl-btn-danger wl-btn-sm sp-nowrap"
                aria-expanded={showDeleteNote}
                onclick={() => (showDeleteNote = !showDeleteNote)}
              >
                Delete account
              </button>
            </div>
            {#if showDeleteNote}
              <p class="sp-note" role="status">
                Account deletion isn't available yet — we'll let you know when it is.
              </p>
            {/if}
          </section>
        {/if}
      </div>
    {/key}
  </div>
</div>

<style>
  .sp-root {
    width: 100%;
    min-width: 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
    color: hsl(var(--foreground));
    font-family: var(--font-sans);
  }

  .sp-root.sp-modal {
    max-height: 85vh;
  }

  /* ── Top tab row ─────────────────────────────────────────────── */
  .sp-tabbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex: none;
    padding: 8px 10px 8px 12px;
    border-bottom: var(--ds-border-width) solid hsl(var(--border));
  }

  .sp-tabs {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .sp-tabs::-webkit-scrollbar {
    display: none;
  }

  .sp-tab {
    flex: 0 0 auto;
    height: 32px;
    padding: 6px 12px 6px 12px;
    line-height: 1.2;
    border: 0;
    border-radius: var(--ds-radius-pill);
    background: transparent;
    color: hsl(var(--muted-foreground));
    font-family: var(--font-sans);
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }

  .sp-tab:hover {
    color: hsl(var(--foreground));
    background: hsl(var(--foreground) / 0.04);
  }

  .sp-tab.active {
    background: hsl(var(--foreground) / 0.08);
    color: hsl(var(--foreground));
  }

  .sp-tab:active {
    scale: 0.98;
  }

  .sp-close {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: var(--ds-radius-pill);
    background: transparent;
    color: hsl(var(--muted-foreground));
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }

  .sp-close:hover {
    background: hsl(var(--foreground) / 0.06);
    color: hsl(var(--foreground));
  }

  .sp-close:active {
    scale: 0.94;
  }

  /* ── Scroll column ───────────────────────────────────────────── */
  .sp-scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 20px 24px 24px;
    scrollbar-width: thin;
  }

  .sp-panel {
    display: flex;
    flex-direction: column;
    gap: 18px;
    min-width: 0;
    animation: sp-panel-in 160ms var(--ds-ease-out) both;
  }

  @keyframes sp-panel-in {
    from {
      opacity: 0;
      transform: translateY(3px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  .sp-rule {
    height: 1px;
    width: 100%;
    margin: 0;
    border: 0;
    background: hsl(var(--border));
    flex: none;
  }

  /* ── Account: identity ───────────────────────────────────────── */
  .sp-identity {
    display: grid;
    grid-template-columns: 96px minmax(0, 1fr);
    gap: 28px;
    align-items: start;
  }

  .sp-avatar-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    min-width: 0;
    text-align: center;
  }

  :global(.sp-avatar) {
    width: 96px !important;
    height: 96px !important;
    flex: none;
    border: var(--ds-border-width) solid hsl(var(--border));
    background: hsl(var(--foreground) / 0.07);
    font-size: 1.5rem !important;
    overflow: hidden;
  }

  .sp-photo-btn {
    margin-top: 4px;
  }

  .sp-hint {
    margin: 0;
    font-size: 11.5px;
    line-height: 1.4;
    color: hsl(var(--text-subtle));
  }

  .sp-file-input {
    display: none;
  }

  .sp-fields {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }

  .sp-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .sp-field-label {
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: -0.005em;
    color: hsl(var(--foreground));
  }

  .sp-value-line {
    display: flex;
    align-items: baseline;
    justify-content: flex-start;
    gap: 4px 10px;
    flex-wrap: wrap;
    min-width: 0;
  }

  .sp-field-value {
    font-size: 13.5px;
    line-height: 1.5;
    color: hsl(var(--foreground));
    overflow-wrap: anywhere;
    min-width: 0;
  }

  .sp-field-muted {
    color: hsl(var(--muted-foreground));
  }

  .sp-link-btn {
    padding: 0;
    border: 0;
    background: transparent;
    font-family: var(--font-sans);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.5;
    color: hsl(var(--foreground));
    text-decoration: underline;
    text-decoration-color: hsl(var(--border-strong));
    text-underline-offset: 3px;
    transition:
      color var(--ds-duration-fast) ease,
      text-decoration-color var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }

  .sp-link-btn:hover {
    color: hsl(var(--accent));
    text-decoration-color: hsl(var(--accent) / 0.5);
  }

  .sp-link-btn:active {
    scale: 0.98;
  }

  .sp-link-btn:disabled {
    opacity: 0.5;
    pointer-events: none;
  }

  /* ── Sections & forms ────────────────────────────────────────── */
  .sp-section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .sp-section-head {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .sp-section-title {
    margin: 0;
    font-size: 13.5px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: -0.005em;
    color: hsl(var(--foreground));
  }

  .sp-group-title {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: -0.005em;
    color: hsl(var(--foreground));
  }

  .sp-form {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .sp-inline-edit {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .sp-inline-input {
    width: 100%;
  }

  .sp-inline-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .sp-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .sp-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px 20px;
    flex-wrap: wrap;
    min-width: 0;
  }

  .sp-row-copy {
    flex: 1 1 220px;
    min-width: 0;
  }

  .sp-row-title {
    margin: 0;
    font-size: 13.5px;
    font-weight: 500;
    line-height: 1.4;
    color: hsl(var(--foreground));
  }

  .sp-row-desc {
    margin: 2px 0 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: hsl(var(--muted-foreground));
  }

  .sp-section-head .sp-row-desc {
    margin-top: 0;
  }

  .sp-theme {
    flex: none;
  }

  .sp-nowrap {
    flex: none;
  }

  /* ── Notifications ───────────────────────────────────────────── */
  .sp-toggle-list {
    display: flex;
    flex-direction: column;
  }

  .sp-toggle-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    padding: 12px 0;
    min-width: 0;
  }

  .sp-toggle-row:first-child {
    padding-top: 0;
  }

  .sp-toggle-row:last-child {
    padding-bottom: 0;
  }

  .sp-toggle-list > .sp-rule + .sp-toggle-row {
    padding-top: 12px;
  }

  .sp-toggle-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .sp-toggle-label {
    font-size: 13.5px;
    font-weight: 500;
    line-height: 1.4;
    color: hsl(var(--foreground));
  }

  .sp-toggle-desc {
    font-size: 12.5px;
    line-height: 1.5;
    color: hsl(var(--muted-foreground));
  }

  .sp-switch {
    position: relative;
    flex: none;
    width: 40px;
    height: 24px;
    margin-top: 1px;
    padding: 0;
    border: 0;
    border-radius: var(--ds-radius-pill);
    background: hsl(var(--foreground) / 0.14);
    transition:
      background var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }

  .sp-switch.on {
    background: hsl(var(--primary));
  }

  .sp-switch:active {
    scale: 0.96;
  }

  .sp-switch-thumb {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 18px;
    height: 18px;
    border-radius: var(--ds-radius-pill);
    background: hsl(var(--foreground) / 0.72);
    box-shadow: var(--shadow-card);
    transition:
      transform var(--ds-duration-fast) var(--ds-ease-out),
      background var(--ds-duration-fast) ease;
  }

  .sp-switch.on .sp-switch-thumb {
    transform: translateX(16px);
    background: hsl(var(--primary-foreground));
  }

  .sp-footnote {
    margin: 0;
  }

  /* ── Security ────────────────────────────────────────────────── */
  .sp-pw-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }

  .sp-pw-input {
    padding-right: 2.5rem;
  }

  .sp-pw-toggle {
    position: absolute;
    right: 4px;
    top: 50%;
    transform: translateY(-50%);
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: var(--ds-radius-md);
    background: transparent;
    color: hsl(var(--muted-foreground));
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }

  .sp-pw-toggle:hover {
    background: hsl(var(--foreground) / 0.06);
    color: hsl(var(--foreground));
  }

  .sp-pw-toggle:active {
    scale: 0.94;
  }

  .sp-error {
    margin: 0;
  }

  .sp-note {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: hsl(var(--muted-foreground));
  }

  .sp-danger {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }

  /* ── Responsive ──────────────────────────────────────────────── */
  @media (max-width: 560px) {
    .sp-tabbar {
      padding: 6px 8px 6px 8px;
    }

    .sp-tab {
      height: 32px;
      padding: 6px 10px 6px 10px;
    }

    .sp-scroll {
      padding: 16px 16px 20px;
    }

    .sp-identity {
      grid-template-columns: 1fr;
      gap: 14px;
    }

    .sp-avatar-col {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-start;
      gap: 4px 12px;
      text-align: left;
    }

    :global(.sp-avatar) {
      width: 64px !important;
      height: 64px !important;
      font-size: 1.125rem !important;
    }

    .sp-photo-btn {
      margin-top: 0;
    }

    .sp-hint {
      flex-basis: 100%;
    }

    .sp-actions {
      justify-content: flex-start;
    }
  }
</style>
