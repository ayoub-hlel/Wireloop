<script lang="ts">
  import type { DashboardProject, DashboardFilter } from './dashboard.svelte.ts';
  import Star from '@lucide/svelte/icons/star';
  import GitFork from '@lucide/svelte/icons/git-fork';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Undo2 from '@lucide/svelte/icons/undo-2';

  type Props = {
    project: DashboardProject;
    starred?: boolean;
    trashed?: boolean;
    context?: DashboardFilter;
    index?: number;
    onOpen?: (id: string) => void;
    onStar?: (id: string) => void;
    onFork?: (id: string) => void;
    onTrash?: (id: string) => void;
    onRestore?: (id: string) => void;
  };

  let {
    project,
    starred = false,
    trashed = false,
    context = 'projects',
    index = 0,
    onOpen = () => {},
    onStar = () => {},
    onFork = () => {},
    onTrash = () => {},
    onRestore = () => {},
  }: Props = $props();

  let showProvenance = $derived(context === 'community' || context === 'starred');
  let showForkOrigin = $derived(project.isForked && project.originalName);
  let showCreator = $derived(showProvenance && project.creatorName);

  function timeAgo(d: Date | string | null): string {
    if (!d) return '';
    const date = new Date(d);
    const now = Date.now();
    const diff = now - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    const weeks = Math.floor(days / 7);
    if (weeks < 5) return `${weeks}w ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;
    return `${Math.floor(months / 12)}y ago`;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(project.id);
    }
  }

  let thumbnailSrc = $derived(project.thumbnailUrl ?? '');
</script>

<div
  class="project-card wl-card wl-card-interactive"
  style={`--card-index: ${Math.min(index, 8)}`}
  role="button"
  tabindex="0"
  aria-label={`Open ${project.name}`}
  onclick={() => onOpen(project.id)}
  onkeydown={handleKeydown}
>
  <!-- Thumbnail -->
  <div class="card-media">
    {#if thumbnailSrc}
      <img src={thumbnailSrc} alt={project.name} class="card-thumbnail" loading="lazy" decoding="async" />
    {:else}
      <div class="card-thumbnail card-thumbnail-fallback" aria-hidden="true">
        <span class="fallback-grid" aria-hidden="true"></span>
      </div>
    {/if}

    <!-- Actions: glass group over the thumbnail -->
    <div class="card-actions" aria-label="Project actions">
      {#if trashed}
        <button
          type="button"
          class="card-action-btn"
          title="Restore project"
          aria-label="Restore project"
          onclick={(e) => { e.stopPropagation(); onRestore(project.id); }}
        >
          <Undo2 size={15} />
        </button>
      {:else}
        <button
          type="button"
          class="card-action-btn"
          class:active={starred}
          title={starred ? 'Unstar project' : 'Star project'}
          aria-label={starred ? 'Unstar project' : 'Star project'}
          aria-pressed={starred}
          onclick={(e) => { e.stopPropagation(); onStar(project.id); }}
        >
          <Star size={15} fill={starred ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          class="card-action-btn"
          title="Fork project"
          aria-label="Fork project"
          onclick={(e) => { e.stopPropagation(); onFork(project.id); }}
        >
          <GitFork size={15} />
        </button>
        <button
          type="button"
          class="card-action-btn card-action-danger"
          title="Delete project"
          aria-label="Delete project"
          onclick={(e) => { e.stopPropagation(); onTrash(project.id); }}
        >
          <Trash2 size={15} />
        </button>
      {/if}
    </div>
  </div>

  <!-- Info -->
  <div class="card-info">
    <div class="card-top-row">
      <h3 class="card-name" title={project.name}>{project.name}</h3>
      {#if project.isForked}
        <span class="card-badge">Forked</span>
      {/if}
    </div>
    {#if showForkOrigin}
      <p class="card-meta card-provenance">
        <span>Forked from <strong>{project.originalName}</strong></span>
      </p>
    {:else if showCreator}
      <p class="card-meta card-provenance">
        <span>By <strong>{project.creatorName}</strong></span>
      </p>
    {/if}
    <div class="card-meta-row">
      {#if project.boardType}
        <span class="card-board-chip">{project.boardType}</span>
      {/if}
      <span class="card-edited">Edited {timeAgo(project.updatedAt)}</span>
    </div>
  </div>
</div>

<style>
  .project-card {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    border-radius: var(--ds-radius-xl);
    overflow: hidden;
    cursor: pointer;
    animation: card-in 460ms var(--ds-ease-out) backwards;
    animation-delay: calc(var(--card-index, 0) * 35ms);
  }

  @keyframes card-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  .project-card:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  /* Thumbnail */
  .card-media {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    background-color: hsl(var(--bg-surface));
    border-bottom: 1px solid hsl(var(--border));
  }

  .card-thumbnail {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    background-color: hsl(var(--bg-surface));
  }

  .card-thumbnail-fallback {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: hsl(var(--bg-surface));
    background-image:
      linear-gradient(hsl(var(--foreground) / 0.055) 1px, transparent 1px),
      linear-gradient(90deg, hsl(var(--foreground) / 0.055) 1px, transparent 1px),
      radial-gradient(90% 80% at 50% 0%, hsl(var(--accent) / 0.09), transparent 70%);
    background-size: 22px 22px, 22px 22px, 100% 100%;
  }

  .fallback-grid {
    position: absolute;
    inset: 0;
    background: linear-gradient(to bottom, transparent 55%, hsl(var(--background) / 0.35));
    pointer-events: none;
  }

  .fallback-label {
    position: relative;
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-weight: 500;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: hsl(var(--muted-foreground));
    padding: 0.3rem 0.6rem;
    border-radius: 999px;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card) / 0.55);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }

  /* Actions */
  .card-actions {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    display: flex;
    align-items: center;
    gap: 0.125rem;
    padding: 0.1875rem;
    border-radius: 999px;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card) / 0.72);
    backdrop-filter: blur(14px) saturate(140%);
    -webkit-backdrop-filter: blur(14px) saturate(140%);
    box-shadow: 0 4px 14px hsl(0 0% 0% / 0.08);
    opacity: 0;
    transform: translateY(-2px);
    transition:
      opacity var(--ds-duration-fast) ease,
      transform var(--ds-duration-fast) ease;
  }

  .project-card:hover .card-actions,
  .project-card:focus-within .card-actions {
    opacity: 1;
    transform: none;
  }

  .card-action-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }

  .card-action-btn:hover {
    background-color: hsl(var(--foreground) / 0.08);
    color: hsl(var(--foreground));
  }

  .card-action-btn:active {
    scale: 0.94;
  }

  .card-action-btn:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 1px;
  }

  .card-action-btn.active {
    color: hsl(var(--warning));
  }

  .card-action-danger:hover {
    color: hsl(var(--destructive));
    background-color: hsl(var(--destructive) / 0.1);
  }

  /* Touch devices: keep actions visible, no hover needed */
  @media (hover: none) {
    .card-actions {
      opacity: 1;
      transform: none;
    }
  }

  /* Info */
  .card-info {
    padding: 0.875rem 1rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    flex: 1;
  }

  .card-top-row {
    display: flex;
    align-items: center;
    gap: var(--ds-space-2);
    min-width: 0;
  }

  .card-name {
    margin: 0;
    font-size: 15px;
    font-weight: 500;
    line-height: 1.35;
    color: hsl(var(--foreground));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    letter-spacing: -0.01em;
  }

  .card-badge {
    font-family: var(--font-mono);
    font-size: 0.625rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: var(--ds-tracking-badge);
    color: hsl(var(--muted-foreground));
    background-color: hsl(var(--foreground) / 0.05);
    border: 1px solid hsl(var(--border));
    padding: 0.125rem 0.4rem;
    border-radius: 999px;
    flex-shrink: 0;
  }

  .card-meta {
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--ds-space-2);
  }

  .card-provenance {
    font-size: 12px;
    color: hsl(var(--muted-foreground));
  }

  .card-provenance strong {
    font-weight: 500;
    color: hsl(var(--foreground));
  }

  .card-meta-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.125rem;
  }

  .card-board-chip {
    display: inline-flex;
    align-items: center;
    height: 1.375rem;
    padding: 0 0.5rem;
    border: 1px solid hsl(var(--border));
    border-radius: 999px;
    background: hsl(var(--foreground) / 0.035);
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: hsl(var(--muted-foreground));
  }

  .card-edited {
    font-family: var(--font-mono);
    font-size: 10.5px;
    letter-spacing: 0.01em;
    color: hsl(var(--muted-foreground));
  }

  @media (prefers-reduced-motion: reduce) {
    .project-card {
      animation: none;
    }
  }
  @media (max-width: 640px) {
    .card-media {
      aspect-ratio: 16 / 7;
      max-height: 150px;
    }
  }
</style>
