<script lang="ts">
  import { page } from "$app/stores";
  import AuthShell from "$lib/components/auth/AuthShell.svelte";

  let errorMsg = $derived(
    $page.url.searchParams.get("error")
      || $page.url.searchParams.get("error_description")
      || "An unexpected authentication error occurred."
  );
</script>

<svelte:head>
  <title>Wireloop — Auth Error</title>
</svelte:head>

<AuthShell eyebrow="ERROR" title="Sign-in failed" description="Something went wrong during sign-in">
  <div class="wl-alert wl-alert-danger auth-error-alert" role="alert">
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="auth-alert-icon shrink-0">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
    <span class="auth-error-msg">{errorMsg}</span>
  </div>
  <button type="button" class="wl-btn wl-btn-primary wl-btn-lg wl-btn-block" onclick={() => window.location.href = "/login"}>
    Back to sign in
  </button>
</AuthShell>

<style>
  .auth-alert-icon {
    width: 15px;
    height: 15px;
    margin-top: 2px;
  }
  .auth-error-alert {
    overflow-wrap: anywhere;
  }
  .auth-error-msg {
    min-width: 0;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
</style>
