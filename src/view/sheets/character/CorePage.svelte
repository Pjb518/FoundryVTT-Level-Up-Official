<!--
  @component
  The Core page: abilities across the top, then skills beside resources and favorites.
  In the combat view the abilities are in the frame and skills fold below the rest.
  Dropping an item anywhere on it makes a favorite.
-->
<script lang="ts">
  import { getContext } from "svelte";
  import { isRowOpen, setRowOpen } from "#stores/rowPreferences.svelte.ts";

  import AbilityCards from "../core/AbilityCards.svelte";
  import Favorites from "../core/Favorites.svelte";
  import Resources from "../core/Resources.svelte";
  import SkillList from "../core/SkillList.svelte";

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
  let skillsKey = $derived(`${actor.uuid}|core|combatSkills`);
  let skillsOpen = $derived(isRowOpen(skillsKey, false));
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="a5e-core" class:a5e-core--combat={isCombat} ondrop={onDrop}>
  {#if isCombat}
    <div class="a5e-core__main a5e-core__main--combat">
      <Resources {actor} {isLocked} foldable />
      <Favorites {actor} {isLocked} />
    </div>

    <section class="a5e-core__fold">
      <h2 class="a5e-core__fold-heading">
        <button
          type="button"
          class="a5e-core__fold-toggle"
          aria-expanded={skillsOpen}
          onclick={() => setRowOpen(skillsKey, !skillsOpen)}
        >
          <i class="fa-solid {skillsOpen ? 'fa-chevron-down' : 'fa-chevron-right'}" inert></i>
          {_loc("A5E.skillLabels.titlePlural")}
        </button>
      </h2>

      {#if skillsOpen}
        <div class="a5e-core__skills">
          <SkillList {actor} {isLocked} />
        </div>
      {/if}
    </section>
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

  .a5e-core__main--combat {
    flex: 1;

    /* Has the whole width, so resources take about three columns. */
    & :global(.a5e-resources__list) {
      grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
    }
  }

  .a5e-core__fold {
    flex: none;
    border-top: 1px solid var(--a5e-color-edge);
  }

  .a5e-core__fold-heading {
    display: flex;
    margin: 0;
    padding-top: 0.3rem;
    border: 0;
    font-family: var(--a5e-font-family-display);
    font-size: var(--a5e-text-lg);
  }

  .a5e-core__fold-toggle {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    width: auto;
    height: 1.75rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.4rem 0 0.25rem;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--a5e-color-brass);
    font-family: inherit;
    font-size: inherit;

    & i {
      margin: 0;
      font-size: 0.7rem;
    }

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }

  .a5e-core__skills {
    display: flex;
    flex-direction: column;
    max-height: 13.5rem;

    /* The fold's heading names the list, so its own header is left out. */
    & :global(.a5e-skills__header) {
      display: none;
    }
  }

  /* A wide window has room for two columns of skills. */
  @container core-page (min-width: 60rem) {
    .a5e-core__columns {
      grid-template-columns: minmax(0, 1fr) 22rem;
    }
  }
</style>
