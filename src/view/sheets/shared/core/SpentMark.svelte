<script lang="ts">
  import { getSheetActor, getSheetApp } from "#utils/sheets/sheetContext.ts";
  import { setSpentMark, type TurnCost } from "#utils/spentMarks.ts";

  type Props = {
    cost: TurnCost;
    spent: boolean;
  };

  let { cost, spent }: Props = $props();

  const actor: any = getSheetActor();
  const sheet: any = getSheetApp();
  const canMark = actor.isOwner && sheet.isEditable;
</script>

{#if canMark}
  <button
    type="button"
    class="a5e-spent-mark"
    aria-pressed={spent}
    aria-label={_loc(spent ? "A5E.turnBoard.markReady" : "A5E.turnBoard.markSpent", {
      column: _loc(CONFIG.A5E.abilityActivationTypes[cost]),
    })}
    onclick={() => setSpentMark(actor, cost, !spent)}
  >
    <i class={spent ? "fa-solid fa-circle-check" : "fa-regular fa-circle"} inert></i>
    {_loc(spent ? "A5E.turnBoard.spent" : "A5E.turnBoard.ready")}
  </button>
{:else if spent}
  <span class="a5e-spent-mark">{_loc("A5E.turnBoard.spent")}</span>
{/if}

<style>
  .a5e-spent-mark {
    display: flex;
    flex: none;
    gap: 0.3rem;
    align-items: center;
    width: auto;
    height: 1.5rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.4rem;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--a5e-color-ink-quiet);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);

    & i {
      margin: 0;
    }

    &[aria-pressed="true"] {
      color: var(--a5e-color-ink-strong);
      font-weight: var(--a5e-text-semibold);
    }

    &:is(button):hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }
</style>
