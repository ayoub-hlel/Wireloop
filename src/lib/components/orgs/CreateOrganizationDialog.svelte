<script lang="ts">
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { getApiClient } from "../../../stores/api.client";
  import X from '@lucide/svelte/icons/x';

  type MatchedUser = { userId: string; name: string; email: string };

  type Props = {
    open?: boolean;
    onSuccess?: (orgId: string) => void;
  };

  let { open = $bindable(false), onSuccess = () => {} }: Props = $props();

  let name = $state('');
  let description = $state('');
  let searchInput = $state('');
  let selected = $state<MatchedUser[]>([]);
  let results = $state<MatchedUser[]>([]);
  let dropdownOpen = $state(false);
  let submitting = $state(false);
  let error = $state('');

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  let canSubmit = $derived(!submitting && name.trim().length > 0);

  function addUser(user: MatchedUser) {
    if (!selected.find(s => s.userId === user.userId)) {
      selected = [...selected, user];
    }
    searchInput = '';
    results = [];
    dropdownOpen = false;
  }

  function removeUser(userId: string) {
    selected = selected.filter(s => s.userId !== userId);
  }

  function addRawEmail() {
    const email = searchInput.trim().toLowerCase();
    if (!email || !email.includes('@')) return;
    if (!selected.find(s => s.email === email)) {
      // ponytail: allow free-text emails (no account yet) — server handles email-only invite.
      selected = [...selected, { userId: '', name: email, email }];
    }
    searchInput = '';
    results = [];
    dropdownOpen = false;
  }

  async function onInput() {
    const q = searchInput.trim().toLowerCase();
    if (debounceTimer) clearTimeout(debounceTimer);
    if (q.length < 2) {
      results = [];
      dropdownOpen = false;
      return;
    }
    debounceTimer = setTimeout(async () => {
      try {
        const res = (await getApiClient().query('users:search', { q, limit: 8 })) as MatchedUser[];
        results = res.filter(r => !selected.find(s => s.userId === r.userId));
        dropdownOpen = results.length > 0;
      } catch {
        results = [];
        dropdownOpen = false;
      }
    }, 300);
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (results.length > 0) {
        addUser(results[0]);
      } else if (searchInput.trim()) {
        addRawEmail();
      }
    } else if (e.key === 'Backspace' && !searchInput && selected.length > 0) {
      removeUser(selected[selected.length - 1].userId || selected[selected.length - 1].email);
    } else if (e.key === 'Escape') {
      dropdownOpen = false;
    }
  }

  async function handleCreate() {
    error = '';
    submitting = true;
    try {
      const invitees = selected.map(s => s.email);
      const res = (await getApiClient().mutation('org:create', {
        name: name.trim(),
        description: description.trim(),
        invitees,
      })) as { orgId: string; invitesSent: number };
      onSuccess(res.orgId);
      resetAndClose();
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : 'Failed to create organization';
    } finally {
      submitting = false;
    }
  }

  function resetAndClose() {
    open = false;
    name = '';
    description = '';
    searchInput = '';
    selected = [];
    results = [];
    dropdownOpen = false;
    error = '';
  }

  // ponytail: reset form when dialog opens fresh
  $effect(() => {
    if (open && !name && !description && selected.length === 0) {
      // fresh open — nothing to do, form is already clean
    }
  });
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="org-dialog">
    <Dialog.Header class="dialog-head">
      <span class="wl-eyebrow">Workspace</span>
      <Dialog.Title class="wl-title">Create organization</Dialog.Title>
      <Dialog.Description class="wl-caption">
        Create an organization to collaborate with your team.
      </Dialog.Description>
    </Dialog.Header>

    {#if error}
      <div class="wl-alert wl-alert-danger" role="alert">
        {error}
      </div>
    {/if}

    <form onsubmit={(e) => { e.preventDefault(); handleCreate(); }} class="dialog-form">
      <div class="wl-field">
        <Label for="org-name" class="wl-label">Name *</Label>
        <Input id="org-name" bind:value={name} placeholder="Acme Robotics" required />
      </div>

      <div class="wl-field">
        <Label for="org-description" class="wl-label">Description</Label>
        <textarea
          id="org-description"
          bind:value={description}
          placeholder="What's this organization about?"
          rows={2}
          class="wl-textarea org-description"
        ></textarea>
      </div>

      <div class="wl-field invite-field">
        <Label for="org-invitees" class="wl-label">Invite members</Label>
        <div class="invite-input-wrap">
          {#if selected.length > 0}
            <div class="invite-chips">
              {#each selected as user (user.userId || user.email)}
                <span class="invite-chip">
                  <span class="invite-chip-label">{user.name}</span>
                  <button
                    type="button"
                    class="invite-chip-remove"
                    onclick={() => removeUser(user.userId || user.email)}
                    aria-label={`Remove ${user.name}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              {/each}
            </div>
          {/if}
          <input
            id="org-invitees"
            bind:value={searchInput}
            oninput={onInput}
            onkeydown={onKeydown}
            onfocus={() => { if (results.length > 0) dropdownOpen = true; }}
            placeholder={selected.length ? 'Add more...' : 'Type an email to search...'}
            class="invite-input"
            autocomplete="off"
          />
        </div>

        {#if dropdownOpen && results.length > 0}
          <div class="invite-dropdown">
            {#each results as user (user.userId)}
              <button
                type="button"
                class="invite-dropdown-item"
                onclick={() => addUser(user)}
              >
                <span class="invite-dropdown-name">{user.name}</span>
                <span class="invite-dropdown-email">{user.email}</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>

      <Dialog.Footer class="dialog-footer">
        <Button variant="outline" type="button" onclick={resetAndClose}>Cancel</Button>
        <Button type="submit" disabled={!canSubmit}>
          {submitting ? 'Creating...' : 'Create organization'}
        </Button>
      </Dialog.Footer>
    </form>
  </Dialog.Content>
</Dialog.Root>

<style>
  .org-dialog {
    max-width: 480px;
  }

  .dialog-head {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    padding-right: 1.75rem;
  }

  .dialog-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .org-description {
    min-height: 4.5rem;
    resize: vertical;
  }

  .invite-field {
    position: relative;
  }

  .invite-input-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    align-items: center;
    padding: 0.3rem 0.5rem;
    min-height: 2.5rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--background) / 0.7);
    transition:
      border-color var(--ds-duration-fast) ease,
      box-shadow var(--ds-duration-fast) ease;
  }

  .invite-input-wrap:hover {
    border-color: hsl(var(--border-strong));
  }

  .invite-input-wrap:focus-within {
    outline: none;
    border-color: hsl(var(--ring));
    box-shadow: 0 0 0 3px hsl(var(--ring) / 0.16);
  }

  .invite-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }

  .invite-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    max-width: 100%;
    padding: 0.1875rem 0.25rem 0.1875rem 0.5rem;
    border: 1px solid hsl(var(--border));
    border-radius: 999px;
    background: hsl(var(--foreground) / 0.05);
    font-size: 12px;
    font-weight: 500;
    color: hsl(var(--foreground));
    white-space: nowrap;
  }

  .invite-chip-label {
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 13rem;
  }

  .invite-chip-remove {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: hsl(var(--muted-foreground));
    cursor: pointer;
    padding: 0;
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease;
  }

  .invite-chip-remove:hover {
    background: hsl(var(--destructive) / 0.12);
    color: hsl(var(--destructive));
  }

  .invite-chip-remove:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 1px;
  }

  .invite-input {
    flex: 1;
    min-width: 120px;
    border: none;
    background: transparent;
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 1.5;
    outline: none;
    padding: 0.25rem 0.25rem;
    color: hsl(var(--foreground));
  }

  .invite-input::placeholder {
    color: hsl(var(--text-subtle));
  }

  .invite-dropdown {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    z-index: 50;
    margin-top: 0.375rem;
    padding: 0.25rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--popover) / 0.96);
    backdrop-filter: blur(18px) saturate(150%);
    -webkit-backdrop-filter: blur(18px) saturate(150%);
    box-shadow: 0 16px 40px hsl(0 0% 0% / 0.16);
    max-height: 220px;
    overflow-y: auto;
  }

  .invite-dropdown-item {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    padding: 0.5rem 0.625rem;
    border: none;
    border-radius: var(--ds-radius-md);
    background: transparent;
    cursor: pointer;
    text-align: left;
    transition: background var(--ds-duration-fast) ease;
  }

  .invite-dropdown-item:hover,
  .invite-dropdown-item:focus-visible {
    background: hsl(var(--foreground) / 0.055);
    outline: none;
  }

  .invite-dropdown-name {
    font-size: 13px;
    font-weight: 500;
    color: hsl(var(--foreground));
  }

  .invite-dropdown-email {
    font-size: 11.5px;
    color: hsl(var(--muted-foreground));
  }

  .dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    margin-top: 0.25rem;
  }
</style>
