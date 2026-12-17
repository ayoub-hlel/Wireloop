<script lang="ts">
  import arduionMessageStore from "../../../stores/arduino-message.store";
  import codeStore from "../../../stores/code.store";
  import arduinoStore, { PortState } from "../../../stores/arduino.store";
  import { upload } from "../../../core/serial/upload";
  import { getBoard } from "../../../core/microcontroller/selectBoard";
  import { onErrorMessage, onSuccess } from "../../../help/alerts";
  import { tooltip } from "$lib/tooltip";
  import type { MicroControllerType } from "../../../core/microcontroller/microcontroller";
  import { onDestroy } from "svelte";

  const navigatorSerialNotAvailableMessage = `To upload code you must use chrome or a chromium based browser like edge, or brave. This will work with chrome version 89 or higher.`;

  let autoScroll = $state(false);
  import type { ArduinoMessage } from "../../../stores/arduino-message.store";
  let messages: ArduinoMessage[] = $state([]);
  let arduinoStatus: PortState = $state(PortState.CLOSE);
  let messageToSend = $state("");
  let code = "";
  let boardType: MicroControllerType;
  let messagesEl: HTMLElement;

  let uploadingClass = $derived((arduinoStatus as PortState) === PortState.UPLOADING ? "fa-spinner fa-spin" : "fa-upload");

  const unsubCode = codeStore.subscribe((codeInfo) => {
    code = codeInfo.code;
    boardType = codeInfo.boardType;
  });

  const unsubArduino = arduinoStore.subscribe((status) => { arduinoStatus = status; });

  const unsubMessage = arduionMessageStore.subscribe((newMessage) => {
    if (!newMessage) return;
    if (newMessage.message.includes("C_D_B_C_D")) { arduionMessageStore.sendMessage("START_DEBUG"); }
    if (
      newMessage.message.includes("**(|)") ||
      newMessage.message.includes("DEBUG_BLOCK_") ||
      newMessage.message.includes("stop_debug") ||
      newMessage.message.includes("continue_debug") ||
      newMessage.message.includes("START_DEBUG") ||
      newMessage.message.includes("C_D_B_C_D")
    ) return;

    messages = [...messages, newMessage];
  });

  onDestroy(() => {
    unsubCode();
    unsubArduino();
    unsubMessage();
  });

  async function connectOrDisconnectArduino() {
    if (!navigator.serial) {
      onErrorMessage(navigatorSerialNotAvailableMessage, new Error("Web Serial not available"));
      return;
    }

    if (arduinoStatus == PortState.OPEN) {
      arduinoStore.set(PortState.CLOSING);
      try { await arduionMessageStore.closePort(); } catch (e: unknown) {
        onErrorMessage("Sorry, error with the arduino. Please refresh your browser to disconnect.", e);
      }
      arduinoStore.set(PortState.CLOSE);
      return;
    }
    arduinoStore.set(PortState.OPENNING);
    const board = getBoard(boardType);
    arduionMessageStore.connect(board.serial_baud_rate).then(() => {
      arduinoStore.set(PortState.OPEN);
    }).catch((e) => {
      arduinoStore.set(PortState.CLOSE);
      if (e.message.toLowerCase() !== "no port selected by the user.") {
        onErrorMessage("Sorry, please refresh your browser and try again.", e);
      }
    });
  }

  function sendMessage() {
    if (arduinoStatus !== PortState.OPEN || !messageToSend.trim()) return;
    try {
      arduionMessageStore.sendMessage(messageToSend);
      messageToSend = "";
    } catch (e: unknown) { console.log(e, "sendMessage error"); }
  }

  async function uploadCode() {
    if (!navigator.serial) {
      onErrorMessage(navigatorSerialNotAvailableMessage, new Error("Web Serial not available"));
      return;
    }
    if (arduinoStatus !== PortState.CLOSE) return;
    arduinoStore.set(PortState.UPLOADING);
    try {
      if (!window.AvrgirlArduino) {
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement('script');
          s.src = '/avrgirl-arduino.js';
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Failed to load avrgirl-arduino.js'));
          document.head.appendChild(s);
        });
      }
      const avrgirl = new AvrgirlArduino({ board: boardType, debug: true }) as Parameters<typeof upload>[1];
      await upload(code, avrgirl, boardType);
      onSuccess("Your code is uploaded!! :)");
    } catch (e: unknown) {
      if (e instanceof Error && e.message.toLowerCase() === "no port selected by the user.") {
        arduinoStore.set(PortState.CLOSE);
        return;
      }
      onErrorMessage("Sorry, please try again in 5 minutes. :)", e);
    }
    arduinoStore.set(PortState.CLOSE);
  }

  async function clearMessages() {
    if (messages.length === 0) return;
    const swal = (await import('sweetalert')).default;
    const confirmed = await swal({
      text: "Clear all serial messages?",
      icon: "warning",
      dangerMode: true,
      buttons: ["Cancel", "Clear"],
    });
    if (confirmed) messages = [];
  }

  $effect.pre(() => {
    if (autoScroll && messagesEl) { messagesEl.scrollTop = messagesEl.scrollHeight; }
  });

  const tooltipStyle = { position: "top", theme: "nav-tooltip" };
</script>

<div class="serial-console flex flex-col h-full bg-bg">
  <div class="serial-header">
    <div class="serial-heading">
      <span class="serial-heading-icon" aria-hidden="true"><i class="fa fa-terminal"></i></span>
      <div class="serial-heading-text">
        <h2 class="serial-title">Serial Console</h2>
        <span class="serial-channel">UART_0</span>
      </div>
    </div>

    <div class="serial-status" role="status" aria-live="polite">
      <span class="led" class:led-green={arduinoStatus === PortState.OPEN} class:led-blue={arduinoStatus === PortState.UPLOADING} class:led-off={arduinoStatus !== PortState.OPEN && arduinoStatus !== PortState.UPLOADING} aria-hidden="true"></span>
      <span>
        {#if arduinoStatus === PortState.OPEN}Connected{:else if arduinoStatus === PortState.UPLOADING}Uploading{:else if arduinoStatus === PortState.OPENNING}Connecting{:else if arduinoStatus === PortState.CLOSING}Disconnecting{:else}Disconnected{/if}
      </span>
    </div>
  </div>

  <section
    bind:this={messagesEl}
    id="messages"
    role="log"
    aria-label="Serial messages"
    aria-live="polite"
    aria-busy={arduinoStatus === PortState.UPLOADING}
    class="serial-stream flex-grow overflow-y-auto"
  >
    {#each messages as mes (mes.id)}
      <div class="serial-row" class:is-computer={mes.type === 'Computer'}>
        <span class="serial-time">[{mes.time}]</span>
        <span class="serial-arrow">{mes.type === 'Computer' ? '>>' : '<<'}</span>
        <span class="serial-text">{mes.message}</span>
      </div>
    {/each}
    {#if messages.length === 0}
      <div class="serial-empty">
        <span class="serial-empty-icon" aria-hidden="true"><i class="fa fa-exchange"></i></span>
        <span class="serial-empty-title">Waiting for serial data</span>
        <span class="serial-empty-copy">Connect a board and send a message, or upload code to see output here.</span>
      </div>
    {/if}
  </section>

  <div class="serial-footer">
    <form class="composer-row" onsubmit={(e) => { e.preventDefault(); sendMessage(); }}>
      <input
        id="serial-message"
        name="serialMessage"
        aria-label="Serial message"
        readonly={!(arduinoStatus === PortState.OPEN)}
        type="text"
        bind:value={messageToSend}
        placeholder={arduinoStatus === PortState.OPEN ? "Type a message..." : "Connect port first"}
        class="wl-input serial-input"
      />
      <button
        type="button"
        disabled={!(arduinoStatus === PortState.OPEN)}
        onclick={sendMessage}
        class="wl-btn wl-btn-primary wl-btn-icon composer-send"
        aria-label="Send message"
        title="Send message"
      >
        <i class="fa fa-paper-plane" aria-hidden="true"></i>
      </button>
    </form>

    <div class="serial-actions">
      <button
        use:tooltip={tooltipStyle}
        title={arduinoStatus === PortState.OPEN ? "Disconnect" : "Connect"}
        aria-label={arduinoStatus === PortState.OPEN ? "Disconnect from Arduino" : "Connect to Arduino"}
        onclick={connectOrDisconnectArduino}
        class="wl-btn wl-btn-sm serial-action-btn"
        class:wl-btn-primary={arduinoStatus !== PortState.OPEN}
        class:wl-btn-danger={arduinoStatus === PortState.OPEN}
      >
        <i class="fa" class:fa-plug={arduinoStatus === PortState.CLOSE} class:fa-unlink={arduinoStatus === PortState.OPEN} aria-hidden="true"></i>
        <span>{arduinoStatus === PortState.OPEN ? "Disconnect" : arduinoStatus === PortState.OPENNING ? "Connecting" : arduinoStatus === PortState.CLOSING ? "Disconnecting" : "Connect"}</span>
      </button>

      <button
        use:tooltip={tooltipStyle}
        title="Upload to Hardware"
        aria-label="Upload code to Arduino"
        disabled={!(arduinoStatus === PortState.CLOSE)}
        onclick={uploadCode}
        class="wl-btn wl-btn-ghost wl-btn-sm serial-action-btn"
      >
        <i class="fa {uploadingClass}" aria-hidden="true"></i>
        <span>{arduinoStatus === PortState.UPLOADING ? "Uploading" : "Upload"}</span>
      </button>

      <div class="serial-actions-spacer"></div>

      <button
        use:tooltip={tooltipStyle}
        title="Clear Buffer"
        aria-label="Clear serial messages"
        onclick={clearMessages}
        class="wl-btn wl-btn-subtle wl-btn-icon serial-icon-btn"
      >
        <i class="fa fa-trash" aria-hidden="true"></i>
      </button>

      <button
        use:tooltip={tooltipStyle}
        title="Toggle Auto-Scroll"
        aria-label="Toggle serial auto-scroll"
        aria-pressed={autoScroll}
        onclick={() => autoScroll = !autoScroll}
        class="wl-btn wl-btn-subtle wl-btn-icon serial-icon-btn"
        class:serial-toggle-on={autoScroll}
      >
        <i class="fa fa-angle-double-down" aria-hidden="true"></i>
      </button>
    </div>
  </div>
</div>

<style>
  .serial-console {
    background: hsl(var(--background));
  }
  .serial-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.6rem 0.875rem;
    border-bottom: 1px solid hsl(var(--border));
    background: hsl(var(--bg-surface) / 0.6);
    flex-shrink: 0;
  }
  .serial-heading {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    min-width: 0;
  }
  .serial-heading-icon {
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
  .serial-heading-text {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    min-width: 0;
  }
  .serial-title {
    margin: 0;
    font-family: var(--font-heading);
    font-size: 14px;
    font-weight: 500;
    letter-spacing: -0.01em;
    line-height: 1.2;
    color: hsl(var(--foreground));
    white-space: nowrap;
  }
  .serial-channel {
    font-family: var(--font-mono);
    font-size: 10.5px;
    letter-spacing: 0.04em;
    color: hsl(var(--muted-foreground));
    white-space: nowrap;
  }
  .serial-status {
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
    flex-shrink: 0;
  }
  .led-off {
    background: hsl(var(--text-subtle) / 0.55);
  }
  .serial-stream {
    padding: 0.75rem 0.875rem;
    background: hsl(var(--background));
    font-family: var(--font-mono);
    font-size: 11.5px;
    line-height: 1.55;
  }
  .serial-stream:has(.serial-row) {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }
  .serial-row {
    display: flex;
    align-items: flex-start;
    gap: 0.45rem;
    padding: 0.25rem 0.4rem;
    border-radius: var(--ds-radius-sm);
    color: hsl(var(--foreground));
    transition: background var(--ds-duration-fast) ease;
  }
  .serial-row:hover {
    background: hsl(var(--foreground) / 0.035);
  }
  .serial-time {
    flex-shrink: 0;
    font-size: 10px;
    color: hsl(var(--text-subtle));
    font-variant-numeric: tabular-nums;
    line-height: 1.8;
  }
  .serial-arrow {
    flex-shrink: 0;
    font-weight: 500;
    color: hsl(var(--success));
    line-height: 1.5;
  }
  .serial-row.is-computer .serial-arrow {
    color: hsl(var(--accent));
  }
  .serial-text {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .serial-empty {
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    padding: 1.5rem;
    text-align: center;
    font-family: var(--font-sans);
  }
  .serial-empty-icon {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    margin-bottom: 0.25rem;
    border-radius: var(--ds-radius-lg);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card) / 0.45);
    color: hsl(var(--muted-foreground));
    font-size: 0.8125rem;
  }
  .serial-empty-title {
    font-size: 13px;
    font-weight: 500;
    letter-spacing: -0.005em;
    color: hsl(var(--foreground));
  }
  .serial-empty-copy {
    max-width: 16rem;
    font-size: 12px;
    line-height: 1.5;
    color: hsl(var(--muted-foreground));
    text-wrap: pretty;
  }
  .serial-footer {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.65rem 0.75rem 0.7rem;
    border-top: 1px solid hsl(var(--border));
    background: hsl(var(--bg-surface) / 0.6);
    flex-shrink: 0;
  }
  .composer-row {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .serial-input {
    height: 2.125rem;
    min-width: 0;
    flex: 1;
    padding: 0 0.7rem;
    font-size: 13px;
    font-family: var(--font-mono);
    border-radius: var(--ds-radius-lg);
    background: hsl(var(--background) / 0.75);
  }
  .serial-input:read-only {
    opacity: 0.7;
    cursor: default;
  }
  .composer-send {
    width: 2.125rem;
    height: 2.125rem;
    min-height: 2.125rem;
    padding: 0;
    font-size: 0.6875rem;
    flex-shrink: 0;
  }
  .serial-actions {
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }
  .serial-action-btn {
    height: 2rem;
    padding: 0 0.7rem;
    gap: 0.4rem;
    font-size: 12.5px;
  }
  .serial-action-btn i {
    font-size: 0.6875rem;
  }
  .serial-actions-spacer {
    flex: 1;
  }
  .serial-icon-btn {
    width: 2rem;
    height: 2rem;
    font-size: 0.75rem;
    color: hsl(var(--muted-foreground));
    border: 1px solid transparent;
  }
  .serial-icon-btn:hover {
    color: hsl(var(--foreground));
    border-color: hsl(var(--border));
  }
  .serial-toggle-on {
    background: hsl(var(--accent) / 0.1);
    border-color: hsl(var(--accent) / 0.35);
    color: hsl(var(--accent));
  }
  @media (max-width: 400px) {
    .serial-action-btn span {
      display: none;
    }
    .serial-action-btn {
      padding: 0 0.55rem;
    }
  }
</style>
