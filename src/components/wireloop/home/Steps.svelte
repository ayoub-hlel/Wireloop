<script lang="ts">
  import frameStore from "../../../stores/frame.store";
  import currentStepStore from "../../../stores/currentStep.store";
  import currentFrameStore from "../../../stores/currentFrame.store";
  import { onDestroy } from "svelte";
  import type { ArduinoFrame } from "../../../core/frames/arduino.frame";

  let stepContainer: HTMLElement;
  let frames: ArduinoFrame[] = $state([]);
  let unsubscribes: (() => void)[] = [];

  unsubscribes.push(
    frameStore.subscribe((frameContainer) => {
      frames = frameContainer.frames;
    })
  );

  onDestroy(() => {
    unsubscribes.forEach((unSubFunc) => unSubFunc());
  });

  $effect(() => {
    const _currentStep = $currentStepStore;
    // Guard: bind:this is undefined during SSR/hydration first pass
    if (!stepContainer) return;
    const activeStep = stepContainer.querySelector(".current");
    if (activeStep) {
      activeStep.scrollIntoView({ block: "center", behavior: 'smooth' });
    }
  });

  function changeFrame(index: number) {
    currentFrameStore.set(frames[index]);
    currentStepStore.set(index);
  }
</script>

<div bind:this={stepContainer} class="steps-list w-full min-h-full bg-bg-surface" id="steps">
  {#each frames as frame, i (i)}
    <div
      onclick={() => changeFrame(i)}
      onkeydown={(e) => e.key === 'Enter' && changeFrame(i)}
      role="button"
      tabindex="0"
      class="step-row"
      class:current={i === $currentStepStore}
      class:active={i === $currentStepStore}
    >
      <span class="step-number" aria-hidden="true">{i + 1}</span>
      <div class="step-content">
        <p class="step-text">{frame.explanation}</p>
        {#if i === $currentStepStore}
          <div class="step-active">
            <span class="led led-blue" aria-hidden="true"></span>
            <span class="step-active-label">Active State</span>
          </div>
        {/if}
      </div>
    </div>
  {/each}
</div>

<style>
  .steps-list {
    display: flex;
    flex-direction: column;
  }
  .step-row {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 0.8rem 1rem 0.8rem 1.125rem;
    cursor: pointer;
    border-bottom: 1px solid hsl(var(--border));
    background: transparent;
    transition:
      background var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }
  .step-row::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 2px;
    background: hsl(var(--accent));
    transform: scaleY(0);
    transform-origin: center;
    transition: transform var(--ds-duration-fast) var(--ds-ease-out);
  }
  .step-row:hover {
    background: hsl(var(--foreground) / 0.035);
  }
  .step-row:active {
    scale: 0.995;
  }
  .step-row:focus-visible {
    outline: 2px solid hsl(var(--ring) / 0.75);
    outline-offset: -2px;
  }
  .step-row.current {
    background: hsl(var(--accent) / 0.06);
  }
  .step-row.current::before {
    transform: scaleY(1);
  }
  .step-number {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 1.5rem;
    height: 1.5rem;
    margin-top: 0.05rem;
    border-radius: var(--ds-radius-sm);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card) / 0.45);
    color: hsl(var(--muted-foreground));
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    transition:
      color var(--ds-duration-fast) ease,
      border-color var(--ds-duration-fast) ease,
      background var(--ds-duration-fast) ease;
  }
  .step-row.current .step-number {
    color: hsl(var(--foreground));
    border-color: hsl(var(--border-strong));
    background: hsl(var(--foreground) / 0.08);
  }
  .step-content {
    min-width: 0;
    flex: 1;
  }
  .step-text {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 13.5px;
    font-weight: 400;
    line-height: 1.5;
    letter-spacing: -0.005em;
    color: hsl(var(--muted-foreground));
    transition: color var(--ds-duration-fast) ease;
  }
  .step-row.current .step-text {
    color: hsl(var(--foreground));
    font-weight: 450;
  }
  .step-active {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin-top: 0.35rem;
  }
  .step-active-label {
    font-family: var(--font-mono);
    font-size: 0.625rem;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: hsl(var(--muted-foreground));
  }
</style>
