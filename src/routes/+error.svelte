<script lang="ts">
  import { page } from "$app/stores";

  const status = $derived($page.status ?? 500);
  const error = $derived($page.error);
  const isNotFound = $derived(status === 404);
  const isForbidden = $derived(status === 403);
  const heading = $derived(
    isNotFound ? "Page not found" : isForbidden ? "Access denied" : "Something went wrong"
  );
  const message = $derived(
    isNotFound
      ? "The page you're looking for doesn't exist or may have moved."
      : isForbidden
        ? "You don't have permission to view this page. Try signing in with another account."
        : "An unexpected error interrupted this page. Nothing was lost — head back and try again."
  );
  const showDetail = $derived(!isNotFound && !isForbidden && !!error?.message);
</script>

<svelte:head>
  <title>{status} · Wireloop</title>
</svelte:head>

<div class="wl-page wl-page-ambient flex min-h-screen flex-col">
  <nav class="wl-nav-wrap" aria-label="Primary">
    <div class="wl-nav-pill">
      <a href="/" class="wl-brand" aria-label="Wireloop home">
        <img src="/LOGO.svg" alt="" class="wl-brand-img" />
        <span class="wl-wordmark">Wireloop</span>
        <span class="badge-halo badge-sm" aria-hidden="true">
          <span class="badge-halo-in">Beta</span>
        </span>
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
        <a href="/" class="wl-btn wl-btn-ghost wl-btn-sm">Home</a>
      </div>
    </div>
  </nav>

  <main class="wl-auth-shell flex flex-1 items-center justify-center px-4">
    <section class="wl-auth-card flex flex-col items-start gap-3">
      <div
        class="select-none font-[var(--font-heading)] text-[clamp(56px,9vw,84px)] font-medium leading-none tracking-[-0.06em] text-foreground/15"
        aria-hidden="true"
      >
        {status}
      </div>
      <span class="badge-halo badge-sm">
        <span class="badge-halo-in">Error {status}</span>
      </span>
      <h1 class="wl-h1 -mt-1">{heading}</h1>
      <p class="wl-subtitle">{message}</p>
      {#if showDetail}
        <p class="wl-help max-w-full break-words">{error?.message}</p>
      {/if}
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <a href="/" class="wl-btn wl-btn-primary">Go home</a>
        <a href="/studio" class="wl-btn wl-btn-ghost">Open Studio</a>
      </div>
    </section>
  </main>
</div>
