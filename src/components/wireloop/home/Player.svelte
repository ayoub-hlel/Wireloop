<script lang="ts">
  import { onDestroy } from "svelte";
  import frameStore from "../../../stores/frame.store";
  import currentFrameStore from "../../../stores/currentFrame.store";
  import currentStepStore from "../../../stores/currentStep.store";
  import settingStore from "../../../stores/settings.store";
  import { onErrorMessage } from "../../../help/alerts";
  import { getAllBlocks } from "../../../core/blockly/helpers/block.helper";
  import is_browser from "../../../helpers/is_browser";
  import type { ArduinoFrame } from "../../../core/frames/arduino.frame";
  import { tooltip } from "$lib/tooltip";
  import {
    firstLoopFrameIndex,
    navigateToClosestTimeline,
  } from "./player-navigation";

  // frameNumber is the 0-based index into `frames` (WL-010: was mixed 0/1-based
  // across controls, causing off-by-one playback and undefined at boot).
  let frames: ArduinoFrame[] = $state([]);
  let frameNumber = $state(0);
  let playing = $state(false);
  let speedDivisor = 1;
  let maxTimePerStep = 1000;

  const unsubscribes: Array<() => void> = [];

  $effect(() => { setCurrentFrame(frameNumber); });
  let disablePlayer = $derived(frames.length === 0);

  unsubscribes.push(
    currentStepStore.subscribe((currentIndex) => {
      frameNumber = currentIndex;
    })
  );

  unsubscribes.push(
    frameStore.subscribe((frameContainer) => {
      playing = false;
      const currentFrame = frames[frameNumber];
      // Keep Svelte's reactive proxy out of identity-sensitive frame helpers.
      frames = [...frameContainer.frames];

      if (frames.length === 0 || !currentFrame) {
        frameNumber = firstLoopFrameIndex(frames);
        if (frames.length > 0) {
          currentFrameStore.set(frames[frameNumber]);
        }
        return;
      }

      frameNumber = navigateToClosestTimeline(frames, currentFrame.timeLine);
      currentFrameStore.set(frames[frameNumber]);
    })
  );

  unsubscribes.push(
    settingStore.subscribe((newSettings) => {
// eslint-disable-next-line @typescript-eslint/no-explicit-any
      maxTimePerStep = (newSettings as any).maxTimePerMove ?? 1000;
    })
  );

  // Never set the current frame to `undefined` (e.g. boot with empty frames,
  // or out-of-range index) — WL-010.
  function setCurrentFrame(frameNum: number) {
    if (!frames[frameNum]) return;
    currentFrameStore.set(frames[frameNum]);
    currentStepStore.set(frameNum);
  }

  async function play() {
    playing = !playing;
    if (playing && isLastFrame()) { frameNumber = 0; }
    if (playing) {
      try {
        playing = true;
        await moveWait();
        await playFrame();
      } catch (e) {
        onErrorMessage("Please refresh your browser and try again.", e);
      }
    }
  }

  async function playFrame() {
    if (!playing || isLastFrame()) return;
    if (frames[frameNumber].delay > 0) { await wait(frames[frameNumber].delay); }
    currentFrameStore.set(frames[frameNumber]);
    frameNumber += 1;
    await moveWait();
    await playFrame();
    if (isLastFrame()) playing = false;
  }

  async function resetPlayer() {
    try {
      frameNumber = 0;
      playing = false;
      setCurrentFrame(frameNumber);
      getAllBlocks().forEach((b) => b.unselect());
    } catch (e) {
      onErrorMessage("Please refresh your browser and try again.", e);
    }
  }

  function moveSlider() {
    setCurrentFrame(frameNumber);
    playing = false;
  }

  function prev() {
    playing = false;
    if (frameNumber <= 0) return;
    frameNumber -= 1;
    setCurrentFrame(frameNumber);
  }

  function next() {
    playing = false;
    if (isLastFrame()) return;
    frameNumber += 1;
    setCurrentFrame(frameNumber);
  }

  function isLastFrame() { return frameNumber >= frames.length - 1; }
  function moveWait() { return new Promise((resolve) => setTimeout(resolve, (maxTimePerStep || 1000) / speedDivisor)); }
  function wait(msTime: number) { return new Promise((resolve) => setTimeout(resolve, msTime)); }

  onDestroy(async () => {
    if (is_browser()) await resetPlayer();
    unsubscribes.forEach((unSubFunc) => unSubFunc());
  });
</script>

<div class="player-bar h-full w-full flex flex-col justify-center bg-bg-surface px-5">
  <div class="scrub-wrap w-full">
    <input
      oninput={moveSlider}
      type="range"
      min="0"
      disabled={frames.length === 0}
      bind:value={frameNumber}
      max={frames.length === 0 ? 0 : frames.length - 1}
      class="input-range-schematic"
      id="scrub-bar"
      aria-label="Simulation step"
      style="--scrub-progress: {frames.length > 1 ? (frameNumber / (frames.length - 1)) * 100 : 0}%"
    />
  </div>
  <div class="flex items-center justify-between gap-3">
    <div class="flex items-center gap-1">
      <button
        use:tooltip={{}}
        title="Previous Step"
        aria-label="Previous step"
        onclick={prev}
        disabled={disablePlayer || frameNumber <= 0}
        class="player-step-btn"
      >
        <i class="fa fa-step-backward" aria-hidden="true"></i>
      </button>
      <button
        use:tooltip={{}}
        title={playing ? "Stop" : "Play"}
        aria-label={playing ? "Stop simulation" : "Play simulation"}
        onclick={play}
        disabled={disablePlayer}
        class="player-play-btn wl-btn wl-btn-primary"
      >
        {#if playing}
          <i class="fa fa-stop" aria-hidden="true"></i>
        {:else}
          <i class="fa fa-play player-play-icon" aria-hidden="true"></i>
        {/if}
      </button>
      <button
        use:tooltip={{position: "top"}}
        title="Next Step"
        aria-label="Next step"
        onclick={next}
        disabled={disablePlayer || isLastFrame()}
        class="player-step-btn"
      >
        <i class="fa fa-step-forward" aria-hidden="true"></i>
      </button>
    </div>
    <div class="player-readout" aria-live="polite">
      <span class="player-readout-current">{frames.length > 0 ? frameNumber + 1 : 0}</span>
      <span class="player-readout-sep">/</span>
      <span>{frames.length}</span>
    </div>
  </div>
</div>
<style>
  .player-bar {
    gap: 0.125rem;
  }
  .scrub-wrap {
    display: flex;
    align-items: center;
    padding-block: 0.15rem;
  }
  .input-range-schematic {
    width: 100%;
    height: 20px;
    appearance: none;
    -webkit-appearance: none;
    cursor: pointer;
    outline: none;
    border-radius: var(--ds-radius-pill);
    background-color: transparent;
    background-image:
      linear-gradient(hsl(var(--accent)), hsl(var(--accent))),
      linear-gradient(hsl(var(--border)), hsl(var(--border)));
    background-repeat: no-repeat;
    background-size:
      var(--scrub-progress, 0%) 4px,
      100% 4px;
    background-position: left center, left center;
  }
  .input-range-schematic::-webkit-slider-thumb {
    appearance: none;
    -webkit-appearance: none;
    width: 14px;
    height: 14px;
    background-color: hsl(var(--background));
    border: 2px solid hsl(var(--accent));
    border-radius: 9999px;
    box-shadow: var(--shadow-card);
    transition: transform var(--ds-duration-fast) var(--ds-ease-out);
  }
  .input-range-schematic::-webkit-slider-thumb:hover {
    transform: scale(1.18);
  }
  .input-range-schematic::-webkit-slider-thumb:active {
    transform: scale(1.05);
  }
  .input-range-schematic::-moz-range-thumb {
    width: 14px;
    height: 14px;
    background-color: hsl(var(--background));
    border: 2px solid hsl(var(--accent));
    border-radius: 9999px;
    box-shadow: var(--shadow-card);
    transition: transform var(--ds-duration-fast) var(--ds-ease-out);
  }
  .input-range-schematic::-moz-range-thumb:hover {
    transform: scale(1.18);
  }
  .input-range-schematic:disabled {
    cursor: not-allowed;
    opacity: 0.35;
  }
  .input-range-schematic:focus-visible {
    outline: 2px solid hsl(var(--ring) / 0.75);
    outline-offset: 4px;
  }
  .player-step-btn {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: 0;
    border-radius: var(--ds-radius-pill);
    background: transparent;
    color: hsl(var(--muted-foreground));
    font-size: 0.8125rem;
    transition:
      background var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease,
      scale var(--ds-duration-fast) ease;
  }
  .player-step-btn:hover:not(:disabled) {
    background: hsl(var(--foreground) / 0.06);
    color: hsl(var(--foreground));
  }
  .player-step-btn:active:not(:disabled) {
    scale: 0.94;
  }
  .player-step-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
  .player-play-btn {
    width: 2.25rem;
    height: 2.25rem;
    min-height: 2.25rem;
    padding: 0;
    font-size: 0.6875rem;
    border-radius: var(--ds-radius-pill);
    margin-inline: 0.15rem;
  }
  .player-play-icon {
    margin-left: 2px;
  }
  .player-readout {
    display: inline-flex;
    align-items: baseline;
    gap: 0.3rem;
    padding: 0.25rem 0.6rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-pill);
    background: hsl(var(--card) / 0.45);
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.02em;
    color: hsl(var(--muted-foreground));
    white-space: nowrap;
  }
  .player-readout-current {
    color: hsl(var(--foreground));
    font-weight: 500;
  }
  .player-readout-sep {
    opacity: 0.5;
  }
</style>
