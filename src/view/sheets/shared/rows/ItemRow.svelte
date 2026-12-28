<script lang="ts">
  import { saveInput } from "#utils/view/saveInput.ts";
  import { openOnRightClick } from "#utils/sheets/dom/openOnRightClick.ts";
  import { getButtonAnchor, type Anchor } from "#utils/sheets/dom/popups.ts";
  import { pressedKeys } from "#stores/pressedKeysStore.svelte.ts";
  import { getFoldKey } from "#utils/sheets/lists/foldKeys.ts";
  import { type Snippet } from "svelte";
  import {
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";
  import { isRowOpen, setRowOpen, showRowButtons } from "#stores/rowPreferences.svelte.ts";
  import { endStance } from "#utils/activeStance.ts";
  import { getSummaryData } from "#utils/summaries/getSummaryData.ts";
  import ItemSummary from "#view/sheets/components/item/ItemSummary.svelte";
  import { getCoins } from "#utils/sheets/inventory/getCoins.ts";
  import { splitStack } from "#utils/sheets/inventory/stacks.ts";
  import AmountInput from "#view/sheets/shared/list/AmountInput.svelte";
  import { getJourneyResults } from "#utils/sheets/rows/getInteractionDetails.ts";
  import { getRowData } from "#utils/sheets/rows/getRowData.ts";
  import { getRowFunctions, useItem } from "#utils/sheets/rows/getRowFunctions.ts";
  import RowMenu from "./RowMenu.svelte";
  import Self from "./SafeItemRow.svelte";

  type Props = {
    item: any;
    /** Keeps what is folded apart between pages. */
    page: string;
    /** Draws the page's cells on the right, given the Action on an Action's row. */
    columns?: Snippet<[any, string | null]>;
    /** Sets this row to one of the item's Actions. */
    actionId?: string | null;
    /** Lists rows that sit under this one, such as a container's contents. */
    contents?: any[];
    getContents?: (item: any) => any[];
    /** Shows a row's contents whatever is remembered, such as while searching. */
    opensContents?: (item: any) => boolean;
    /** Leaves the attunement mark off the name, for a page whose columns have the button. */
    hasStateColumn?: boolean;
    /** Puts a star beside the name of a favorite, for a page that also lists other things. */
    hasFavoriteMark?: boolean;
    /** Starts the second line, such as a spell's book on a page showing several. */
    getLeadFact?: (item: any) => string;
    /** Starts the list of Actions folded, whatever the world setting says. */
    foldsActions?: boolean;
  };

  function toggle() {
    open = !open;
    splitAmount = null;
  }

  function startSplit() {
    open = true;
    splitAmount = String(Math.floor((item.system.quantity ?? 0) / 2));
  }

  function endSplit() {
    splitAmount = null;
    line?.querySelector<HTMLElement>("[data-row-toggle]")?.focus({ preventScroll: true });
  }

  function confirmSplit() {
    const amount = Number(splitAmount);
    endSplit();
    if (amount) splitStack(item, amount);
  }

  /** Keeps keys from Foundry, which would close the window on Escape. */
  function onSplitKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape" && event.key !== "Enter") return;
    // Leaves Enter to a focused button.
    if (event.key === "Enter" && !(event.target instanceof HTMLInputElement)) return;

    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Enter") confirmSplit();
    else endSplit();
  }

  function focusAmount(input: HTMLInputElement) {
    input.focus({ preventScroll: true });
    input.select();
  }

  function onClick(event: MouseEvent) {
    const control = (event.target as HTMLElement).closest("button, input, select, a");
    if (!control || control.hasAttribute("data-row-toggle")) toggle();
  }

  function onRightClick(event: MouseEvent) {
    // Opens the item for viewers, as the Action's own window is for editing.
    openOnRightClick(event, () =>
      actionId && actor.isOwner ? item.actions.configure(actionId) : item.configureItem(),
    );
  }

  function toggleMenu(event: MouseEvent) {
    menu = menu ? null : getButtonAnchor(event);
  }

  function onDragStart(event: DragEvent) {
    event.stopPropagation();
    sheet._onDragStart(event);
  }

  /** Gets the parts of a spell that its summary leaves out. */
  function getSpellExtras(system: any): string[] {
    const { rare, prerequisite, materialsConsumed } = system;

    return [
      rare ? _loc("A5E.spells.rare") : "",
      prerequisite ? _loc("A5E.spellsPage.needs", { value: prerequisite }) : "",
      materialsConsumed ? _loc("A5E.spellsPage.materialConsumed") : "",
    ].filter(Boolean);
  }

  async function getDescriptions() {
    const doc = item.reactive;
    const { system } = doc;
    const rollData = actor.getRollData(item) ?? {};
    const enrich = (text: string) =>
      foundry.applications.ux.TextEditor.implementation.enrichHTML(text ?? "", {
        secrets: doc.isOwner,
        relativeTo: doc,
        rollData,
      });

    if (data.concealed) {
      const text = system.unidentifiedDescription || _loc("A5E.NoUnidentifiedDescription");
      return { main: await enrich(text), action: null, results: [] };
    }

    if (actionId) {
      const text = doc.actions.get(actionId)?.description;
      return { main: await enrich(text || _loc("A5E.NoDescription")), action: null, results: [] };
    }

    // Puts a single Action's text under the item's, as it has no row of its own.
    const only = !data.actionIds.length && doc.actions?.count === 1 ? doc.actions.first : null;

    const results = doc.type === "interaction" ? getJourneyResults(system) : [];

    return {
      results: await Promise.all(
        results.map(async (result) => ({ ...result, text: await enrich(result.text) })),
      ),
      main: await enrich(system.description || _loc("A5E.NoDescription")),
      action: only?.description
        ? { name: only.name, text: await enrich(only.description) }
        : null,
    };
  }

  let {
    item,
    page,
    columns,
    actionId = null,
    contents = [],
    getContents,
    opensContents,
    hasStateColumn = false,
    hasFavoriteMark = page !== "core",
    getLeadFact,
    foldsActions = false,
  }: Props = $props();

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();
  let sheetIsLocked = getSheetIsLocked();

  const canChange = actor.isOwner && sheet.isEditable;

  let open = $state(false);
  let menu: Anchor | null = $state(null);
  /** Holds what is typed to split off, or null while not splitting. */
  let splitAmount: string | null = $state(null);
  let line: HTMLElement | undefined = $state();

  // Leaves out damage on Core, which has a column for it.
  let isCore = $derived(page === "core");
  // Leaves out cost and rarity on the turn board, whose columns say the cost.
  let isBoard = $derived(page === "board");
  let data = $derived.by(() =>
    getRowData(actor.reactive, item.reactive, actionId, {
      omitDamage: isCore,
      omitRarity: isBoard,
      showDice: isCore || isBoard,
    }),
  );
  let functions = $derived.by(() => {
    actor.reactive;
    return getRowFunctions(item.reactive, actionId, {
      editing: !sheetIsLocked(),
      onSplit: canChange ? startSplit : undefined,
    });
  });
  let buttons = $derived(
    functions
      .map((group) => ({ ...group, commands: group.commands.filter((c) => !c.isUse) }))
      .filter((group) => group.commands.length),
  );
  let summary = $derived.by(() => {
    if (!open || data.concealed) return null;
    const doc = item.reactive;
    const action = actionId ? doc.actions.get(actionId) : undefined;
    const parts: Record<string, any> = {
      ...getSummaryData(doc, action, { hideSpellClasses: true }),
    };
    // Gives the results a list of their own, under the description.
    if (doc.type === "interaction") {
      for (const key of ["criticalFailure", "failure", "success", "criticalSuccess"]) {
        delete parts[key];
      }
    }
    return parts;
  });
  let leadFact = $derived(actionId ? "" : (getLeadFact?.(item) ?? ""));
  let origin = $derived(data.spell ? getSpellExtras(item.reactive.system) : data.origin);

  let actionsKey = $derived(getFoldKey(actor.uuid, page, item.id, "actions"));
  let actionsOpen = $derived(
    isRowOpen(actionsKey, !foldsActions && !game.settings.get("a5e", "collapseActionList")),
  );
  let contentsKey = $derived(getFoldKey(actor.uuid, page, item.id, "contents"));
  let forced = $derived(!!opensContents?.(item));
  let contentsOpen = $derived(forced || isRowOpen(contentsKey, true));
  /** Says whether this page lists what a container holds. */
  let listsContents = $derived(!!getContents && (contents.length > 0 || data.isEmpty));
  let coins = $derived(data.isContainer && !data.concealed ? getCoins() : []);

  let showQuantity = $derived(
    data.quantity !== null &&
      (data.quantity !== 1 || data.usesQuantity || open || !sheetIsLocked()),
  );
</script>

{#snippet splitForm()}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <span class="a5e-item-row__split" onkeydown={onSplitKeyDown}>
    <label>
      {_loc("A5E.rows.splitOff")}
      <input
        {@attach focusAmount}
        type="number"
        min="1"
        max={(item.reactive.system.quantity ?? 2) - 1}
        step="1"
        value={splitAmount}
        oninput={({ currentTarget }) => (splitAmount = currentTarget.value)}
      />
    </label>
    <button type="button" class="a5e-item-row__button" onclick={confirmSplit}>
      {_loc("A5E.rows.split")}
    </button>
    <button type="button" class="a5e-item-row__button" onclick={endSplit}>
      {_loc("A5E.rows.cancel")}
    </button>
  </span>
{/snippet}

{#snippet fold(label: string, isOpen: boolean, key: string)}
  <button
    type="button"
    class="a5e-item-row__fold"
    aria-label={label}
    aria-expanded={isOpen}
    onclick={() => setRowOpen(key, !isOpen)}
  >
    <i class="fa-solid fa-chevron-down" inert></i>
  </button>
{/snippet}

<li
  class="a5e-item-row"
  data-row={actionId ? undefined : ""}
  data-item-id={actionId ? undefined : item.id}
  data-container-id={data.isContainer ? item.uuid : item.system.containerId || ""}
>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    bind:this={line}
    class={[
      "a5e-item-row__line",
      {
        "a5e-item-row__line--open": open,
        "a5e-item-row__line--equipped": data.equipped ||
          data.stance === "active" ||
          data.spell === "prepared",
        "a5e-item-row__line--always": data.spell === "always",
        "a5e-item-row__line--innate": data.spell === "innate",
        "a5e-item-row__line--low": data.low,
        "a5e-item-row__line--short": data.short,
        "a5e-item-row__line--bloodied": data.bloodied === "active",
        "a5e-item-row__line--needs-blood": data.bloodied === "waiting",
      },
    ]}
    draggable="true"
    data-item-id={item.id}
    data-action-id={actionId ?? undefined}
    data-sub-row={actionId ? "" : undefined}
    data-container-id={data.isContainer ? item.uuid : item.system.containerId || ""}
    ondragstart={onDragStart}
    onclick={onClick}
    oncontextmenu={onRightClick}
  >
    <button
      type="button"
      class={[
        `a5e-item-row__art a5e-item-row__art--${data.rarity || 'mundane'}`,
        {
          "a5e-item-row__art--spent": data.spent,
          "a5e-item-row__art--advantage": data.hasActions && pressedKeys.Shift,
          "a5e-item-row__art--disadvantage": data.hasActions && pressedKeys.Control,
        },
      ]}
      aria-label={_loc(data.hasActions ? "A5E.rows.use" : "A5E.rows.postToChat", {
        name: data.name,
      })}
      data-tooltip={[data.cost?.tooltip, data.costLeft].filter(Boolean).join(" · ") ||
        undefined}
      data-tooltip-direction="UP"
      disabled={!actor.isOwner}
      onclick={() => useItem(item, actionId)}
    >
      <img src={data.img} alt="" />
      <i class="fa-solid {data.hasActions ? 'fa-dice-d20' : 'fa-comment'}" inert></i>
      {#if data.cost && !isBoard}
        <kbd>{data.cost.letter}</kbd>
      {/if}
    </button>

    <div class="a5e-item-row__main">
      <div class="a5e-item-row__title">
        <button type="button" class="a5e-item-row__name" data-row-toggle aria-expanded={open}>
          {data.name}
        </button>

        {#if data.stance === "active"}
          {@const hint = _loc("A5E.stance.end", { name: data.name })}
          {#if canChange}
            <button
              type="button"
              class="a5e-item-row__active"
              aria-label={hint}
              data-tooltip={hint}
              onclick={() => endStance(actor)}
            >
              {_loc("A5E.stance.active")}
              <i class="fa-solid fa-xmark" inert></i>
            </button>
          {:else}
            <span class="a5e-item-row__active">{_loc("A5E.stance.active")}</span>
          {/if}
        {/if}

        {#if data.stance}
          {@const hint = _loc("A5E.maneuvers.labels.isStance")}
          <i
            class="fa-solid fa-street-view a5e-item-row__mark"
            role="img"
            aria-label={hint}
            data-tooltip={hint}
          ></i>
        {/if}

        {#if data.level}
          <span class="a5e-item-row__level">
            {_loc("A5E.featuresPage.levelShort", { level: data.level })}
          </span>
        {/if}

        {#if data.bloodied}
          {@const hint = _loc("A5E.items.requiresBloodied")}
          <i
            class="fa-solid fa-droplet a5e-item-row__droplet"
            role="img"
            aria-label={hint}
            data-tooltip={hint}
          ></i>
        {/if}

        {#if showQuantity}
          <span class="a5e-item-row__quantity">
            ×{#if canChange}<AmountInput
                label={_loc("A5E.rows.quantityOf", { name: data.name })}
                value={data.quantity ?? 0}
                onChange={(value) => item.update({ "system.quantity": value })}
              />{:else}{data.quantity}{/if}
          </span>
        {/if}

        {#if data.favorite && hasFavoriteMark}
          <i
            class="fa-solid fa-star a5e-item-row__mark"
            role="img"
            aria-label={_loc("A5E.rows.isFavorite")}
          ></i>
        {/if}

        {#if data.concentration}
          {@const hint = _loc(
            data.concentrating ? "A5E.concentration.now" : "A5E.SpellConcentration",
          )}
          <span
            class={[
              "a5e-item-row__tag",
              { "a5e-item-row__tag--lit": data.concentrating },
            ]}
            role="img"
            aria-label={hint}
            data-tooltip={hint}
          >
            {_loc("A5E.spells.concentrationAbbr")}
          </span>
        {/if}

        {#if data.ritual}
          {@const hint = _loc("A5E.spells.ritual")}
          <span class="a5e-item-row__tag" role="img" aria-label={hint} data-tooltip={hint}>
            {_loc("A5E.spells.ritualAbbr")}
          </span>
        {/if}

        {#if data.attunement && !hasStateColumn}
          {@const attuned = data.attunement === "attuned"}
          {@const hint = _loc(attuned ? "A5E.rows.attuned" : "A5E.rows.needsAttunement")}
          <i
            class="fa-solid {attuned ? 'fa-link' : 'fa-link-slash'} a5e-item-row__status"
            role="img"
            aria-label={hint}
            data-tooltip={hint}
          ></i>
        {/if}

        {#if data.damaged}
          <span class="a5e-item-row__tag a5e-item-row__tag--warn">
            <i
              class="fa-solid {data.damaged === 1 ? 'fa-heart-crack' : 'fa-heart-pulse'}"
              inert
            ></i>
            {_loc(CONFIG.A5E.damagedStates[data.damaged])}
          </span>
        {/if}

        {#if data.hidden}
          <span class="a5e-item-row__tag">{_loc("A5E.rows.hidden")}</span>
        {/if}

        {#if data.actionIds.length}
          {@render fold(_loc("A5E.rows.actions", { name: data.name }), actionsOpen, actionsKey)}
        {/if}

        {#if listsContents && !forced}
          {@render fold(_loc("A5E.rows.contents", { name: data.name }), contentsOpen, contentsKey)}
        {/if}
      </div>

      {#if data.facts.length || data.capacity || data.ammo || leadFact}
        <div class="a5e-item-row__facts">
          {#if data.ammo}
            {@const ammo = data.ammo}
            <select
              class="a5e-item-row__ammo"
              aria-label={_loc("A5E.rows.ammunition", { name: data.name })}
              disabled={!actor.isEditable}
              onchange={({ currentTarget }) =>
                saveInput(
                  currentTarget,
                  currentTarget.value,
                  () => item.update({ [ammo.path]: currentTarget.value }),
                  () => foundry.utils.getProperty(item, ammo.path),
                )}
            >
              <option value="" selected={!ammo.selected}>{_loc("A5E.rows.noAmmunition")}</option>
              {#each ammo.options as option (option.id)}
                <option value={option.id} selected={ammo.selected === option.id}>
                  {option.name} ×{option.quantity}
                </option>
              {/each}
            </select>
          {/if}

          {#if data.overfull}
            {@const hint = _loc("A5E.rows.overfull")}
            <i
              class="fa-solid fa-triangle-exclamation a5e-item-row__overfull"
              role="img"
              aria-label={hint}
              data-tooltip={hint}
            ></i>
          {/if}

          <span>{[leadFact, data.capacity, ...data.facts].filter(Boolean).join(" · ")}</span>
        </div>
      {/if}
    </div>

    <div class={["a5e-item-row__columns", { "a5e-item-row__columns--spent": data.spent }]}>
      {@render columns?.(item, actionId)}
    </div>

    {#if actor.isOwner}
      <button
        type="button"
        class="a5e-item-row__more"
        aria-label={_loc("A5E.rows.options", { name: data.name })}
        aria-haspopup="menu"
        aria-expanded={!!menu}
        onclick={toggleMenu}
      >
        <i class="fa-solid fa-ellipsis-vertical" inert></i>
      </button>
    {/if}
  </div>

  {#if open}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="a5e-item-row__body" oncontextmenu={onRightClick}>
      {#if summary && Object.values(summary).some(Boolean)}
        <ItemSummary summaryData={summary} />
      {/if}

      {#await getDescriptions() then description}
        <div>{@html description.main}</div>
        {#if description.action}
          <h4>{description.action.name}</h4>
          <div>{@html description.action.text}</div>
        {/if}
        {#if description.results.length}
          <dl class="a5e-item-row__results">
            {#each description.results as result (result.key)}
              <div>
                <dt>{result.label}</dt>
                <dd>{@html result.text}</dd>
              </div>
            {/each}
          </dl>
        {/if}
      {:catch}
        <p>{_loc("A5E.boundary.description")}</p>
      {/await}

      {#if origin.length}
        <p class="a5e-item-row__origin">{origin.join(" · ")}</p>
      {/if}

      {#if coins.length}
        <div class="a5e-item-row__coins">
          <span>{_loc("A5E.rows.coinsInside")}</span>
          {#each coins as [key, name] (key)}
            <span>
              <AmountInput
                label={_loc("A5E.rows.coinsIn", {
                  coin: _loc(`A5E.currency.${name}`),
                  name: data.name,
                })}
                value={item.reactive.system.currency?.[key] ?? 0}
                disabled={!canChange}
                onChange={(value) => item.update({ [`system.currency.${key}`]: value })}
              />
              <span aria-hidden="true">{_loc(`A5E.inventoryStrip.coins.${key}`)}</span>
            </span>
          {/each}
        </div>
      {/if}

      {#if showRowButtons() && buttons.length}
        <div class="a5e-item-row__buttons">
          {#each buttons as group (group.commands[0].id)}
            <!-- biome-ignore lint/a11y/useSemanticElements: A fieldset brings its own box and legend -->
            <div
              class={[
                "a5e-item-row__group",
                { "a5e-item-row__group--choice": group.label },
              ]}
              role="group"
              aria-label={group.label}
            >
              {#if group.asList}
                <label class="a5e-item-row__list">
                  {group.label}
                  <select
                    onchange={({ currentTarget }) =>
                      group.commands.find((c) => c.id === currentTarget.value)?.run()}
                  >
                    {#each group.commands as command (command.id)}
                      <option value={command.id} selected={command.checked}>{command.label}</option>
                    {/each}
                  </select>
                </label>
              {:else}
                {#each group.commands as command (command.id)}
                  {#if command.id === "split" && splitAmount !== null}
                    {@render splitForm()}
                  {:else}
                    <button
                      type="button"
                      class="a5e-item-row__button"
                      aria-pressed={command.checked}
                      onclick={() => command.run()}
                    >
                      <i class={command.icon} inert></i>
                      <span>{command.brief ?? command.label}</span>
                    </button>
                  {/if}
                {/each}
              {/if}
            </div>
          {/each}
        </div>
      {:else if splitAmount !== null}
        <div class="a5e-item-row__buttons">{@render splitForm()}</div>
      {/if}
    </div>
  {/if}

  {#if data.actionIds.length && actionsOpen}
    <ul class="a5e-item-row__under">
      {#each data.actionIds as id (id)}
        <Self {item} {page} {columns} {hasStateColumn} {hasFavoriteMark} actionId={id} />
      {/each}
    </ul>
  {/if}

  {#if listsContents && contentsOpen}
    <ul class="a5e-item-row__under a5e-item-row__under--contents" data-contents>
      {#each contents as child (child.id)}
        <Self
          item={child}
          {page}
          {columns}
          {hasStateColumn}
          {hasFavoriteMark}
          {foldsActions}
          {getContents}
          {opensContents}
          contents={getContents?.(child)}
        />
      {:else}
        <li class="a5e-item-row__empty">{_loc("A5E.rows.emptyContainer")}</li>
      {/each}
    </ul>
  {/if}

  {#if menu}
    <RowMenu groups={functions} name={data.name} {...menu} onClose={() => (menu = null)} />
  {/if}
</li>

<style>
  .a5e-item-row {
    margin: 0;
    border-bottom: 1px solid var(--a5e-color-line);
    list-style: none;

    &:nth-child(even) {
      background: var(--a5e-color-stripe);
    }

    & button {
      min-height: 0;
      margin: 0;

      &:focus-visible {
        outline: 2px solid var(--a5e-color-focus);
        outline-offset: -2px;
      }
    }

    & i {
      margin: 0;
    }
  }

  .a5e-item-row__line {
    display: grid;
    grid-template-columns: 2.375rem minmax(0, 1fr) auto 1.3rem;
    align-items: stretch;
    min-height: 2.375rem;
    cursor: pointer;

    &:hover,
    &.a5e-item-row__line--open {
      background: var(--a5e-color-row-hover);
    }
  }

  /* Stays faint until the creature is bloodied. */
  .a5e-item-row .a5e-item-row__line--bloodied,
  .a5e-item-row .a5e-item-row__line--needs-blood {
    background-image: linear-gradient(90deg, transparent, var(--a5e-color-row-bloodied-faint) 70%);
  }

  .a5e-item-row .a5e-item-row__line--bloodied {
    --a5e-color-ink-quiet: var(--a5e-color-ink-quiet-tinted);
    --a5e-color-brass: var(--a5e-color-brass-tinted);
    background-image: linear-gradient(90deg, transparent, var(--a5e-color-row-bloodied) 70%);
  }

  .a5e-item-row__line--low :is(.a5e-item-row__art img, .a5e-item-row__columns),
  .a5e-item-row__line--short :is(.a5e-item-row__art img, :global(.a5e-spells__uses)) {
    opacity: 0.5;
  }

  .a5e-item-row__level {
    flex: none;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
  }

  .a5e-item-row__droplet {
    flex: none;
    color: var(--a5e-color-warn);
    font-size: 0.75rem;
  }

  .a5e-item-row__origin {
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
  }

  .a5e-item-row .a5e-item-row__art {
    position: relative;
    display: block;
    width: 2.375rem;
    height: 2.375rem;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--a5e-color-frame);
    border-radius: 0;
    background: var(--a5e-color-frame);

    & img {
      display: block;
      width: 100%;
      height: 100%;
      border: 0;
      object-fit: cover;
    }

    & i {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      background: var(--a5e-color-frame-well);
      color: var(--a5e-color-frame-ink-strong);
      font-size: 1.25rem;
      opacity: 0;
      /* Undoes the set width of an icon, so it centres in the art. */
      width: auto;
    }

    & kbd {
      position: absolute;
      top: 0;
      left: 0;
      min-width: 0.95rem;
      padding: 0;
      border: 0;
      border-radius: 0 0 5px;
      background: var(--a5e-color-frame);
      color: var(--a5e-color-frame-ink-strong);
      font-family: var(--a5e-font-family-primary);
      font-size: 0.6875rem;
      font-weight: var(--a5e-text-semibold);
      line-height: 0.95rem;
      text-align: center;
    }

    &:not(:disabled):is(:hover, :focus-visible) i {
      opacity: 1;
    }

    &.a5e-item-row__art--advantage i {
      background: var(--a5e-color-roll-advantage);
      color: var(--a5e-color-on-accent);
    }

    &.a5e-item-row__art--disadvantage i {
      background: var(--a5e-color-roll-disadvantage);
      color: var(--a5e-color-on-accent);
    }

    &.a5e-item-row__art--uncommon {
      border: 2px solid var(--a5e-color-rarity-uncommon);
    }

    &.a5e-item-row__art--rare {
      border: 2px solid var(--a5e-color-rarity-rare);
    }

    &.a5e-item-row__art--veryRare {
      border: 2px solid var(--a5e-color-rarity-very-rare);
    }

    &.a5e-item-row__art--legendary {
      border: 2px solid var(--a5e-color-rarity-legendary);
    }

    &.a5e-item-row__art--artifact {
      border: 2px solid var(--a5e-color-rarity-artifact);
    }

    &.a5e-item-row__art--spent img {
      filter: grayscale(1);
      opacity: 0.4;
    }
  }

  /* Stays green whatever the accent, over the hover and stripe colors. */
  .a5e-item-row .a5e-item-row__line--equipped,
  .a5e-item-row__line--equipped + .a5e-item-row__body {
    --a5e-color-ink-quiet: var(--a5e-color-ink-quiet-tinted);
    --a5e-color-brass: var(--a5e-color-brass-tinted);
    background-image: linear-gradient(90deg, transparent, var(--a5e-color-row-equipped) 70%);
  }

  .a5e-item-row .a5e-item-row__line--always,
  .a5e-item-row__line--always + .a5e-item-row__body,
  .a5e-item-row .a5e-item-row__line--innate,
  .a5e-item-row__line--innate + .a5e-item-row__body {
    --a5e-color-ink-quiet: var(--a5e-color-ink-quiet-tinted);
    --a5e-color-brass: var(--a5e-color-brass-tinted);
    background-image: linear-gradient(90deg, transparent, var(--a5e-color-row-always-prepared) 70%);
  }

  .a5e-item-row .a5e-item-row__line--innate,
  .a5e-item-row__line--innate + .a5e-item-row__body {
    background-image: linear-gradient(90deg, transparent, var(--a5e-color-row-innate) 70%);
  }

  .a5e-item-row__main {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
    padding-left: 0.5rem;
    line-height: 1.2;
  }

  .a5e-item-row__title {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    min-width: 0;
  }

  .a5e-item-row .a5e-item-row__name {
    display: block;
    flex: 0 1 auto;
    width: auto;
    min-width: 0;
    height: auto;
    padding: 0;
    overflow: hidden;
    border: 0;
    background: transparent;
    color: var(--a5e-color-ink-strong);
    font-family: var(--a5e-font-family-primary);
    font-size: 0.9rem;
    font-weight: var(--a5e-text-semibold);
    line-height: 1.2;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .a5e-item-row__quantity {
    flex: none;
    color: var(--a5e-color-ink-quiet);
    font-weight: var(--a5e-text-semibold);
  }

  .a5e-item-row__quantity :global(input) {
    height: 1.1rem;
    margin-left: 0.1rem;
    font-weight: var(--a5e-text-semibold);
  }

  .a5e-item-row__mark,
  .a5e-item-row__status {
    flex: none;
    color: var(--a5e-color-ink-quiet);
    font-size: 0.75rem;
  }

  .a5e-item-row .a5e-item-row__active {
    display: inline-flex;
    flex: none;
    gap: 0.25rem;
    align-items: center;
    width: auto;
    height: 1.1rem;
    padding: 0 0.3rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink-strong);
    font-family: var(--a5e-font-family-primary);
    font-size: 0.6875rem;
    font-weight: var(--a5e-text-semibold);
    line-height: 1.2;

    &:is(button):hover {
      background: var(--a5e-color-tint);
    }
  }

  .a5e-item-row__tag {
    flex: none;
    padding: 0 0.2rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 2px;
    color: var(--a5e-color-brass);
    font-size: 0.6875rem;
    line-height: 1.2;
    white-space: nowrap;

    &.a5e-item-row__tag--lit {
      border-color: var(--a5e-color-accent);
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);
      font-weight: var(--a5e-text-semibold);
    }

    &.a5e-item-row__tag--warn {
      border-color: var(--a5e-color-warn);
      color: var(--a5e-color-warn);
    }
  }

  .a5e-item-row .a5e-item-row__fold {
    flex: none;
    width: 1.25rem;
    height: 1.1rem;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--a5e-color-ink-quiet);
    font-size: 0.625rem;

    &:hover {
      background: var(--a5e-color-tint);
    }

    &[aria-expanded="false"] i {
      rotate: -90deg;
    }
  }

  .a5e-item-row__facts {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    min-width: 0;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);

    & span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .a5e-item-row__ammo {
    flex: none;
    width: auto;
    max-width: 10rem;
    height: 1.1rem;
    padding: 0;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-size: var(--a5e-text-xs);
  }

  .a5e-item-row__columns {
    display: flex;
    align-items: center;

    &.a5e-item-row__columns--spent {
      color: var(--a5e-color-ink-quiet);
    }
  }

  .a5e-item-row .a5e-item-row__more {
    grid-column: 4;
    width: 1.3rem;
    height: auto;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--a5e-color-ink-quiet);

    &:hover {
      background: var(--a5e-color-tint);
      color: var(--a5e-color-ink-strong);
    }
  }

  .a5e-item-row__body {
    padding: 0.35rem 0.5rem 0.5rem 2.875rem;
    background: var(--a5e-color-row-hover);
    font-size: var(--a5e-text-sm);

    & h4 {
      margin: 0.35rem 0 0;
      border: 0;
      color: var(--a5e-color-brass);
      font-size: var(--a5e-text-sm);
    }

    & :global(p) {
      margin-block: 0.25rem;
    }
  }

  .a5e-item-row__results {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin: 0.35rem 0 0;

    & dt {
      text-shadow: none;
      color: var(--a5e-color-brass);
      font-weight: var(--a5e-text-semibold);
    }

    & dd {
      margin: 0;
    }
  }

  .a5e-item-row__buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.75rem;
    margin-top: 0.375rem;
  }

  .a5e-item-row__group {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;

    &.a5e-item-row__group--choice {
      gap: 0;
    }
  }

  .a5e-item-row .a5e-item-row__button {
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
    width: auto;
    height: 1.375rem;
    padding: 0 0.4rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-family: var(--a5e-font-family-primary);
    font-size: 0.75rem;

    &:hover {
      background: var(--a5e-color-tint);
    }

    &[aria-pressed="true"] {
      border-color: var(--a5e-color-accent);
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);
    }
  }

  .a5e-item-row__group--choice .a5e-item-row__button {
    border-radius: 0;

    &:first-child {
      border-radius: 4px 0 0 4px;
    }

    &:last-child {
      border-radius: 0 4px 4px 0;
    }
  }

  .a5e-item-row__under {
    margin: 0;
    padding: 0 0 0 1.25rem;
    border-left: 0;
    list-style: none;

    & > :global(li:last-child) {
      border-bottom: 0;
    }

    &.a5e-item-row__under--contents {
      margin-left: 1.1875rem;
      padding-left: 0;
      border-left: 1px solid var(--a5e-color-edge);
    }
  }

  .a5e-item-row__empty {
    padding: 0.35rem 0.5rem;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-sm);
  }

  .a5e-item-row__overfull {
    flex: none;
    color: var(--a5e-color-warn);
  }

  .a5e-item-row__coins {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.5rem;
    align-items: center;
    margin-top: 0.375rem;
  }

  .a5e-item-row__split {
    display: inline-flex;
    gap: 0.35rem;
    align-items: center;

    & label {
      display: inline-flex;
      gap: 0.3rem;
      align-items: center;
      color: var(--a5e-color-brass);
      font-size: 0.75rem;
    }

    & input {
      width: 3.5rem;
      height: 1.375rem;
      padding: 0 0.2rem;
      border: 1px solid var(--a5e-color-edge);
      border-radius: 3px;
      background: var(--a5e-color-well);
      color: var(--a5e-color-ink-strong);
      text-align: center;
    }
  }

  .a5e-item-row__list {
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
    color: var(--a5e-color-brass);
    font-size: 0.75rem;

    & select {
      width: auto;
      height: 1.375rem;
      padding: 0;
      border: 1px solid var(--a5e-color-edge);
      border-radius: 3px;
      background: var(--a5e-color-well);
      color: var(--a5e-color-ink);
      font-size: 0.75rem;
    }
  }
</style>
