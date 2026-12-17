<script lang="ts">
  import type { DashboardProject } from './dashboard.svelte.ts';
  import Star from '@lucide/svelte/icons/star';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Undo2 from '@lucide/svelte/icons/undo-2';

  type Props = {
    projects: DashboardProject[];
    starredIds?: string[];
    sort?: 'updatedAt' | 'name';
    sortDir?: 'asc' | 'desc';
    trashed?: boolean;
    onSortChange?: (col: 'updatedAt' | 'name') => void;
    onOpen?: (id: string) => void;
    onStar?: (id: string) => void;
    onTrash?: (id: string) => void;
    onRestore?: (id: string) => void;
  };

  let {
    projects,
    starredIds = [],
    sort = 'updatedAt',
    sortDir = 'desc',
    trashed = false,
    onSortChange = () => {},
    onOpen = () => {},
    onStar = () => {},
    onTrash = () => {},
    onRestore = () => {},
  }: Props = $props();

  function dateStr(d: Date | string | null): string {
    if (!d) return '';
    return new Date(d).toDateString();
  }

  function isActive(col: 'updatedAt' | 'name'): boolean {
    return sort === col;
  }

  function sortArrow(col: 'updatedAt' | 'name') {
    if (sort !== col) return '';
    return sortDir === 'asc' ? '▲' : '▼';
  }
</script>

<div class="table-wrap wl-card">
  <table class="project-table">
    <thead>
      <tr>
        <th>
          <button
            class="sort-btn"
            aria-label="Sort by name"
            class:active={isActive('name')}
            onclick={() => onSortChange('name')}
          >
            Name <span class="sort-arrow">{sortArrow('name')}</span>
          </button>
        </th>
        <th class="th-board">Board</th>
        <th>
          <button
            class="sort-btn"
            aria-label="Sort by modified date"
            class:active={isActive('updatedAt')}
            onclick={() => onSortChange('updatedAt')}
          >
            Modified <span class="sort-arrow">{sortArrow('updatedAt')}</span>
          </button>
        </th>
        <th class="th-star">Star</th>
        <th class="th-star"></th>
      </tr>
    </thead>
    <tbody>
      {#each projects as project (project.id)}
        <tr>
          <td>
            <button
              class="name-btn"
              aria-label={`Open ${project.name}`}
              onclick={() => onOpen(project.id)}
            >
              {project.name}
            </button>
          </td>
          <td class="td-muted td-board">
            {#if project.boardType}
              <span class="board-chip">{project.boardType}</span>
            {:else}
              —
            {/if}
          </td>
          <td class="td-muted td-date">{dateStr(project.updatedAt)}</td>
          <td class="td-star">
            <button
              class="row-btn star-btn"
              aria-pressed={starredIds.includes(project.id)}
              aria-label={starredIds.includes(project.id) ? 'Unstar project' : 'Star project'}
              title={starredIds.includes(project.id) ? 'Unstar project' : 'Star project'}
              onclick={() => onStar(project.id)}
              disabled={trashed}
            >
              <Star
                size={16}
                fill={starredIds.includes(project.id) ? 'currentColor' : 'none'}
              />
            </button>
          </td>
          <td class="td-star">
            {#if trashed}
              <button
                class="row-btn row-btn-danger star-btn"
                aria-label="Restore project"
                title="Restore project"
                onclick={() => onRestore(project.id)}
              >
                <Undo2 size={16} />
              </button>
            {:else}
              <button
                class="row-btn row-btn-danger star-btn"
                aria-label="Trash project"
                title="Trash project"
                onclick={() => onTrash(project.id)}
              >
                <Trash2 size={16} />
              </button>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .table-wrap {
    overflow-x: auto;
    border-radius: var(--ds-radius-2xl);
    background: hsl(var(--card) / 0.42);
  }

  .project-table {
    width: 100%;
    border-collapse: collapse;
    animation: list-in 380ms var(--ds-ease-out) backwards;
  }

  @keyframes list-in {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: none; }
  }

  .project-table th {
    text-align: left;
    padding: 0.75rem 1rem;
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: hsl(var(--muted-foreground));
    border-bottom: 1px solid hsl(var(--border));
    white-space: nowrap;
  }

  .project-table td {
    padding: 0.8125rem 1rem;
    font-size: 13.5px;
    border-bottom: 1px solid hsl(var(--border));
  }

  .project-table tbody tr {
    transition: background var(--ds-duration-fast) ease;
  }

  .project-table tbody tr:hover {
    background-color: hsl(var(--foreground) / 0.035);
  }

  .project-table tbody tr:last-child td {
    border-bottom: 0;
  }

  .sort-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    border: none;
    background: transparent;
    color: hsl(var(--muted-foreground));
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    cursor: pointer;
    padding: 0.25rem 0;
    border-radius: var(--ds-radius-sm);
    transition: color var(--ds-duration-fast) ease;
  }

  .sort-btn.active,
  .sort-btn:hover {
    color: hsl(var(--foreground));
  }

  .sort-btn:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .sort-arrow {
    font-size: 0.55rem;
    opacity: 0.75;
  }

  .name-btn {
    border: none;
    background: transparent;
    color: hsl(var(--foreground));
    font-size: 14px;
    font-weight: 500;
    letter-spacing: -0.005em;
    cursor: pointer;
    padding: 0;
    text-align: left;
    border-radius: var(--ds-radius-xs);
    transition: color var(--ds-duration-fast) ease;
  }

  .name-btn:hover {
    text-decoration: underline;
    text-decoration-color: hsl(var(--border-strong));
    text-underline-offset: 3px;
  }

  .name-btn:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 3px;
  }

  .td-muted {
    color: hsl(var(--muted-foreground));
  }

  .td-date {
    font-family: var(--font-mono);
    font-size: 11.5px;
    color: hsl(var(--muted-foreground));
    white-space: nowrap;
  }

  .board-chip {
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

  .th-star,
  .td-star {
    width: 3.25rem;
    text-align: center;
  }

  .row-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }

  .row-btn:hover {
    background-color: hsl(var(--foreground) / 0.07);
    color: hsl(var(--foreground));
  }

  .row-btn:active {
    scale: 0.94;
  }

  .row-btn:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .row-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .star-btn[aria-pressed="true"] {
    color: hsl(var(--warning));
  }

  .row-btn-danger:hover {
    color: hsl(var(--destructive));
    background-color: hsl(var(--destructive) / 0.1);
  }

  @media (max-width: 640px) {
    .th-board,
    .td-board {
      display: none;
    }

    .project-table th {
      padding: 0.625rem 0.75rem;
    }

    .project-table td {
      padding: 0.6875rem 0.75rem;
    }

    .th-star,
    .td-star {
      width: 2.75rem;
    }
  }
</style>
