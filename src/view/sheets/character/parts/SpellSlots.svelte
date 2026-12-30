<script lang="ts">
  import { getSheetActor, getSheetApp } from "#utils/sheets/sheetContext.ts";
  import AmountInput from "#view/sheets/shared/list/AmountInput.svelte";

  type Props = {
    level: number;
    /** Names the level. */
    name: string;
    editing: boolean;
  };

  function setCurrent(value: number) {
    return actor.update({ [`system.spellResources.slots.${level}.current`]: Math.max(0, value) });
  }

  // Overrides what the Classes give with a typed maximum, where 0 goes back to theirs.
  function setMaximum(value: number) {
    return actor.update({ [maxPath]: Math.max(0, value) });
  }

  let { level, name, editing }: Props = $props();

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();

  const canChange = actor.isOwner && sheet.isEditable;
  // NPCs have no Classes to override, so they store the maximum itself.
  const maxKey = actor.type === "npc" ? "max" : "override";

  let maxPath = $derived(`system.spellResources.slots.${level}.${maxKey}`);

  let slot = $derived.by(() => {
    const { current, max } = actor.reactive.system.spellResources.slots[level];
    return { current, max };
  });
</script>

{#if editing}
  <span class="a5e-spell-slots a5e-spell-slots--edit">
    <AmountInput
      label={_loc("A5E.spellsPage.current", { name })}
      value={slot.current}
      onChange={setCurrent}
    />
    <span>/</span>
    <AmountInput
      label={_loc("A5E.spellsPage.maximum", { name })}
      value={slot.max}
      onChange={setMaximum}
      getSaved={() => foundry.utils.getProperty(actor, maxPath)}
    />
  </span>
{:else if slot.max}
  {@const left = _loc("A5E.spellsPage.slotsLeft", { current: slot.current, max: slot.max })}
  <!-- biome-ignore lint/a11y/useSemanticElements: A fieldset brings its own box and legend -->
  <span class="a5e-spell-slots" role="group" aria-label={left} data-tooltip={left}>
    {#each { length: slot.max } as _, index}
      <button
        type="button"
        class="a5e-spell-slots__pip a5e-bare-button"
        aria-label={_loc("A5E.spellsPage.slot", { level: name, number: index + 1 })}
        aria-pressed={index < slot.current}
        disabled={!canChange}
        onclick={() => setCurrent(index < slot.current ? index : index + 1)}
      ></button>
    {/each}
  </span>
{/if}

<style>
  .a5e-spell-slots {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);
  }

  .a5e-spell-slots--edit {
    gap: 0.2rem;
  }

  .a5e-spell-slots .a5e-spell-slots__pip {
    display: grid;
    place-items: center;
    width: 0.95rem;
    height: 1.5rem;

    &::before {
      content: "";
      width: 0.6rem;
      height: 0.6rem;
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

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: 0;
    }
  }
</style>
