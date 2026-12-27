<!--
  @component
  Shows the Exertion pool with Regain and the Maneuver DC, or only the DC without a pool.
-->
<script lang="ts">
  import { saveInput } from "#utils/saveInput.ts";
  import { getContext } from "svelte";

  function onType(key: "current" | "max", input: HTMLInputElement) {
    const typed = input.value.trim();
    const number = Number(typed);
    const valid = typed !== "" && Number.isFinite(number);
    const value = Math.max(0, Math.trunc(number));

    saveInput(
      input,
      valid ? value : typed,
      () => valid && actor.update({ [`system.attributes.exertion.${key}`]: value }),
      () => actor.system.attributes.exertion[key],
    );
  }

  let actor: any = getContext("actor");
  let sheet: any = getContext("sheet");
  let sheetIsLocked: () => boolean = getContext("sheetIsLocked");

  const canChange = actor.isOwner && sheet.isEditable;

  let attributes = $derived(actor.reactive.system.attributes);
  let exertion = $derived(attributes.exertion);
  // Types the maximum without a Class to calculate it.
  let typesMax = $derived(canChange && !actor.reactive.automationAvailable);
  let hasPool = $derived(
    !!(exertion.max || exertion.current) || (typesMax && !sheetIsLocked()),
  );
  let hasHitDice = $derived(
    Object.values<any>(attributes.hitDice ?? {}).some((die) => die.current > 0 && die.total > 0),
  );
  let regainHint = $derived(
    _loc(hasHitDice ? "A5E.exertion.rechargeFromHitDice" : "A5E.maneuversPage.noHitDice"),
  );
</script>

{#if hasPool}
  <div class="a5e-maneuvers-footer__pool">
    <span>{_loc("A5E.exertion.title")}</span>

    <input
      class="a5e-maneuvers-footer__input"
      type="text"
      inputmode="numeric"
      aria-label={_loc("A5E.exertion.title")}
      value={exertion.current}
      disabled={!canChange}
      onchange={({ currentTarget }) => onType("current", currentTarget)}
    />
    <span>/</span>
    {#if typesMax}
      <input
        class="a5e-maneuvers-footer__input"
        type="text"
        inputmode="numeric"
        aria-label={_loc("A5E.maneuversPage.maximum")}
        value={exertion.max}
        onchange={({ currentTarget }) => onType("max", currentTarget)}
      />
    {:else}
      <span>{exertion.max}</span>
    {/if}

    {#if canChange && exertion.current < exertion.max}
      <span data-tooltip={regainHint} data-tooltip-direction="UP">
        <button
          type="button"
          class="a5e-maneuvers-footer__regain"
          aria-label={regainHint}
          disabled={!hasHitDice}
          onclick={() => actor.recoverExertionUsingHitDice()}
        >
          <i class="fa-solid fa-bolt" inert></i>
          <span>{_loc("A5E.maneuversPage.regain")}</span>
        </button>
      </span>
    {/if}
  </div>
{/if}

<span class="a5e-maneuvers-footer__dc">
  {_loc("A5E.maneuvers.dc")} <strong>{attributes.maneuverDC}</strong>
</span>

<style>
  .a5e-maneuvers-footer__pool {
    display: flex;
    gap: 0.35rem;
    align-items: center;
  }

  .a5e-maneuvers-footer__input {
    width: 2.5rem;
    height: 1.5rem;
    padding: 0 0.2rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink-strong);
    font-size: var(--a5e-text-sm);
    text-align: center;
  }

  .a5e-maneuvers-footer__pool .a5e-maneuvers-footer__regain {
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
    width: auto;
    height: 1.5rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.5rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);

    &:enabled:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
    }

    &:disabled {
      opacity: 0.45;
    }

    & i {
      margin: 0;
    }
  }

  .a5e-maneuvers-footer__dc {
    margin-left: auto;
  }
</style>
