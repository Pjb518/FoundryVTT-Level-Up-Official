<!--
  @component
  Keeps an error in its contents from taking down the sheet, and says what couldn't be shown.

  Leaves out errors from event handlers and other async code, which Svelte doesn't catch.
-->
<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** Names the part, in the message and the console. */
    name: string;
    /** Sets the fallback's element, to suit where the part sits. */
    as?: "div" | "li";
    /** Opens what to fix, for a part that shows one document. */
    onOpen?: () => void;
    children: Snippet;
  };

  function report(error: unknown) {
    console.error(`a5e | Couldn't show "${name}" on the sheet.`, error);
  }

  let { name, as = "div", onOpen, children }: Props = $props();
</script>

<svelte:boundary onerror={report}>
  {@render children()}

  {#snippet failed(_error, reset)}
    <svelte:element this={as} class="a5e-boundary" role="alert">
      <i class="fa-solid fa-triangle-exclamation" inert></i>
      <span>{_loc("A5E.boundary.failed", { name })}</span>
      <button type="button" class="a5e-boundary__button" onclick={reset}>
        {_loc("A5E.boundary.retry")}
      </button>
      {#if onOpen}
        <button type="button" class="a5e-boundary__button" onclick={onOpen}>
          {_loc("A5E.boundary.open")}
        </button>
      {/if}
    </svelte:element>
  {/snippet}
</svelte:boundary>

<style>
  .a5e-boundary {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.5rem;
    align-items: center;
    margin: 0;
    padding: 0.35rem 0.5rem;
    border: 1px solid var(--a5e-color-warn);
    list-style: none;
    font-size: var(--a5e-text-sm);

    & i {
      margin: 0;
      color: var(--a5e-color-warn);
    }

    & .a5e-boundary__button {
      width: auto;
      min-height: 0;
      height: 1.375rem;
      margin: 0;
      padding: 0 0.4rem;
      color: inherit;
      font-size: 0.75rem;
    }
  }
</style>
