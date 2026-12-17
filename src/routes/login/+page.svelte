<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/stores";
  import AuthShell from "$lib/components/auth/AuthShell.svelte";
  import AuthTabBar from "$lib/components/auth/AuthTabBar.svelte";
  import OAuthButtons from "$lib/components/auth/OAuthButtons.svelte";
  import authStore from "../../stores/auth.store";

  let email = $state("");
  let password = $state("");
  let error = $state("");
  let submitting = $state(false);
  let unverified = $state(false);
  let resendCooldown = $state(0);
  let resendLoading = $state(false);
  let resendSent = $state(false);
  let showPassword = $state(false);

  // Studio/auth gate signals a server config error via ?reason=auth-unavailable
  // (WL-002) — show it instead of silently failing.
  let serverAuthIssue = $derived(
    $page.url.searchParams.get("reason") === "auth-unavailable"
  );

  // ponytail: reactive guard — no race with authStore.init()
  $effect(() => {
    if ($authStore.isLoggedIn && !$authStore.loading) {
      goto("/projects", { replaceState: true });
    }
  });

  async function handleSignIn() {
    error = "";
    submitting = true;
    unverified = false;
    try {
      await authStore.signInEmail(email, password);
      // ponytail: $effect handles redirect after store updates
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Sign in failed";
      if (msg.toLowerCase().includes("verify") || msg.toLowerCase().includes("unverified")) {
        unverified = true;
        error = "";
      } else {
        error = msg;
      }
    } finally {
      submitting = false;
    }
  }

  async function handleResend() {
    resendLoading = true;
    error = "";
    try {
      await authStore.resendVerification(email);
      resendSent = true;
      resendCooldown = 60;
      const interval = setInterval(() => {
        resendCooldown--;
        if (resendCooldown <= 0) clearInterval(interval);
      }, 1000);
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : "Failed to resend";
    } finally {
      resendLoading = false;
    }
  }
</script>

<svelte:head>
  <title>Wireloop — Sign In</title>
</svelte:head>

<AuthShell eyebrow="ACCOUNT" title="Welcome back" description="Sign in to your account">
  <AuthTabBar active="signin" />

  {#if error}
    <div class="wl-alert wl-alert-danger" role="alert">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="auth-alert-icon shrink-0">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{error}</span>
    </div>
  {/if}

  {#if serverAuthIssue}
    <div class="wl-alert wl-alert-danger" role="alert">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="auth-alert-icon shrink-0">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <div class="flex flex-col gap-1">
        <span>Sign-in is temporarily unavailable. Please try again in a few minutes.</span>
        <p class="wl-help">
          The server's authentication service isn't configured (missing database or auth secret).
        </p>
      </div>
    </div>
  {/if}

  {#if unverified}
    <div class="wl-alert wl-alert-info flex-col items-stretch" role="status">
      <div class="flex items-start gap-2.5">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="auth-alert-icon shrink-0 text-accent">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
        <div>
          <p class="text-[13.5px] font-medium text-foreground">Please verify your email address</p>
          <p class="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
            We sent a verification link to <strong class="font-medium text-foreground">{email}</strong>.
            {#if resendSent}
              A new verification email has been sent.
            {/if}
          </p>
        </div>
      </div>
      <button
        type="button"
        class="wl-btn wl-btn-ghost wl-btn-sm wl-btn-block mt-2.5"
        onclick={handleResend}
        disabled={resendCooldown > 0 || resendLoading}
      >
        {resendLoading ? "Sending..." : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend verification email"}
      </button>
    </div>
  {/if}

  <OAuthButtons disabled={serverAuthIssue} />

  <div class="auth-or" aria-hidden="true">
    <span class="auth-or-line"></span>
    <span class="wl-eyebrow">or</span>
    <span class="auth-or-line"></span>
  </div>

  <form onsubmit={(e) => { e.preventDefault(); handleSignIn(); }} class="flex flex-col gap-4">
    <div class="wl-field">
      <label for="email" class="wl-label">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        class="wl-input"
        placeholder="you@example.com"
        bind:value={email}
        required
        disabled={serverAuthIssue}
        autocomplete="email"
      />
    </div>
    <div class="wl-field">
      <div class="flex items-center justify-between gap-2">
        <label for="password" class="wl-label">Password</label>
        <a href="/forgot-password" class="wl-link text-[13px]">Forgot password?</a>
      </div>
      <div class="password-input-wrapper">
        <input
          id="password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          class="wl-input"
          placeholder="••••••••"
          bind:value={password}
          required
          disabled={serverAuthIssue}
          autocomplete="current-password"
        />
        <button
          type="button"
          class="password-toggle"
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          aria-pressed={showPassword}
          onclick={() => showPassword = !showPassword}
          disabled={serverAuthIssue}
        >
          {#if showPassword}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
          {:else}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          {/if}
        </button>
      </div>
    </div>
    <button type="submit" class="wl-btn wl-btn-primary wl-btn-lg wl-btn-block mt-1" disabled={submitting || serverAuthIssue}>
      {submitting ? "Signing in…" : "Sign In"}
    </button>
  </form>

  {#snippet after()}
    <p class="wl-caption">
      Don't have an account? <a href="/signup" class="wl-link">Sign up</a>
    </p>
  {/snippet}
</AuthShell>

<style>
  .auth-alert-icon {
    width: 15px;
    height: 15px;
    margin-top: 2px;
  }
  .auth-or {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .auth-or-line {
    height: 1px;
    flex: 1;
    background: hsl(var(--border));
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
  .password-toggle:hover:not(:disabled) {
    color: hsl(var(--foreground));
    background: hsl(var(--foreground) / 0.06);
  }
  .password-toggle:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
</style>
