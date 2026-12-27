<!--
  @component
  Core in the combat view: a column each for Action, Bonus action and Reaction with a spent mark,
  over a bar that shows the active stance and concentration, and folds out Skills or what fits no column. Its children stand above the columns.

  Needs the `actor`, `sheet` and `sheetIsLocked` contexts.
-->
<script lang="ts">
  import { getFoldKey } from "../list/foldKeys.ts";
  import { getContext, type Snippet } from "svelte";
  import { isRowOpen, setRowOpen } from "#stores/rowPreferences.svelte.ts";
  import { endStance, getActiveStance } from "#utils/activeStance.ts";
  import { endConcentration, getConcentration } from "#utils/concentration.ts";
  import { getSpentMarks, setSpentMark, TURN_COSTS } from "#utils/spentMarks.ts";

  import { getFightId } from "../frame/getFightId.svelte.ts";
  import ItemRow from "../rows/ItemRow.svelte";
  import RowUses from "../rows/RowUses.svelte";
  import Favorites from "./Favorites.svelte";
  import { getBoardColumns, getBoardItems } from "./getBoardColumns.ts";
  import SkillList from "./SkillList.svelte";

  type Props = {
    actor: any;
    isLocked: boolean;
    children?: Snippet;
  };

  // The two share the room under the board, so opening one closes the other.
  async function toggleFold(key: string, isOpen: boolean, otherKey: string) {
    if (!isOpen) await setRowOpen(otherKey, false);
    await setRowOpen(key, !isOpen);
  }

  let { actor, isLocked, children }: Props = $props();

  const sheet: any = getContext("sheet");
  const canMark = actor.isOwner && sheet.isEditable;

  let allKey = $derived(getFoldKey(actor.uuid, "core", "boardAll"));
  let showsAll = $derived(isRowOpen(allKey, false));
  let skillsKey = $derived(getFoldKey(actor.uuid, "core", "combatSkills"));
  let skillsOpen = $derived(isRowOpen(skillsKey, false));
  let otherKey = $derived(getFoldKey(actor.uuid, "core", "combatOther"));

  let everything = $derived(
    getBoardItems([...actor.reactive.items], { all: true, isLocked }),
  );
  let columns = $derived(
    getBoardColumns(
      showsAll ? everything : getBoardItems([...actor.reactive.items], { all: false, isLocked }),
    ),
  );
  let stance = $derived(getActiveStance(actor.reactive));
  let concentration = $derived(getConcentration(actor.reactive));
  let marks = $derived(getSpentMarks(actor.reactive, getFightId(actor)));
  let otherOpen = $derived(!!columns.other.length && isRowOpen(otherKey, false));
</script>

{#snippet uses(item: any, actionId: string | null)}
  {#if !actionId}
    <RowUses {item} />
  {/if}
{/snippet}

{#snippet row(item: any)}
  <ItemRow {item} page="board" columns={uses} hasFavoriteMark={showsAll} />
{/snippet}

{#snippet foldHeading(label: string, isOpen: boolean, onToggle: () => void, count?: number)}
  <h2 class="a5e-board__fold-heading">
    <button type="button" class="a5e-board__fold-toggle" aria-expanded={isOpen} onclick={onToggle}>
      <i class="fa-solid {isOpen ? 'fa-chevron-down' : 'fa-chevron-right'}" inert></i>
      {label}
      {#if count}
        <span class="a5e-board__count">{count}</span>
      {/if}
    </button>
  </h2>
{/snippet}

{#snippet view(label: string, hint: string, all: boolean)}
  <button
    type="button"
    class="a5e-board__view"
    aria-pressed={showsAll === all}
    data-tooltip={hint}
    onclick={() => setRowOpen(allKey, all)}
  >
    {label}
  </button>
{/snippet}

<div class="a5e-board__scroll">
  {@render children?.()}

  {#if !everything.length}
    <Favorites {actor} {isLocked} />
  {:else}
    <div class="a5e-board">
      {#each TURN_COSTS as cost (cost)}
        {@const name = _loc(CONFIG.A5E.abilityActivationTypes[cost])}
        {@const spent = marks[cost]}
        <section class="a5e-board__column" class:a5e-board__column--spent={spent}>
          <header class="a5e-board__header">
            <h2 class="a5e-board__heading">{name}</h2>

            {#if canMark}
              <button
                type="button"
                class="a5e-board__mark"
                aria-pressed={spent}
                aria-label={_loc(spent ? "A5E.turnBoard.markReady" : "A5E.turnBoard.markSpent", {
                  column: name,
                })}
                onclick={() => setSpentMark(actor, cost, !spent)}
              >
                <i class={spent ? "fa-solid fa-circle-check" : "fa-regular fa-circle"} inert></i>
                {_loc(spent ? "A5E.turnBoard.spent" : "A5E.turnBoard.ready")}
              </button>
            {:else if spent}
              <span class="a5e-board__mark">{_loc("A5E.turnBoard.spent")}</span>
            {/if}
          </header>

          <ul class="a5e-board__list">
            {#each columns[cost] as item (item.id)}
              {@render row(item)}
            {:else}
              <li class="a5e-board__empty">
                {_loc(showsAll ? "A5E.turnBoard.noItems" : "A5E.turnBoard.noFavorites")}
              </li>
            {/each}
          </ul>
        </section>
      {/each}
    </div>
  {/if}
</div>

<section class="a5e-board__fold">
  <div class="a5e-board__bar">
    <div class="a5e-board__folds">
      {@render foldHeading(_loc("A5E.skillLabels.titlePlural"), skillsOpen, () =>
        toggleFold(skillsKey, skillsOpen, otherKey),
      )}

      {#if columns.other.length}
        {@render foldHeading(
          _loc("A5E.turnBoard.other"),
          otherOpen,
          () => toggleFold(otherKey, otherOpen, skillsKey),
          columns.other.length,
        )}
      {/if}
    </div>

    {#if stance}
      {@const name = stance.reactive.name}
      <div class="a5e-board__now">
        <img src={stance.reactive.img} alt="" />
        <span class="a5e-board__now-name" data-tooltip={_loc("A5E.stance.in", { name })}>
          {name}
        </span>
        {#if canMark}
          <button
            type="button"
            class="a5e-board__end"
            aria-label={_loc("A5E.stance.end", { name })}
            onclick={() => endStance(actor)}
          >
            {_loc("A5E.stance.endShort")}
          </button>
        {/if}
      </div>
    {/if}

    {#if concentration}
      {@const item = concentration.item?.reactive}
      {@const name = item?.name ?? _loc("A5E.conditions.concentration.name")}
      {@const hint = item ? _loc("A5E.concentration.on", { name }) : name}
      <div class="a5e-board__now a5e-board__now--concentration">
        <span class="a5e-board__sign" role="img" aria-label={_loc("A5E.concentration.now")}>
          {_loc("A5E.spells.concentrationAbbr")}
        </span>
        <span class="a5e-board__now-name" data-tooltip={hint}>{name}</span>
        {#if canMark}
          <button
            type="button"
            class="a5e-board__end"
            aria-label={item
              ? _loc("A5E.concentration.end", { name })
              : _loc("A5E.effectsPage.endConcentration")}
            onclick={() => endConcentration(actor)}
          >
            {_loc("A5E.stance.endShort")}
          </button>
        {/if}
      </div>
    {/if}

    {#if everything.length}
      <!-- biome-ignore lint/a11y/useSemanticElements: a fieldset brings form styling -->
      <div class="a5e-board__views" role="group" aria-label={_loc("A5E.turnBoard.shown")}>
        {@render view(
          _loc("A5E.corePage.favorites"),
          _loc("A5E.turnBoard.favoritesHint"),
          false,
        )}
        {@render view(_loc("A5E.turnBoard.all"), _loc("A5E.turnBoard.allHint"), true)}
      </div>
    {/if}
  </div>

  {#if otherOpen}
    <ul class="a5e-board__list a5e-board__other">
      {#each columns.other as item (item.id)}
        {@render row(item)}
      {/each}
    </ul>
  {:else if skillsOpen}
    <div class="a5e-board__skills">
      <SkillList {actor} {isLocked} />
    </div>
  {/if}
</section>

<style>
  .a5e-board__scroll {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
    overflow-y: auto;

    /* Has the whole width, so resources take about three columns. */
    & :global(.a5e-resources__list) {
      grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
    }
  }

  .a5e-board {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
    align-items: start;
  }

  .a5e-board__header {
    display: flex;
    gap: 0.25rem;
    align-items: center;
    justify-content: space-between;
    min-height: 1.75rem;
    border-bottom: 1px solid var(--a5e-color-edge);
  }

  .a5e-board__heading {
    min-width: 0;
    margin: 0;
    overflow: hidden;
    border: 0;
    color: var(--a5e-color-brass);
    font-family: var(--a5e-font-family-display);
    font-size: var(--a5e-text-lg);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .a5e-board__mark {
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
    font-size: var(--a5e-text-sm);

    & i {
      margin: 0;
    }

    &[aria-pressed="true"] {
      color: var(--a5e-color-ink-strong);
      font-weight: var(--a5e-text-semibold);
    }
  }

  .a5e-board__column--spent {
    & .a5e-board__header {
      border-bottom-style: dashed;
    }

    /* Dimmed until pointed at, since a spent mark blocks nothing. */
    & :global(.a5e-item-row__line:not(:hover, :focus-within, .a5e-item-row__line--open)) {
      & :global(img) {
        filter: grayscale(1);
        opacity: 0.45;
      }

      & :global(.a5e-item-row__name) {
        color: var(--a5e-color-ink-quiet);
        font-weight: normal;
      }
    }
  }

  .a5e-board__list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .a5e-board__empty {
    margin: 0;
    padding: 0.75rem 0.5rem;
    color: var(--a5e-color-ink-quiet);
    list-style: none;
  }

  .a5e-board__fold {
    flex: none;
    border-top: 1px solid var(--a5e-color-edge);
  }

  .a5e-board__bar {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    padding-top: 0.3rem;
  }

  .a5e-board__folds {
    display: flex;
    flex: 1;
    gap: 0.25rem;
  }

  .a5e-board__fold-heading {
    display: flex;
    margin: 0;
    border: 0;
    font-family: var(--a5e-font-family-display);
    font-size: var(--a5e-text-lg);
  }

  .a5e-board__fold-toggle,
  .a5e-board__view {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    width: auto;
    min-height: 0;
    margin: 0;
    border: 0;
    background: transparent;

    &:hover {
      background: var(--a5e-color-tint);
    }
  }

  .a5e-board__fold-toggle {
    height: 1.75rem;
    padding: 0 0.4rem 0 0.25rem;
    border-radius: 3px;
    color: var(--a5e-color-brass);
    font-family: inherit;
    font-size: inherit;

    & i {
      margin: 0;
      font-size: 0.7rem;
    }
  }

  .a5e-board__count {
    color: var(--a5e-color-ink-quiet);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-xs);
  }

  .a5e-board__now {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    min-width: 0;
    font-size: var(--a5e-text-sm);

    & img {
      flex: none;
      width: 1.5rem;
      height: 1.5rem;
      border: 1px solid var(--a5e-color-frame);
      object-fit: cover;
    }
  }

  .a5e-board__now-name {
    overflow: hidden;
    color: var(--a5e-color-ink-strong);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .a5e-board__sign {
    flex: none;
    padding: 0 0.25rem;
    border-radius: 2px;
    background: var(--a5e-color-accent);
    color: var(--a5e-color-on-accent);
    font-size: 0.6875rem;
    font-weight: var(--a5e-text-semibold);
    line-height: 1.2;
  }

  .a5e-board__end {
    flex: none;
    width: auto;
    height: 1.5rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.5rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-size: var(--a5e-text-sm);

    &:hover {
      background: var(--a5e-color-tint);
    }
  }

  .a5e-board__views {
    display: flex;
    flex: none;
    overflow: hidden;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
  }

  .a5e-board__view {
    height: 1.6rem;
    padding: 0 0.6rem;
    border-radius: 0;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-sm);
    white-space: nowrap;

    &[aria-pressed="true"] {
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);
    }
  }

  .a5e-board__mark:is(button):hover {
    background: var(--a5e-color-tint);
  }

  .a5e-board__mark:focus-visible,
  .a5e-board__fold-toggle:focus-visible,
  .a5e-board__end:focus-visible,
  .a5e-board__view:focus-visible {
    outline: 2px solid var(--a5e-color-focus);
    outline-offset: -2px;
  }

  .a5e-board__other,
  .a5e-board__skills {
    max-height: 13.5rem;
    margin-top: 0.25rem;
  }

  .a5e-board__other {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-content: start;
    column-gap: 0.75rem;
    overflow-y: auto;
  }

  .a5e-board__skills {
    display: flex;
    flex-direction: column;

    /* The fold's heading names the list, so its own header is left out. */
    & :global(.a5e-skills__header) {
      display: none;
    }
  }
</style>
