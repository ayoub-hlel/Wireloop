<script lang="ts">
  import * as Popover from '$lib/components/ui/popover/index.js';
  import { Input } from '$lib/components/ui/input/index.js';
  import LayoutGrid from '@lucide/svelte/icons/layout-grid';
  import List from '@lucide/svelte/icons/list';
  import ArrowUpDown from '@lucide/svelte/icons/arrow-up-down';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Search from '@lucide/svelte/icons/search';
  import Check from '@lucide/svelte/icons/check';

  type Props = {
    view?: 'grid' | 'list';
    sort?: 'updatedAt' | 'name';
    search?: string;
    onViewChange?: (v: 'grid' | 'list') => void;
    onSortChange?: (s: 'updatedAt' | 'name') => void;
    onSearch?: (q: string) => void;
  };

  let {
    view = 'grid',
    sort = 'updatedAt',
    search = $bindable(''),
    onViewChange = () => {},
    onSortChange = () => {},
    onSearch = () => {},
  }: Props = $props();
</script>

<div class="toolbar">
  <div class="toolbar-left">
    <div class="wl-segmented view-toggle" role="group" aria-label="View mode">
      <button
        type="button"
        class="wl-segment view-seg"
        class:active={view === 'list'}
        aria-pressed={view === 'list'}
        aria-label="List view"
        title="List view"
        onclick={() => onViewChange('list')}
      >
        <List size={15} />
        <span>List</span>
      </button>
      <button
        type="button"
        class="wl-segment view-seg"
        class:active={view === 'grid'}
        aria-pressed={view === 'grid'}
        aria-label="Grid view"
        title="Grid view"
        onclick={() => onViewChange('grid')}
      >
        <LayoutGrid size={15} />
        <span>Grid</span>
      </button>
    </div>

    <Popover.Root>
      <Popover.Trigger type="button" class="sort-trigger wl-btn wl-btn-subtle wl-btn-sm" aria-label="Sort options">
        <ArrowUpDown class="sort-trigger-icon" />
        <span class="sort-label">{sort === 'updatedAt' ? 'Last modified' : 'Name'}</span>
        <ChevronDown class="sort-chevron" size={14} />
      </Popover.Trigger>
      <Popover.Content class="w-44 p-1" side="bottom" align="start">
        <div class="sort-options">
          <button
            type="button"
            class="sort-option"
            class:active={sort === 'updatedAt'}
            onclick={() => onSortChange('updatedAt')}
          >
            <span>Last modified</span>
            {#if sort === 'updatedAt'}<Check size={14} class="sort-check" />{/if}
          </button>
          <button
            type="button"
            class="sort-option"
            class:active={sort === 'name'}
            onclick={() => onSortChange('name')}
          >
            <span>Name</span>
            {#if sort === 'name'}<Check size={14} class="sort-check" />{/if}
          </button>
        </div>
      </Popover.Content>
    </Popover.Root>
  </div>

  <div class="toolbar-right">
    <div class="search-box">
      <Search size={15} class="search-icon" aria-hidden="true" />
      <Input
        placeholder="Search projects…"
        class="search-input wl-input"
        aria-label="Search projects"
        bind:value={search}
        oninput={() => onSearch(search)}
      />
    </div>
  </div>
</div>

<style>
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--ds-space-3);
    padding: 0;
    margin-bottom: 1.25rem;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    animation: toolbar-in 420ms var(--ds-ease-out) backwards;
  }

  @keyframes toolbar-in {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: none; }
  }

  .toolbar-left {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-shrink: 0;
  }

  .toolbar-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex: 1;
    min-width: 0;
  }

  /* View segmented control */
  .view-toggle {
    padding: 3px;
    background: hsl(var(--foreground) / 0.045);
    border-color: transparent;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }

  .view-seg {
    height: 2rem;
    padding: 0 0.75rem;
    gap: 0.375rem;
    font-size: 13px;
    border-radius: 999px;
  }

  .view-seg.active {
    background: hsl(var(--card));
    color: hsl(var(--foreground));
    box-shadow:
      0 1px 2px hsl(0 0% 0% / 0.12),
      0 0 0 1px hsl(var(--border));
  }

  /* Sort trigger */
  :global(.sort-trigger) {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    height: 2rem;
    padding: 0 0.75rem;
    border: 1px solid transparent;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--foreground));
    font-size: 13px;
    font-weight: 500;
    letter-spacing: -0.005em;
    white-space: nowrap;
  }

  :global(.sort-trigger:hover) {
    background: hsl(var(--foreground) / 0.06);
    border-color: hsl(var(--border));
  }

  :global(.sort-trigger:active) {
    scale: 0.98;
  }

  :global(.sort-trigger-icon) {
    width: 15px;
    height: 15px;
    color: hsl(var(--muted-foreground));
  }

  :global(.sort-chevron) {
    width: 14px;
    height: 14px;
    opacity: 0.55;
    flex-shrink: 0;
  }

  /* Sort menu */
  .sort-options {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .sort-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    width: 100%;
    min-height: 2rem;
    padding: 0 0.5rem;
    border: none;
    border-radius: var(--ds-radius-sm);
    background: transparent;
    color: hsl(var(--muted-foreground));
    font-size: 12.5px;
    font-weight: 500;
    cursor: pointer;
    text-align: left;
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease;
  }

  .sort-option:hover {
    background-color: hsl(var(--foreground) / 0.05);
    color: hsl(var(--foreground));
  }

  .sort-option.active {
    background-color: hsl(var(--foreground) / 0.06);
    color: hsl(var(--foreground));
  }

  .sort-check {
    color: hsl(var(--accent));
    flex-shrink: 0;
  }

  /* Search */
  .search-box {
    position: relative;
    display: flex;
    align-items: center;
    width: clamp(220px, 24vw, 320px);
    min-width: 0;
  }

  .search-box :global(.search-icon) {
    position: absolute;
    left: 0.7rem;
    width: 15px;
    height: 15px;
    color: hsl(var(--muted-foreground));
    pointer-events: none;
    z-index: 1;
  }

  .search-box :global(.search-input) {
    width: 100%;
    height: 2rem;
    padding: 0 0.875rem 0 2.1rem;
    border-radius: 999px;
    background-color: hsl(var(--background) / 0.55);
    border-color: hsl(var(--border));
    font-size: 13px;
  }

  .search-box :global(.search-input:focus-visible) {
    background-color: hsl(var(--background) / 0.85);
  }

  @media (max-width: 640px) {
    .toolbar {
      flex-wrap: wrap;
      gap: 0.5rem;
      padding: 0.5rem;
    }

    .toolbar-left {
      gap: 0.375rem;
      flex: 1 1 auto;
    }

    .toolbar-right {
      flex: 1 1 180px;
      min-width: 0;
    }

    .view-seg {
      padding: 0 0.55rem;
    }

    .view-seg span {
      display: none;
    }

    :global(.sort-trigger) {
      width: 2.25rem;
      padding: 0;
      justify-content: center;
      gap: 0;
    }

    .sort-label {
      display: none;
    }

    :global(.sort-chevron) {
      display: none;
    }

    .search-box {
      width: 100%;
      min-width: 0;
    }
  }
</style>
