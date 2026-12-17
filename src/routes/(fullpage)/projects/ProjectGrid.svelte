<script lang="ts">
  import ProjectCard from './ProjectCard.svelte';
  import type { DashboardProject } from './dashboard.svelte.ts';
  import type { DashboardFilter } from './dashboard.svelte.ts';

  type Props = {
    projects: DashboardProject[];
    starredIds?: string[];
    emptyText?: string;
    trashed?: boolean;
    context?: DashboardFilter;
    onOpen?: (id: string) => void;
    onStar?: (id: string) => void;
    onFork?: (id: string) => void;
    onTrash?: (id: string) => void;
    onRestore?: (id: string) => void;
  };

  let {
    projects,
    starredIds = [],
    emptyText = 'No projects yet.',
    trashed = false,
    context = 'projects',
    onOpen = () => {},
    onStar = () => {},
    onFork = () => {},
    onTrash = () => {},
    onRestore = () => {},
  }: Props = $props();
</script>

{#if projects.length > 0}
  <div class="project-grid wl-project-grid">
    {#each projects as project, i (project.id)}
      <ProjectCard
        {project}
        starred={starredIds.includes(project.id)}
        {trashed}
        {context}
        index={i}
        {onOpen}
        {onStar}
        {onFork}
        {onTrash}
        {onRestore}
      />
    {/each}
  </div>
{:else}
  <div class="empty-state wl-panel">
    <p class="wl-title">{emptyText}</p>
  </div>
{/if}

<style>
  .project-grid {
    min-width: 0;
  }

  .empty-state {
    display: flex;
    align-items: center;
    justify-content: center;
    max-width: 420px;
    margin: 2rem auto;
    padding: 2.5rem 1.5rem;
    color: hsl(var(--muted-foreground));
    text-align: center;
  }
</style>
