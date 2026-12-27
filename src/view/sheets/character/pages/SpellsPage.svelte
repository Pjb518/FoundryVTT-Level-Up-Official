<!--
  @component
  Lists a creature's spells by level, one book or all of them, with slots in the headings.
-->
<script lang="ts">
  import { getContext } from "svelte";
  import { actorSheetTempSettings } from "#stores/ActorSheetTempSettingsStore.svelte.ts";
  import { setRowOpen } from "#stores/rowPreferences.svelte.ts";
  import createItem from "#utils/createItem.ts";
  import { getUsualCost, isSameCost, type BookCostConfig } from "#utils/spellCost.ts";
  import ListSection from "../../list/ListSection.svelte";
  import ListToolbar from "../../list/ListToolbar.svelte";
  import {
    createMatcher,
    getComparison,
    getKeptOrder,
    narrowList,
    type SortOrder,
  } from "../../list/listTools.ts";
  import { getGroupFoldKey } from "../../list/foldKeys.ts";
  import BrowseButton from "../../list/BrowseButton.svelte";
  import { getListView } from "../../list/listViews.svelte.ts";
  import QuickSwitch from "../../list/QuickSwitch.svelte";
  import { getActionCosts } from "../../rows/getActionCosts.ts";
  import { getRowData } from "../../rows/getRowData.ts";
  import { getCostText, getRowSpellCost } from "../../rows/getRowSpellCost.ts";
  import ItemRow from "../../rows/ItemRow.svelte";
  import RowUses from "../../rows/RowUses.svelte";
  import { getSpellFilters } from "./getSpellFilters.ts";
  import {
    getBookOfSpell,
    getOfferedFilters,
    getSpellComparisons,
    getSpellGroups,
    getSpellState,
    getSpellTags,
    getSpellsInBook,
    getStateUpdate,
    isCastable,
    isReadySpell,
    type SpellGroup,
  } from "./getSpellList.ts";
  import SpellBookStrip from "./SpellBookStrip.svelte";
  import SpellSlots from "./SpellSlots.svelte";
  import { getOpenSpellBook, getSpellBooks } from "./spellBooks.ts";

  /** Gets the cost the open book's headings show for a level. "All" leaves it to the rows. */
  function getHeadingCost(level: number) {
    const book = books.find((book) => book.id === open);
    if (open === "all" || !book) return null;

    return getUsualCost(level, book.config as BookCostConfig, CONFIG.A5E.spellLevelCost);
  }

  /** Gets what stands where a row's uses go, when it has none. */
  function getRowCostText(item: any, actionId: string | null): string {
    const { level, atWill } = item.reactive.system;
    if (atWill && level > 0) return _loc("A5E.spellsPage.atWill");

    const cost = getRowSpellCost(actor.reactive, item.reactive, actionId);
    if (!cost) return "";

    const heading = getHeadingCost(level);
    // Leaves a slot unsaid, unless the heading shows something else.
    if (cost.kind === "slot") {
      return heading && heading.kind !== "slot" ? getCostText(cost) : "";
    }

    return heading && isSameCost(cost, heading) ? "" : getCostText(cost);
  }

  function getSpells(): any[] {
    const spells = [...actor.reactive.items].filter((item: any) => item.type === "spell");
    for (const item of spells) item.reactive.system;
    return spells;
  }

  function getGroups(spells: any[]): SpellGroup[] {
    const slots = actor.reactive.system.spellResources.slots;
    const slotLevels = usesSlots
      ? Object.keys(slots)
          .filter((level) => slots[level].max > 0)
          .map(Number)
      : [];

    return getSpellGroups(spells, { slotLevels, everyLevel: editing });
  }

  function getTags(): Map<string, string[]> {
    return new Map(
      listed.map((item: any) => {
        const castable = isCastable((actionId) =>
          getRowData(actor.reactive, item.reactive, actionId),
        );

        return [item.id, getSpellTags(item.reactive, { castable })];
      }),
    );
  }

  function getShownGroups() {
    const switched =
      quick === "prepared"
        ? getGroups(listed.filter((item: any) => isReadySpell(item.reactive)))
        : groups;

    return switched.flatMap((group) => {
      const list = narrowList(group.spells, { getChildren: () => [], matcher, compare });
      if (matcher.narrowed && !list.items.length) return [];

      return [{ ...group, items: list.items }];
    });
  }

  function getLevelName(level: number) {
    return level ? _loc(CONFIG.A5E.spellLevels[level]) : _loc("A5E.spellsPage.cantrips");
  }

  function getBookName(item: any) {
    const id = getBookOfSpell(item.reactive, bookIds);
    return books.find((book) => book.id === id)?.name ?? "";
  }

  function getSorts(): SortOrder[] {
    const byName = (a: any, b: any) => a.name.localeCompare(b.name);

    return [
      { id: "mine", label: _loc("A5E.listTools.myOrder"), icon: "fa-solid fa-grip-lines" },
      {
        id: "name",
        label: _loc("A5E.listTools.nameAscending"),
        icon: "fa-solid fa-arrow-down-a-z",
        compare: byName,
      },
      {
        id: "nameDescending",
        label: _loc("A5E.listTools.nameDescending"),
        icon: "fa-solid fa-arrow-up-z-a",
        compare: (a, b) => byName(b, a),
      },
      {
        id: "school",
        label: _loc("A5E.spellsPage.sorts.school"),
        icon: "fa-solid fa-hat-wizard",
        compare: comparisons.school,
      },
      {
        id: "time",
        label: _loc("A5E.spellsPage.sorts.time"),
        icon: "fa-solid fa-clock",
        compare: comparisons.time,
      },
      {
        id: "prepared",
        label: _loc("A5E.spellsPage.sorts.prepared"),
        icon: "fa-solid fa-book",
        compare: comparisons.prepared,
      },
    ];
  }

  function getFoldKey(level: number) {
    return getGroupFoldKey(actor.uuid, "spells", level);
  }

  async function addSpell(level: string) {
    // Stops here, as a spell can't be made without a book.
    const spellBook =
      (open === "all" ? actor.spellBooks.default?._id : open) ?? (await actor.spellBooks.add({}));

    actorSheetTempSettings[actor.uuid].currentSpellBook = spellBook;
    await createItem(actor, "spell", level, { spellBook });
    setRowOpen(getFoldKey(Number(level)), true);
  }

  async function keepOrder() {
    const lists = groups.map((group) => group.spells);
    await actor.updateEmbeddedDocuments("Item", getKeptOrder(lists, compare));
  }

  let actor: any = getContext("actor");
  let sheet: any = getContext("sheet");
  let sheetIsLocked: () => boolean = getContext("sheetIsLocked");

  const canChange = actor.isOwner && sheet.isEditable;
  const comparisons = getSpellComparisons((school) => {
    const schools: Record<string, string> = CONFIG.A5E.spellSchools.primary;
    return school ? _loc(schools[school] ?? school) : "";
  });
  const sorts = getSorts();
  const filters = getSpellFilters();
  const quickOptions = ["all", "prepared"].map((id) => ({
    id,
    label: _loc(`A5E.spellsPage.kinds.${id}`),
  }));
  const addOptions = Object.entries(CONFIG.A5E.spellLevels).map(([value, label]) => ({
    value,
    label: _loc(label as string),
    icon: "fa-solid fa-plus",
  }));

  let editing = $derived(canChange && !sheetIsLocked());
  let books = $derived(getSpellBooks(actor));
  let bookIds = $derived(books.map((book) => book.id));
  let open = $derived(getOpenSpellBook(actor, books));
  // Keeps search, filters and sorting apart for every book and "All".
  let view = $derived(getListView(`${actor.uuid}|spells|${open}`));
  let quick = $derived(view.quick ?? "all");
  let usesSlots = $derived(
    !books.length ||
      books.some((book) => (open === "all" || book.id === open) && book.config.showSpellSlots),
  );
  let compare = $derived(getComparison(sorts.find((order) => order.id === view.sort)));
  let sorted = $derived(sorts.some((order) => order.id === view.sort && order.compare));
  let listed = $derived(getSpellsInBook(getSpells(), bookIds, open));
  let tags = $derived.by(getTags);
  let filterGroups = $derived(getOfferedFilters(filters, [...tags.values()], view.choices));
  let matcher = $derived(
    createMatcher({
      groups: filterGroups,
      choices: view.choices,
      search: view.search,
      getName: (item) => item.reactive.name,
      getTags: (item) => tags.get(item.id) ?? [],
    }),
  );
  let groups = $derived(getGroups(listed));
  let shown = $derived.by(getShownGroups);
  let hasUses = $derived(
    listed.some((item: any) => {
      const ids: string[] = [...(item.reactive.actions?.keys() ?? [])];

      return (
        item.reactive.system.uses?.max ||
        [null, ...ids].some((id) => getRowCostText(item, id))
      );
    }),
  );
  let leadFact = $derived(open === "all" ? getBookName : undefined);
</script>

{#snippet quickSwitch()}
  <QuickSwitch
    label={_loc("A5E.spellsPage.which")}
    options={quickOptions}
    value={quick}
    onChange={(id) => (view.quick = id)}
  />
{/snippet}

{#snippet columns(item: any, actionId: string | null)}
  {@const costs = getActionCosts(item.reactive, actionId)}
  <span class="a5e-spells__time" data-tooltip={costs.map((c) => c.long).join(", ") || undefined}>
    {#each costs.slice(0, 2) as cost (cost.short)}
      <span>{cost.short}</span>
    {/each}
  </span>

  {#if hasUses}
    <span class="a5e-spells__uses">
      {#if !actionId && item.reactive.system.uses?.max}
        <RowUses {item} />
      {:else}
        {getRowCostText(item, actionId)}
      {/if}
    </span>
  {/if}

  <span class="a5e-spells__ready">
    {#if !actionId}
      {@const state = getSpellState(item.reactive)}
      {@const name = item.reactive.name}
      {#if state === "always" || state === "innate"}
        {@const hint = _loc(`A5E.spellsPage.states.${state}`)}
        <i
          class="fa-solid {state === 'innate' ? 'fa-hand-sparkles' : 'fa-book-sparkles'}"
          role="img"
          aria-label={hint}
          data-tooltip={hint}
        ></i>
      {:else if item.reactive.system.level > 0}
        {@const prepared = state === "prepared"}
        {@const hint = _loc(prepared ? "A5E.spellsPage.unprepare" : "A5E.spellsPage.prepare", {
          name,
        })}
        <button
          type="button"
          class="a5e-spells__book"
          class:a5e-spells__book--prepared={prepared}
          aria-label={hint}
          aria-pressed={prepared}
          data-tooltip={hint}
          data-tooltip-direction="UP"
          disabled={!canChange}
          onclick={() => item.update(getStateUpdate(prepared ? "unprepared" : "prepared"))}
        >
          <i class="{prepared ? 'fa-solid' : 'fa-regular'} fa-book" inert></i>
        </button>
      {/if}
    {/if}
  </span>
{/snippet}

{#snippet headings()}
  <span class="a5e-spells__time">{_loc("A5E.spellsPage.time")}</span>
  {#if hasUses}
    <span class="a5e-spells__uses">{_loc("A5E.spellsPage.uses")}</span>
  {/if}
  <span class="a5e-spells__ready"></span>
{/snippet}

<div class="a5e-spells">
  {#if books.length > 1 || editing}
    <SpellBookStrip {books} {open} {editing} />
  {/if}

  <ListToolbar
    {view}
    searchLabel={_loc("A5E.spellsPage.search")}
    {filterGroups}
    {sorts}
    {quickSwitch}
    onKeepOrder={canChange ? keepOrder : undefined}
    add={canChange
      ? { label: _loc("A5E.spellsPage.add"), options: addOptions, onAdd: addSpell }
      : undefined}
    compendium="spell"
  />

  <div class="a5e-spells__list" data-sorted={sorted ? "" : undefined}>
    {#if !groups.length}
      <p class="a5e-spells__empty">
        {_loc(canChange ? "A5E.spellsPage.empty" : "A5E.spellsPage.emptyView")}
        {#if canChange}
          <BrowseButton tab="spell" {view} {filterGroups} />
        {/if}
      </p>
    {:else}
      {#each shown as group (group.level)}
        {@const name = getLevelName(group.level)}

        {#snippet heading()}
          <h3>{name}</h3>
          {#if group.level && usesSlots}
            <SpellSlots level={group.level} {name} {editing} />
          {:else}
            {@const cost = getHeadingCost(group.level)}
            {#if cost && cost.kind !== "slot"}
              <span class="a5e-spells__cost">{getCostText(cost)}</span>
            {/if}
          {/if}
        {/snippet}

        {#snippet tools()}
          {#if editing}
            {@const label = _loc("A5E.spellsPage.addTo", { name })}
            <button
              type="button"
              class="a5e-spells__add"
              aria-label={label}
              data-tooltip={label}
              onclick={() => addSpell(String(group.level))}
            >
              <i class="fa-solid fa-plus" inert></i>
            </button>
          {/if}
        {/snippet}

        <ListSection
          title={name}
          count={group.items.length}
          foldKey={getFoldKey(group.level)}
          forceOpen={matcher.narrowed}
          columns={headings}
          {heading}
          {tools}
          sortGroup
        >
          {#each group.items as item (item.id)}
            <ItemRow {item} page="spells" {columns} getLeadFact={leadFact} />
          {/each}
        </ListSection>
      {:else}
        <p class="a5e-spells__empty">
          {_loc(matcher.narrowed ? "A5E.listTools.noMatch" : "A5E.spellsPage.nonePrepared")}
        </p>
      {/each}
    {/if}
  </div>
</div>

<style>
  .a5e-spells {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
  }

  .a5e-spells__list {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
    overflow-y: auto;

    & > :global(*) {
      flex: none;
    }

    & h3 {
      margin: 0;
      border: 0;
      color: var(--a5e-color-brass);
      font-family: var(--a5e-font-family-display);
      font-size: 1.3rem;
      line-height: 1.1;
      white-space: nowrap;
    }
  }

  .a5e-spells__time {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 4rem;
    font-size: var(--a5e-text-xs);
    line-height: 1.1;
    text-align: center;
  }

  .a5e-spells__uses {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 4.5rem;
    font-size: var(--a5e-text-xs);
  }

  .a5e-spells__cost {
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-sm);
  }

  .a5e-spells__ready {
    display: grid;
    place-items: center;
    width: 1.8rem;

    & i {
      margin: 0;
    }
  }

  .a5e-spells .a5e-spells__book,
  .a5e-spells .a5e-spells__add {
    display: grid;
    place-items: center;
    width: 1.45rem;
    height: 1.45rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    background: transparent;
    color: var(--a5e-color-ink-quiet);

    &:hover:not(:disabled) {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
    }

    & i {
      margin: 0;
    }
  }

  .a5e-spells .a5e-spells__add {
    border: 0;
  }

  .a5e-spells .a5e-spells__book {
    border: 1px dashed var(--a5e-color-edge);
    border-radius: 4px;

    &:disabled {
      cursor: default;
      opacity: 1;
    }

    &.a5e-spells__book--prepared {
      border-style: solid;
      color: var(--a5e-color-ink-strong);
    }
  }

  .a5e-spells__empty {
    color: var(--a5e-color-ink-quiet);
  }
</style>
