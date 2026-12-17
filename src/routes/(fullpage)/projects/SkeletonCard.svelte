<div class="skeleton-card wl-card" aria-hidden="true">
  <div class="skeleton-media skeleton-pulse"></div>
  <div class="skeleton-body">
    <div class="skeleton-line skeleton-line-lg skeleton-pulse"></div>
    <div class="skeleton-meta">
      <div class="skeleton-chip skeleton-pulse"></div>
      <div class="skeleton-line skeleton-line-sm skeleton-pulse"></div>
    </div>
  </div>
</div>

<style>
  .skeleton-card {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: var(--ds-radius-xl);
    animation: none;
  }

  .skeleton-pulse {
    background: hsl(var(--foreground) / 0.055);
    animation: skeleton-pulse 1.8s ease-in-out infinite;
  }

  @keyframes skeleton-pulse {
    0%, 100% { opacity: 0.55; }
    50% { opacity: 1; }
  }

  .skeleton-media {
    width: 100%;
    aspect-ratio: 16 / 8.5;
    border-bottom: 1px solid hsl(var(--border));
  }

  .skeleton-body {
    padding: 0.875rem 1rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }

  .skeleton-line {
    border-radius: var(--ds-radius-xs);
    height: 0.625rem;
  }

  .skeleton-line-lg {
    width: 58%;
  }

  .skeleton-line-sm {
    width: 36%;
    height: 0.5rem;
  }

  .skeleton-meta {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .skeleton-chip {
    width: 2.75rem;
    height: 0.5rem;
    border-radius: 999px;
  }

  @media (max-width: 640px) {
    .skeleton-media {
      aspect-ratio: 16 / 7;
      max-height: 132px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .skeleton-pulse {
      animation: none;
      opacity: 0.75;
    }
  }
</style>
