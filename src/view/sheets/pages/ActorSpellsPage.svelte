<script lang="ts">
  import { getContext } from "svelte";
  import { actorSheetTempSettings } from "#stores/ActorSheetTempSettingsStore.svelte.ts";
  import createItem from "#utils/createItem.ts";
  import { filterItems } from "#utils/view/filterItems.ts";
  import { prepareSpellBooks } from "#utils/view/helpers/prepareSpellBooks.ts";
  import { DeletionConfirmationDialog } from "#view/dialogs/initializers/DeletionConfirmationDialog.svelte.ts";
  import { GenericConfigDialog } from "#view/dialogs/initializers/GenericConfigDialog.svelte.ts";
  import UtilityBar from "#view/snippets/UtilityBar.svelte";
  import SpellBook from "../components/actor/SpellBook.svelte";
  import SpellBookConfig from "../components/actor/SpellBookConfig.svelte";

  async function addSpellBook() {
    const initialSpellBookQuantity = Object.keys(actorStore.spellBooks ?? {}).length;

    const newSpellBookId = await actor.spellBooks.add({});

    if (initialSpellBookQuantity === 0) {
      updateCurrentSpellBook(newSpellBookId);
    }

    configureSpellBook(newSpellBookId);
  }

  async function configureSpellBook(spellBookId: string) {
    const dialog = new GenericConfigDialog(
      actor,
      "Configure Spell Book",
      SpellBookConfig,
      {
        spellBookId,
      },
    );

    await dialog.render(true);
  }

  async function deleteSpellBook(spellBookId: string) {
    const initialSpellBookQuantity = Object.keys(actor.system.spellBooks ?? {}).length;

    const spellBook = actor.spellBooks.get(spellBookId);
    if (!spellBook) return;

    const { name } = spellBook;
    const count = spellBook.spells.size;
    let messageKey = "A5E.spells.deleteBook.withSpells";
    if (count === 0) messageKey = "A5E.spells.deleteBook.empty";
    if (count === 1) messageKey = "A5E.spells.deleteBook.withOneSpell";

    const dialog = new DeletionConfirmationDialog(
      { name },
      true,
      "Spell Book",
      _loc(messageKey, { name, count: String(count) }),
    );
    await dialog.render(true);

    // Treats a closed window, which resolves with null, as no.
    const dialogData: any = await dialog.promise;

    if (!dialogData?.confirmDeletion) return;

    await actor.spellBooks.remove(spellBookId);

    if (initialSpellBookQuantity === 1) {
      updateCurrentSpellBook(null);
    }

    if (currentSpellBook === spellBookId) {
      updateCurrentSpellBook(actor.spellBooks.default?._id);
    }
  }

  function sortHandler(reverse: boolean) {
    sheet._sortEmbeddedAlphabetically(items, "Item", reverse);
  }

  function updateCurrentSpellBook(spellBookId: string) {
    const { uuid } = actor;
    currentSpellBook = spellBookId;

    actorSheetTempSettings[uuid].currentSpellBook = spellBookId;
  }

  let actor: any = getContext("actor");
  let sheet: any = getContext("sheet");
  let sheetIsLocked: () => boolean = getContext("sheetIsLocked");

  let actorStore = $derived(actor.reactive.system);

  let currentSpellBook = $derived(
    actorSheetTempSettings[actor.uuid]?.currentSpellBook ??
      actor.reactive.spellBooks?.default?._id,
  );

  let filterOptions = $state({
    searchTerm: "",
    searchDescription: false,
    page: "spells",
  });

  let filterFunction = $derived.by(() => {
    const { inclusive, exclusive } = activeFilters;

    if (!inclusive.length && !exclusive.length) return undefined;

    return (item: any) => {
      const filterableValues = new Set();

      //Activation Cost
      const actions = Object.values(item.system.actions || {});
      for (const action of actions) {
        const activationType = action.activation?.type;
        if (activationType) filterableValues.add(activationType);
      }

      //Components
      if (item.system.components.material) filterableValues.add("material");
      if (item.system.components.seen) filterableValues.add("seen");
      if (item.system.components.vocalized) filterableValues.add("vocalized");

      //Miscellaneous
      if (item.system.concentration) filterableValues.add("concentration");
      if (item.system.ritual) filterableValues.add("ritual");
      if (item.system.prepared) filterableValues.add("prepared");

      //Primary Spell School
      const primarySpellSchool = item.system.schools.primary;
      if (primarySpellSchool) filterableValues.add(primarySpellSchool);

      for (const value of filterableValues) {
        if (exclusive.includes(value)) return false;
      }

      if (inclusive.length > 0) {
        for (const value of filterableValues) {
          if (inclusive.includes(value)) return true;
        }

        return false;
      }

      return true;
    };
  });

  let items = $derived(
    filterItems(actor.reactive, "spell", {
      searchTerm: filterOptions.searchTerm,
      searchDescription: filterOptions.searchDescription,
      filters: filterFunction,
    }),
  );

  let itemsBySpellBook = $derived(prepareSpellBooks(actor.reactive, items));


  let spellBooks = $derived(actor.reactive.spellBooks);
  let showDescription = $state(false);

  let activeFilters = $derived(
    actor.reactive.flags.a5e?.filters?.spells?.[currentSpellBook] ?? {
      inclusive: [],
      exclusive: [],
    },
  );

  let spellLevels = Object.entries(CONFIG.A5E.spellLevels) as string[][];
</script>

{#if actor.isOwner}
  <UtilityBar
    bind:filterOptions
    showAddIcon={true}
    addIconOptions={spellLevels}
    showDescriptionButton={true}
    showSearchDescriptionButton={true}
    bind:showDescription
    showFilters={true}
    showSortButton={true}
    {sortHandler}
    subPage={currentSpellBook}
    onAddIconClick={(subType) => createItem(actor, "spell", subType)}
  >
    <!-- <button
            class="a5e-button a5e-button--transparent"
            data-tooltip="Import Spells from Compendium"
            data-tooltip-direction="UP"
            aria-label="Import Spells from Compendium"
            onclick={() => openCompendium(actor, "spells")}
        >
            <i class="fa-solid fa-download"></i>
        </button> -->
  </UtilityBar>
{/if}

{#if !sheetIsLocked() || [...spellBooks].length > 1}
  <nav class="a5e-spellbook-list">
    {#each [...spellBooks] as [spellBookId, spellBook], idx}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="a5e-spellbook-list__item"
        class:a5e-spellbook-list__item--active={currentSpellBook
          ? currentSpellBook === spellBookId
          : idx === 0}
        onclick={() => updateCurrentSpellBook(spellBookId)}
      >
        {spellBook.name}

        {#if !sheetIsLocked()}
          <button
            type="button"
            class="a5e-button a5e-button--transparent a5e-control-button"
            data-tooltip="Configure Spell Book"
            aria-label="Configure Spell Book"
            onclick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              configureSpellBook(spellBookId);
            }}
          >
            <i class="fa-solid fa-gear"> </i>
          </button>

          <button
            type="button"
            class="a5e-button a5e-button--transparent a5e-control-button"
            data-tooltip="Delete Spell Book"
            aria-label="Delete Spell Book"
            onclick={(e) => {
              console.log(e);
              e.stopPropagation();
              e.preventDefault();
              deleteSpellBook(spellBookId);
            }}
          >
            <i class="fa-solid fa-trash"> </i>
          </button>
        {/if}
      </div>
    {/each}

    {#if !sheetIsLocked()}
      <button
        type="button"
        class="a5e-spellbook-list__item a5e-spellbook-list__item--add"
        data-tooltip="Create New Spell Book"
        aria-label="Create New Spell Book"
        onclick={() => addSpellBook()}
      >
        <i class="fa-solid fa-plus"></i>
      </button>
    {/if}
  </nav>
{/if}

{#if currentSpellBook && itemsBySpellBook[currentSpellBook]}
  <SpellBook
    spellBookId={currentSpellBook}
    items={itemsBySpellBook[currentSpellBook]}
    bind:showDescription
  />
{/if}

<style lang="scss">
  .disable-pointer-events {
    pointer-events: none;
  }

  .a5e-spellbook-list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
    font-size: var(--a5e-text-sm);
    font-family: var(--a5e-secondary-font);
    margin: var(--a5e-spacing-none);
    padding: var(--a5e-spacing-none);
    margin-bottom: 0.25rem;
    list-style: none;

    &__item {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--a5e-spacing-md);
      width: fit-content;
      margin: var(--a5e-spacing-none);
      padding: 0.25rem 0.5rem;
      font-size: inherit;
      font-family: inherit;
      line-height: 1;
      background: var(--a5e-background-medium);
      color: var(--a5e-text-color-dark);
      border: var(--a5e-border-width-thin) solid var(--a5e-color-border-subtle);
      border-radius: var(--a5e-border-radius-standard);

      &:focus,
      &:hover {
        box-shadow: none;
      }

      &--active {
        background-color: var(--a5e-color-primary);
        border-color: hsl(190, 21%, 28%);
        color: hsl(190, 21%, 100%);
      }

      &--add {
        min-width: 2rem;
        font-size: var(--a5e-text-sm);
        font-family: "Font Awesome Pro 6", sans-serif;
      }
    }
  }

  .a5e-control-button {
    margin: var(--a5e-spacing-none);
    padding: var(--a5e-spacing-none);
    transition: var(--a5e-transition-standard);
    color: inherit;

    &:hover {
      transform: scale(1.2);
    }
  }

  .recharge-button {
    flex-grow: 0;
    width: fit-content;
    padding: var(--a5e-spacing-none);
    margin: var(--a5e-spacing-none);
    margin-left: 0.25rem;
    background: none;
    color: #999;
    border: var(--a5e-border-width-none);

    transition: var(--a5e-transition-standard);

    &:hover {
      color: #555;
      transform: scale(1.2);
    }

    &:hover,
    &:focus {
      box-shadow: none;
    }
  }
</style>
