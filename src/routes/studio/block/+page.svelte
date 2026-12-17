<svelte:head>
  <title>Wireloop - Blocks Page</title>
</svelte:head>

<div class="wl-page wl-page-ambient studio-doc-page">
  <header class="studio-doc-top">
    <div class="wl-container-wide studio-doc-top-inner">
      <a href="/" class="wl-brand" aria-label="Wireloop home">
        <img src="/LOGO.svg" alt="" class="wl-brand-img" />
        <span class="wl-wordmark">Wireloop</span>
      </a>
      <a href="/studio" class="wl-btn wl-btn-ghost wl-btn-sm">Back to Studio</a>
    </div>
  </header>

  <main class="studio-doc-main">
    <section class="wl-auth-card doc-index-card" aria-labelledby="blocks-index-heading">
      <span class="wl-eyebrow">Reference</span>
      <h1 id="blocks-index-heading" class="wl-h1">Blocks &amp; Help</h1>
      <p class="wl-subtitle">
        Short guides and reference notes for the blocks you use in Wireloop Studio.
      </p>

      <div class="doc-index-links">
        <a href="/studio/block/debug" class="wl-card doc-index-link">
          <span class="doc-link-icon" aria-hidden="true">
            <i class="fa fa-bug"></i>
          </span>
          <span class="doc-link-body">
            <span class="doc-link-title">Debug</span>
            <span class="doc-link-desc">Pause and inspect runtime values with the Debug block.</span>
          </span>
          <i class="fa fa-arrow-right doc-link-arrow" aria-hidden="true"></i>
        </a>
      </div>

      <div class="doc-actions">
        <a class="wl-btn wl-btn-primary" href="/studio">Back to Studio</a>
      </div>
    </section>
  </main>
</div>

<style>
  .studio-doc-page {
    position: fixed;
    inset: 0;
    z-index: 80;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    min-height: 100svh;
  }
  .studio-doc-top {
    padding: 0.55rem 0 0;
  }
  .studio-doc-top-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.55rem 0.75rem 0.55rem 1rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-pill);
    background: hsl(var(--card) / 0.52);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }
  .studio-doc-main {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem 1rem 3rem;
  }
  .doc-index-card {
    max-width: 34rem;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
  }
  .doc-index-card .wl-h1 {
    margin-top: 0.125rem;
  }
  .doc-index-links {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    width: 100%;
    margin-top: 0.75rem;
  }
  .doc-index-link {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    padding: 0.75rem 0.875rem;
    color: hsl(var(--foreground));
    text-decoration: none;
    border-radius: var(--ds-radius-lg);
    transition:
      border-color var(--ds-duration-fast) ease,
      background-color var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }
  .doc-index-link:hover {
    border-color: hsl(var(--border-strong));
    background: hsl(var(--card) / 0.62);
  }
  .doc-index-link:active {
    scale: 0.99;
  }
  .doc-link-icon {
    display: inline-grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    flex-shrink: 0;
    border-radius: var(--ds-radius-md);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--foreground) / 0.045);
    color: hsl(var(--muted-foreground));
    font-size: 13px;
  }
  .doc-link-body {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
    flex: 1;
  }
  .doc-link-title {
    font-family: var(--font-heading);
    font-size: 14.5px;
    font-weight: 500;
    letter-spacing: -0.005em;
    color: hsl(var(--foreground));
  }
  .doc-link-desc {
    font-size: 12.5px;
    line-height: 1.45;
    color: hsl(var(--muted-foreground));
  }
  .doc-link-arrow {
    font-size: 11px;
    color: hsl(var(--muted-foreground));
    transition: color var(--ds-duration-fast) ease, transform var(--ds-duration-fast) var(--ds-ease-out);
  }
  .doc-index-link:hover .doc-link-arrow {
    color: hsl(var(--foreground));
    transform: translateX(2px);
  }
  .doc-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }
  @media (max-width: 480px) {
    .studio-doc-top-inner {
      padding: 0.4rem 0.5rem 0.4rem 0.875rem;
    }
    .doc-index-card {
      padding: 1.25rem;
    }
    .doc-actions {
      width: 100%;
    }
    .doc-actions .wl-btn {
      width: 100%;
    }
  }
</style>
