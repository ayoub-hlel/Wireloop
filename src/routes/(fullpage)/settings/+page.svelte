<script lang="ts">
  import ArrowLeft from "@lucide/svelte/icons/arrow-left";
  import SettingsPanel from "$lib/components/app/SettingsPanel.svelte";
</script>

<svelte:head>
  <title>Wireloop - Settings</title>
</svelte:head>

<div class="wl-page settings-page">
  <main class="settings-main">
    <a href="/projects" class="back-link">
      <ArrowLeft size={15} />
      <span>Projects</span>
    </a>
    <div class="settings-surface">
      <SettingsPanel />
    </div>
  </main>
</div>

<style>
  .settings-page {
    min-height: 100svh;
  }

  .settings-main {
    width: min(100% - 2rem, 680px);
    margin: 0 auto;
    padding: 4.5rem 0 4rem;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .back-link {
    display: inline-flex;
    align-self: flex-start;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 10px 0 8px;
    margin-left: -8px;
    border-radius: var(--ds-radius-pill);
    color: hsl(var(--muted-foreground));
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    transition:
      color var(--ds-duration-fast) ease,
      background var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }

  .back-link:hover {
    color: hsl(var(--foreground));
    background: hsl(var(--foreground) / 0.05);
  }

  .back-link:active {
    scale: 0.98;
  }

  .settings-surface {
    background: hsl(var(--card));
    border: var(--ds-border-width) solid hsl(var(--border));
    border-radius: var(--ds-radius-2xl);
    box-shadow: var(--shadow-card);
    overflow: hidden;
  }

  @media (max-width: 560px) {
    .settings-main {
      padding-top: 2.5rem;
    }
  }
</style>
