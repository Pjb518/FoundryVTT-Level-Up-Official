<!--
  @component
  Shows the buttons that attune an Object, and switch it between equipped and carried.
-->
<script lang="ts">
  import { getContext } from "svelte";
  import { setEquippedState } from "#utils/setEquippedState.ts";

  type Props = {
    item: any;
  };

  function toggleEquipped() {
    const { EQUIPPED, CARRIED } = CONFIG.A5E.EQUIPPED_STATES;
    setEquippedState(item, item.system.equippedState === CARRIED ? EQUIPPED : CARRIED);
  }

  function getEquipped() {
    const { system } = item.reactive;
    // Skips equipping what is in a container, which goes wherever the container is.
    if (system.containerId) return null;

    const { EQUIPPED, CARRIED } = CONFIG.A5E.EQUIPPED_STATES;
    if (system.equippedState === EQUIPPED) {
      return { on: true, away: false, icon: "fa-shield-halved", hint: "A5E.rows.equippedHint", name: "A5E.equippedState.equipped" };
    }
    if (system.equippedState === CARRIED) {
      return { on: false, away: false, icon: "fa-person-carry-box", hint: "A5E.rows.carriedHint", name: "A5E.equippedState.carried" };
    }
    return { on: false, away: true, icon: "fa-tents", hint: "A5E.rows.notCarriedHint", name: "A5E.equippedState.notCarried" };
  }

  function getAttunement() {
    const { system } = item.reactive;
    if (!system.requiresAttunement) return null;
    if (system.unidentified && !game.user?.isGM) return null;

    const on = !!system.attuned;
    return {
      on,
      icon: on ? "fa-link" : "fa-link-slash",
      hint: on ? "A5E.rows.attunedHint" : "A5E.rows.needsAttunementHint",
      name: on ? "A5E.rows.attuned" : "A5E.rows.needsAttunement",
    };
  }

  let { item }: Props = $props();

  let actor: any = getContext("actor");
  let sheet: any = getContext("sheet");

  const canChange = actor.isOwner && sheet.isEditable;

  let equipped = $derived.by(getEquipped);
  let attunement = $derived.by(getAttunement);
</script>

{#snippet button(
  state: { on: boolean; away?: boolean; icon: string; hint: string; name: string },
  run: () => unknown,
)}
  <!-- Names only the state for viewers, who can't click. -->
  {@const hint = _loc(canChange ? state.hint : state.name)}
  <button
    type="button"
    class="a5e-row-states__button"
    class:a5e-row-states__button--away={state.away}
    aria-label="{item.reactive.name}: {hint}"
    aria-pressed={state.on}
    data-tooltip={hint}
    data-tooltip-direction="UP"
    disabled={!canChange}
    onclick={run}
  >
    <i class="fa-solid {state.icon}" inert></i>
  </button>
{/snippet}

<span class="a5e-row-states">
  <span>
    {#if attunement}
      {@render button(attunement, () => item.toggleAttunement())}
    {/if}
  </span>
  <span>
    {#if equipped}
      {@render button(equipped, toggleEquipped)}
    {/if}
  </span>
</span>

<style>
  .a5e-row-states {
    display: grid;
    grid-template-columns: 1fr 1fr;
    place-items: center;
    width: 3.5rem;
  }

  .a5e-row-states .a5e-row-states__button {
    display: grid;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: transparent;
    color: var(--a5e-color-ink);

    & i {
      margin: 0;
    }

    &:disabled {
      cursor: default;
      opacity: 1;
    }

    &:hover:not(:disabled) {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
    }

    &.a5e-row-states__button--away {
      border-style: dashed;
    }

    &[aria-pressed="true"] {
      border-color: var(--a5e-color-accent);
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);

      &:hover:not(:disabled) {
        background: var(--a5e-color-accent-strong);
      }
    }
  }

  /* Tones down the marks, as bright ones pile up on the dark page. */
  :global(.theme-dark) .a5e-row-states .a5e-row-states__button {
    border-color: transparent;
    color: var(--a5e-color-ink-quiet);

    &.a5e-row-states__button--away {
      border-color: var(--a5e-color-line);
    }

    &[aria-pressed="true"] {
      border-color: transparent;
      background: var(--a5e-color-row-hover);
      color: var(--a5e-color-ink-strong);
    }

    &:hover:not(:disabled) {
      background: var(--a5e-color-tint);
      color: var(--a5e-color-ink-strong);
    }
  }
</style>
