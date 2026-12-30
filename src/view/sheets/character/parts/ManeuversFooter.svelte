<script lang="ts">
  import {
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";
  import AmountInput from "#view/sheets/shared/list/AmountInput.svelte";

  function set(key: "current" | "max", value: number) {
    return actor.update({ [`system.attributes.exertion.${key}`]: value });
  }

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();
  let sheetIsLocked = getSheetIsLocked();

  const canChange = actor.isOwner && sheet.isEditable;

  let attributes = $derived(actor.reactive.system.attributes);
  let exertion = $derived(attributes.exertion);
  // Types the maximum without a Class to calculate it.
  let typesMax = $derived(canChange && !actor.reactive.automationAvailable);
  // Shows NPCs only the DC, as they have no Exertion.
  let hasPool = $derived(
    !!exertion && (!!(exertion.max || exertion.current) || (typesMax && !sheetIsLocked())),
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

    <AmountInput
      label={_loc("A5E.exertion.title")}
      value={exertion.current}
      disabled={!canChange}
      onChange={(value) => set("current", value)}
    />
    <span>/</span>
    {#if typesMax}
      <AmountInput
        label={_loc("A5E.maneuversPage.maximum")}
        value={exertion.max}
        onChange={(value) => set("max", value)}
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
      outline-offset: 0;
    }

    &:disabled {
      opacity: 0.45;
    }
  }

  .a5e-maneuvers-footer__dc {
    margin-left: auto;
  }
</style>
