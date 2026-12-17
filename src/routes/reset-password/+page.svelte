<script lang="ts">
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import AuthShell from "$lib/components/auth/AuthShell.svelte";
  import authStore from "../../stores/auth.store";

  let token = $state("");
  let password = $state("");
  let confirm = $state("");
  let error = $state("");
  let submitting = $state(false);
  let done = $state(false);
  let showPassword = $state(false);
  let showConfirm = $state(false);

  const passwordsMatch = $derived(
    password.length > 0 && confirm.length > 0 && password === confirm
  );

  $effect(() => {
    const t = $page.url.searchParams.get("token");
    if (t) token = t;
  });

  async function handleReset() {
    error = "";
    if (password !== confirm) {
      error = "Passwords do not match";
      return;
    }
    if (password.length < 8) {
      error = "Password must be at least 8 characters";
      return;
    }
    submitting = true;
    try {
      await authStore.resetPassword(token, password);
      done = true;
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : "Password reset failed";
    } finally {
      submitting = false;
    }
  }
</script>

<svelte:head>
  <title>Wireloop — Set New Password</title>
</svelte:head>

<AuthShell
  eyebrow="NEW PASSWORD"
  title="Set New Password"
  description={done ? "Password updated" : "Enter your new password"}
>
  {#if error}
    <div class="wl-alert wl-alert-danger" role="alert">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="reset-alert-icon shrink-0">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{error}</span>
    </div>
  {/if}

  {#if !token && !done}
      <div class="flex flex-col gap-3">
        <div class="wl-alert wl-alert-info" role="status">
          <div class="flex items-start gap-2.5">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="reset-alert-icon shrink-0 text-accent">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <p class="text-[13.5px] leading-relaxed">
              Invalid or missing reset token. Please request a new password reset link.
            </p>
          </div>
        </div>
        <a href="/forgot-password" class="wl-btn wl-btn-primary wl-btn-block">Request a new link</a>
        <a href="/login" class="wl-btn wl-btn-ghost wl-btn-block">Back to sign in</a>
      </div>
    {:else if done}
    <div class="flex flex-col items-center gap-4 py-2 text-center">
      <div class="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card/50 text-foreground">
        <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <p class="wl-subtitle">
        Your password has been reset successfully.
      </p>
      <button type="button" class="wl-btn wl-btn-primary wl-btn-lg wl-btn-block mt-1" onclick={() => goto("/login")}>
        Sign in with new password
      </button>
    </div>
  {:else}
    <form onsubmit={(e) => { e.preventDefault(); handleReset(); }} class="flex flex-col gap-4">
      <div class="wl-field">
        <label for="password" class="wl-label">New Password</label>
        <div class="password-input-wrapper">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            class="wl-input"
            placeholder="••••••••"
            bind:value={password}
            required
            autocomplete="new-password"
          />
          <button
            type="button"
            class="password-toggle"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            onclick={() => showPassword = !showPassword}
          >
            {#if showPassword}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
            {:else}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            {/if}
          </button>
        </div>
        <p class="wl-help">At least 8 characters with upper and lowercase letters, a number and a symbol.</p>
      </div>
      <div class="wl-field">
        <label for="confirm" class="wl-label">Confirm Password</label>
        <div class="password-input-wrapper">
          <input
            id="confirm"
            name="confirm"
            type={showConfirm ? 'text' : 'password'}
            class="wl-input"
            placeholder="••••••••"
            bind:value={confirm}
            required
            autocomplete="new-password"
          />
          <button
            type="button"
            class="password-toggle"
            aria-label={showConfirm ? 'Hide password confirmation' : 'Show password confirmation'}
            aria-pressed={showConfirm}
            onclick={() => showConfirm = !showConfirm}
          >
            {#if showConfirm}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
            {:else}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            {/if}
          </button>
        </div>
      </div>
      {#if passwordsMatch}
        <div class="wl-alert wl-alert-success" role="status">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="reset-alert-icon shrink-0">
            <path d="M20 6L9 17l-5-5" />
          </svg>
          <span>Passwords match.</span>
        </div>
      {/if}
      <button type="submit" class="wl-btn wl-btn-primary wl-btn-lg wl-btn-block mt-1" disabled={submitting}>
        {submitting ? "Resetting…" : "Reset Password"}
      </button>
    </form>
  {/if}

  {#snippet after()}
    {#if token && !done}
      <p class="wl-caption">
        <a href="/login" class="wl-link">Back to sign in</a>
      </p>
    {/if}
  {/snippet}
</AuthShell>

<style>
  .reset-alert-icon {
    width: 15px;
    height: 15px;
    margin-top: 2px;
  }
  .password-input-wrapper {
    position: relative;
    display: flex;
    align-items: center;
  }
  .password-input-wrapper :global(input) {
    padding-right: 2.75rem;
  }
  .password-toggle {
    position: absolute;
    right: 0.25rem;
    top: 50%;
    transform: translateY(-50%);
    width: 2rem;
    height: 2rem;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: var(--ds-radius-pill);
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    transition:
      color var(--ds-duration-fast) ease,
      background var(--ds-duration-fast) ease;
  }
  .password-toggle:hover {
    color: hsl(var(--foreground));
    background: hsl(var(--foreground) / 0.06);
  }
</style>
