<script lang="ts">
    import type { Help } from '../../../help/help-model';
    import  { HelpType } from '../../../help/help-model';
    import get from 'lodash/get';

    let { help }: { help: Help } = $props();
    let pictureUrl = $derived(get(help, 'help.data.url'));
    let altText = $derived(get(help, 'help.data.alt'));
    let youtubeId = $derived(get(help, 'help.data.youtubeid'));

</script>

<article class="help-article">
  <header class="help-header">
    <span class="wl-eyebrow">Block reference</span>
    <h1 class="wl-h1 help-title">{help.blockName} Block</h1>
  </header>

  {#if help.type === HelpType.PICTURE}
    <div class="help-media-card">
      <img src={pictureUrl} alt={altText} />
    </div>
  {/if}

  {#if help.type === HelpType.YOUTUBE}
    <div class="help-media-card help-video-frame">
      <iframe
        title="{help.blockName}"
        width="560"
        height="315"
        src="https://www.youtube.com/embed/{youtubeId}"
        frameborder="0"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
      ></iframe>
    </div>
  {/if}

  <div class="wl-prose help-prose">
    <p>{help.information}</p>
  </div>
</article>

<style>
  .help-article {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    width: 100%;
  }
  .help-header {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
  }
  .help-title {
    margin: 0;
  }
  .help-media-card {
    width: 100%;
    overflow: hidden;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-xl);
    background: hsl(var(--card) / 0.5);
    box-shadow: var(--shadow-card);
  }
  .help-media-card img {
    display: block;
    width: 100%;
    height: auto;
    max-height: 60vh;
    object-fit: contain;
  }
  .help-video-frame {
    position: relative;
    aspect-ratio: 16 / 9;
    background: hsl(var(--foreground) / 0.04);
  }
  .help-video-frame iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
  }
  .help-prose {
    max-width: none;
  }
  .help-prose :global(p) {
    margin-bottom: 0;
  }
  .help-prose :global(code) {
    font-family: var(--font-mono);
    font-size: 0.88em;
    padding: 0.12em 0.35em;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-xs);
    background: hsl(var(--foreground) / 0.05);
    color: hsl(var(--foreground));
  }
  .help-prose :global(pre) {
    margin: 1rem 0;
    padding: 0.875rem 1rem;
    overflow-x: auto;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--foreground) / 0.04);
    font-family: var(--font-mono);
    font-size: 13px;
    line-height: 1.6;
    color: hsl(var(--foreground));
  }
  .help-prose :global(pre code) {
    padding: 0;
    border: 0;
    background: transparent;
    font-size: inherit;
  }
  @media (max-width: 480px) {
    .help-article {
      gap: 1rem;
    }
    .help-media-card {
      border-radius: var(--ds-radius-lg);
    }
  }
</style>
