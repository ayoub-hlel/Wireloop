<script lang="ts">
  import type { WorkspaceSvg, BlockSvg } from 'blockly';
  import { onMount, onDestroy } from 'svelte';
  import { WindowType, resizeStore } from '../../stores/resize.store';
  import currentFrameStore from '../../stores/currentFrame.store';
  import arduinoMessageStore from '../../stores/arduino-message.store';
  import updateLoopblockStore from '../../stores/update-loopblock.store';
  import { mark } from '$lib/telemetry/boot';

  let { showLoopExecutionTimesArduinoStartBlock = true }: { showLoopExecutionTimesArduinoStartBlock: boolean } = $props();
  let Blockly: typeof import('blockly');
  let startBlocly: (el: HTMLElement) => void;
  let workspaceToXML: () => string | undefined;
  let getAllBlocks: () => BlockSvg[];
  let getBlockById: (id: string) => BlockSvg | undefined;
  let arduinoLoopBlockShowLoopForeverText: () => void;
  let arduinoLoopBlockShowNumberOfTimesThroughLoop: () => void;
  let blocklyElement: HTMLElement;
  let workspaceInitialize = false;
  const unsubscribes: Array<() => void> = [];

  $effect(() => {
    if (showLoopExecutionTimesArduinoStartBlock && workspaceInitialize) {
      arduinoLoopBlockShowNumberOfTimesThroughLoop();
    } else if (workspaceInitialize) {
      arduinoLoopBlockShowLoopForeverText();
    }
  });

  function syncFlyoutScrollbars() {
    // Pick the last flyout SVG (Blockly may keep old hidden ones)
    const all = document.querySelectorAll('.blocklyFlyout');
    const active = all[all.length - 1] as HTMLElement;
    const visible = active && active.style.display !== 'none';
    document.querySelectorAll('.blocklyFlyoutScrollbar').forEach((sb) => {
      const el = sb as HTMLElement;
      el.style.setProperty('display', visible ? 'block' : 'none', 'important');
    });
  }

  function fixFlyoutScrollbarVisibility() {
    // Blockly uses SVG display="none" attribute to hide flyout scrollbars,
    // but for outermost <svg> elements this has lower priority than the UA
    // stylesheet's `svg { display: block }`, so the scrollbar stays visible
    // after the flyout closes. This observer tracks ALL flyout SVGs' display
    // state and forces CSS display on all flyout scrollbar SVGs.
    const flyoutSvgs = document.querySelectorAll('.blocklyFlyout');
    if (!flyoutSvgs.length) return;
    const observer = new MutationObserver(() => syncFlyoutScrollbars());
    flyoutSvgs.forEach((svg) => {
      observer.observe(svg, { attributes: true, attributeFilter: ['style'] });
    });
    // Sync immediately to handle the initial state (observer won't fire if already stable)
    syncFlyoutScrollbars();
    unsubscribes.push(() => observer.disconnect());
  }

  function relocateToolbox() {
    const toolboxEl = document.querySelector('.blocklyToolboxDiv') as HTMLElement;
    const hostEl = document.getElementById('blockly-toolbox-host');
    if (toolboxEl && hostEl) {
      // Clear Blockly's absolute positioning so it flows naturally in our flex layout
      toolboxEl.style.position = 'relative';
      toolboxEl.style.top = 'auto';
      toolboxEl.style.right = 'auto';
      toolboxEl.style.width = '100%';
      toolboxEl.style.height = '100%';
      toolboxEl.style.left = 'auto';
      toolboxEl.style.bottom = 'auto';
      toolboxEl.style.overflowY = 'auto';
      toolboxEl.style.overflowX = 'hidden';
      hostEl.appendChild(toolboxEl);
    }
  }

  function fixFlyoutPosition() {
    // Blockly internally translates the flyout SVG by the toolbox width
    // (which is now our 180px sidebar). Reset the translation so the
    // flyout sits flush against the workspace left edge.
    const flyoutSvgs = document.querySelectorAll('.blocklyFlyout');
    flyoutSvgs.forEach((svg) => {
      const el = svg as HTMLElement;
      if (el.style.display !== 'none') {
        el.style.setProperty('transform', 'translate(0, 0)', 'important');
      }
    });
  }

  function watchFlyoutPosition() {
    const injectionDiv = document.querySelector('.injectionDiv');
    if (!injectionDiv) return;
    const observer = new MutationObserver(() => fixFlyoutPosition());
    observer.observe(injectionDiv, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['transform', 'style'],
    });
    fixFlyoutPosition();
    unsubscribes.push(() => observer.disconnect());
  }

  onMount(() => {
    mark('blockly:mount');
    (async () => {
      const blocklyModule = await import('blockly');
      Blockly = blocklyModule.default;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).Blockly = Blockly;

      const [sm, wm, bm, am] = await Promise.all([
        import('../../core/blockly/startBlockly'),
        import('../../core/blockly/helpers/workspace.helper'),
        import('../../core/blockly/helpers/block.helper'),
        import('../../core/blockly/helpers/arduino_loop_block.helper'),
      ]);

      startBlocly = sm.default;
      workspaceToXML = wm.workspaceToXML;
      getAllBlocks = bm.getAllBlocks;
      getBlockById = bm.getBlockById;
      arduinoLoopBlockShowLoopForeverText = am.arduinoLoopBlockShowLoopForeverText;
      arduinoLoopBlockShowNumberOfTimesThroughLoop = am.arduinoLoopBlockShowNumberOfTimesThroughLoop;

      startBlocly(blocklyElement);
      mark('blockly:workspace-created');
      workspaceInitialize = true;
      resizeBlockly();
      // ponytail: window resizeStore misses container-only resizes (sidebar
      // toggle, flex relayout) which left the canvas cramped — RO covers both
      const ro = new ResizeObserver(() => resizeBlockly());
      ro.observe(blocklyElement);
      unsubscribes.push(() => ro.disconnect());
      setTimeout(() => {
        relocateToolbox();
        resizeBlockly();
        fixFlyoutScrollbarVisibility();
        watchFlyoutPosition();
      }, 200);

      unsubscribes.push(
        currentFrameStore.subscribe((frame) => {
          if (!frame) return;
          getAllBlocks().forEach((b) => b.unselect());
          const selectedBlock = getBlockById(frame.blockId);
          if (selectedBlock) { selectedBlock.select(); }
        })
      );

      unsubscribes.push(
        updateLoopblockStore.subscribe(() => {
          if (showLoopExecutionTimesArduinoStartBlock && workspaceInitialize) {
            arduinoLoopBlockShowNumberOfTimesThroughLoop();
          } else if (workspaceInitialize) {
            arduinoLoopBlockShowLoopForeverText();
          }
        })
      );

      unsubscribes.push(
        resizeStore.subscribe((event) => {
          if (event.type == WindowType.MAIN) {
            resizeBlockly();
          }
        })
      );

      unsubscribes.push(
        arduinoMessageStore.subscribe((m) => {
          if (!m || m.type === 'Computer' || m.message.indexOf('DEBUG_BLOCK_') === -1) return;
          const blockId = m.message.replace('DEBUG_BLOCK_', '').trim();
          getAllBlocks().forEach((b) => b.unselect());
          const selectedBlock = getBlockById(blockId);
          if (selectedBlock) { selectedBlock.select(); }
        })
      );
    })();
  });

  function resizeBlockly() {
    if (Blockly.getMainWorkspace()) {
      Blockly.svgResize(Blockly.getMainWorkspace() as WorkspaceSvg);
    }
  }

  onDestroy(() => {
    mark('blockly:destroy');
    unsubscribes.forEach((unSubFunc) => unSubFunc());
    if (!workspaceInitialize) return;
    const recentBlocks = workspaceToXML() ?? '';
    localStorage.setItem('reload_once_workspace', recentBlocks);
  });
</script>

<section bind:this={blocklyElement} id="blockly" class="h-full w-full bg-bg"></section>

<style>
  :global(.blocklyWorkspace-schematic) {
    background-color: transparent !important;
  }
  :global(.blocklyMainBackground) {
    fill: hsl(var(--background)) !important;
  }

  /* Toolbox chrome — overrides Blockly's inline theme colours with tokens. */
  :global(.blocklyToolboxDiv) {
    background-color: hsl(var(--bg-surface)) !important;
    color: hsl(var(--foreground)) !important;
    font-family: var(--font-sans) !important;
    scrollbar-width: thin;
    scrollbar-color: hsl(var(--border)) transparent;
  }
  :global(.blocklyToolboxDiv .blocklyToolboxContents) {
    display: flex !important;
    flex-direction: column;
    gap: 2px;
    padding: 6px 6px 10px !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow) {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    height: 32px !important;
    line-height: 32px !important;
    margin: 0 !important;
    padding: 0 8px 0 5px !important;
    border-left-width: 3px !important;
    border-radius: var(--ds-radius-md) !important;
    background-color: transparent !important;
    color: hsl(var(--foreground)) !important;
    cursor: pointer;
    transition:
      background-color var(--ds-duration-fast) ease,
      color var(--ds-duration-fast) ease;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRowContentContainer) {
    display: flex;
    align-items: center;
    height: 100%;
    min-width: 0;
  }
  :global(.blocklyToolboxDiv .blocklyTreeIcon) {
    display: none !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeLabel) {
    color: hsl(var(--foreground)) !important;
    font-family: var(--font-sans) !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    line-height: 1.2 !important;
    letter-spacing: -0.005em !important;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow:hover) {
    background-color: hsl(var(--foreground) / 0.055) !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow.blocklyTreeSelected),
  :global(.blocklyToolboxDiv .blocklyToolboxCategory[aria-selected="true"] .blocklyTreeRow) {
    background-color: hsl(var(--accent) / 0.11) !important;
    box-shadow: inset 2px 0 0 hsl(var(--accent));
    border-left-color: transparent !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeSelected .blocklyTreeLabel),
  :global(.blocklyToolboxDiv .blocklyToolboxCategory[aria-selected="true"] .blocklyTreeLabel) {
    color: hsl(var(--foreground)) !important;
    font-weight: 600 !important;
  }
  :global(.blocklyToolboxDiv::-webkit-scrollbar) {
    width: 5px;
  }
  :global(.blocklyToolboxDiv::-webkit-scrollbar-track) {
    background: transparent;
  }
  :global(.blocklyToolboxDiv::-webkit-scrollbar-thumb) {
    background: hsl(var(--border));
    border-radius: var(--ds-radius-pill);
  }
  :global(.blocklyToolboxDiv::-webkit-scrollbar-thumb:hover) {
    background: hsl(var(--border-strong));
  }

  /* Flyout and scrollbars */
  :global(.blocklyFlyoutBackground) {
    fill: hsl(var(--bg-elevated)) !important;
    fill-opacity: 1 !important;
    stroke: hsl(var(--border));
    stroke-width: 1px;
  }
  /* Flyout buttons — CSS-only restyle. Blockly owns button geometry and text layout. */
  :global(.blocklyFlyoutButton) {
    cursor: pointer;
  }
  :global(.blocklyFlyoutButtonBackground) {
    fill: hsl(var(--foreground) / 0.055) !important;
    stroke: hsl(var(--border)) !important;
    stroke-width: 1px !important;
    rx: var(--ds-radius-md);
    ry: var(--ds-radius-md);
    transition:
      fill var(--ds-duration-fast) ease,
      stroke var(--ds-duration-fast) ease;
  }
  :global(.blocklyFlyoutButtonShadow) {
    fill: hsl(var(--foreground) / 0.06) !important;
    rx: var(--ds-radius-md);
    ry: var(--ds-radius-md);
  }
  :global(.blocklyFlyoutButton:hover .blocklyFlyoutButtonBackground),
  :global(.blocklyFlyoutButtonHover .blocklyFlyoutButtonBackground) {
    fill: hsl(var(--muted-foreground) / 0.18) !important;
    stroke: hsl(var(--border-strong)) !important;
  }
  :global(.blocklyFlyoutButton .blocklyFlyoutButtonText),
  :global(.blocklyFlyoutButton .blocklyText) {
    fill: hsl(var(--foreground)) !important;
    font-family: var(--font-sans) !important;
    font-size: 12.5px !important;
    font-weight: 500 !important;
    pointer-events: none;
    transform: translateY(-1px);
  }
  :global(.blocklyScrollbarHandle) {
    fill: hsl(var(--border-strong)) !important;
    opacity: 0.55;
  }
  :global(.blocklyScrollbarHandle:hover) {
    opacity: 0.85;
  }
  :global(.blocklyScrollbarBackground) {
    fill: transparent !important;
  }

  /* Field dropdown menus and tooltips */
  :global(.blocklyWidgetDiv .blocklyMenu) {
    background-color: hsl(var(--popover)) !important;
    border: 1px solid hsl(var(--border)) !important;
    border-radius: var(--ds-radius-md) !important;
    box-shadow: var(--shadow-elevated) !important;
    font-family: var(--font-sans) !important;
  }
  :global(.blocklyWidgetDiv .blocklyMenuItem) {
    font-family: var(--font-sans) !important;
    font-size: 13px !important;
  }
  :global(.blocklyTooltipDiv) {
    background-color: hsl(var(--popover)) !important;
    color: hsl(var(--popover-foreground)) !important;
    border: 1px solid hsl(var(--border)) !important;
    border-radius: var(--ds-radius-sm) !important;
    box-shadow: var(--shadow-elevated) !important;
    font-family: var(--font-sans) !important;
    font-size: 12px !important;
  }

  /* Mobile: turn the vertical toolbox into a horizontal category strip. */
  @media (max-width: 760px) {
    :global(.blocklyToolboxDiv) {
      overflow-x: auto !important;
      overflow-y: hidden !important;
      scrollbar-width: none;
    }
    :global(.blocklyToolboxDiv::-webkit-scrollbar) {
      display: none;
    }
    :global(.blocklyToolboxDiv .blocklyToolboxContents) {
      flex-direction: row !important;
      align-items: center;
      width: max-content;
      min-width: 100%;
      padding: 4px 2px 6px !important;
      gap: 6px !important;
    }
    :global(.blocklyToolboxDiv .blocklyToolboxCategory) {
      flex: 0 0 auto;
      width: auto !important;
    }
    :global(.blocklyToolboxDiv .blocklyTreeRow) {
      height: 30px !important;
      line-height: 30px !important;
      padding: 0 10px 0 7px !important;
      white-space: nowrap;
    }
  }
</style>
