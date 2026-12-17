<script lang="ts">
    import { fade } from 'svelte/transition';

    let { message, delay = 2000, show = $bindable(false) }: { message: string; delay?: number; show?: boolean } = $props();
    let showMessageQueue: number[] = $state([]);

    function addSaveMessage() {
        showMessageQueue = [1, ...showMessageQueue];
        setTimeout(() => {
            showMessageQueue.pop();
            showMessageQueue = showMessageQueue;
        }, delay);
    }
    
    $effect(() => {
        if (show) {
            addSaveMessage();
            show = false;
        }
    });

</script>

<style>
    #message {
        width: min(75%, 420px);
        display: block;
        margin: 16px auto;
        border-radius: var(--ds-radius-pill);
        padding: 10px 16px;
        text-align: center;
        border: 1px solid hsl(var(--border));
        background: hsl(var(--card) / 0.85);
        color: hsl(var(--foreground));
        box-shadow: var(--shadow-card);
        font-family: var(--font-sans);
        font-size: 13.5px;
        font-weight: 500;
        line-height: 1.4;
    }
</style>

{#if showMessageQueue.length > 0}
    <div class="row" transition:fade id="message" role="status" aria-live="polite">
        {message}
    </div>
{/if}
