<script lang="ts">
  import {
    getIsCombatView,
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";

  import AbilityCards from "#view/sheets/shared/core/AbilityCards.svelte";
  import Favorites from "#view/sheets/shared/core/Favorites.svelte";
  import Resources from "#view/sheets/shared/core/Resources.svelte";
  import SkillList from "#view/sheets/shared/core/SkillList.svelte";
  import TurnBoard from "#view/sheets/shared/core/TurnBoard.svelte";

  function onDrop(event: DragEvent) {
    const data: any = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
    // Leaves anything else to the sheet's own drop handling.
    if (data?.type !== "Item") return;

    event.preventDefault();
    event.stopPropagation();
    sheet.handleDrop(data, event, { favorite: true });
  }

  const actor: any = getSheetActor();
  const sheet: any = getSheetApp();
  const sheetIsLocked = getSheetIsLocked();
  const isCombatView = getIsCombatView();

  let isLocked = $derived(sheetIsLocked());
  let isCombat = $derived(isCombatView());
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="a5e-core" ondrop={onDrop}>
  {#if isCombat}
    <TurnBoard {actor} {isLocked}>
      <Resources {actor} {isLocked} foldable />
    </TurnBoard>
  {:else}
    <AbilityCards {actor} {isLocked} />

    <div class="a5e-core__columns">
      <div class="a5e-core__main">
        <Resources {actor} {isLocked} />
        <Favorites {actor} {isLocked} />
      </div>

      <SkillList {actor} {isLocked} />
    </div>
  {/if}
</div>

<style>
  .a5e-core {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
    container: core-page / inline-size;
  }

  .a5e-core__columns {
    display: grid;
    flex: 1;
    grid-template-columns: minmax(0, 1fr) 11.75rem;
    grid-template-rows: minmax(0, 1fr);
    gap: 0.6rem;
    min-height: 0;
  }

  .a5e-core__main {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    min-width: 0;
    min-height: 0;
    overflow-y: auto;
  }

  @container core-page (max-width: 32rem) {
    .a5e-core__columns {
      grid-template-columns: minmax(0, 1fr) 10.25rem;
    }
  }

  /* Fits two columns of skills in a wide window. */
  @container core-page (min-width: 60rem) {
    .a5e-core__columns {
      grid-template-columns: minmax(0, 1fr) 22rem;
    }
  }
</style>
