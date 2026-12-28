<script lang="ts">
  import {
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";
  import { setRowOpen } from "#stores/rowPreferences.svelte.ts";
  import createItem from "#utils/createItem.ts";
  import ListSection from "#view/sheets/shared/list/ListSection.svelte";
  import ListToolbar from "#view/sheets/shared/list/ListToolbar.svelte";
  import { createMatcher, getComparison, getKeptOrder, narrowList } from "#utils/sheets/lists/listTools.ts";
  import { getGroupFoldKey } from "#utils/sheets/lists/foldKeys.ts";
  import BrowseButton from "#view/sheets/shared/list/BrowseButton.svelte";
  import { getListView } from "#stores/sheets/listViews.svelte.ts";
  import QuickSwitch from "#view/sheets/shared/list/QuickSwitch.svelte";
  import { getActionCosts } from "#utils/sheets/rows/getActionCosts.ts";
  import {
    getDegreeName,
    getExertionSpends,
    getLoweredText,
  } from "#utils/sheets/rows/getManeuverDetails.ts";
  import ItemRow from "#view/sheets/shared/rows/SafeItemRow.svelte";
  import { getUsesActionId } from "#utils/sheets/rows/getUsesActionId.ts";
  import RowUses from "#view/sheets/shared/rows/RowUses.svelte";
  import {
    getManeuverFilters,
    getManeuverGroups,
    getManeuverSorts,
    getManeuverTags,
    isOfManeuverKind,
    MANEUVER_KINDS,
    type ManeuverGroup,
  } from "#utils/sheets/lists/getManeuverList.ts";

  function getGroups(): ManeuverGroup[] {
    for (const item of actor.reactive.items) item.reactive.system;
    return getManeuverGroups(actor.reactive);
  }

  function getShownGroups() {
    return groups.flatMap((group) => {
      const items = group.maneuvers.filter((item: any) => isOfManeuverKind(item.reactive, kind));
      const list = narrowList(items, { getChildren: () => [], matcher, compare });

      return list.items.length ? [{ ...group, items: list.items }] : [];
    });
  }

  function getExertion(item: any, actionId: string | null) {
    const doc = item.reactive;
    const source = getUsesActionId(doc, actionId);
    const spends = source ? getExertionSpends(doc, source).join(", ") : "";
    const lowered = source ? getLoweredText(actor.reactive, doc, source) : "";
    const hint = lowered || (spends ? _loc("A5E.maneuversPage.spends", { value: spends }) : "");

    return { spends, hint };
  }

  function getFoldKey(degree: number) {
    return getGroupFoldKey(actor.uuid, "maneuvers", degree);
  }

  async function addToDegree(degree: string) {
    await createItem(actor, "maneuver", degree);
    setRowOpen(getFoldKey(Number(degree)), true);
  }

  async function keepOrder() {
    const lists = groups.map((group) => group.maneuvers);
    await actor.updateEmbeddedDocuments("Item", getKeptOrder(lists, compare));
  }

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();
  let sheetIsLocked = getSheetIsLocked();

  const view = getListView(`${actor.uuid}|maneuvers`);
  const canChange = actor.isOwner && sheet.isEditable;
  const sorts = getManeuverSorts();
  const addOptions = Object.keys(CONFIG.A5E.maneuverDegrees).map((value) => ({
    value,
    label: getDegreeName(Number(value)),
    icon: "fa-solid fa-plus",
  }));
  const kinds = MANEUVER_KINDS.map((id) => ({
    id,
    label: _loc(`A5E.maneuversPage.kinds.${id}`),
  }));

  let kind = $derived(view.quick ?? "all");
  let compare = $derived(getComparison(sorts.find((order) => order.id === view.sort)));
  let sorted = $derived(sorts.some((order) => order.id === view.sort && order.compare));
  let filterGroups = $derived(getManeuverFilters(actor.reactive));
  let matcher = $derived(
    createMatcher({
      groups: filterGroups,
      choices: view.choices,
      search: view.search,
      getName: (item) => item.reactive.name,
      getTags: (item) => getManeuverTags(actor.reactive, item.reactive),
    }),
  );
  let groups = $derived.by(getGroups);
  let shown = $derived.by(getShownGroups);
</script>

{#snippet quickSwitch()}
  <QuickSwitch
    label={_loc("A5E.maneuversPage.which")}
    options={kinds}
    value={kind}
    onChange={(id) => (view.quick = id)}
  />
{/snippet}

{#snippet columns(item: any, actionId: string | null)}
  {@const costs = getActionCosts(item.reactive, actionId)}
  {@const exertion = getExertion(item, actionId)}
  <span class="a5e-maneuvers__cost" data-tooltip={costs.map((c) => c.long).join(", ") || undefined}>
    {#each costs.slice(0, 2) as cost (cost.short)}
      <span>{cost.short}</span>
    {/each}
  </span>

  <span class="a5e-maneuvers__exertion">
    <RowUses {item} {actionId} />
    {#if exertion.spends}
      <span data-tooltip={exertion.hint}>{exertion.spends}</span>
    {/if}
  </span>
{/snippet}

{#snippet headings()}
  <span class="a5e-maneuvers__cost">{_loc("A5E.featuresPage.cost")}</span>
  <span class="a5e-maneuvers__exertion">{_loc("A5E.exertion.title")}</span>
{/snippet}

<div class="a5e-maneuvers">
  <ListToolbar
    {view}
    searchLabel={_loc("A5E.maneuversPage.search")}
    {filterGroups}
    {sorts}
    {quickSwitch}
    onKeepOrder={canChange ? keepOrder : undefined}
    add={canChange
      ? { label: _loc("A5E.maneuversPage.add"), options: addOptions, onAdd: addToDegree }
      : undefined}
    compendium="maneuver"
  />

  <div class="a5e-maneuvers__list" data-sorted={sorted ? "" : undefined}>
    {#if !groups.length}
      <p class="a5e-maneuvers__empty">
        {_loc(canChange ? "A5E.maneuversPage.empty" : "A5E.maneuversPage.emptyView")}
        {#if canChange}
          <BrowseButton tab="maneuver" {view} {filterGroups} />
        {/if}
      </p>
    {:else}
      {#each shown as group (group.degree)}
        {#snippet tools()}
          {#if canChange && !sheetIsLocked()}
            {@const name = getDegreeName(group.degree)}
            {@const label = _loc("A5E.maneuversPage.addTo", { name })}
            <button
              type="button"
              class="a5e-maneuvers__add"
              aria-label={label}
              data-tooltip={label}
              onclick={() => addToDegree(String(group.degree))}
            >
              <i class="fa-solid fa-plus" inert></i>
            </button>
          {/if}
        {/snippet}

        <ListSection
          title={getDegreeName(group.degree)}
          count={group.items.length}
          foldKey={getFoldKey(group.degree)}
          forceOpen={matcher.narrowed}
          columns={headings}
          {tools}
          sortGroup
        >
          {#each group.items as item (item.id)}
            <ItemRow {item} page="maneuvers" {columns} />
          {/each}
        </ListSection>
      {:else}
        <p class="a5e-maneuvers__empty">
          {_loc(
            matcher.narrowed || kind === "all"
              ? "A5E.listTools.noMatch"
              : `A5E.maneuversPage.none.${kind}`,
          )}
        </p>
      {/each}
    {/if}
  </div>
</div>

<style>
  .a5e-maneuvers {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
  }

  /* Gives the five choices a line of their own when the sheet is narrow. */
  @container (max-width: 36rem) {
    .a5e-maneuvers > :global(.a5e-list-toolbar) {
      flex-wrap: wrap;
    }

    .a5e-maneuvers :global(.a5e-quick-switch) {
      flex-basis: 100%;
    }
  }

  .a5e-maneuvers__list {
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

  .a5e-maneuvers__cost {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 4.5rem;
    font-size: var(--a5e-text-xs);
    line-height: 1.1;
    text-align: center;
  }

  .a5e-maneuvers__exertion {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 4.5rem;
  }

  .a5e-maneuvers .a5e-maneuvers__add {
    width: 1.4rem;
    height: 1.4rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--a5e-color-ink-quiet);

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }

    & i {
      margin: 0;
    }
  }

  .a5e-maneuvers__empty {
    color: var(--a5e-color-ink-quiet);
  }
</style>
