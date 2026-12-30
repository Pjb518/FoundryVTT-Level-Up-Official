<script lang="ts">
  import { saveInput } from "#utils/view/saveInput.ts";
  import { getTypedAmount } from "#utils/getTypedAmount.ts";
  import { getSheetActor } from "#utils/sheets/sheetContext.ts";
  import { getUsesActionId } from "#utils/sheets/rows/getUsesActionId.ts";
  import { formulaIsNamedResource } from "#utils/formulaIsNamedResource.ts";
  import { getNamedResourceUses } from "#utils/getNamedResourceUses.ts";
  import { getDeterministicBonus } from "#dice/getDeterministicBonus.ts";

  type Props = {
    item: any;
    actionId?: string | null;
    /** Says beside the uses what refills them. */
    showPeriod?: boolean;
  };

  function getUses() {
    const owner = actor.reactive;
    const doc = item.reactive;
    const uses = source ? doc.actions.get(source)?.uses : doc.system.uses;
    if (!uses?.max) return null;

    const formula = String(uses.max);
    const stored = formulaIsNamedResource(formula)
      ? getNamedResourceUses(owner, formula)
      : {
          document: doc,
          path: source ? `system.actions.${source}.uses.value` : "system.uses.value",
          value: uses.value ?? 0,
          // Skips roll data for an effect, which has uses of its own but none to add.
          max:
            getDeterministicBonus(
              formula,
              owner.getRollData(doc.documentName === "Item" ? item : null),
            ) ?? 0,
        };

    if (!stored) return null;
    // Hides the box of a maximum of 0, which many compendium NPCs store for no uses.
    if (stored.max <= 0 && actor.type === "npc") return null;

    return { ...stored, per: uses.per };
  }

  function set(value: number) {
    return uses?.document.update({ [uses.path]: Math.max(0, value) });
  }

  function onType(input: HTMLInputElement) {
    const value = getTypedAmount(input.value, uses?.value ?? 0);

    saveInput(
      input,
      value ?? input.value,
      () => value !== null && set(value),
      () => uses && foundry.utils.getProperty(uses.document, uses.path),
    );
  }

  let { item, actionId = null, showPeriod = false }: Props = $props();

  let actor: any = getSheetActor();

  let source = $derived(getUsesActionId(item.reactive, actionId));
  let uses = $derived.by(getUses);
  let canRecharge = $derived(uses?.per === "recharge" && uses.value < uses.max);
  let canCountDown = $derived(uses?.per === "countdown" && uses.value > 0);
</script>

{#if uses}
  <span class="a5e-row-uses">
    {#if actor.isEditable && (canRecharge || canCountDown)}
      {@const hint = _loc(
        canRecharge ? "A5E.buttons.tooltips.recharge" : "A5E.buttons.tooltips.countdown",
      )}

      <button
        type="button"
        class="a5e-row-uses__die"
        aria-label={hint}
        data-tooltip={hint}
        data-tooltip-direction="UP"
        onclick={() =>
          canRecharge
            ? item.recharge(source ?? "", false)
            : item.rollCountdown(source ?? undefined)}
      >
        <i class="fa-solid fa-dice" inert></i>
      </button>
    {/if}

    {#if uses.max >= 1 && uses.max <= 5}
      <span class="a5e-row-uses__dots">
        {#each { length: uses.max } as _, index}
          <button
            type="button"
            class="a5e-row-uses__dot"
            aria-label={_loc("A5E.rows.usesLeft", { value: index + 1, max: uses.max })}
            aria-pressed={index < uses.value}
            disabled={!actor.isEditable}
            onclick={() => set(uses.value === index + 1 ? index : index + 1)}
          ></button>
        {/each}
      </span>
    {:else}
      <input
        class="a5e-row-uses__input"
        type="text"
        inputmode="numeric"
        aria-label={_loc("A5E.rows.currentUses")}
        value={uses.value}
        disabled={!actor.isEditable}
        onchange={({ currentTarget }) => onType(currentTarget)}
      />
      {#if uses.max > 0}
        <span class="a5e-row-uses__max">/ {uses.max}</span>
      {/if}
    {/if}

    {#if showPeriod && uses.per}
      <span class="a5e-row-uses__max">
        {_loc(CONFIG.A5E.resourceRecoveryOptions[uses.per] ?? uses.per)}
      </span>
    {/if}
  </span>
{/if}

<style>
  .a5e-row-uses {
    display: inline-flex;
    gap: 0.25rem;
    align-items: center;
    justify-content: center;
    white-space: nowrap;

    & button {
      display: grid;
      flex: none;
      place-items: center;
      min-height: 0;
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: inherit;

      &:focus-visible {
        outline: 2px solid var(--a5e-color-focus);
        outline-offset: 0;
      }
    }

    & i {
      margin: 0;
    }
  }

  .a5e-row-uses__die {
    width: 1.25rem;
    height: 1.25rem;
    font-size: var(--a5e-text-xs);

    &:hover {
      background: var(--a5e-color-tint);
    }
  }

  .a5e-row-uses__dots {
    display: flex;
  }

  .a5e-row-uses .a5e-row-uses__dot {
    width: 0.7rem;
    height: 1.5rem;

    &::before {
      content: "";
      width: 0.55rem;
      height: 0.55rem;
      border: 1.5px solid var(--a5e-color-ink-quiet);
      border-radius: 50%;
    }

    &[aria-pressed="true"]::before {
      border-color: var(--a5e-color-accent-ink);
      background: var(--a5e-color-accent-ink);
    }

    &:not(:disabled):hover::before {
      box-shadow: 0 0 0 3px var(--a5e-color-tint);
    }
  }

  .a5e-row-uses__input {
    width: 2rem;
    height: 1.25rem;
    padding: 0;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink-strong);
    font-size: var(--a5e-text-sm);
    text-align: center;
  }

  .a5e-row-uses__max {
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
  }
</style>
