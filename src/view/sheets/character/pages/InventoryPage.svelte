<script lang="ts">
  import {
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";
  import createItem from "#utils/createItem.ts";
  import { groupItemsByType } from "#utils/view/groupItemsByType.ts";
  import { aimDrop, getContainerCompare, type DropAim } from "#utils/sheets/inventory/containers.ts";
  import { getStackWeight } from "#utils/sheets/inventory/getStackWeight.ts";
  import InventoryStrip from "#view/sheets/shared/inventory/InventoryStrip.svelte";
  import ListSection from "#view/sheets/shared/list/ListSection.svelte";
  import ListToolbar from "#view/sheets/shared/list/ListToolbar.svelte";
  import { createMatcher, getComparison, getKeptOrder, narrowList } from "#utils/sheets/lists/listTools.ts";
  import { getGroupFoldKey } from "#utils/sheets/lists/foldKeys.ts";
  import BrowseButton from "#view/sheets/shared/list/BrowseButton.svelte";
  import { getListView } from "#stores/sheets/listViews.svelte.ts";
  import ItemRow from "#view/sheets/shared/rows/SafeItemRow.svelte";
  import RowStates from "#view/sheets/shared/rows/RowStates.svelte";
  import RowUses from "#view/sheets/shared/rows/RowUses.svelte";
  import {
    getInventoryFilters,
    getInventorySorts,
    getInventoryTags,
  } from "#utils/sheets/lists/getInventoryList.ts";

  function getObjects() {
    return [...actor.reactive.items]
      .filter((item: any) => item.type === "object")
      .filter((item: any) => !item.reactive.system.hidden || !sheetIsLocked());
  }

  function getContents(container: any) {
    return objects.filter((item: any) => item.system.containerId === container.uuid);
  }

  /** Gets the Objects in no container, or in one that is gone, by type. */
  function getGroups(all: any[]): [string, any[]][] {
    const uuids = new Set([...actor.reactive.items].map((item: any) => item.uuid));
    const loose = all.filter((item: any) => !uuids.has(item.system.containerId));

    return (Object.entries(groupItemsByType(loose, "objectType")) as [string, any[]][]).filter(
      ([, items]) => items.length,
    );
  }

  function getHeading(type: string) {
    const { objectTypes, objectTypesPlural } = CONFIG.A5E;
    return _loc(objectTypesPlural[type] ?? objectTypes[type] ?? "A5E.Uncategorized");
  }

  function getWeight(item: any) {
    actor.reactive;
    item.reactive.system;
    return getStackWeight(item);
  }

  function getShownGroups() {
    return groups.flatMap(([type, items]) => {
      const list = narrowList(items, {
        getChildren: getContents,
        matcher,
        compare,
        getCompare: (container) => getContainerCompare(container.reactive),
      });
      return list.items.length ? [{ type, ...list }] : [];
    });
  }

  /** Saves the sorting inside each group and container. */
  async function keepOrder() {
    // Keeps the own order of a container that has one.
    const containers = objects.filter(
      (item: any) => item.system.objectType === "container" && !getContainerCompare(item),
    );
    const lists = [...groups.map(([, items]) => items), ...containers.map(getContents)];

    await actor.updateEmbeddedDocuments("Item", getKeptOrder(lists, compare));
  }

  function clearAim() {
    aimed?.element.removeAttribute("data-drop");
    aimed = null;
  }

  function onDragStart(event: DragEvent) {
    const row = (event.target as HTMLElement).closest<HTMLElement>("[data-item-id]");
    // Skips Action rows, which are not the Object itself.
    dragged = row?.dataset.actionId ? null : (row?.dataset.itemId ?? null);
  }

  /** Marks where a drop would land. */
  function onDragOver(event: DragEvent) {
    clearAim();
    if (!canChange) return;

    aimed = aimDrop(event, actor, dragged ? actor.items.get(dragged) : null);
    aimed?.element.setAttribute("data-drop", aimed.kind);
  }

  function onDragLeave(event: DragEvent) {
    const list = event.currentTarget as HTMLElement;
    if (!list.contains(event.relatedTarget as Node | null)) clearAim();
  }

  /** Leaves the drop itself to the sheet. */
  function onDragDone() {
    clearAim();
    dragged = null;
  }

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();
  let sheetIsLocked = getSheetIsLocked();

  const view = getListView(`${actor.uuid}|inventory`);
  const canChange = actor.isOwner && sheet.isEditable;
  const addOptions = Object.entries<string>(CONFIG.A5E.objectTypes).map(([value, label]) => ({
    value,
    label: _loc(label),
    icon: "fa-solid fa-plus",
  }));

  let dragged: string | null = null;
  let aimed: DropAim | null = null;

  let showWeight = $derived(actor.reactive.flags?.a5e?.trackInventoryWeight ?? true);
  let filterGroups = $derived(getInventoryFilters({ editing: !sheetIsLocked() }));
  let sorts = $derived(getInventorySorts({ showWeight }));
  let compare = $derived(getComparison(sorts.find((order) => order.id === view.sort)));
  let sorted = $derived(sorts.some((order) => order.id === view.sort && order.compare));
  let matcher = $derived(
    createMatcher({
      groups: filterGroups,
      choices: view.choices,
      search: view.search,
      getName: (item) => item.reactive.name,
      getTags: (item) => getInventoryTags(item.reactive),
    }),
  );
  let objects = $derived.by(getObjects);
  let groups = $derived(getGroups(objects));
  let shown = $derived.by(getShownGroups);
</script>

{#snippet columns(item: any, actionId: string | null)}
  <span class="a5e-inventory__states">
    {#if !actionId}
      <RowStates {item} />
    {/if}
  </span>

  <span class="a5e-inventory__uses">
    <RowUses {item} {actionId} />
  </span>

  {#if showWeight}
    <span class="a5e-inventory__weight">{actionId ? "" : getWeight(item) || ""}</span>
  {/if}
{/snippet}

{#snippet headings()}
  <span class="a5e-inventory__states"></span>
  <span class="a5e-inventory__uses">{_loc("A5E.rows.uses")}</span>
  {#if showWeight}
    <span class="a5e-inventory__weight">{_loc("A5E.rows.weight")}</span>
  {/if}
{/snippet}

<div class="a5e-inventory">
  <InventoryStrip {actor} isLocked={sheetIsLocked()} {canChange} />

  <ListToolbar
    {view}
    searchLabel={_loc("A5E.listTools.searchInventory")}
    {filterGroups}
    {sorts}
    onKeepOrder={canChange ? keepOrder : undefined}
    add={canChange
      ? {
          label: _loc("A5E.listTools.addItem"),
          options: addOptions,
          onAdd: (type) => createItem(actor, "object", type),
        }
      : undefined}
    compendium="object"
  />

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="a5e-inventory__list"
    data-sorted={sorted ? "" : undefined}
    ondragstartcapture={onDragStart}
    ondragover={onDragOver}
    ondragleave={onDragLeave}
    ondragend={onDragDone}
    ondrop={onDragDone}
  >
    {#each shown as group (group.type)}
      <ListSection
        title={getHeading(group.type)}
        count={group.items.length}
        foldKey={getGroupFoldKey(actor.uuid, "inventory", group.type)}
        forceOpen={matcher.narrowed}
        columns={headings}
      >
        {#each group.items as item (item.id)}
          <ItemRow
            {item}
            page="inventory"
            {columns}
            hasStateColumn
            foldsActions
            contents={group.contents.get(item)}
            getContents={(child) => group.contents.get(child) ?? []}
            opensContents={(row) => group.opened.has(row)}
          />
        {/each}
      </ListSection>
    {:else}
      <p class="a5e-inventory__empty">
        {#if objects.length}
          {_loc("A5E.listTools.noMatch")}
        {:else}
          {_loc(actor.isOwner ? "A5E.rows.emptyInventory" : "A5E.rows.emptyInventoryView")}
          {#if canChange}
            <BrowseButton tab="object" {view} {filterGroups} />
          {/if}
        {/if}
      </p>
    {/each}
  </div>
</div>

<style>
  .a5e-inventory {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
  }

  .a5e-inventory__list {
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

  /* Draws the drop line, set while something is dragged over the list. */
  .a5e-inventory__list :global([data-drop]) {
    position: relative;
  }

  .a5e-inventory__list :global(:is([data-drop="into"], [data-drop="out"])) {
    outline: 2px solid var(--a5e-color-unlocked);
    outline-offset: -2px;
  }

  .a5e-inventory__list :global(:is([data-drop="before"], [data-drop="after"])::after) {
    position: absolute;
    z-index: 1;
    right: 0;
    left: 0;
    height: 3px;
    background: var(--a5e-color-unlocked);
    content: "";
    pointer-events: none;
  }

  .a5e-inventory__list :global([data-drop="before"]::after) {
    top: -2px;
  }

  .a5e-inventory__list :global([data-drop="after"]::after) {
    bottom: -2px;
  }

  .a5e-inventory__states {
    width: 3.5rem;
  }

  .a5e-inventory__uses {
    display: flex;
    justify-content: center;
    width: 6rem;
  }

  .a5e-inventory__weight {
    width: 3.25rem;
    text-align: center;
  }

  .a5e-inventory__empty {
    color: var(--a5e-color-ink-quiet);
  }
</style>
