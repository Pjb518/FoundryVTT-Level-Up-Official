<script lang="ts">
  import type { SheetView } from "#stores/sheetView.svelte.ts";

  import { formatModifier } from "#utils/formatModifier.ts";
  import { getFoldKey } from "#utils/sheets/lists/foldKeys.ts";
  import { getGroupName } from "#utils/sheets/lists/getFeatureList.ts";
  import {
    getPoolOptions,
    getStatBlockGroups,
    SECTION_OF_COST,
    STAT_BLOCK_SECTIONS,
    type StatBlockSection,
  } from "#utils/sheets/lists/getStatBlockGroups.ts";
  import { getSpellsInPart } from "#utils/sheets/lists/getSpellList.ts";
  import {
    getSpellBooks,
    getSpellStats,
    type SpellBookEntry,
  } from "#utils/sheets/lists/spellBooks.ts";
  import { getResourceRows } from "#utils/sheets/core/getResourceRows.ts";
  import { getCombatId } from "#stores/sheets/getCombatId.svelte.ts";
  import { getSpentMarks, TURN_COSTS, type TurnCost } from "#utils/spentMarks.ts";
  import { showTwoColumns } from "#stores/rowPreferences.svelte.ts";

  import ItemRow from "#view/sheets/shared/rows/SafeItemRow.svelte";
  import RowUses from "#view/sheets/shared/rows/RowUses.svelte";
  import ListSection from "#view/sheets/shared/list/ListSection.svelte";
  import Resources from "#view/sheets/shared/core/Resources.svelte";
  import SpentMark from "#view/sheets/shared/core/SpentMark.svelte";
  import SheetBoundary from "#view/sheets/shared/frame/SheetBoundary.svelte";
  import SpellsPage from "#view/sheets/character/pages/SpellsPage.svelte";
  import FindAnything from "#view/sheets/character/FindAnything.svelte";
  import SpellPools from "#view/sheets/character/parts/SpellPools.svelte";
  import CompactHeader from "./CompactHeader.svelte";

  type Props = {
    actor: any;
    sheet: any;
    onViewChange: (view: SheetView) => void;
  };

  /** Leaves out Objects set to hide on a locked sheet, as this one always is. */
  function getGroups() {
    for (const item of actor.reactive.items) item.reactive.system;

    const { groups, pool, basicManeuvers, spellcasting } = getStatBlockGroups(actor.reactive);
    const shown = STAT_BLOCK_SECTIONS.map((id) => ({
      id,
      items: groups[id].filter((item: any) => !(item.type === "object" && item.system.hidden)),
    }));

    return {
      sections: shown.filter(({ items }) => items.length),
      pool,
      basicManeuvers,
      spellcasting,
    };
  }

  function getSpells(): any[] {
    const spells = [...actor.reactive.items].filter((item: any) => item.type === "spell");
    for (const item of spells) item.reactive.system;
    return spells;
  }

  /** Lists the books that have spells, or one part for an actor without books. */
  function getSpellParts(): { id: string; book?: SpellBookEntry }[] {
    const parts = books.length ? books.map((book) => ({ id: book.id, book })) : [{ id: "all" }];
    return parts.filter(({ id }) => getSpellsInPart(spells, books, id).length);
  }

  /** Gets the turn cost a group has a mark for, during a fight. */
  function getMarkCost(id: StatBlockSection): TurnCost | null {
    // Leaves marks out for viewers, who only read.
    if (!combatId || !actor.isOwner) return null;

    return TURN_COSTS.find((cost) => SECTION_OF_COST[cost] === id) ?? null;
  }

  let { actor, sheet, onViewChange }: Props = $props();

  let find: ReturnType<typeof FindAnything> | undefined = $state();
  let isFinding = $state(false);

  let groups = $derived.by(getGroups);
  let combatId = $derived(getCombatId(actor));
  let books = $derived(getSpellBooks(actor));
  let spells = $derived.by(getSpells);
  let spellParts = $derived.by(getSpellParts);
  let marks = $derived(getSpentMarks(actor.reactive, combatId));
  let poolOptions = $derived(groups.pool ? getPoolOptions(actor.reactive, groups.pool) : []);
  let hasResources = $derived(
    actor.isOwner &&
      !(actor.reactive.flags?.a5e?.hideGenericResources ?? true) &&
      getResourceRows(actor.reactive).some((row) => row.resourceKey),
  );
  let isEmpty = $derived(
    !groups.sections.length &&
      !groups.basicManeuvers.length &&
      !groups.spellcasting.length &&
      !spells.length,
  );
</script>

{#snippet spellStats(book: SpellBookEntry | undefined)}
  {@const { dc, attack } = getSpellStats(actor, book)}
  <span class="a5e-compact__spell-stats">
    {_loc("A5E.spells.dc")} {dc} · {_loc("A5E.compact.toHit", { value: formatModifier(attack) })}
  </span>
{/snippet}

{#snippet columns(item: any, actionId: string | null)}
  {#if actor.isOwner}
    <RowUses {item} {actionId} />
  {/if}
{/snippet}

<div class="a5e-compact">
  <SheetBoundary name={_loc("A5E.boundary.header")}>
    <CompactHeader {actor} {sheet} {onViewChange} {isFinding} onFind={() => find?.toggle()} />
  </SheetBoundary>

  <!-- Sits outside the header, which would clip its panel. -->
  <SheetBoundary name={_loc("A5E.boundary.find")}>
    <FindAnything bind:this={find} bind:isOpen={isFinding} hasButton={false} />
  </SheetBoundary>

  <!-- Keeps rows from being dragged to reorder, which is for Full. -->
  <div class="a5e-compact__body" data-sorted>
    {#if hasResources}
      <div class="a5e-compact__resources">
        <SheetBoundary name={_loc("A5E.corePage.resources")}>
          <Resources {actor} isLocked />
        </SheetBoundary>
      </div>
    {/if}

    <div class={["a5e-compact__columns", { "a5e-compact__columns--two": showTwoColumns() }]}>
      <SheetBoundary name={_loc("A5E.tabs.features")}>
        {#each groups.sections as { id, items } (id)}
          {@const cost = getMarkCost(id)}
          {@const spent = !!cost && marks[cost]}

          {#snippet tools()}
            {#if cost}
              <SpentMark {cost} {spent} />
            {/if}
          {/snippet}

          <div class={["a5e-compact__section", { "a5e-compact__section--spent": spent }]}>
            <ListSection
              title={getGroupName(id)}
              count={items.length}
              foldKey={getFoldKey(actor.uuid, "compact", id)}
              {tools}
            >
              {#each items as item (item.id)}
                <ItemRow
                  {item}
                  page="compact"
                  {columns}
                  hasFavoriteMark={false}
                  listedActions={item.id === groups.pool?.id ? poolOptions : undefined}
                />
              {/each}
            </ListSection>
          </div>
        {/each}
      </SheetBoundary>

      {#if spells.length || groups.spellcasting.length}
        <SheetBoundary name={_loc("A5E.compact.spells")}>
          <div class="a5e-compact__section a5e-compact__section--spells">
            {#snippet tools()}
              {#if books.length < 2}
                {@render spellStats(books[0])}
              {/if}
            {/snippet}

            <ListSection
              title={_loc("A5E.compact.spells")}
              count={spells.length}
              foldKey={getFoldKey(actor.uuid, "compact", "spells")}
              {tools}
            >
              {#each groups.spellcasting as item (item.id)}
                <ItemRow {item} page="compact" {columns} hasFavoriteMark={false} />
              {/each}

              {#if actor.isOwner}
                <li class="a5e-compact__pools">
                  <SpellPools {books} editing={false} />
                </li>
              {/if}

              {#each spellParts as { id, book } (id)}
                <li>
                  {#if books.length > 1}
                    <div class="a5e-compact__book">
                      <h4>{book?.name}</h4>
                      {@render spellStats(book)}
                    </div>
                  {/if}
                  <SpellsPage book={id} />
                </li>
              {/each}
            </ListSection>
          </div>
        </SheetBoundary>
      {/if}

      <SheetBoundary name={_loc("A5E.section.names.basicManeuvers")}>
        {#if groups.basicManeuvers.length}
          <div class="a5e-compact__section a5e-compact__section--basic">
            <ListSection
              title={_loc("A5E.section.names.basicManeuvers")}
              count={groups.basicManeuvers.length}
              foldKey={getFoldKey(actor.uuid, "compact", "basicManeuvers")}
              startsOpen={false}
            >
              {#each groups.basicManeuvers as item (item.id)}
                <ItemRow {item} page="compact" {columns} hasFavoriteMark={false} />
              {/each}
            </ListSection>
          </div>
        {/if}
      </SheetBoundary>
    </div>

    {#if isEmpty}
      <p class="a5e-compact__empty">
        {_loc("A5E.compact.empty")}
        <button type="button" onclick={() => onViewChange("regular")}>
          {_loc("A5E.sheet.openFull")}
        </button>
      </p>
    {/if}
  </div>
</div>

<style>
  .a5e-compact {
    position: relative;
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }

  .a5e-compact__body {
    flex: 1 1 auto;
    min-height: 6rem;
    padding: 0.35rem 0.5rem 0.5rem;
    overflow-y: auto;
  }

  .a5e-compact__resources {
    /* Keeps to the rows, without the heading and its button to add one. */
    & :global(.a5e-resources__header) {
      display: none;
    }
  }

  .a5e-compact__section :global(.a5e-list-section__heading) {
    align-items: center;
    min-height: 1.75rem;
  }

  .a5e-compact__section--spent :global(.a5e-list-section__heading) {
    border-bottom-style: dashed;
  }

  /* Puts a small die where the art was. */
  .a5e-compact__section {
    & :global(.a5e-item-row__line) {
      grid-template-columns: 1.4rem minmax(0, 1fr) auto 1.3rem;
      align-items: start;
      column-gap: 0.25rem;
      min-height: 0;
      padding-block: 0.15rem;
    }

    & :global(.a5e-item-row .a5e-item-row__art) {
      width: 1.4rem;
      height: 1.35rem;
      border: 0;
      border-radius: 3px;
      background: transparent;
    }

    & :global(.a5e-item-row__art :is(img, kbd)) {
      display: none;
    }

    & :global(.a5e-item-row .a5e-item-row__art i) {
      background: transparent;
      color: var(--a5e-color-ink);
      font-size: 0.85rem;
      opacity: 1;
    }

    & :global(.a5e-item-row .a5e-item-row__art:not(:disabled):hover) {
      background: var(--a5e-color-tint);
    }

    & :global(.a5e-item-row .a5e-item-row__art--advantage i) {
      color: var(--a5e-color-roll-advantage);
    }

    & :global(.a5e-item-row .a5e-item-row__art--disadvantage i) {
      color: var(--a5e-color-roll-disadvantage);
    }

    /* Keeps the column for names, where there is nothing to use or no one to use it. */
    & :global(.a5e-item-row__art:is(:has(.fa-comment), :disabled)) {
      visibility: hidden;
    }

    & :global(.a5e-item-row__line--low:not(:hover, :focus-within) .a5e-item-row__art),
    & :global(.a5e-item-row__line--short:not(:hover, :focus-within) .a5e-item-row__art),
    & :global(.a5e-item-row__art--spent) {
      opacity: 0.5;
    }

    & :global(.a5e-item-row__title) {
      flex-wrap: wrap;
    }

    & :global(.a5e-item-row .a5e-item-row__name) {
      white-space: normal;
    }

    & :global(.a5e-item-row__facts span) {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 3;
      line-clamp: 3;
      white-space: normal;
    }

    & :global(.a5e-item-row__facts--prose span) {
      -webkit-line-clamp: 2;
      line-clamp: 2;
    }

    & :global(.a5e-item-row__facts--full span) {
      display: block;
    }

    & :global(.a5e-item-row__line--open .a5e-item-row__facts--prose) {
      display: none;
    }

    & :global(.a5e-item-row__body) {
      padding-left: 1.9rem;
    }
  }

  /* Dims a spent group until pointed at, since a spent mark blocks nothing. */
  .a5e-compact__section--spent
    :global(.a5e-item-row__line:not(:hover, :focus-within, .a5e-item-row__line--open)) {
    & :global(.a5e-item-row__art) {
      opacity: 0.45;
    }

    & :global(.a5e-item-row__name) {
      color: var(--a5e-color-ink-quiet);
      font-weight: normal;
    }
  }

  /* Lists the basic Maneuvers by name, two to a line. */
  .a5e-compact__section--basic {
    & :global(.a5e-list-section__list) {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 0.5rem;
    }

    & :global(.a5e-item-row:has(.a5e-item-row__body)) {
      grid-column: 1 / -1;
    }

    & :global(.a5e-item-row__facts) {
      display: none;
    }
  }

  .a5e-compact__spell-stats {
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
    white-space: nowrap;
  }

  .a5e-compact__pools {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.75rem;
    padding-inline: 0.25rem;
    font-size: var(--a5e-text-sm);
  }

  .a5e-compact__book {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding: 0.35rem 1.3rem 0 0.25rem;

    & h4 {
      margin: 0;
      color: var(--a5e-color-brass);
      font-size: var(--a5e-text-sm);
    }
  }

  /* Flows like a printed stat block when wide, without parting a row or heading from itself. */
  @container (min-width: 700px) {
    .a5e-compact__columns--two {
      columns: 2;
      column-gap: 1.25rem;
      column-rule: 1px solid var(--a5e-color-edge);

      & :global(.a5e-item-row) {
        break-inside: avoid;
      }

      & :global(:is(.a5e-list-section__heading, .a5e-spells__level)),
      & .a5e-compact__book {
        break-inside: avoid;
        break-after: avoid;
      }
    }
  }

  .a5e-compact__empty {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    align-items: center;
    color: var(--a5e-color-ink-quiet);
    text-align: center;

    & button {
      width: auto;
    }
  }
</style>
