<script lang="ts">
  import { saveInput } from "#utils/view/saveInput.ts";
  import {
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";
  import { setRowOpen } from "#stores/rowPreferences.svelte.ts";
  import createItem from "#utils/createItem.ts";
  import { restoreInteractions } from "#utils/defaultItems.ts";
  import updateDocumentDataFromField from "#utils/updateDocumentDataFromField.ts";
  import AmountInput from "#view/sheets/shared/list/AmountInput.svelte";
  import ListSection from "#view/sheets/shared/list/ListSection.svelte";
  import ListToolbar from "#view/sheets/shared/list/ListToolbar.svelte";
  import { createMatcher, getComparison, getKeptOrder, narrowList } from "#utils/sheets/lists/listTools.ts";
  import { getGroupFoldKey } from "#utils/sheets/lists/foldKeys.ts";
  import BrowseButton from "#view/sheets/shared/list/BrowseButton.svelte";
  import { getListView } from "#stores/sheets/listViews.svelte.ts";
  import QuickSwitch from "#view/sheets/shared/list/QuickSwitch.svelte";
  import { getActivityCosts } from "#utils/sheets/rows/getInteractionDetails.ts";
  import ItemRow from "#view/sheets/shared/rows/SafeItemRow.svelte";
  import RowUses from "#view/sheets/shared/rows/RowUses.svelte";
  import {
    getInteractionFilters,
    getInteractionGroups,
    getInteractionSorts,
    getInteractionTags,
    INTERACTION_TYPES,
    type InteractionGroup,
    type InteractionType,
  } from "#utils/sheets/lists/getInteractionList.ts";

  function getGroups(): InteractionGroup[] {
    for (const item of actor.reactive.items) item.reactive.system;
    return getInteractionGroups(actor.reactive);
  }

  function narrow(items: any[]) {
    return narrowList(items, { getChildren: () => [], matcher, compare }).items;
  }

  function getShownGroups() {
    return groups.flatMap((group) => {
      if (kind !== "all" && kind !== group.type) return [];

      const interactions = narrow(group.interactions);
      const rules = narrow(group.rules);
      const count = interactions.length + rules.length;
      // Keeps Downtime on the page for filled in values, and in edit mode while empty.
      const holdsValues =
        group.type === "downtime" &&
        !matcher.narrowed &&
        (hasValues || (canChange && !sheetIsLocked()));

      return count || holdsValues ? [{ type: group.type, interactions, rules, count }] : [];
    });
  }

  function getGroupName(type: InteractionType) {
    return _loc(`A5E.interactionsPage.groups.${type}`);
  }

  function getFoldKey(type: InteractionType) {
    return getGroupFoldKey(actor.uuid, "interactions", type);
  }

  async function addToGroup(type: InteractionType) {
    await createItem(actor, "interaction", type);
    setRowOpen(getFoldKey(type), true);
  }

  async function restore() {
    const count = await restoreInteractions(actor);

    ui.notifications.info(
      count
        ? _loc("A5E.interactionsPage.restored", { count } as Record<string, any>)
        : _loc("A5E.interactionsPage.allAdded"),
    );
  }

  function onAdd(value: string) {
    if (value === "restore") return restore();
    return addToGroup(value as InteractionType);
  }

  async function keepOrder() {
    const lists = groups.flatMap((group) => [group.interactions, group.rules]);
    await actor.updateEmbeddedDocuments("Item", getKeptOrder(lists, compare));
  }

  function setValue(name: string, value: number | string) {
    return updateDocumentDataFromField(actor, `system.attributes.${name}`, value);
  }

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();
  let sheetIsLocked = getSheetIsLocked();

  const view = getListView(`${actor.uuid}|interactions`);
  const canChange = actor.isOwner && sheet.isEditable;
  const sorts = getInteractionSorts();
  const kinds = ["all", "basicAction", "journey", "downtime"].map((id) => ({
    id,
    label: _loc(`A5E.interactionsPage.kinds.${id}`),
  }));
  const numbers = ["keyKnowledge", "religiousFavors", "projectTime"] as const;
  const typeOptions = INTERACTION_TYPES.map((value) => ({
    value: value as string,
    label: _loc((CONFIG.A5E.interactionTypes as Record<string, string>)[value]),
    icon: "fa-solid fa-plus",
  }));
  const restoreOption = {
    value: "restore",
    label: _loc("A5E.interactionsPage.restore"),
    icon: "fa-solid fa-rotate-left",
  };

  let kind = $derived(view.quick ?? "all");
  let compare = $derived(getComparison(sorts.find((order) => order.id === view.sort)));
  let sorted = $derived(sorts.some((order) => order.id === view.sort && order.compare));
  let filterGroups = $derived(getInteractionFilters(actor.reactive));
  let matcher = $derived(
    createMatcher({
      groups: filterGroups,
      choices: view.choices,
      search: view.search,
      getName: (item) => item.reactive.name,
      getTags: (item) => getInteractionTags(item.reactive),
    }),
  );
  let attributes = $derived(actor.reactive.system.attributes);
  let hasValues = $derived(
    numbers.some((name) => attributes[name]) || !!attributes.projectName,
  );
  let groups = $derived.by(getGroups);
  let shown = $derived.by(getShownGroups);
  let empty = $derived(
    !groups.some((group) => group.interactions.length || group.rules.length),
  );
</script>

{#snippet quickSwitch()}
  <QuickSwitch
    label={_loc("A5E.interactionsPage.which")}
    options={kinds}
    value={kind}
    onChange={(id) => (view.quick = id)}
  />
{/snippet}

{#snippet columns(item: any, actionId: string | null)}
  {@const actions = actionId
    ? [item.reactive.actions.get(actionId)]
    : [...(item.reactive.actions?.values() ?? [])]}

  <span class="a5e-interactions__uses">
    <RowUses {item} {actionId} />
  </span>

  <span class="a5e-interactions__cost">
    {#each getActivityCosts(actions).slice(0, 2) as cost (cost)}
      <span>{cost}</span>
    {/each}
  </span>

  <span class="a5e-interactions__star">
    {#if !actionId}
      {@const favorite = item.reactive.system.favorite}
      {#if actor.isEditable}
        {@const hint = _loc(favorite ? "A5E.rows.unfavorite" : "A5E.rows.favorite")}
        <button
          type="button"
          class="a5e-interactions__favorite"
          aria-label={hint}
          aria-pressed={!!favorite}
          data-tooltip={hint}
          onclick={() => item.toggleFavorite()}
        >
          <i class="{favorite ? 'fa-solid' : 'fa-regular'} fa-star" inert></i>
        </button>
      {:else if favorite}
        <i class="fa-solid fa-star" role="img" aria-label={_loc("A5E.rows.isFavorite")}></i>
      {/if}
    {/if}
  </span>
{/snippet}

{#snippet headings()}
  <span class="a5e-interactions__cost">{_loc("A5E.interactionsPage.cost")}</span>
  <span class="a5e-interactions__star"></span>
{/snippet}

{#snippet values()}
  <li class="a5e-interactions__values" aria-label={_loc("A5E.interactionsPage.downtimeValues")}>
    {#each numbers as name (name)}
      {@const label = _loc(`A5E.interactions.footers.${name}`)}
      <span class="a5e-interactions__value">
        {label}
        {#if canChange}
          <button
            type="button"
            class="a5e-interactions__step"
            aria-label="{label} -1"
            disabled={!attributes[name]}
            onclick={() => setValue(name, Math.max(0, (attributes[name] ?? 0) - 1))}
          >
            <i class="fa-solid fa-minus" inert></i>
          </button>
        {/if}
        <AmountInput
          {label}
          value={attributes[name] ?? 0}
          disabled={!canChange}
          onChange={(value) => setValue(name, Math.max(0, value))}
        />
        {#if canChange}
          <button
            type="button"
            class="a5e-interactions__step"
            aria-label="{label} +1"
            onclick={() => setValue(name, (attributes[name] ?? 0) + 1)}
          >
            <i class="fa-solid fa-plus" inert></i>
          </button>
        {/if}
      </span>
    {/each}

    <label class="a5e-interactions__value a5e-interactions__value--project">
      {_loc("A5E.interactions.footers.projectName")}
      <input
        type="text"
        value={attributes.projectName}
        disabled={!canChange}
        onchange={({ currentTarget }) =>
          saveInput(
            currentTarget,
            currentTarget.value.trim(),
            () => setValue("projectName", currentTarget.value),
            () => actor.system.attributes.projectName,
          )}
      />
    </label>
  </li>
{/snippet}

{#snippet row(item: any)}
  <ItemRow {item} page="interactions" {columns} hasFavoriteMark={false} foldsActions />
{/snippet}

{#snippet restoreButton()}
  <button type="button" class="a5e-interactions__restore" onclick={restore}>
    <i class="fa-solid fa-rotate-left" inert></i>
    {_loc("A5E.interactionsPage.restore")}
  </button>
{/snippet}

<div class="a5e-interactions">
  <ListToolbar
    {view}
    searchLabel={_loc("A5E.interactionsPage.search")}
    {filterGroups}
    {sorts}
    {quickSwitch}
    onKeepOrder={canChange ? keepOrder : undefined}
    add={canChange
      ? {
          label: _loc("A5E.interactionsPage.add"),
          options: sheetIsLocked() ? typeOptions : [...typeOptions, restoreOption],
          onAdd,
        }
      : undefined}
    compendium="interaction"
  />

  <div class="a5e-interactions__list" data-sorted={sorted ? "" : undefined}>
    {#each shown as group (group.type)}
      {#snippet tools()}
        {#if canChange && !sheetIsLocked()}
          {@const label = _loc("A5E.interactionsPage.addTo", { name: getGroupName(group.type) })}
          <button
            type="button"
            class="a5e-interactions__add"
            aria-label={label}
            data-tooltip={label}
            onclick={() => addToGroup(group.type)}
          >
            <i class="fa-solid fa-plus" inert></i>
          </button>
        {/if}
      {/snippet}

      <ListSection
        title={getGroupName(group.type)}
        count={group.count}
        foldKey={getFoldKey(group.type)}
        forceOpen={matcher.narrowed}
        columns={headings}
        {tools}
        sortGroup
      >
        {#if group.type === "downtime" && !matcher.narrowed}
          {@render values()}
        {/if}

        {#each group.interactions as item (item.id)}
          {@render row(item)}
        {/each}

        {#if group.rules.length}
          <li class="a5e-interactions__rules">{_loc("A5E.interactionsPage.rules")}</li>
          {#each group.rules as item (item.id)}
            {@render row(item)}
          {/each}
        {/if}
      </ListSection>
    {:else}
      {#if !empty}
        <p class="a5e-interactions__empty">
          {_loc(
            matcher.narrowed || kind === "all"
              ? "A5E.interactionsPage.noMatch"
              : `A5E.interactionsPage.none.${kind}`,
          )}
        </p>
      {/if}
    {/each}

    {#if empty}
      <div class="a5e-interactions__empty">
        <p>{_loc(canChange ? "A5E.interactionsPage.empty" : "A5E.interactionsPage.emptyView")}</p>
        {#if canChange}
          {@render restoreButton()}
          <BrowseButton tab="interaction" {view} {filterGroups} />
        {/if}
      </div>
    {/if}
  </div>
</div>

<style>
  .a5e-interactions {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
  }

  .a5e-interactions__list {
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

  .a5e-interactions__uses {
    display: flex;
    justify-content: center;

  }

  /* Keeps room for uses on all rows once one has them, so no text runs under them. */
  .a5e-interactions:has(:global(.a5e-row-uses)) .a5e-interactions__uses {
    width: 4.5rem;
  }

  .a5e-interactions__cost {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 4.5rem;
    font-size: var(--a5e-text-xs);
    line-height: 1.1;
    text-align: center;
  }

  .a5e-interactions__star {
    display: flex;
    justify-content: center;
    width: 1.75rem;
    color: var(--a5e-color-ink-quiet);
  }

  .a5e-interactions .a5e-interactions__favorite,
  .a5e-interactions .a5e-interactions__step,
  .a5e-interactions .a5e-interactions__add {
    width: 1.4rem;
    height: 1.4rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--a5e-color-ink-quiet);

    &:hover:not(:disabled) {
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

  /* Shows the stars of favorites only, until a row is pointed at or reached by keyboard. */
  .a5e-interactions .a5e-interactions__favorite[aria-pressed="false"] {
    opacity: 0;
  }

  .a5e-interactions :global(.a5e-item-row__line:hover .a5e-interactions__favorite),
  .a5e-interactions :global(.a5e-item-row__line:focus-within .a5e-interactions__favorite) {
    opacity: 1;
  }

  .a5e-interactions__values {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1rem;
    align-items: center;
    margin: 0;
    padding: 0.4rem 0.5rem;
    border-bottom: 1px solid var(--a5e-color-line);
    font-size: var(--a5e-text-sm);
    list-style: none;
  }

  .a5e-interactions__value {
    display: inline-flex;
    gap: 0.25rem;
    align-items: center;

    &.a5e-interactions__value--project {
      flex: 1;
      min-width: 14rem;
    }

    & input[type="text"] {
      flex: 1;
      min-width: 0;
      height: 1.5rem;
      border: 1px solid var(--a5e-color-edge);
      border-radius: 3px;
      background: var(--a5e-color-well);
      color: var(--a5e-color-ink-strong);
      font-size: var(--a5e-text-sm);

      &:disabled {
        border-color: transparent;
        background: transparent;
      }
    }
  }

  .a5e-interactions__rules {
    margin: 0;
    padding: 0.35rem 0.5rem 0.1rem;
    border-bottom: 1px solid var(--a5e-color-edge);
    color: var(--a5e-color-brass);
    font-size: var(--a5e-text-xs);
    list-style: none;
  }

  .a5e-interactions__empty {
    color: var(--a5e-color-ink-quiet);
  }

  .a5e-interactions .a5e-interactions__restore {
    display: inline-flex;
    gap: 0.35rem;
    align-items: center;
    width: auto;
    height: 1.7rem;
    padding: 0 0.6rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-size: var(--a5e-text-sm);

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }
</style>
