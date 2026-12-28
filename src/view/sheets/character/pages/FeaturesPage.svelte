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
  import { getSpends, isUsableFeature } from "#utils/sheets/rows/getFeatureDetails.ts";
  import ItemRow from "#view/sheets/shared/rows/SafeItemRow.svelte";
  import { getUsesActionId } from "#utils/sheets/rows/getUsesActionId.ts";
  import RowUses from "#view/sheets/shared/rows/RowUses.svelte";
  import FeatureHeading from "#view/sheets/character/parts/FeatureHeading.svelte";
  import {
    type FeatureGroup,
    getFeatureFilters,
    getFeatureGroups,
    getFeatureSorts,
    getFeatureTags,
    getGroupName,
    isOfKind,
  } from "#utils/sheets/lists/getFeatureList.ts";

  function getGroups(): FeatureGroup[] {
    for (const item of actor.reactive.items) item.reactive.system;
    return getFeatureGroups(actor.reactive);
  }

  function getShownGroups() {
    return groups.flatMap((group) => {
      const items = group.features.filter((item: any) => isOfKind(item.reactive, kind));
      const list = narrowList(items, { getChildren: () => [], matcher, compare });
      // Lists a group's own item even with no Features, unless the list is narrowed.
      const headed = group.item && !matcher.narrowed && kind === "all";

      return list.items.length || headed ? [{ ...group, items: list.items }] : [];
    });
  }

  function getSpent(item: any, actionId: string | null) {
    const source = getUsesActionId(item.reactive, actionId);
    return source ? getSpends(actor.reactive, item.reactive, source) : [];
  }

  function getFoldKey(group: FeatureGroup) {
    return getGroupFoldKey(actor.uuid, "features", group.id);
  }

  async function addToGroup(group: FeatureGroup) {
    const system = group.type === "class" && group.item?.type === "class"
      ? { classes: group.item.slug }
      : {};

    await createItem(actor, "feature", group.type, system);
    setRowOpen(getFoldKey(group), true);
  }

  async function keepOrder() {
    const lists = groups.map((group) => group.features);
    await actor.updateEmbeddedDocuments("Item", getKeptOrder(lists, compare));
  }

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();
  let sheetIsLocked = getSheetIsLocked();

  const view = getListView(`${actor.uuid}|features`);
  const canChange = actor.isOwner && sheet.isEditable;
  const filterGroups = getFeatureFilters();
  const kinds = ["all", "usable", "passive"].map((id) => ({
    id,
    label: _loc(`A5E.featuresPage.kinds.${id}`),
  }));
  const addOptions = Object.keys(CONFIG.A5E.featureTypes)
    .filter((value) => value !== "driverFeature")
    .map((value) => ({
      value,
      label: _loc((CONFIG.A5E.featureTypes as Record<string, string>)[value]),
      icon: "fa-solid fa-plus",
    }));

  let kind = $derived(view.quick ?? "all");
  let sorts = $derived(getFeatureSorts(actor.reactive));
  let compare = $derived(getComparison(sorts.find((order) => order.id === view.sort)));
  let sorted = $derived(sorts.some((order) => order.id === view.sort && order.compare));
  let matcher = $derived(
    createMatcher({
      groups: filterGroups,
      choices: view.choices,
      search: view.search,
      getName: (item) => item.reactive.name,
      getTags: (item) => getFeatureTags(item.reactive),
    }),
  );
  let groups = $derived.by(getGroups);
  let shown = $derived.by(getShownGroups);
  let empty = $derived(!groups.some((group) => group.item || group.features.length));
</script>

{#snippet quickSwitch()}
  <QuickSwitch
    label={_loc("A5E.featuresPage.which")}
    options={kinds}
    value={kind}
    onChange={(id) => (view.quick = id)}
  />
{/snippet}

{#snippet columns(item: any, actionId: string | null)}
  <!-- Keeps empty cells for passive Features, so their text stops before the columns. -->
  {@const usable = !!actionId || isUsableFeature(item.reactive)}
  {@const costs = usable ? getActionCosts(item.reactive, actionId) : []}
  <span class="a5e-features__cost" data-tooltip={costs.map((cost) => cost.long).join(", ") || undefined}>
    {#each costs.slice(0, 2) as cost (cost.short)}
      <span>{cost.short}</span>
    {/each}
  </span>

  <span class="a5e-features__uses">
    {#if usable}
      <RowUses {item} {actionId} />

      {#each getSpent(item, actionId) as spent (spent)}
        <span class="a5e-features__spends" data-tooltip={_loc("A5E.featuresPage.spends", { value: spent })}>
          {spent}
        </span>
      {/each}
    {/if}
  </span>
{/snippet}

{#snippet headings()}
  <span class="a5e-features__cost">{_loc("A5E.featuresPage.cost")}</span>
  <span class="a5e-features__uses">{_loc("A5E.rows.uses")}</span>
{/snippet}

<div class="a5e-features">
  <ListToolbar
    {view}
    searchLabel={_loc("A5E.featuresPage.search")}
    {filterGroups}
    {sorts}
    {quickSwitch}
    onKeepOrder={canChange ? keepOrder : undefined}
    add={canChange
      ? {
          label: _loc("A5E.featuresPage.add"),
          options: addOptions,
          onAdd: (type) => createItem(actor, "feature", type),
        }
      : undefined}
    compendium="feature"
  />

  <div class="a5e-features__list" data-sorted={sorted ? "" : undefined}>
    {#if empty}
      <p class="a5e-features__empty">
        {_loc(canChange ? "A5E.featuresPage.empty" : "A5E.featuresPage.emptyView")}
        {#if canChange}
          <BrowseButton tab="feature" {view} {filterGroups} />
        {/if}
      </p>
    {:else}
      {#each shown as group (group.id)}
        {#snippet heading()}
          <FeatureHeading
            item={group.item}
            typeLabel={group.type === "class" ? undefined : getGroupName(group.type)}
            onAdd={canChange && !sheetIsLocked() ? () => addToGroup(group) : undefined}
          />
        {/snippet}

        {#snippet tools()}
          {#if canChange && !sheetIsLocked()}
            {@const label = _loc("A5E.featuresPage.addTo", { name: getGroupName(group.type) })}
            <button
              type="button"
              class="a5e-features__add"
              aria-label={label}
              data-tooltip={label}
              onclick={() => addToGroup(group)}
            >
              <i class="fa-solid fa-plus" inert></i>
            </button>
          {/if}
        {/snippet}

        <ListSection
          title={group.item ? group.item.reactive.name : getGroupName(group.type)}
          count={group.items.length}
          foldKey={getFoldKey(group)}
          forceOpen={matcher.narrowed}
          columns={headings}
          heading={group.item ? heading : undefined}
          tools={group.item ? undefined : tools}
          sortGroup
        >
          {#each group.items as item (item.id)}
            <ItemRow {item} page="features" {columns} />
          {/each}
        </ListSection>
      {:else}
        <p class="a5e-features__empty">
          {_loc(
            matcher.narrowed || kind === "all"
              ? "A5E.listTools.noMatch"
              : `A5E.featuresPage.none.${kind}`,
          )}
        </p>
      {/each}
    {/if}
  </div>
</div>

<style>
  .a5e-features {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
  }

  .a5e-features__list {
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

  .a5e-features__cost {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 4.5rem;
    font-size: var(--a5e-text-xs);
    line-height: 1.1;
    text-align: center;
  }

  .a5e-features__uses {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 6rem;
  }

  .a5e-features__spends {
    max-width: 100%;
    overflow: hidden;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
    line-height: 1.1;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .a5e-features .a5e-features__add {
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

  .a5e-features__empty {
    color: var(--a5e-color-ink-quiet);
  }
</style>
