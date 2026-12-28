<script lang="ts">
  import { getSheetActor, getSheetApp } from "#utils/sheets/sheetContext.ts";
  import { actorSheetTempSettings } from "#stores/ActorSheetTempSettingsStore.svelte.ts";
  import { getConditionTiles, isConditionActive } from "#utils/view/conditionStates.ts";

  import ActiveEffectList from "#view/sheets/shared/effects/ActiveEffectList.svelte";
  import ConditionGrid from "#view/sheets/shared/effects/ConditionGrid.svelte";
  import { getEffectGroups } from "#utils/sheets/effects/getEffectList.ts";
  import { revealSource } from "#utils/sheets/character/reveal.ts";

  function updateCurrentPart(name: string) {
    actorSheetTempSettings[actor.uuid].currentEffectsTab = name;
  }

  const actor: any = getSheetActor();
  const sheet: any = getSheetApp();
  const tiles = getConditionTiles();

  let currentPart = $derived(
    actorSheetTempSettings[actor.uuid]?.currentEffectsTab === "conditions"
      ? "conditions"
      : "effects",
  );

  let parts = $derived.by(() => {
    const doc = actor.reactive;

    return [
      {
        name: "effects",
        label: "A5E.effects.conditionsTab.activeEffects",
        count: getEffectGroups(doc)
          .filter((group) => group.id !== "inactive")
          .flatMap((group) => group.effects).length,
      },
      {
        name: "conditions",
        label: "A5E.effects.conditionsTab.conditions",
        count: tiles.filter((tile) => isConditionActive(doc, tile)).length,
      },
    ];
  });
</script>

{#snippet switcher()}
  <fieldset class="a5e-effect-parts" aria-label={_loc("A5E.effects.conditionsTab.parts")}>
    {#each parts as { name, label, count } (name)}
      <button
        type="button"
        class="a5e-effect-parts__button"
        aria-pressed={name === currentPart}
        onclick={() => updateCurrentPart(name)}
      >
        {_loc(label)}

        {#if count}
          <span class="a5e-effect-parts__count">{count}</span>
        {/if}
      </button>
    {/each}
  </fieldset>
{/snippet}

{#if currentPart === "conditions"}
  {@render switcher()}
  <ConditionGrid {actor} />
{:else}
  <ActiveEffectList {switcher} goTo={(source) => revealSource(sheet, actor, source)} />
{/if}

<style>
  .a5e-effect-parts {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    align-self: flex-start;
    min-width: 0;
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
  }

  :global(.a5e-list-toolbar) .a5e-effect-parts {
    align-self: center;
    margin: 0;
  }

  .a5e-effect-parts__button {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    justify-content: center;
    width: auto;
    height: 1.6rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.6rem;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--a5e-color-ink-quiet);
    font-family: var(--a5e-font-family-primary);
    font-size: 0.875rem;
    white-space: nowrap;

    &:hover {
      background: var(--a5e-color-tint);
      color: var(--a5e-color-ink-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }

    &[aria-pressed="true"] {
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);
      font-weight: var(--a5e-text-semibold);

      &:focus-visible {
        outline-color: var(--a5e-color-on-accent);
      }
    }
  }

  .a5e-effect-parts__count {
    min-width: 1rem;
    padding: 0 0.2rem;
    border-radius: 0.5rem;
    background: var(--a5e-color-ink);
    color: var(--a5e-color-page);
    font-size: 0.6875rem;
    line-height: 1rem;
    text-align: center;
  }
</style>
