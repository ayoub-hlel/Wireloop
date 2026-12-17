<script lang="ts">
  import { rgbToHex } from "../../../core/blockly/helpers/color.helper";
  import keys from "lodash/keys";
  import currentFrameStore from "../../../stores/currentFrame.store";
  import frameStore from "../../../stores/frame.store";
  import { onDestroy } from "svelte";
  import { VariableTypes } from "../../../core/blockly/dto/variable.type";
  import type { VariableData } from "../../../core/blockly/dto/variable.type";
  import type { Color } from "../../../core/frames/arduino.frame";
  let variables: VariableData[] = [];

  const unsubscribes: (() => void)[] = [];

  unsubscribes.push(
    currentFrameStore.subscribe((frame) => {
      if (!frame) {
        variables = [];
        return;
      }
      variables = keys(frame.variables).map((varName) => {
        return frame.variables[varName] as VariableData;
      });
    })
  );

  unsubscribes.push(
    frameStore.subscribe((frameContainer) => {
      // This means no frames so we should reset variables to none
      if (frameContainer.frames.length === 0) {
        variables = [];
        return;
      }
    })
  );

  function mapArrayValues(values: unknown[], type: string) {
    const innerString = values
      .map((v: unknown) => {
        if (v === null) return "_";
        if (type === VariableTypes.LIST_STRING) return `"${v}"`;
        return String(v);
      })
      .join(", ");

    return `[ ${innerString} ]`;
  }

  onDestroy(() => {
    unsubscribes.forEach((unSubFunc) => unSubFunc());
  });
</script>

<div class="debugger" class:open={variables.length > 0} id="debugger">
  <div class="debugger-head">
    <span class="debugger-dot" aria-hidden="true"></span>
    <span class="debugger-title">Variables</span>
  </div>
  <ul>
    {#each variables as variable (variable.name)}
      {#if ['Number', 'Boolean'].includes(variable.type)}
        <li><span class="var-name">{variable.name}</span><span class="var-eq">=</span><span class="var-value">{variable.value}</span></li>
      {/if}
      {#if ['String'].includes(variable.type)}
        <li><span class="var-name">{variable.name}</span><span class="var-eq">=</span><span class="var-value">"{variable.value}"</span></li>
      {/if}
      {#if ['List Number', 'List String', 'List Boolean'].includes(variable.type)}
        <li>
          <span class="var-name">{variable.name}</span>
          <span class="var-eq">=</span>
          <span class="var-value">{mapArrayValues(variable.value as unknown[], variable.type)}</span>
        </li>
      {/if}
      {#if 'Colour' === variable.type}
        <li>
          <span
            class="color"
            style="border-bottom: {rgbToHex(variable.value as Color)} solid 2px;"
          >
            {variable.name}
            = (r={(variable.value as Color).red},g={(variable.value as Color).green},b={(variable.value as Color).blue})
          </span>
        </li>
      {/if}
      {#if 'List Colour' === variable.type}
        <li>
          <span class="color-list-name-equal">{variable.name} =</span>
          {#each (variable.value as (Color | null)[]) as color, i (i)}
            {#if color}
              <span
                class="color-item"
                style="border: solid {rgbToHex(color)} 4px;"
                title={rgbToHex(color)}
              >
                {i + 1}
              </span>
            {:else}
              <span class="color-item color-item-empty">
                {i + 1}
              </span>
            {/if}
          {/each}
        </li>
      {/if}
    {/each}
  </ul>
</div>

<style>
  .debugger {
    box-sizing: border-box;
    position: relative;
    width: max-content;
    max-width: min(280px, 58vw);
    max-height: 11rem;
    overflow-y: auto;
    border-radius: var(--ds-radius-lg);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card) / 0.86);
    backdrop-filter: blur(var(--ds-blur-glass));
    -webkit-backdrop-filter: blur(var(--ds-blur-glass));
    box-shadow: var(--shadow-elevated);
    opacity: 0;
    transform: translateX(-12px);
    pointer-events: none;
    transition:
      opacity var(--ds-duration-fast) ease,
      transform var(--ds-duration-fast) var(--ds-ease-out);
  }
  .debugger.open {
    opacity: 1;
    transform: none;
    pointer-events: auto;
  }
  .debugger-head {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.45rem 0.65rem;
    border-bottom: 1px solid hsl(var(--border));
    font-family: var(--font-mono);
    font-size: 0.625rem;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: hsl(var(--muted-foreground));
  }
  .debugger-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: hsl(var(--accent));
  }
  ul {
    list-style-type: none;
    padding: 0;
    margin: 0;
  }
  ul li {
    padding: 0.45rem 0.65rem;
    border-bottom: 1px solid hsl(var(--border));
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    line-height: 1.5;
    color: hsl(var(--foreground));
    overflow-wrap: anywhere;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.3rem;
  }
  ul li:last-child {
    border-bottom: none;
  }
  .var-name {
    color: hsl(var(--muted-foreground));
  }
  .var-eq {
    color: hsl(var(--text-subtle));
  }
  .var-value {
    color: hsl(var(--foreground));
  }
  .color {
    background-color: transparent;
    padding-bottom: 1px;
  }
  .color-item {
    padding: 0.15rem 0.3rem;
    display: inline-grid;
    place-items: center;
    font-size: 0.625rem;
    border-radius: var(--ds-radius-xs);
    color: hsl(var(--foreground));
    background: hsl(var(--background) / 0.6);
  }
  .color-item-empty {
    border: 1px dotted hsl(var(--border-strong));
  }
  .color-list-name-equal {
    display: inline-block;
  }
</style>
