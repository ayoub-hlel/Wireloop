<script lang="ts">
  import AuthShell from "$lib/components/auth/AuthShell.svelte";
  import authStore from "../../stores/auth.store";

  let email = $state("");
  let error = $state("");
  let submitting = $state(false);
  let sent = $state(false);
</script>

<svelte:head>
  <title>Wireloop — Reset Password</title>
</svelte:head>

<AuthShell
  eyebrow="RECOVERY"
  title="Reset Password"
  description={sent ? "Check your email" : "Enter your email to receive a reset link"}
>
  {#if error}
    <div class="wl-alert wl-alert-danger" role="alert">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="forgot-alert-icon shrink-0">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{error}</span>
    </div>
  {/if}

  {#if sent}
    <div class="flex flex-col items-center gap-4 py-2 text-center">
      <div class="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card/50 text-foreground">
        <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </div>
      <p class="wl-subtitle">
        If an account exists for <strong class="font-medium text-foreground">{email}</strong>,
        you'll receive a password reset link shortly.
      </p>
    </div>
  {:else}
    <form onsubmit={async (e) => {
      e.preventDefault();
      error = "";
      submitting = true;
      try {
        await authStore.forgetPassword(email);
        sent = true;
      } catch (e: unknown) {
        error = e instanceof Error ? e.message : "Failed to send reset email";
      } finally {
        submitting = false;
      }
    }} class="flex flex-col gap-4">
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
      <button type="submit" class="wl-btn wl-btn-primary wl-btn-lg wl-btn-block mt-1" disabled={submitting}>
        {submitting ? "Sending…" : "Send Reset Link"}
      </button>
    </form>
  {/if}

  {#snippet after()}
    <p class="wl-caption">
      Remembered your password? <a href="/login" class="wl-link">Back to sign in</a>
    </p>
  {/snippet}
</AuthShell>

<style>
  .forgot-alert-icon {
    width: 15px;
    height: 15px;
    margin-top: 2px;
  }
</style>
