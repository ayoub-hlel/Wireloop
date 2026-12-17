<div class="skeleton-card wl-card" aria-hidden="true">
  <div class="skeleton-thumbnail wl-skeleton"></div>
  <div class="skeleton-body">
    <div class="skeleton-line skeleton-line-lg wl-skeleton"></div>
    <div class="skeleton-line skeleton-line-sm wl-skeleton"></div>
    <div class="skeleton-chips">
      <div class="skeleton-chip wl-skeleton"></div>
      <div class="skeleton-chip skeleton-chip-wide wl-skeleton"></div>
    </div>
  </div>
</div>

<style>
  .skeleton-card {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    border-radius: var(--ds-radius-xl);
    overflow: hidden;
  }

  .skeleton-thumbnail {
    width: 100%;
    aspect-ratio: 16 / 9;
    border-radius: 0;
    border-bottom: 1px solid hsl(var(--border));
  }

  .skeleton-body {
    padding: 0.9375rem 1rem 1.0625rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .skeleton-line {
    height: 0.625rem;
    border-radius: var(--ds-radius-xs);
  }

  .skeleton-line-lg {
    width: 62%;
  }

  .skeleton-line-sm {
    width: 36%;
    height: 0.5rem;
  }

  .skeleton-chips {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-top: 0.25rem;
  }

  .skeleton-chip {
    width: 3.25rem;
    height: 1.375rem;
    border-radius: 999px;
  }

  .skeleton-chip-wide {
    width: 5rem;
  }

  @media (max-width: 768px) {
    .skeleton-card:nth-child(n + 3) {
      display: none;
    }
  }
</style>
