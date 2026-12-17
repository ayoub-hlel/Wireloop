<script>
    import Help from '../../../../components/wireloop/block-help/help.svelte'
    import { getBlockHelp } from '../../../../help/help-block-list';
    import { page } from '$app/stores';
    const { blocktype } = $page.params;
    const help = getBlockHelp(blocktype);
</script>

<svelte:head>
  <title>{help ? `${help.blockName} Block Help` : 'Block Help'} · Wireloop</title>
</svelte:head>

<div class="wl-page wl-page-ambient studio-doc-page">
  <header class="studio-doc-top">
    <div class="wl-container-wide studio-doc-top-inner">
      <a href="/" class="wl-brand" aria-label="Wireloop home">
        <img src="/LOGO.svg" alt="" class="wl-brand-img" />
        <span class="wl-wordmark">Wireloop</span>
      </a>
      <a href="/studio/block" class="wl-btn wl-btn-ghost wl-btn-sm">
        <i class="fa fa-arrow-left" aria-hidden="true"></i>
        <span>All blocks</span>
      </a>
    </div>
  </header>

  <main class="studio-doc-main">
    {#if help}
      <div class="doc-help-shell">
        <Help {help} />
        <div class="doc-help-footer">
          <a href="/studio/block" class="wl-btn wl-btn-ghost wl-btn-sm">Back to blocks</a>
          <a href="/studio" class="wl-btn wl-btn-primary wl-btn-sm">Back to Studio</a>
        </div>
      </div>
    {:else}
      <section class="wl-auth-card doc-missing-card" aria-labelledby="help-missing-heading">
        <span class="wl-eyebrow">Block help</span>
        <h1 id="help-missing-heading" class="wl-h1">No help found</h1>
        <p class="wl-subtitle">No help found for {blocktype}.</p>
        <div class="doc-actions">
          <a href="/studio/block" class="wl-btn wl-btn-primary">Back to blocks</a>
          <a href="/studio" class="wl-btn wl-btn-ghost">Back to Studio</a>
        </div>
      </section>
    {/if}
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
    width: min(100% - 2rem, 820px);
    margin-inline: auto;
    padding: 2.25rem 0 3.5rem;
    display: flex;
    justify-content: center;
  }
  .doc-help-shell {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }
  .doc-help-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding-top: 1.25rem;
    border-top: 1px solid hsl(var(--border));
  }
  .doc-missing-card {
    max-width: 30rem;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    align-self: center;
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
    .studio-doc-main {
      width: min(100% - 2rem, 820px);
      padding: 1.5rem 0 2.5rem;
    }
    .doc-missing-card {
      padding: 1.25rem;
    }
    .doc-help-footer,
    .doc-actions {
      width: 100%;
    }
    .doc-help-footer .wl-btn,
    .doc-actions .wl-btn {
      width: 100%;
    }
  }
</style>
