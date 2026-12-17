<script lang="ts">
  let props = $props();
  let status = $derived(props.status);
  let error = $derived(props.error);

  const isNotFound = $derived(status === 404);
  const isForbidden = $derived(status === 403);
  const heading = $derived(
    isNotFound ? 'Project not found' : isForbidden ? 'Access denied' : 'Something went wrong'
  );
  const message = $derived(
    isNotFound
      ? 'This project may have been moved or deleted. Head back to your projects to pick up where you left off.'
      : isForbidden
        ? "You don't have permission to open this project. Try another project or ask its owner for access."
        : 'An unexpected error interrupted the Studio. Your saved projects are safe, so head back and try again.'
  );
  const showDetail = $derived(!isNotFound && !isForbidden && !!error?.message);
</script>

<svelte:head>
  <title>{status} · Wireloop</title>
</svelte:head>

<div class="wl-page wl-page-ambient studio-error-page">
  <header class="wl-container-wide studio-error-top">
    <a href="/" class="wl-brand" aria-label="Wireloop home">
      <img src="/LOGO.svg" alt="" class="wl-brand-img" />
      <span class="wl-wordmark">Wireloop</span>
    </a>
  </header>

  <main class="wl-auth-main studio-error-main">
    <section class="wl-auth-card studio-error-card" aria-labelledby="studio-error-heading">
      <div class="studio-error-code" aria-hidden="true">{status}</div>
      <span class="wl-eyebrow">Error {status}</span>
      <h1 id="studio-error-heading" class="wl-h1">{heading}</h1>
      <p class="wl-subtitle">{message}</p>

      {#if showDetail}
        <p class="wl-help studio-error-detail">{error?.message}</p>
      {/if}

      <div class="studio-error-actions">
        <a class="wl-btn wl-btn-primary" href="/projects">Back to projects</a>
        <a class="wl-btn wl-btn-ghost" href="/">Go home</a>
      </div>

      <a class="wl-link studio-error-studio-link" href="/studio">Return to Studio</a>
    </section>
  </main>
</div>

<style>
  .studio-error-page {
    display: flex;
    flex-direction: column;
    min-height: 100svh;
  }
  .studio-error-top {
    padding-top: 1.25rem;
  }
  .studio-error-main {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem 1rem 3rem;
  }
  .studio-error-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    max-width: 30rem;
  }
  .studio-error-code {
    font-family: var(--font-heading);
    font-size: clamp(56px, 11vw, 88px);
    font-weight: 500;
    line-height: 0.9;
    letter-spacing: -0.06em;
    color: hsl(var(--foreground) / 0.14);
    user-select: none;
  }
  .studio-error-card .wl-h1 {
    margin-top: -0.25rem;
  }
  .studio-error-detail {
    max-width: 100%;
    overflow-wrap: anywhere;
    padding: 0.625rem 0.75rem;
    width: 100%;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--foreground) / 0.035);
  }
  .studio-error-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }
  .studio-error-studio-link {
    font-size: 13px;
    margin-top: 0.25rem;
  }
  @media (max-width: 480px) {
    .studio-error-actions {
      flex-direction: column;
      align-items: stretch;
      width: 100%;
    }
  }
</style>
