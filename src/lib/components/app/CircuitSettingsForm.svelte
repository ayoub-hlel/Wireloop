<script lang="ts">
  import type { Settings } from "../../../types/arduino-sim";
  import { MicroControllerType } from "../../../core/microcontroller/microcontroller";
  import { ledColors } from "../../../blocks/led/virtual-circuit";

  let { settings = $bindable() }: { settings: Settings } = $props();

  function changeLedColor(e: Event) {
    settings.ledColor = (e.target as HTMLElement).getAttribute("data-color") || "";
  }
</script>

<div class="circuit-settings">
  <div class="wl-field settings-field">
    <label for="boardType" class="wl-label settings-label">Microcontroller</label>
    <select bind:value={settings.boardType} id="boardType" class="wl-input settings-select">
      <option value={MicroControllerType.ARDUINO_UNO}>Arduino Uno</option>
      <option value={MicroControllerType.ARDUINO_MEGA}>Arduino Mega</option>
    </select>
  </div>

  <div class="wl-field settings-field">
    <label for="max-time-per-move" class="wl-label settings-label">Milliseconds per move</label>
    <input
      bind:value={settings.maxTimePerMove}
      type="number"
      id="max-time-per-move"
      class="wl-input settings-input"
    />
    <p class="wl-help">Delay between simulated circuit steps.</p>
  </div>

  <div class="settings-field">
    <label class="toggle-row" for="custom-led-color">
      <input
        type="checkbox"
        bind:checked={settings.customLedColor}
        id="custom-led-color"
        class="settings-checkbox"
      />
      <span class="toggle-copy">
        <span class="wl-label settings-label-inline">Custom LED color</span>
        <span class="wl-help">Use a fixed color instead of the default LED state.</span>
      </span>
    </label>
  </div>

  {#if settings.customLedColor}
    <div class="wl-field settings-field color-reveal wl-animate-fade">
      <span class="wl-label settings-label" id="led-color-label">LED color</span>
      <div class="color-grid" role="radiogroup" aria-labelledby="led-color-label">
        {#each ledColors as color (color)}
          <button
            type="button"
            class="color-swatch"
            class:selected={settings.ledColor === color}
            style="background-color: {color};"
            data-color={color}
            aria-label="Select {color} LED color"
            aria-pressed={settings.ledColor === color}
            onclick={changeLedColor}
          ></button>
        {/each}
      </div>
    </div>
  {/if}

  <div class="wl-field settings-field">
    <label for="touch-skin-color" class="wl-label settings-label">Touch sensor finger color</label>
    <div class="color-input-row">
      <input
        bind:value={settings.touchSkinColor}
        type="color"
        id="touch-skin-color"
        class="settings-color-input"
      />
      <span class="color-value">{settings.touchSkinColor}</span>
    </div>
  </div>

  <div class="wl-field settings-field">
    <label for="background-color" class="wl-label settings-label">Arduino background color</label>
    <div class="color-input-row">
      <input
        bind:value={settings.backgroundColor}
        type="color"
        id="background-color"
        class="settings-color-input"
      />
      <span class="color-value">{settings.backgroundColor}</span>
    </div>
  </div>
</div>

<style>
  .circuit-settings {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .settings-field {
    min-width: 0;
  }

  .settings-label {
    color: hsl(var(--foreground));
  }

  .settings-select,
  .settings-input {
    max-width: 340px;
    cursor: pointer;
  }

  .settings-input {
    cursor: text;
  }

  .toggle-row {
    display: flex;
    align-items: flex-start;
    gap: 0.625rem;
    max-width: 460px;
    padding: 0.7rem 0.8rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--card) / 0.35);
    cursor: pointer;
    transition:
      border-color var(--ds-duration-fast) ease,
      background var(--ds-duration-fast) ease;
  }

  .toggle-row:hover {
    border-color: hsl(var(--border-strong));
    background: hsl(var(--card) / 0.6);
  }

  .toggle-copy {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    min-width: 0;
  }

  .settings-label-inline {
    margin: 0;
    cursor: pointer;
  }

  .settings-checkbox {
    width: 1rem;
    height: 1rem;
    margin-top: 0.15rem;
    flex-shrink: 0;
    accent-color: hsl(var(--primary));
    cursor: pointer;
  }

  .settings-checkbox:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .color-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    padding-top: 0.125rem;
  }

  .color-swatch {
    width: 2rem;
    height: 2rem;
    padding: 0;
    border-radius: var(--ds-radius-md);
    border: 2px solid transparent;
    cursor: pointer;
    transition:
      transform var(--ds-duration-fast) var(--ds-ease-out),
      box-shadow var(--ds-duration-fast) ease;
  }

  .color-swatch:hover {
    transform: translateY(-1px) scale(1.06);
  }

  .color-swatch:active {
    transform: scale(0.96);
  }

  .color-swatch:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 2px;
  }

  .color-swatch.selected {
    box-shadow:
      0 0 0 2px hsl(var(--background)),
      0 0 0 3px hsl(var(--foreground));
  }

  .color-input-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .settings-color-input {
    width: 3rem;
    height: 2.5rem;
    padding: 2px;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--background) / 0.7);
    cursor: pointer;
    transition:
      border-color var(--ds-duration-fast) ease,
      box-shadow var(--ds-duration-fast) ease;
  }

  .settings-color-input:hover {
    border-color: hsl(var(--border-strong));
  }

  .settings-color-input:focus-visible {
    outline: none;
    border-color: hsl(var(--ring));
    box-shadow: 0 0 0 3px hsl(var(--ring) / 0.16);
  }

  .color-value {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: hsl(var(--muted-foreground));
  }

  @media (max-width: 480px) {
    .settings-select,
    .settings-input,
    .toggle-row {
      max-width: none;
    }
  }
</style>
