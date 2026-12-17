<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import type { Element } from "@svgdotjs/svg.js";

  import {
    ledColors,
    lightColorsShades,
  } from "../../../blocks/led/virtual-circuit";

  let showLedChanger = false;
  let ledEl: Element | null = null;
  let ledColor: string = "";

  function onLedColorShow(e: Event) {
    const detail = (e as CustomEvent<{ componentEl: Element }>).detail;
    ledEl = detail.componentEl;
    ledColor = ledEl.data("color");
    showLedChanger = true;
  }

  onMount(() => {
    document.addEventListener("led-color-show", onLedColorShow);
  });

  // WL-013: remove the document listener on teardown — this component's global
  // listener was a leak on every /studio mount/unmount cycle.
  onDestroy(() => {
    document.removeEventListener("led-color-show", onLedColorShow);
  });

  function changeColor(e: Event) {
    if (!ledEl) return;
    ledColor = (e.target as HTMLElement).getAttribute("data-color") || "";
    let ledLightColor = lightColorsShades[ledColor];

    ledEl.data("color", ledColor);
    const mainColor = ledEl.findOne("#MAIN_COLOR") as Element;
    mainColor.fill(ledColor);
    const secondColorEl = ledEl.findOne("#SECOND_COLOR") as Element;
    secondColorEl.fill(ledLightColor);
  }

  function close() {
    showLedChanger = false;
    ledEl = null;
  }
</script>

{#if showLedChanger}
  <section class="led-popover" id="led-color-changer" aria-label="Choose LED color">
    <div class="led-popover-head">
      <div class="led-popover-title">
        <span class="led-dot" aria-hidden="true"></span>
        <span class="wl-eyebrow">LED color</span>
      </div>
      <button
        id="close-btn-led"
        type="button"
        class="wl-btn wl-btn-subtle wl-btn-sm led-close-btn"
        onclick={close}
      >
        Close
      </button>
    </div>
    <div class="color-container">
      {#each ledColors as color (color)}
        <button
          type="button"
          class="color"
          onclick={changeColor}
          style="background-color: {color};"
          data-color={color}
          class:selected={ledColor == color}
          id={color}
          aria-label="Select {color} LED color"
          aria-pressed={ledColor == color}
        >
          {#if ledColor == color}
            <i class="fa fa-check swatch-check" aria-hidden="true"></i>
          {/if}
        </button>
      {/each}
    </div>
  </section>
{/if}

<style>
  .led-popover {
    position: absolute;
    top: 12px;
    left: 0;
    right: 0;
    margin-inline: auto;
    z-index: 20;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    width: min(21rem, calc(100% - 24px));
    padding: 0.65rem 0.75rem 0.8rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-xl);
    background: hsl(var(--card) / 0.86);
    backdrop-filter: blur(var(--ds-blur-glass));
    -webkit-backdrop-filter: blur(var(--ds-blur-glass));
    box-shadow: var(--shadow-elevated);
    animation: wl-pop 220ms var(--ds-ease-out) both;
  }
  .led-popover-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .led-popover-title {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding-left: 0.15rem;
  }
  .led-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: hsl(var(--accent));
  }
  .led-close-btn {
    height: 1.75rem;
    padding: 0 0.65rem;
    font-size: 12px;
    color: hsl(var(--muted-foreground));
  }
  .color-container {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
  }
  .color {
    display: grid;
    place-items: center;
    flex: 1 1 1.75rem;
    min-width: 1.75rem;
    height: 1.875rem;
    padding: 0;
    border: 0;
    border-radius: var(--ds-radius-pill);
    cursor: pointer;
    box-shadow: inset 0 0 0 1px hsl(var(--foreground) / 0.14);
    transition:
      transform var(--ds-duration-fast) var(--ds-ease-out),
      box-shadow var(--ds-duration-fast) ease;
  }
  .color:hover {
    transform: translateY(-1px) scale(1.05);
  }
  .color:active {
    scale: 0.96;
  }
  .color.selected {
    box-shadow:
      inset 0 0 0 1px hsl(var(--foreground) / 0.14),
      0 0 0 2px hsl(var(--background)),
      0 0 0 4px hsl(var(--foreground));
  }
  .swatch-check {
    font-size: 0.625rem;
    color: hsl(var(--foreground));
    text-shadow: 0 0 3px hsl(var(--background));
  }
</style>
