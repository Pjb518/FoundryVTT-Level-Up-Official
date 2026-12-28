<script lang="ts">
  import { getSheetActor, getSheetApp } from "#utils/sheets/sheetContext.ts";
  import createItem from "#utils/createItem.ts";
  import ListToolbar from "#view/sheets/shared/list/ListToolbar.svelte";
  import { createMatcher, getComparison, getKeptOrder, narrowList } from "#utils/sheets/lists/listTools.ts";
  import BrowseButton from "#view/sheets/shared/list/BrowseButton.svelte";
  import { getListView } from "#stores/sheets/listViews.svelte.ts";
  import { getActionCosts } from "#utils/sheets/rows/getActionCosts.ts";
  import { getDiceText } from "#utils/sheets/rows/getDiceText.ts";
  import ItemRow from "#view/sheets/shared/rows/SafeItemRow.svelte";
  import RowUses from "#view/sheets/shared/rows/RowUses.svelte";
  import {
    getHackingFilters,
    getHackingItems,
    getHackingSorts,
    getHackingTags,
  } from "#utils/sheets/lists/getHackingList.ts";

  function getItems() {
    for (const item of actor.reactive.items) item.reactive.system;
    return getHackingItems(actor.reactive);
  }

  function addItem() {
    createItem(actor, "hacking");
  }

  async function keepOrder() {
    await actor.updateEmbeddedDocuments("Item", getKeptOrder([items], compare));
  }

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();

  const view = getListView(`${actor.uuid}|hacking`);
  const canChange = actor.isOwner && sheet.isEditable;
  const sorts = getHackingSorts();
  const filterGroups = getHackingFilters();

  let compare = $derived(getComparison(sorts.find((order) => order.id === view.sort)));
  let sorted = $derived(sorts.some((order) => order.id === view.sort && order.compare));
  let matcher = $derived(
    createMatcher({
      groups: filterGroups,
      choices: view.choices,
      search: view.search,
      getName: (item) => item.reactive.name,
      getTags: (item) => getHackingTags(item.reactive),
    }),
  );
  let items = $derived.by(getItems);
  let shown = $derived(narrowList(items, { getChildren: () => [], matcher, compare }).items);
</script>

{#snippet columns(item: any, actionId: string | null)}
  {@const costs = getActionCosts(item.reactive, actionId)}
  <span class="a5e-hacking__cost" data-tooltip={costs.map((c) => c.long).join(", ") || undefined}>
    {#each costs.slice(0, 2) as cost (cost.short)}
      <span>{cost.short}</span>
    {/each}
  </span>

  <span class="a5e-hacking__dice">
    <RowUses {item} {actionId} />
    {#if !actionId}
      <span>{getDiceText(item.reactive)}</span>
    {/if}
  </span>
{/snippet}

<div class="a5e-hacking">
  <ListToolbar
    {view}
    searchLabel={_loc("A5E.hackingPage.search")}
    {filterGroups}
    {sorts}
    onKeepOrder={canChange ? keepOrder : undefined}
    add={canChange ? { label: _loc("A5E.hackingPage.add"), onAdd: addItem } : undefined}
    compendium="hacking"
  />

  <div class="a5e-hacking__list" data-sorted={sorted ? "" : undefined}>
    {#if !items.length}
      <p class="a5e-hacking__empty">
        {_loc(canChange ? "A5E.hackingPage.empty" : "A5E.hackingPage.emptyView")}
        {#if canChange}
          <BrowseButton tab="hacking" {view} {filterGroups} />
        {/if}
      </p>
    {:else if !shown.length}
      <p class="a5e-hacking__empty">{_loc("A5E.listTools.noMatch")}</p>
    {:else}
      <section data-sort-group>
        <header class="a5e-hacking__heading">
          <h3>{_loc("A5E.hacking.tab")}</h3>
          <span class="a5e-hacking__cost">{_loc("A5E.featuresPage.cost")}</span>
          <span class="a5e-hacking__dice">{_loc("A5E.hacking.diePlural")}</span>
        </header>

        <ul class="a5e-hacking__rows">
          {#each shown as item (item.id)}
            <ItemRow {item} page="hacking" {columns} />
          {/each}
        </ul>
      </section>
    {/if}
  </div>
</div>

<style>
  .a5e-hacking {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
  }

  .a5e-hacking__list {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
    overflow-y: auto;

    & > :global(*) {
      flex: none;
    }
  }

  .a5e-hacking__cost {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 4.5rem;
    font-size: var(--a5e-text-xs);
    line-height: 1.1;
    text-align: center;
  }

  .a5e-hacking__dice {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 4.5rem;
  }

  .a5e-hacking__heading {
    display: flex;
    align-items: flex-end;
    padding-right: 1.3rem;
    border-bottom: 1px solid var(--a5e-color-edge);
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);

    & h3 {
      flex: 1;
      min-width: 0;
      margin: 0;
      border: 0;
      color: var(--a5e-color-brass);
      font-family: var(--a5e-font-family-display);
      font-size: 1.3rem;
      line-height: 1.1;
    }
  }

  .a5e-hacking__rows {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .a5e-hacking__empty {
    color: var(--a5e-color-ink-quiet);
  }
</style>
