<script lang="ts">
  import * as Dialog from "$lib/components/ui/dialog/index.js";
  import SettingsPanel from "./SettingsPanel.svelte";

  let { open = $bindable(false) }: { open: boolean } = $props();
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="settings-dialog" showCloseButton={false}>
    <Dialog.Title class="sr-only">Settings</Dialog.Title>
    <Dialog.Description class="sr-only">Manage your account, notifications, and security.</Dialog.Description>
    <SettingsPanel active={open} modal onclose={() => (open = false)} />
  </Dialog.Content>
</Dialog.Root>

<style>
  :global([data-slot="dialog-content"].settings-dialog) {
    width: calc(100% - 2rem);
    max-width: 680px;
    max-height: 85vh;
    padding: 0;
    gap: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: var(--ds-border-width) solid hsl(var(--border));
    border-radius: var(--ds-radius-2xl);
    background: hsl(var(--bg-elevated) / 0.88);
    backdrop-filter: blur(20px) saturate(140%);
    -webkit-backdrop-filter: blur(20px) saturate(140%);
    color: hsl(var(--foreground));
  }
</style>
