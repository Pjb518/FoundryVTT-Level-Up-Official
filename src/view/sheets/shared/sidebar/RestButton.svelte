<script lang="ts">
  import { RestManager } from "#managers/RestManager.ts";

  type Props = {
    actor: any;
    withLabel?: boolean;
  };

  let { actor, withLabel = false }: Props = $props();
</script>

<button
  type="button"
  class={["a5e-rest", { "a5e-rest--labelled": withLabel }]}
  aria-label={withLabel ? undefined : _loc("A5E.rest.title")}
  data-tooltip={_loc("A5E.rest.title")}
  onclick={() => (actor.type === "npc" ? RestManager.restFully(actor) : actor.triggerRest())}
>
  <i class="fa-solid fa-campfire" inert></i>

  {#if withLabel}
    <span>{_loc("A5E.sidebar.rest")}</span>
  {/if}
</button>

<style>
  .a5e-rest {
    display: grid;
    flex: none;
    place-content: center;
    width: 2rem;
    height: 2rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 1px solid var(--a5e-color-frame-edge);
    border-radius: 4px;
    background: var(--a5e-color-frame-well);
    color: var(--a5e-color-frame-ink);

    & i {
      margin: 0;
    }

    &:hover {
      background: var(--a5e-color-frame-tint);
      color: var(--a5e-color-frame-ink-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }
  }

  .a5e-rest--labelled {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    width: auto;
    padding: 0 0.6rem;
    font-size: var(--a5e-text-sm);
    white-space: nowrap;
  }
</style>
