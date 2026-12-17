<script lang="ts">
  import { cn } from "$lib/utils.js";

  let { active = "signin", class: className }: { active: "signin" | "signup"; class?: string } = $props();
</script>

<div class={cn("wl-segmented auth-tabs", className)} role="tablist" aria-label="Account">
  <span class="auth-tabs-thumb" class:is-signup={active === "signup"} aria-hidden="true"></span>
  <a
    href="/login"
    role="tab"
    aria-selected={active === "signin"}
    class="wl-segment auth-tab"
  >
    Sign In
  </a>
  <a
    href="/signup"
    role="tab"
    aria-selected={active === "signup"}
    class="wl-segment auth-tab"
  >
    Sign Up
  </a>
</div>

<style>
  .auth-tabs {
    position: relative;
    display: flex;
    width: 100%;
  }

  .auth-tab {
    position: relative;
    z-index: 1;
    flex: 1;
  }

  .auth-tabs-thumb {
    position: absolute;
    top: 3px;
    bottom: 3px;
    left: 3px;
    width: calc(50% - 4px);
    border-radius: var(--ds-radius-pill);
    background: hsl(var(--card));
    box-shadow: 0 1px 2px hsl(0 0% 0% / 0.12), 0 0 0 1px hsl(var(--border));
    transition: transform var(--ds-duration) var(--ds-ease-out);
    pointer-events: none;
  }

  .auth-tabs-thumb.is-signup {
    transform: translateX(calc(100% + 2px));
  }

  .auth-tabs :global(.wl-segment[aria-selected="true"]) {
    background: transparent;
    box-shadow: none;
  }
</style>
