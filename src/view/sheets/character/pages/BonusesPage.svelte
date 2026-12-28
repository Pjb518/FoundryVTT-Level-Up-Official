<script lang="ts">
  import {
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";
  import { setRowOpen } from "#stores/rowPreferences.svelte.ts";
  import { watchEffects } from "#utils/sheets/effects/watchEffects.ts";
  import ListSection from "#view/sheets/shared/list/ListSection.svelte";
  import ListToolbar from "#view/sheets/shared/list/ListToolbar.svelte";
  import {
    createMatcher,
    type FilterGroup,
    getComparison,
    narrowList,
    getNameSorts,
  } from "#utils/sheets/lists/listTools.ts";
  import { getGroupFoldKey } from "#utils/sheets/lists/foldKeys.ts";
  import { getListView } from "#stores/sheets/listViews.svelte.ts";
  import { revealSource } from "#utils/sheets/character/reveal.ts";
  import BonusRow from "#view/sheets/character/parts/BonusRow.svelte";
  import { getBonusFunctions } from "#utils/sheets/bonuses/getBonusFunctions.ts";
  import {
    type Bonus,
    type BonusGroup,
    getBonusGroups,
    getSortUpdates,
    moveBonus,
  } from "#utils/sheets/bonuses/getBonusList.ts";
  import { getConditions, getReach } from "#utils/sheets/bonuses/getBonusText.ts";
  import SaveDCs from "#view/sheets/character/parts/SaveDCs.svelte";

  function getGroups(): BonusGroup[] {
    watchEffects();
    actor.reactive.system;
    for (const item of actor.reactive.items) item.reactive.system;
    return getBonusGroups(actor.reactive);
  }

  function getGroupName(type: string) {
    return _loc(`A5E.bonusesPage.groups.${type}`);
  }

  /** Builds the second line: damage type, what it applies to, conditions and source. */
  function getLine(bonus: Bonus) {
    const { type, data, effect, item } = bonus;
    const reach = getReach(type, data);
    const damage = CONFIG.A5E.damageTypes[data.damageType];

    let source = "";
    if (effect) source = _loc("A5E.bonusesPage.fromEffect", { name: effect.name });
    else if (item) source = _loc("A5E.bonusesPage.from", { name: item.name });

    const before = [
      type === "damage" && damage
        ? _loc("A5E.bonusesPage.damage", { type: _loc(damage) })
        : "",
      type === "healing" && data.healingType === "temporaryHealing"
        ? _loc("A5E.bonusesPage.temporaryHealing")
        : "",
    ];
    const after = [...getConditions(type, data), source];
    const join = (text: string) => [...before, text, ...after].filter(Boolean).join(" · ");

    return { short: join(reach.short), full: join(reach.full) };
  }

  function getTags(bonus: Bonus): string[] {
    const source = bonus.fromEffect ? "effect" : bonus.item ? "item" : "hand";
    const tags = [`type:${bonus.type}`, `source:${source}`];

    if (bonus.type !== "exertion" && bonus.data.default === false) tags.push("other:optional");
    if (!String(bonus.data.formula ?? "").trim() && bonus.data.unit !== "unlimited") {
      tags.push("other:noFormula");
    }

    return tags;
  }

  /** Offers only the filters that some Bonus matches. */
  function getFilterGroups(): FilterGroup[] {
    const present = new Set(groups.flatMap((group) => group.bonuses.flatMap(getTags)));
    const filters = (key: string) => _loc(`A5E.bonusesPage.filters.${key}`);
    const options = (prefix: string, keys: string[], label: (key: string) => string) =>
      keys
        .filter((key) => present.has(`${prefix}:${key}`))
        .map((key) => ({ key: `${prefix}:${key}`, label: label(key) }));

    return [
      {
        id: "type",
        label: filters("type"),
        options: options("type", Object.keys(CONFIG.A5E.bonusTypes), getGroupName),
      },
      {
        id: "source",
        label: filters("source"),
        options: options("source", ["item", "effect", "hand"], filters),
      },
      {
        id: "other",
        label: filters("other"),
        options: options("other", ["optional", "noFormula"], filters),
      },
    ].filter((group) => group.options.length);
  }

  async function add(type: string) {
    const id = await actor.addBonus(type);
    if (!id) return;

    // Unfolds and clears the list, so the new row isn't hidden.
    view.search = "";
    view.choices = {};
    await setRowOpen(getFoldKey(type), true);
    actor.configureBonus(id, type);
  }

  function getFoldKey(type: string) {
    return getGroupFoldKey(actor.uuid, "bonuses", type);
  }

  async function keepOrder() {
    await actor.update(
      Object.assign(
        {},
        ...groups.map((group) =>
          getSortUpdates(group.type, [...group.bonuses].sort(compare)),
        ),
      ),
    );
  }

  function onDragStart(event: DragEvent, bonus: Bonus) {
    // Keeps the sheet from reading this as a dragged document.
    event.stopPropagation();
    event.dataTransfer?.setData("text/plain", "");
    dragged = bonus;
  }

  function onDragOver(event: DragEvent, bonus: Bonus) {
    if (!dragged || dragged.type !== bonus.type || bonus.fromEffect || dragged.id === bonus.id) {
      aim = null;
      return;
    }

    event.preventDefault();
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    aim = { id: bonus.id, after: event.clientY > rect.top + rect.height / 2 };
  }

  async function onDrop(event: DragEvent, group: BonusGroup) {
    if (!dragged) return;
    event.preventDefault();
    event.stopPropagation();

    const [from, to] = [dragged, aim];
    onDragEnd();
    if (!to) return;

    const bonuses = moveBonus(group.bonuses, from.id, to.id, to.after);
    await actor.update(getSortUpdates(group.type, bonuses));
  }

  function onDragEnd() {
    dragged = null;
    aim = null;
  }

  const actor: any = getSheetActor();
  const sheet: any = getSheetApp();
  const sheetIsLocked = getSheetIsLocked();

  const view = getListView(`${actor.uuid}|bonuses`);
  const canChange = actor.isOwner && sheet.isEditable;
  const sorts = getNameSorts();
  const addOptions = Object.keys(CONFIG.A5E.bonusTypes).map((type) => ({
    value: type,
    label: getGroupName(type),
    icon: "fa-solid fa-angles-up",
  }));

  let dragged: Bonus | null = $state(null);
  let aim: { id: string; after: boolean } | null = $state(null);

  let editing = $derived(canChange && !sheetIsLocked());
  let groups = $derived.by(getGroups);
  let filterGroups = $derived.by(getFilterGroups);
  let compare = $derived(getComparison(sorts.find((order) => order.id === view.sort)));
  let sorted = $derived(sorts.some((order) => order.id === view.sort && order.compare));
  let matcher = $derived(
    createMatcher({
      groups: filterGroups,
      choices: view.choices,
      search: view.search,
      // Searches what a Bonus applies to as well.
      getName: (bonus) => `${bonus.name} ${getReach(bonus.type, bonus.data).full}`,
      getTags,
    }),
  );
  let shown = $derived(
    groups.flatMap((group) => {
      const { items } = narrowList(group.bonuses, { getChildren: () => [], matcher, compare });
      return items.length ? [{ group, bonuses: items as Bonus[] }] : [];
    }),
  );
  let hasDC = $derived(
    !!(actor.reactive.system.bonuses.maneuverDC || actor.reactive.system.bonuses.spellDC),
  );
</script>

<div class="a5e-bonuses">
  {#if groups.length || editing || !hasDC}
    <ListToolbar
      {view}
      searchLabel={_loc("A5E.bonusesPage.search")}
      {filterGroups}
      {sorts}
      onKeepOrder={canChange ? keepOrder : undefined}
      add={canChange
        ? { label: _loc("A5E.bonusesPage.add"), options: addOptions, onAdd: add }
        : undefined}
    />
  {/if}

  <SaveDCs {editing} />

  <div class="a5e-bonuses__list">
    {#each shown as { group, bonuses } (group.type)}
      <ListSection
        title={getGroupName(group.type)}
        count={group.bonuses.length}
        foldKey={getFoldKey(group.type)}
        forceOpen={matcher.narrowed}
      >
        {#each bonuses as bonus (bonus.id)}
          <BonusRow
            {bonus}
            line={getLine(bonus)}
            functions={getBonusFunctions(actor, bonus, {
              canChange,
              editing,
              goTo: (source) => revealSource(sheet, actor, source),
            })}
            draggable={canChange && !sorted && !bonus.fromEffect}
            drop={aim?.id === bonus.id ? (aim.after ? "after" : "before") : undefined}
            ondragstart={(event) => onDragStart(event, bonus)}
            ondragover={(event) => onDragOver(event, bonus)}
            ondrop={(event) => onDrop(event, group)}
            ondragend={onDragEnd}
          />
        {/each}
      </ListSection>
    {:else}
      {#if matcher.narrowed}
        <p class="a5e-bonuses__empty">{_loc("A5E.listTools.noMatch")}</p>
      {:else if editing || !hasDC}
        <p class="a5e-bonuses__empty">
          {_loc(canChange ? "A5E.bonusesPage.empty" : "A5E.bonusesPage.emptyView")}
        </p>
      {/if}
    {/each}
  </div>
</div>

<style>
  .a5e-bonuses {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
  }

  .a5e-bonuses__list {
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

  .a5e-bonuses__empty {
    padding: 0.35rem 0.5rem;
    color: var(--a5e-color-ink-quiet);
  }
</style>
