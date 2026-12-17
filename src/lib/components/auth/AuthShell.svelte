<script lang="ts">
  import type { Snippet } from "svelte";
  import SunIcon from "@lucide/svelte/icons/sun";
  import MoonIcon from "@lucide/svelte/icons/moon";
  import { toggleTheme, getTheme } from "$lib/theme.js";

  interface Props {
    eyebrow?: string;
    title: string;
    description?: string;
    layout?: "card" | "page";
    wide?: boolean;
    children: Snippet;
    after?: Snippet;
  }

  let {
    eyebrow = "",
    title,
    description = "",
    layout = "card",
    wide = false,
    children,
    after,
  }: Props = $props();

  let currentTheme = $state(getTheme());
  const isDark = $derived(currentTheme === "dark");

  function handleToggle() {
    toggleTheme();
    currentTheme = getTheme();
  }

  const year = new Date().getFullYear();
</script>

<div class="wl-page wl-page-ambient auth-root">
  <nav class="wl-nav-wrap" aria-label="Primary">
    <div class="wl-nav-pill">
      <a href="/" class="wl-brand" aria-label="Wireloop home">
        <img src="/LOGO.svg" alt="" class="wl-brand-img" />
        <span class="wl-wordmark">Wireloop</span>
        <span class="badge-halo badge-sm auth-nav-badge" aria-hidden="true">
          <span class="badge-halo-in">Beta</span>
        </span>
      </a>

      <div class="wl-nav-right">
        <a
          href="https://github.com/ayoub-hlel/Wireloop"
          target="_blank"
          rel="noopener noreferrer"
          class="wl-icon-link auth-nav-github"
          aria-label="GitHub"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
          </svg>
        </a>

        <div class="wl-theme-switch" role="group" aria-label="Theme">
          <button
            type="button"
            class="wl-theme-seg"
            class:active={!isDark}
            onclick={() => { if (isDark) handleToggle(); }}
            aria-label="Light theme"
            aria-pressed={!isDark}
          >
            <SunIcon size={12} strokeWidth={2} />
          </button>
          <button
            type="button"
            class="wl-theme-seg"
            class:active={isDark}
            onclick={() => { if (!isDark) handleToggle(); }}
            aria-label="Dark theme"
            aria-pressed={isDark}
          >
            <MoonIcon size={12} strokeWidth={2} />
          </button>
        </div>

        <a href="/" class="wl-btn wl-btn-ghost wl-btn-sm auth-nav-home">Home</a>
      </div>
    </div>
  </nav>

  {#if layout === "page"}
    <main class="wl-auth-shell auth-page-shell">
      <div class="wl-container-narrow auth-page-main wl-animate-fade">
        <header class="auth-page-head">
          {#if eyebrow}
            <span class="badge-halo badge-sm"><span class="badge-halo-in">{eyebrow}</span></span>
          {/if}
          <h1 class="wl-display">{title}</h1>
          {#if description}
            <p class="wl-subtitle auth-page-desc">{description}</p>
          {/if}
        </header>

        {@render children()}

        {#if after}
          <div class="auth-page-after">{@render after()}</div>
        {/if}
      </div>
    </main>
  {:else}
    <div class="wl-auth-shell">
      <main class="wl-auth-main">
        <div class="auth-stack">
          <section class="wl-auth-card auth-card" class:is-wide={wide}>
            <header class="auth-head">
              {#if eyebrow}
                <span class="badge-halo badge-sm"><span class="badge-halo-in">{eyebrow}</span></span>
              {/if}
              <h1 class="wl-title">{title}</h1>
              {#if description}
                <p class="wl-subtitle">{description}</p>
              {/if}
            </header>

            <div class="auth-body">
              {@render children()}
            </div>
          </section>

          {#if after}
            <div class="auth-after">{@render after()}</div>
          {/if}
        </div>
      </main>
    </div>
  {/if}

  <footer class="wl-footer">
    <div class="wl-container-wide wl-footer-row">
      <span>© {year} Wireloop</span>
      <nav class="auth-foot-links" aria-label="Footer">
        <a href="/privacy" class="auth-foot-link">Privacy Policy</a>
        <a href="/" class="auth-foot-link">Home</a>
      </nav>
    </div>
  </footer>
</div>

<style>
  .auth-root {
    display: flex;
    flex-direction: column;
  }

  .auth-root .wl-auth-shell {
    min-height: 0;
    flex: 1;
  }

  .auth-nav-home {
    height: 2rem;
    padding-inline: 0.8rem;
    font-size: 13px;
  }

  .auth-stack {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .auth-card {
    display: flex;
    flex-direction: column;
  }

  .auth-card.is-wide {
    max-width: 28rem;
  }

  .auth-head {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.65rem;
    margin-bottom: 1.5rem;
  }

  .auth-head h1 {
    margin: 0;
  }

  .auth-body {
    display: flex;
    flex-direction: column;
    gap: 1.125rem;
  }

  .auth-after {
    margin-top: 1rem;
    width: 100%;
    max-width: 26rem;
    text-align: center;
  }

  .auth-page-shell {
    padding-top: 7.5rem;
    padding-bottom: 3.5rem;
  }

  .auth-page-main {
    padding-inline: 0;
  }

  .auth-page-head {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.85rem;
    margin-bottom: 2.25rem;
  }

  .auth-page-head h1 {
    margin: 0;
  }

  .auth-page-desc {
    max-width: 46ch;
  }

  .auth-page-after {
    margin-top: 2.5rem;
  }

  .auth-foot-links {
    display: flex;
    align-items: center;
    gap: 1.25rem;
  }

  .auth-foot-link {
    color: hsl(var(--muted-foreground));
    transition: color var(--ds-duration-fast) ease;
  }

  .auth-foot-link:hover {
    color: hsl(var(--foreground));
  }

  @media (max-height: 920px) and (min-width: 561px) {
    .auth-head {
      gap: 0.4rem;
      margin-bottom: 0.75rem;
    }
    .auth-body {
      gap: 0.75rem;
    }
    .auth-after {
      margin-top: 0.6rem;
    }
  }
  @media (max-width: 560px) {
    .auth-nav-badge,
    .auth-nav-github {
      display: none;
    }
    .wl-nav-pill {
      padding-left: 0.75rem;
    }
  }
</style>
