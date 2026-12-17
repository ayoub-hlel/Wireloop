<script lang="ts">
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";
  import codeStore from "../../../stores/code.store";
  import { get } from "svelte/store";
  import { EditorView, basicSetup } from "codemirror";
  import { EditorState } from "@codemirror/state";
  import { cpp } from "@codemirror/lang-cpp";
  import { keymap } from "@codemirror/view";
  import { defaultKeymap, historyKeymap } from "@codemirror/commands";
  import { searchKeymap, highlightSelectionMatches } from "@codemirror/search";
  import {
    HighlightStyle,
    defaultHighlightStyle,
    syntaxHighlighting,
    type TagStyle,
  } from "@codemirror/language";

  let { downloadActions }: { downloadActions?: Snippet } = $props();

  // Re-map CodeMirror's default light-only syntax colours onto theme tokens so
  // the same highlighting reads well on both light and dark surfaces. The
  // coloured specs in defaultHighlightStyle appear in a fixed order (meta,
  // keyword, atom/boolean, literal, string, regexp, variable definition, local
  // variable, type, class, macro/special, property definition, comment, invalid).
  const SYNTAX_COLOR_TOKENS = [
    "hsl(var(--muted-foreground))",
    "hsl(var(--accent))",
    "hsl(var(--warning))",
    "hsl(var(--success))",
    "hsl(var(--success))",
    "hsl(var(--warning))",
    "hsl(var(--foreground))",
    "hsl(var(--foreground))",
    "hsl(var(--accent))",
    "hsl(var(--warning))",
    "hsl(var(--accent))",
    "hsl(var(--foreground))",
    "hsl(var(--text-subtle))",
    "hsl(var(--destructive))",
  ];
  let syntaxColorIndex = 0;

  const tokenHighlightStyle = HighlightStyle.define(
    defaultHighlightStyle.specs.map((spec) => {
      const source = spec as unknown as Record<string, unknown>;
      const next: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(source)) {
        if (key === "color" && typeof value === "string") {
          next.color =
            SYNTAX_COLOR_TOKENS[syntaxColorIndex++] ?? "hsl(var(--foreground))";
        } else {
          next[key] = value;
        }
      }
      return next as unknown as TagStyle;
    })
  );

  let container: HTMLElement | undefined = $state();
  let editorView: EditorView | undefined = $state();
  let fontSize = $state(14);
  let cursorLine = $state(1);
  let cursorCol = $state(1);
  let copyState = $state<'idle' | 'copied' | 'error'>('idle');

  function makeEditor(doc: string) {
    const updateListener = EditorView.updateListener.of((update) => {
      if (update.selectionSet) {
        const pos = update.state.selection.main.head;
        const line = update.state.doc.lineAt(pos);
        cursorLine = line.number;
        cursorCol = pos - line.from + 1;
      }
    });
    const state = EditorState.create({
      doc,
      extensions: [
        basicSetup,
        cpp(),
        syntaxHighlighting(tokenHighlightStyle),
        EditorState.readOnly.of(true),
        EditorView.editable.of(false),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
        highlightSelectionMatches(),
        EditorView.theme({
          "&": {
            fontSize: `${fontSize}px`,
            backgroundColor: "hsl(var(--background))",
            color: "hsl(var(--foreground))",
            height: "100%",
          },
          ".cm-scroller": {
            fontFamily: '"JetBrains Mono", monospace',
            lineHeight: "1.65",
            overflow: "auto",
          },
          ".cm-content": {
            caretColor: "hsl(var(--foreground))",
            paddingBlock: "0.5rem",
          },
          ".cm-gutters": {
            backgroundColor: "hsl(var(--bg-surface) / 0.55)",
            borderRight: "1px solid hsl(var(--border))",
            color: "hsl(var(--text-subtle))",
          },
          ".cm-lineNumbers .cm-gutterElement": {
            padding: "0 0.5rem 0 0.75rem",
            minWidth: "2.25rem",
            fontVariantNumeric: "tabular-nums",
          },
          ".cm-activeLineGutter": {
            backgroundColor: "hsl(var(--foreground) / 0.05)",
            color: "hsl(var(--foreground))",
          },
          ".cm-activeLine": {
            backgroundColor: "hsl(var(--accent) / 0.045)",
          },
          ".cm-cursor": {
            borderLeftColor: "hsl(var(--accent))",
          },
          ".cm-selectionBackground": {
            backgroundColor: "hsl(var(--accent) / 0.16) !important",
          },
          "&.cm-focused .cm-selectionBackground": {
            backgroundColor: "hsl(var(--accent) / 0.22) !important",
          },
          ".cm-matchingBracket, &.cm-focused .cm-matchingBracket": {
            backgroundColor: "hsl(var(--accent) / 0.12)",
            outline: "1px solid hsl(var(--accent) / 0.3)",
          },
          ".cm-nonmatchingBracket, &.cm-focused .cm-nonmatchingBracket": {
            backgroundColor: "hsl(var(--destructive) / 0.14)",
          },
          ".cm-search": {
            backgroundColor: "hsl(var(--card))",
            color: "hsl(var(--foreground))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--ds-radius-lg)",
            padding: "0.375rem",
            boxShadow: "var(--shadow-card)",
          },
          ".cm-panel.cm-search label, .cm-panel.cm-search input": {
            color: "hsl(var(--foreground))",
          },
          ".cm-panel.cm-search input": {
            backgroundColor: "hsl(var(--background))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--ds-radius-sm)",
            padding: "2px 6px",
          },
          ".cm-panel.cm-search button": {
            backgroundColor: "hsl(var(--foreground) / 0.07)",
            color: "hsl(var(--foreground))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--ds-radius-sm)",
            cursor: "pointer",
          },
          ".cm-foldPlaceholder": {
            backgroundColor: "hsl(var(--foreground) / 0.06)",
            color: "hsl(var(--muted-foreground))",
            border: "1px solid hsl(var(--border))",
          },
          ".cm-tooltip": {
            backgroundColor: "hsl(var(--card))",
            color: "hsl(var(--foreground))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--ds-radius-md)",
          },
          ".cm-selectionMatch": {
            backgroundColor: "hsl(var(--warning) / 0.18)",
          },
        }),
        updateListener,
      ],
    });
    editorView = new EditorView({ state, parent: container });
  }
  function rebuildEditor() {
    if (!editorView) return;
    const text = editorView.state.doc.toString();
    editorView.destroy();
    makeEditor(text);
  }
  onMount(() => {
    const info = get(codeStore);
    makeEditor(info.code);
    const unsub = codeStore.subscribe((info) => {
      if (editorView) {
        const current = editorView.state.doc.toString();
        if (current !== info.code) {
          editorView.dispatch({
            changes: { from: 0, to: current.length, insert: info.code },
          });
        }
      }
    });
    return () => {
      unsub();
      editorView?.destroy();
    };
  });
  function zoomIn() { fontSize += 2; rebuildEditor(); }
  function zoomOut() { if (fontSize <= 6) return; fontSize -= 2; rebuildEditor(); }
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(get(codeStore).code);
      copyState = 'copied';
    } catch {
      copyState = 'error';
    }
  }
</script>
<div class="code-editor-shell flex flex-col flex-1 min-h-0" role="region" aria-label="Generated Arduino code">
  <!-- Toolbar -->
  <div class="editor-toolbar flex items-center justify-between gap-2 px-3 py-2 shrink-0">
    <div class="editor-file min-w-0">
      <span class="editor-file-dot" aria-hidden="true"></span>
      <h2 class="editor-file-name">arduino.ino</h2>
      <span class="editor-meta">Generated from blocks</span>
    </div>
    <div class="editor-actions">
      <button
        onclick={copyCode}
        class="wl-btn wl-btn-subtle wl-btn-sm editor-action"
        title="Copy generated code"
        aria-label="Copy generated code"
      >
        <i class="fa {copyState === 'copied' ? 'fa-check' : 'fa-clipboard'}" aria-hidden="true"></i>
        <span class="editor-action-label">{copyState === 'copied' ? 'Copied' : 'Copy'}</span>
      </button>
      <button onclick={zoomOut} class="wl-btn wl-btn-subtle wl-btn-icon wl-btn-sm editor-icon-action" title="Decrease font size" aria-label="Decrease font size">
        <i class="fa fa-search-minus" aria-hidden="true"></i>
      </button>
      <button onclick={zoomIn} class="wl-btn wl-btn-subtle wl-btn-icon wl-btn-sm editor-icon-action" title="Increase font size" aria-label="Increase font size">
        <i class="fa fa-search-plus" aria-hidden="true"></i>
      </button>
      {#if downloadActions}
        <span class="editor-action-divider" aria-hidden="true"></span>
        {@render downloadActions()}
      {/if}
    </div>
  </div>
  <!-- Editor -->
  <div class="editor-surface flex-1 min-h-0 relative">
    <div bind:this={container} class="absolute inset-0 overflow-hidden"></div>
  </div>
  <!-- Status bar -->
  <div class="editor-status flex items-center justify-between gap-2 px-3 shrink-0" role="status" aria-live="polite">
    <div class="editor-status-left">
      <span class="editor-position">Ln {cursorLine}, Col {cursorCol}</span>
      <span class="wl-chip editor-generated-chip">
        <span class="editor-status-dot" aria-hidden="true"></span>
        generated
      </span>
      {#if copyState === 'error'}<span class="editor-copy-error">Copy failed</span>{/if}
    </div>
    <div class="editor-status-right">
      <span>UTF-8</span>
      <span class="editor-status-sep" aria-hidden="true"></span>
      <span>Arduino C++</span>
    </div>
  </div>
</div>
<style>
  .code-editor-shell {
    container-type: inline-size;
    background: hsl(var(--background));
    color: hsl(var(--foreground));
  }
  .editor-toolbar {
    min-height: 2.875rem;
    background: hsl(var(--bg-surface) / 0.78);
    border-bottom: 1px solid hsl(var(--border));
    backdrop-filter: blur(var(--ds-blur-glass));
    -webkit-backdrop-filter: blur(var(--ds-blur-glass));
  }
  .editor-file {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
  }
  .editor-file-dot {
    width: 0.4375rem;
    height: 0.4375rem;
    border-radius: 999px;
    background: hsl(var(--success));
    box-shadow: 0 0 0 3px hsl(var(--success) / 0.14);
    flex-shrink: 0;
  }
  .editor-file-name {
    margin: 0;
    font-family: var(--font-heading);
    font-size: 14px;
    font-weight: 500;
    letter-spacing: -0.01em;
    line-height: 1.2;
    color: hsl(var(--foreground));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .editor-meta {
    font-family: var(--font-mono);
    font-size: 10.5px;
    letter-spacing: 0.02em;
    color: hsl(var(--muted-foreground));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .editor-actions {
    display: flex;
    align-items: center;
    gap: 0.2rem;
    flex-shrink: 0;
  }
  .editor-action {
    height: 2rem;
    padding: 0 0.55rem;
    gap: 0.4rem;
    font-size: 12.5px;
    color: hsl(var(--muted-foreground));
  }
  .editor-action:hover,
  .editor-icon-action:hover {
    color: hsl(var(--foreground));
  }
  .editor-action i,
  .editor-icon-action i {
    font-size: 11px;
  }
  .editor-icon-action {
    width: 2rem;
    height: 2rem;
    font-size: 11px;
    color: hsl(var(--muted-foreground));
  }
  .editor-action-divider {
    width: 1px;
    height: 1.125rem;
    margin-inline: 0.15rem;
    background: hsl(var(--border));
    flex-shrink: 0;
  }
  .editor-surface {
    background: hsl(var(--background));
  }
  /* Quiet edge fade hints when generated lines extend past the viewport. */
  .editor-surface::after {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 24px;
    z-index: 2;
    pointer-events: none;
    background: linear-gradient(to left, hsl(var(--background)), transparent);
  }
  .editor-status {
    min-height: 1.9rem;
    padding-block: 0.25rem;
    background: hsl(var(--bg-elevated));
    border-top: 1px solid hsl(var(--border));
    color: hsl(var(--muted-foreground));
    font-family: var(--font-mono);
    font-size: 10.5px;
    letter-spacing: 0.01em;
  }
  .editor-status-left,
  .editor-status-right {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-width: 0;
  }
  .editor-position {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .editor-generated-chip {
    height: 1.25rem;
    padding: 0 0.45rem;
    gap: 0.3rem;
    font-family: var(--font-mono);
    font-size: 9.5px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: hsl(var(--muted-foreground));
  }
  .editor-status-dot {
    width: 0.3125rem;
    height: 0.3125rem;
    border-radius: 999px;
    background: hsl(var(--success));
  }
  .editor-copy-error {
    color: hsl(var(--destructive));
    white-space: nowrap;
  }
  .editor-status-right {
    white-space: nowrap;
  }
  .editor-status-sep {
    width: 3px;
    height: 3px;
    border-radius: 999px;
    background: hsl(var(--border-strong));
  }
  :global(.cm-editor) {
    height: 100%;
    background: hsl(var(--background));
    color: hsl(var(--foreground));
  }
  :global(.cm-editor.cm-focused) {
    outline: none;
  }
  :global(.cm-editor .cm-scroller) {
    font-family: "JetBrains Mono", monospace;
    line-height: 1.65;
  }
  :global(.cm-editor .cm-gutters) {
    background: hsl(var(--bg-surface) / 0.55);
    border-right: 1px solid hsl(var(--border));
    color: hsl(var(--text-subtle));
  }
  :global(.cm-editor .cm-activeLineGutter) {
    background: hsl(var(--foreground) / 0.05);
    color: hsl(var(--foreground));
  }
  :global(.cm-editor .cm-activeLine) {
    background: hsl(var(--accent) / 0.045);
  }
  :global(.cm-editor .cm-cursor) {
    display: none;
  }
  @container (max-width: 430px) {
    .editor-meta {
      display: none;
    }
    .editor-action-label {
      display: none;
    }
    .editor-status-sep,
    .editor-status-right span:first-child {
      display: none;
    }
  }
</style>
