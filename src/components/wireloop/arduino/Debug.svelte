<script lang="ts">
  import arduinoStore, { PortState } from "../../../stores/arduino.store";
  import arduionMessageStore from "../../../stores/arduino-message.store";
  import { rgbToHex } from "../../../core/blockly/helpers/color.helper";

  let variables: { name: string; type: string; value: string }[] = $state([]);
  let tempVariables: { name: string; type: string; value: string }[] = $state([]);
  let portStatus: PortState = $state(PortState.CLOSE);
  let inDebugStatement = $state(false);
  let debugStart = $state(false);

  arduinoStore.subscribe((newPortStatus) => {
    portStatus = newPortStatus;
    if (portStatus === PortState.CLOSE) { debugStart = false; }
  });

  arduionMessageStore.subscribe((message) => {
    if (!message) return;
    if (message.message.includes("START_DEBUG")) { debugStart = true; }
    if (message.type === "Computer") return;
    if (message.message.includes("DEBUG_BLOCK_")) {
      variables = [...tempVariables];
      tempVariables = [];
      inDebugStatement = true;
      return;
    }
    if (!message.message.includes("**(|)")) return;

    const [name, type, value] = message.message.replace("**(|)", "").split("_|_");
    const varIndex = tempVariables.findIndex((v) => v.name === name);
    if (varIndex > -1) {
      tempVariables[varIndex] = { name, type, value };
      return;
    }
    tempVariables.push({ name, type, value });
  });

  function colorValueString(colorString: string) {
    const [red, green, blue] = colorString.replace("{", "").replace("}", "").split("-").map((colorNum: string) => parseInt(colorNum, 10));
    return `(${red},${green},${blue})`;
  }

  function colorValueHex(colorString: string) {
    const [red, green, blue] = colorString.replace("{", "").replace("}", "").split("-").map((colorNum: string) => parseInt(colorNum, 10));
    return rgbToHex({ red, green, blue });
  }

  function parseColorList(colorListString: string) {
    return colorListString.replace("[", "").replace("]", "").split(",").map((colorString) => {
      const [red, green, blue] = colorString.replace("{", "").replace("}", "").split("-").map((colorNum) => parseInt(colorNum, 10));
      return { red, green, blue };
    });
  }

  let disableDebugBtn = $derived((portStatus as PortState) !== PortState.OPEN || !inDebugStatement);

  function continueDebug() {
    if (inDebugStatement) {
      arduionMessageStore.sendMessage("continue_debug");
      inDebugStatement = false;
    }
  }

  function stopDebug() {
    if (inDebugStatement) {
      arduionMessageStore.sendMessage("stop_debug");
      inDebugStatement = false;
    }
  }
</script>

<div class="logic-analyzer flex flex-col bg-bg-surface">
  <div class="analyzer-header">
    <div class="analyzer-heading">
      <span class="analyzer-heading-icon" aria-hidden="true"><i class="fa fa-bar-chart"></i></span>
      <div class="analyzer-heading-text">
        <h2 class="analyzer-title">Logic Analyzer</h2>
        <span class="analyzer-channel">DBG_CH_1</span>
      </div>
    </div>

    <div class="analyzer-actions">
      <button
        onclick={continueDebug}
        disabled={disableDebugBtn}
        aria-label="Continue execution"
        class="wl-btn wl-btn-ghost wl-btn-icon analyzer-icon-btn"
        title="Continue Execution"
      >
        <i class="fa fa-play" aria-hidden="true"></i>
      </button>
      <button
        onclick={stopDebug}
        disabled={disableDebugBtn}
        aria-label="Halt execution"
        class="wl-btn wl-btn-danger wl-btn-icon analyzer-icon-btn"
        title="Halt Execution"
      >
        <i class="fa fa-stop" aria-hidden="true"></i>
      </button>
      <span class="analyzer-sep" aria-hidden="true"></span>
      <div class="analyzer-status">
        <span class="led" class:led-green={debugStart} class:led-off={!debugStart} aria-hidden="true"></span>
        <span>{debugStart ? 'Attached' : 'Idle'}</span>
      </div>
    </div>
  </div>

  <div class="analyzer-body">
    <div class="wl-card analyzer-card">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr>
            <th class="analyzer-th col-var">Register / Var</th>
            <th class="analyzer-th col-type">Type</th>
            <th class="analyzer-th">Current Value</th>
          </tr>
        </thead>
        <tbody>
          {#each variables as variable (variable.name)}
            <tr class="analyzer-row">
              <td class="analyzer-td col-var analyzer-name">{variable.name}</td>
              <td class="analyzer-td col-type analyzer-type">{variable.type}</td>
              <td class="analyzer-td analyzer-value">
                {#if variable.type === 'Colour'}
                  <div class="analyzer-color-value">
                    <span class="analyzer-swatch" style="background-color: {colorValueHex(variable.value)}"></span>
                    <span class="analyzer-color-text">{colorValueString(variable.value)}</span>
                  </div>
                {:else if variable.type === 'List Colour'}
                  <div class="analyzer-color-list">
                    {#each parseColorList(variable.value) as colorValue, ci (ci)}
                      <span class="analyzer-swatch analyzer-swatch-sm" style="background-color: {rgbToHex(colorValue)}" title={rgbToHex(colorValue)}></span>
                    {/each}
                  </div>
                {:else}
                  <span class="analyzer-readout">{variable.value}</span>
                {/if}
              </td>
            </tr>
          {/each}
          {#if variables.length === 0}
            <tr>
              <td colspan="3" class="analyzer-empty">
                <span class="analyzer-empty-icon" aria-hidden="true"><i class="fa fa-circle-o-notch"></i></span>
                <span class="analyzer-empty-title">No active data streams</span>
                <span class="analyzer-empty-copy">Run a debug session to inspect variables here.</span>
              </td>
            </tr>
          {/if}
        </tbody>
      </table>
    </div>
  </div>
</div>

<style>
  .logic-analyzer {
    background: hsl(var(--bg-surface));
  }
  .analyzer-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.6rem 0.875rem;
    border-bottom: 1px solid hsl(var(--border));
    background: hsl(var(--background));
    flex-shrink: 0;
  }
  .analyzer-heading {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    min-width: 0;
  }
  .analyzer-heading-icon {
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: var(--ds-radius-md);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card) / 0.65);
    color: hsl(var(--accent));
    font-size: 0.75rem;
    flex-shrink: 0;
  }
  .analyzer-heading-text {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    min-width: 0;
  }
  .analyzer-title {
    margin: 0;
    font-family: var(--font-heading);
    font-size: 14px;
    font-weight: 500;
    letter-spacing: -0.01em;
    line-height: 1.2;
    color: hsl(var(--foreground));
    white-space: nowrap;
  }
  .analyzer-channel {
    font-family: var(--font-mono);
    font-size: 10.5px;
    letter-spacing: 0.04em;
    color: hsl(var(--muted-foreground));
    white-space: nowrap;
  }
  .analyzer-actions {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    flex-shrink: 0;
  }
  .analyzer-icon-btn {
    width: 2rem;
    height: 2rem;
    font-size: 0.6875rem;
  }
  .analyzer-sep {
    width: 1px;
    height: 1.1rem;
    margin-inline: 0.2rem;
    background: hsl(var(--border));
  }
  .analyzer-status {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.2rem 0.55rem;
    border: 1px solid hsl(var(--border));
    border-radius: var(--ds-radius-pill);
    background: hsl(var(--card) / 0.5);
    font-size: 11.5px;
    font-weight: 500;
    color: hsl(var(--muted-foreground));
    white-space: nowrap;
  }
  .led-off {
    background: hsl(var(--text-subtle) / 0.55);
  }
  .analyzer-body {
    padding: 0.65rem 0.75rem 0.75rem;
    background: hsl(var(--bg-surface));
  }
  .analyzer-card {
    overflow: hidden;
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--card) / 0.55);
    backdrop-filter: blur(var(--ds-blur-glass));
    -webkit-backdrop-filter: blur(var(--ds-blur-glass));
    font-family: var(--font-mono);
  }
  .analyzer-card table {
    font-family: var(--font-mono);
    font-size: 11.5px;
  }
  .analyzer-th {
    padding: 0.5rem 0.65rem;
    border-bottom: 1px solid hsl(var(--border));
    background: hsl(var(--background) / 0.5);
    color: hsl(var(--muted-foreground));
    font-family: var(--font-mono);
    font-size: 0.625rem;
    font-weight: 500;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .col-var {
    width: 36%;
  }
  .col-type {
    width: 24%;
  }
  .analyzer-th + .analyzer-th,
  .analyzer-td + .analyzer-td {
    border-left: 1px solid hsl(var(--border));
  }
  .analyzer-row {
    transition: background var(--ds-duration-fast) ease;
  }
  .analyzer-row:hover {
    background: hsl(var(--foreground) / 0.035);
  }
  .analyzer-td {
    padding: 0.5rem 0.65rem;
    border-bottom: 1px solid hsl(var(--border));
    color: hsl(var(--foreground));
    vertical-align: middle;
    overflow-wrap: anywhere;
  }
  .analyzer-row:last-child .analyzer-td {
    border-bottom: none;
  }
  .analyzer-name {
    font-weight: 500;
    color: hsl(var(--foreground));
  }
  .analyzer-type {
    color: hsl(var(--muted-foreground));
  }
  .analyzer-value {
    font-variant-numeric: tabular-nums;
  }
  .analyzer-readout {
    color: hsl(var(--foreground));
  }
  .analyzer-color-value {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }
  .analyzer-swatch {
    display: inline-block;
    width: 0.9rem;
    height: 0.9rem;
    border-radius: var(--ds-radius-xs);
    border: 1px solid hsl(var(--border-strong));
    flex-shrink: 0;
  }
  .analyzer-swatch-sm {
    width: 0.75rem;
    height: 0.75rem;
  }
  .analyzer-color-text {
    color: hsl(var(--foreground));
  }
  .analyzer-color-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }
  .analyzer-empty {
    padding: 1.5rem 1rem;
    text-align: center;
    border-bottom: none;
  }
  .analyzer-empty-icon {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    margin: 0 auto 0.4rem;
    border-radius: var(--ds-radius-lg);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--background) / 0.5);
    color: hsl(var(--muted-foreground));
    font-size: 0.75rem;
  }
  .analyzer-empty-title {
    display: block;
    font-family: var(--font-sans);
    font-size: 12.5px;
    font-weight: 500;
    color: hsl(var(--foreground));
  }
  .analyzer-empty-copy {
    display: block;
    margin-top: 0.15rem;
    font-family: var(--font-sans);
    font-size: 11.5px;
    color: hsl(var(--muted-foreground));
  }
  @media (max-width: 400px) {
    .analyzer-channel {
      display: none;
    }
    .analyzer-status {
      display: none;
    }
  }
</style>
