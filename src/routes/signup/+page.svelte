<script lang="ts">
  import AuthShell from "$lib/components/auth/AuthShell.svelte";
  import AuthTabBar from "$lib/components/auth/AuthTabBar.svelte";
  import OAuthButtons from "$lib/components/auth/OAuthButtons.svelte";
  import { goto } from "$app/navigation";
  import authStore from "../../stores/auth.store";

  // ponytail: reactive guard — no race with authStore.init()
  $effect(() => {
    if ($authStore.isLoggedIn && !$authStore.loading) {
      goto("/projects", { replaceState: true });
    }
  });

  let username = $state("");
  let email = $state("");
  let password = $state("");
  let error = $state("");
  let submitting = $state(false);
  let sentEmail = $state("");
  let resendCooldown = $state(0);
  let resendLoading = $state(false);
  let showPassword = $state(false);
  let agreePrivacy = $state(false);

  async function handleSignUp() {
    error = "";
    if (!agreePrivacy) {
      error = "You must agree to the Privacy Policy to create an account.";
      return;
    }
    submitting = true;
    try {
      await authStore.signUp(email, password, username);
      // Truthful UX: in dev (verification disabled) better-auth signs the user
      // in during signUp — refresh the session store and let the redirect guard
      // take over. Only claim "we sent an email" when no session was granted.
      await authStore.init(true);
      if (!$authStore.isLoggedIn) {
        sentEmail = email;
        resendCooldown = 60;
        const interval = setInterval(() => {
          resendCooldown--;
          if (resendCooldown <= 0) clearInterval(interval);
        }, 1000);
      }
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : "Sign up failed";
    } finally {
      submitting = false;
    }
  }

  async function handleResend() {
    resendLoading = true;
    error = "";
    try {
      await authStore.resendVerification(sentEmail);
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
  <title>Wireloop — Sign Up</title>
</svelte:head>

<AuthShell
  eyebrow={sentEmail ? "ONE MORE STEP" : "GET STARTED"}
  title={sentEmail ? "Verify your email" : "Create your account"}
  description={sentEmail ? "Check your inbox to continue" : "Start building with Wireloop"}
>
  {#if !sentEmail}
    <AuthTabBar active="signup" />
  {/if}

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

  {#if sentEmail}
    <div class="flex flex-col items-center gap-4 py-2 text-center">
      <div class="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card/50 text-foreground">
        <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </div>
      <p class="wl-subtitle">
        We sent a verification email to <strong class="font-medium text-foreground">{sentEmail}</strong>.
        Click the link in the email to verify your account.
      </p>
      <p class="wl-caption">
        After verifying, you'll be redirected to set up your profile.
      </p>
      <button
        type="button"
        class="wl-btn wl-btn-ghost wl-btn-block mt-1"
        onclick={handleResend}
        disabled={resendCooldown > 0 || resendLoading}
      >
        {resendLoading ? "Sending..." : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend verification email"}
      </button>
    </div>
  {:else}
    <OAuthButtons />

    <div class="auth-or" aria-hidden="true">
      <span class="auth-or-line"></span>
      <span class="wl-eyebrow">or</span>
      <span class="auth-or-line"></span>
    </div>

    <form onsubmit={(e) => { e.preventDefault(); handleSignUp(); }} class="flex flex-col gap-3">
      <div class="wl-field">
        <label for="username" class="wl-label">Username</label>
        <input
          id="username"
          name="username"
          type="text"
          class="wl-input"
          placeholder="Choose a username"
          bind:value={username}
          required
          autocomplete="username"
        />
        <p class="wl-help">2–30 characters. Letters, numbers, hyphens and underscores.</p>
      </div>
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
          autocomplete="email"
        />
      </div>
      <div class="wl-field">
        <label for="password" class="wl-label">Password</label>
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
      <label class="privacy-check">
        <input type="checkbox" bind:checked={agreePrivacy} />
        <span>I agree to the <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a></span>
      </label>
      <button type="submit" class="wl-btn wl-btn-primary wl-btn-lg wl-btn-block mt-1" disabled={submitting || !agreePrivacy}>
        {submitting ? "Creating account…" : "Create Account"}
      </button>
    </form>
  {/if}

  {#snippet after()}
    <p class="wl-caption">
      Already have an account? <a href="/login" class="wl-link">Sign in</a>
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
  .password-toggle:hover {
    color: hsl(var(--foreground));
    background: hsl(var(--foreground) / 0.06);
  }
  .privacy-check {
    display: flex;
    align-items: flex-start;
    gap: 0.55rem;
    font-size: 13px;
    line-height: 1.45;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
  }
  .privacy-check input[type="checkbox"] {
    appearance: none;
    -webkit-appearance: none;
    width: 16px;
    height: 16px;
    margin: 1px 0 0;
    flex: none;
    display: grid;
    place-items: center;
    border: 1px solid hsl(var(--border-strong));
    border-radius: 4px;
    background: hsl(var(--background) / 0.7);
    cursor: pointer;
    transition:
      background var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease;
  }
  .privacy-check input[type="checkbox"]:checked {
    background: hsl(var(--primary));
    border-color: hsl(var(--primary));
  }
  .privacy-check input[type="checkbox"]:checked::after {
    content: "";
    width: 8px;
    height: 4px;
    border-left: 1.5px solid hsl(var(--primary-foreground));
    border-bottom: 1.5px solid hsl(var(--primary-foreground));
    transform: translateY(-1px) rotate(-45deg);
  }
  .privacy-check input[type="checkbox"]:focus-visible {
    outline: 2px solid hsl(var(--ring) / 0.75);
    outline-offset: 2px;
  }
  .privacy-check a {
    color: hsl(var(--foreground));
    text-decoration: underline;
    text-decoration-color: hsl(var(--border-strong));
    text-underline-offset: 3px;
    transition: color var(--ds-duration-fast) ease;
  }
  .privacy-check a:hover {
    color: hsl(var(--accent));
  }
</style>
