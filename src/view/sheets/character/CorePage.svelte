<!--
  @component
  The Core page: abilities across the top, then skills beside resources and favorites.
  In the combat view the abilities are in the frame and the turn board replaces the columns.
  Dropping an item anywhere on it makes a favorite.
-->
<script lang="ts">
  import { getContext } from "svelte";

  import AbilityCards from "../core/AbilityCards.svelte";
  import Favorites from "../core/Favorites.svelte";
  import Resources from "../core/Resources.svelte";
  import SkillList from "../core/SkillList.svelte";
  import TurnBoard from "../core/TurnBoard.svelte";

  function onDrop(event: DragEvent) {
    const data: any = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
    // Anything else is left to the sheet's own drop handling.
    if (data?.type !== "Item") return;

    event.preventDefault();
    event.stopPropagation();
    sheet.handleDrop(data, event, { favorite: true });
  }

  const actor: any = getContext("actor");
  const sheet: any = getContext("sheet");
  const sheetIsLocked: () => boolean = getContext("sheetIsLocked");
  const isCombatView: () => boolean = getContext("isCombatView");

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

  @container core-page (max-width: 36rem) {
    .a5e-core__columns {
      grid-template-columns: minmax(0, 1fr) 10.25rem;
    }
  }

  /* A wide window has room for two columns of skills. */
  @container core-page (min-width: 60rem) {
    .a5e-core__columns {
      grid-template-columns: minmax(0, 1fr) 22rem;
    }
  }
</style>
