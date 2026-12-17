<script lang="ts">
  import type { WorkspaceSvg, BlockSvg, Events } from 'blockly';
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
  let isEmpty = $state(false);
  let emptyFrame = 0;
  const unsubscribes: Array<() => void> = [];

  $effect(() => {
    if (showLoopExecutionTimesArduinoStartBlock && workspaceInitialize) {
      arduinoLoopBlockShowNumberOfTimesThroughLoop();
    } else if (workspaceInitialize) {
      arduinoLoopBlockShowLoopForeverText();
    }
  });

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
      decorateToolbox();
    }
  }

  // Tag Blockly's own category rows with the category colour + group role so
  // CSS can render puzzle-piece glyphs and section headers without replacing
  // Blockly's toolbox DOM or its click/keyboard handlers.
  function decorateToolbox() {
    const toolboxEl = document.querySelector('.blocklyToolboxDiv');
    if (!toolboxEl) return;
    toolboxEl.querySelectorAll<HTMLElement>('.blocklyTreeRow').forEach((row) => {
      const catColour = row.style.borderLeftColor;
      if (catColour) row.style.setProperty('--cat', catColour);
      const categoryEl = row.closest<HTMLElement>('.blocklyToolboxCategory');
      const hasChildren = !!categoryEl?.querySelector(':scope > .blocklyToolboxContents');
      if (hasChildren) row.dataset.group = 'true';
      const label = row.querySelector<HTMLElement>('.blocklyTreeLabel');
      if (label?.textContent) label.title = label.textContent.trim();
    });
  }

  function refreshEmptyState() {
    const ws = Blockly?.getMainWorkspace() as WorkspaceSvg | undefined;
    if (!ws) return;
    isEmpty = ws.getTopBlocks(false).length === 0;
  }

  function scheduleEmptyState() {
    if (emptyFrame) cancelAnimationFrame(emptyFrame);
    emptyFrame = requestAnimationFrame(() => {
      emptyFrame = 0;
      refreshEmptyState();
    });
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
      const workspace = Blockly.getMainWorkspace() as WorkspaceSvg;
      // The toolbox lives in our sidebar, outside Blockly's SVG, but Blockly
      // still subtracts its width from the viewport (and offsets the block
      // canvas by that width) — on mobile that pushed every block off-screen.
      // Report zero inline toolbox width so viewport, pointer mapping, panning
      // and scrollCenter all use the full canvas.
      const metricsManager = workspace.getMetricsManager();
      const baseToolboxMetrics = metricsManager.getToolboxMetrics.bind(metricsManager);
      metricsManager.getToolboxMetrics = () => ({ ...baseToolboxMetrics(), width: 0 });
      resizeBlockly();
      refreshEmptyState();
      const onWorkspaceChange = (event: Events.Abstract) => {
        if (event.isUiEvent) return;
        scheduleEmptyState();
      };
      workspace.addChangeListener(onWorkspaceChange);
      unsubscribes.push(() => {
        workspace.removeChangeListener(onWorkspaceChange);
        if (emptyFrame) cancelAnimationFrame(emptyFrame);
      });
      // ponytail: window resizeStore misses container-only resizes (sidebar
      // toggle, flex relayout) which left the canvas cramped — RO covers both
      const ro = new ResizeObserver(() => resizeBlockly());
      ro.observe(blocklyElement);
      unsubscribes.push(() => ro.disconnect());
      setTimeout(() => {
        relocateToolbox();
        resizeBlockly();
        workspace.scrollCenter();
        refreshEmptyState();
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

<div class="canvas-wrap">
  <section bind:this={blocklyElement} id="blockly" class="h-full w-full bg-bg"></section>
  {#if isEmpty}
    <div class="canvas-empty" aria-hidden="true">
      <span class="canvas-empty-glyph"></span>
      <p class="canvas-empty-title">Start building</p>
      <p class="canvas-empty-copy">Pick a category, then drag a puzzle block onto the canvas.</p>
    </div>
  {/if}
</div>

<style>
  /* Canvas — Blockly's own SVG background/grid, retinted with tokens. */
  :global(.blocklySvg) {
    background-color: hsl(var(--background)) !important;
  }
  :global(.blocklyWorkspace-schematic) {
    background-color: transparent !important;
  }

  /* Toolbox chrome — overrides Blockly's inline theme colours with tokens. */
  :global(.blocklyToolboxDiv) {
    background-color: hsl(var(--bg-surface)) !important;
    color: hsl(var(--foreground)) !important;
    font-family: var(--font-sans) !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    overscroll-behavior: contain;
  }
  :global(.blocklyToolboxDiv .blocklyToolboxContents) {
    display: flex !important;
    flex-direction: column;
    gap: 2px;
    padding: 8px 6px 14px 8px !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow) {
    box-sizing: border-box;
    position: relative;
    display: flex;
    align-items: center;
    height: 32px !important;
    line-height: 32px !important;
    margin: 0 !important;
    padding: 0 8px 0 8px !important;
    border: 0 !important;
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
    gap: 8px;
    height: 100%;
    min-width: 0;
  }
  :global(.blocklyToolboxDiv .blocklyTreeIcon) {
    display: none !important;
  }
  /* Colour-keyed puzzle glyph rendered from the category's own colour. */
  :global(.blocklyToolboxDiv .blocklyTreeRow .blocklyTreeRowContentContainer::before) {
    content: "";
    flex: 0 0 14px;
    width: 14px;
    height: 14px;
    border-radius: 3px;
    background-color: var(--cat, hsl(var(--muted-foreground)));
    -webkit-mask: url("/icons/puzzle-glyph.svg") center / contain no-repeat;
    mask: url("/icons/puzzle-glyph.svg") center / contain no-repeat;
    opacity: 0.82;
    transition:
      opacity var(--ds-duration-fast) ease,
      transform var(--ds-duration-fast) var(--ds-ease-out);
  }
  :global(.blocklyToolboxDiv .blocklyTreeLabel) {
    min-width: 0;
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
    background-color: hsl(var(--foreground) / 0.05) !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow:hover .blocklyTreeRowContentContainer::before) {
    opacity: 1;
    transform: scale(1.06);
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow.blocklyTreeSelected),
  :global(.blocklyToolboxDiv .blocklyToolboxCategory[aria-selected="true"] .blocklyTreeRow) {
    background-color: hsl(var(--accent) / 0.1) !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeSelected .blocklyTreeLabel),
  :global(.blocklyToolboxDiv .blocklyToolboxCategory[aria-selected="true"] .blocklyTreeLabel) {
    color: hsl(var(--foreground)) !important;
    font-weight: 600 !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeSelected .blocklyTreeRowContentContainer::before),
  :global(.blocklyToolboxDiv .blocklyToolboxCategory[aria-selected="true"] .blocklyTreeRowContentContainer::before) {
    opacity: 1;
  }
  /* Nested categories keep a quiet indent; parent categories read as section labels. */
  :global(.blocklyToolboxDiv .blocklyToolboxContents .blocklyToolboxContents .blocklyTreeRow) {
    padding-left: 18px !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow[data-group="true"]) {
    height: 26px !important;
    line-height: 26px !important;
    margin-top: 10px !important;
    padding-left: 8px !important;
    background-color: transparent !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow[data-group="true"] .blocklyTreeRowContentContainer::before) {
    display: none;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow[data-group="true"] .blocklyTreeLabel) {
    color: hsl(var(--muted-foreground)) !important;
    font-size: 10px !important;
    font-weight: 600 !important;
    letter-spacing: 0.08em !important;
    text-transform: uppercase !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow[data-group="true"]:hover) {
    background-color: transparent !important;
  }
  :global(.blocklyToolboxDiv .blocklyTreeRow[data-group="true"]:hover .blocklyTreeLabel) {
    color: hsl(var(--foreground)) !important;
  }

  /* Flyout tray and puzzle blocks */
  :global(.blocklyFlyout) {
    /* Blockly offsets the flyout by the toolbox width it thinks is inline;
       our toolbox lives in the sidebar, so pin the tray to the canvas edge. */
    transform: translate(0, 0) !important;
    animation: blockly-flyout-in 150ms var(--ds-ease-out) both;
  }
  :global(.blocklyFlyoutBackground) {
    fill: hsl(var(--bg-elevated)) !important;
    fill-opacity: 1 !important;
    stroke: hsl(var(--foreground) / 0.16);
    stroke-width: 1px;
    filter: drop-shadow(2px 0 8px hsl(0 0% 0% / 0.1));
  }
  :global(.blocklyFlyout .blocklyDraggable) {
    cursor: grab;
    transition: filter var(--ds-duration-fast) ease;
  }
  :global(.blocklyFlyout .blocklyDraggable:hover) {
    filter: brightness(1.06) drop-shadow(0 2px 5px hsl(0 0% 0% / 0.16));
  }
  :global(.blocklyFlyout .blocklyDraggable:active) {
    cursor: grabbing;
    filter: brightness(1.02);
  }
  @keyframes blockly-flyout-in {
    from { opacity: 0; }
    to { opacity: 1; }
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
  /* Blockly's SVG scrollbars are positioned as if the toolbox still sat
     inline. Wheel/drag panning stays enabled, but the bars stay out of sight
     (no stray lines mid-canvas); native scrollers elsewhere use the app-wide
     thin scrollbar system. */
  :global(.blocklyMainWorkspaceScrollbar),
  :global(.blocklyFlyoutScrollbar) {
    display: none !important;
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

  .canvas-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    min-width: 0;
  }
  .canvas-empty {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 24px;
    text-align: center;
    pointer-events: none;
    user-select: none;
  }
  .canvas-empty-glyph {
    width: 32px;
    height: 32px;
    margin-bottom: 2px;
    background-color: hsl(var(--muted-foreground) / 0.55);
    -webkit-mask: url("/icons/puzzle-glyph.svg") center / contain no-repeat;
    mask: url("/icons/puzzle-glyph.svg") center / contain no-repeat;
  }
  .canvas-empty-title {
    font-family: var(--font-heading);
    font-size: 13.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.3;
    color: hsl(var(--foreground));
  }
  .canvas-empty-copy {
    max-width: 230px;
    font-size: 12.5px;
    line-height: 1.5;
    color: hsl(var(--muted-foreground));
    text-wrap: balance;
  }

  /* Mobile: turn the vertical toolbox into a horizontal category strip. */
  @media (max-width: 760px) {
    :global(.blocklyToolboxDiv) {
      overflow-x: auto !important;
      overflow-y: hidden !important;
      scrollbar-width: none;
      -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 14px, #000 calc(100% - 22px), transparent 100%);
      mask-image: linear-gradient(90deg, transparent 0, #000 14px, #000 calc(100% - 22px), transparent 100%);
    }
    :global(.blocklyToolboxDiv::-webkit-scrollbar) {
      display: none;
    }
    :global(.blocklyToolboxDiv .blocklyToolboxContents) {
      flex-direction: row !important;
      align-items: center;
      width: max-content;
      min-width: 100%;
      padding: 4px 14px !important;
      gap: 6px !important;
    }
    :global(.blocklyToolboxDiv .blocklyToolboxCategory) {
      flex: 0 0 auto;
      width: auto !important;
    }
    :global(.blocklyToolboxDiv .blocklyTreeRow) {
      height: 30px !important;
      line-height: 30px !important;
      padding: 0 10px 0 8px !important;
      border-radius: var(--ds-radius-pill) !important;
      background-color: hsl(var(--foreground) / 0.045) !important;
      white-space: nowrap;
    }
    :global(.blocklyToolboxDiv .blocklyToolboxContents .blocklyToolboxContents .blocklyTreeRow) {
      padding-left: 8px !important;
    }
    :global(.blocklyToolboxDiv .blocklyTreeRow[data-group="true"]) {
      display: none !important;
    }
    :global(.blocklyToolboxDiv .blocklyTreeRow .blocklyTreeRowContentContainer) {
      gap: 6px;
    }
    :global(.blocklyToolboxDiv .blocklyTreeRow .blocklyTreeRowContentContainer::before) {
      flex-basis: 12px;
      width: 12px;
      height: 12px;
    }
    :global(.blocklyToolboxDiv .blocklyTreeLabel) {
      font-size: 12.5px !important;
    }
    :global(.blocklyToolboxDiv .blocklyTreeRow:hover) {
      background-color: hsl(var(--foreground) / 0.08) !important;
    }
    :global(.blocklyToolboxDiv .blocklyTreeRow.blocklyTreeSelected),
    :global(.blocklyToolboxDiv .blocklyToolboxCategory[aria-selected="true"] .blocklyTreeRow) {
      background-color: hsl(var(--accent) / 0.12) !important;
    }
  }
</style>
