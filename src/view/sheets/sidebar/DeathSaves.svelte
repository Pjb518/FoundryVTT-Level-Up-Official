<!--
  @component
  Death saving throws: three marks each way and the roll.
  Blind death saves hide the marks and the outcome from players.
-->
<script lang="ts">
  import { canModify } from "#utils/canModify.ts";
  import { pressedKeys } from "#stores/pressedKeysStore.svelte.ts";
  import { getKeyPressAsOptions } from "#utils/view/getKeyPressAsOptions.ts";

  type Props = {
    actor: any;
  };

  function setCount(key: Key, value: number) {
    actor.update({ [`system.attributes.death.${key}`]: value });
  }

  type Key = "success" | "failure";

  let { actor }: Props = $props();

  const isHidden = game.settings.get("a5e", "blindDeathSaves") && !game.user.isGM;

  const tracks = [
    { key: "success", icon: "fa-check", label: "A5E.deathSavingThrow.success" },
    { key: "failure", icon: "fa-xmark", label: "A5E.deathSavingThrow.failure" },
  ] as const;

  let death = $derived(actor.reactive.system.attributes.death);
  let outcome = $derived.by(() => {
    if (isHidden) return "";
    if (death.failure >= 3) return "A5E.sidebar.dead";
    if (death.success >= 3) return "A5E.sidebar.stable";
    return "";
  });
</script>

<div class="a5e-death">
  <div class="a5e-death__tracks">
    {#each tracks as { key, icon, label } (key)}
      {#if !isHidden}
        <fieldset class="a5e-death__track a5e-death__track--{key}" aria-label={_loc(label)}>
          <i class="fa-solid {icon}" data-tooltip={_loc(label)}></i>

          {#each [1, 2, 3] as count (count)}
            <button
              type="button"
              class="a5e-death__mark"
              aria-label="{_loc(label)} {count}"
              aria-pressed={count <= death[key]}
              disabled={!canModify(actor)}
              onclick={() => setCount(key, death[key] === count ? count - 1 : count)}
            ></button>
          {/each}
        </fieldset>
      {:else if canModify(actor)}
        <!-- Lets a player add a mark by hand without seeing the count. -->
        <button
          type="button"
          class="a5e-death__add"
          aria-label="+1 {_loc(label)}"
          data-tooltip="+1 {_loc(label)}"
          onclick={() => setCount(key, death[key] + 1)}
        >
          +1 <i class="fa-solid {icon}" inert></i>
        </button>
      {/if}
    {/each}
  </div>

  {#if outcome}
    <strong class="a5e-death__outcome">{_loc(outcome)}</strong>
  {:else if canModify(actor)}
    <button
      type="button"
      class="a5e-death__roll"
      data-tooltip={_loc("A5E.deathSavingThrow.roll")}
      onclick={() => actor.rollDeathSavingThrow(getKeyPressAsOptions(pressedKeys))}
    >
      <i class="fa-solid fa-skull" inert></i>
      {_loc("A5E.sidebar.deathSave")}
    </button>
  {/if}

  {#if isHidden}
    <span class="a5e-death__hint">{_loc("A5E.sidebar.blindDeathSaves")}</span>
  {/if}
</div>

<style>
  .a5e-death {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    align-items: stretch;
    text-align: center;
  }

  .a5e-death__tracks {
    display: flex;
    justify-content: space-between;
  }

  .a5e-death__track {
    display: inline-flex;
    gap: 0.25rem;
    align-items: center;
    margin: 0;
    padding: 0;
    border: 0;

    & i {
      margin: 0;
      color: var(--a5e-color-frame-ink-quiet);
    }
  }

  .a5e-death__mark {
    width: 0.9rem;
    height: 0.9rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 1px solid var(--a5e-color-frame-brass);
    border-radius: 50%;
    background: var(--a5e-color-frame-well);

    &[aria-pressed="true"] {
      background: var(--a5e-color-hp-full);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }
  }

  .a5e-death__track--failure .a5e-death__mark[aria-pressed="true"] {
    background: var(--a5e-color-hp-empty);
  }

  .a5e-death__add,
  .a5e-death__roll {
    display: inline-flex;
    gap: 0.35rem;
    justify-content: center;
    align-items: center;
    width: auto;
    height: auto;
    min-height: 1.6rem;
    margin: 0;
    padding: 0.15rem 0.6rem;
    border: 1px solid var(--a5e-color-frame-edge);
    border-radius: 4px;
    background: var(--a5e-color-frame-well);
    color: var(--a5e-color-frame-ink);
    font-size: var(--a5e-text-sm);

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

  .a5e-death__outcome {
    color: var(--a5e-color-frame-ink-strong);
    font-family: var(--a5e-font-family-display);
    font-size: var(--a5e-text-xl);
  }

  .a5e-death__hint {
    color: var(--a5e-color-frame-ink-quiet);
    font-size: var(--a5e-text-xs);
  }
</style>
