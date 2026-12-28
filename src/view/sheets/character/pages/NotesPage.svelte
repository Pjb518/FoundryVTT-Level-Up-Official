<script lang="ts">
  import { saveInput } from "#utils/view/saveInput.ts";
  import { tick, untrack } from "svelte";
  import {
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";
  import { getFoldKey as buildFoldKey } from "#utils/sheets/lists/foldKeys.ts";
  import { isRowOpen, setRowOpen } from "#stores/rowPreferences.svelte.ts";
  import updateDocumentDataFromField from "#utils/updateDocumentDataFromField.ts";
  import QuickSwitch from "#view/sheets/shared/list/QuickSwitch.svelte";
  import {
    canRollHeightAndWeight,
    DETAIL_FIELDS,
    getNoteSections,
    type NoteSection,
    type NoteText,
  } from "#utils/sheets/notes/getNotesPage.ts";
  import NoteTextBody from "#view/sheets/character/parts/NoteText.svelte";

  type Id = NoteSection["id"];

  function getFoldKey(id: Id) {
    return buildFoldKey(actor.uuid, "notes", id);
  }

  function isOpen(id: Id) {
    // Starts GM notes folded.
    return isRowOpen(getFoldKey(id), id !== "gm");
  }

  async function toggle({ id, texts }: NoteSection) {
    const open = !isOpen(id);

    // Saves by taking the editor away, which shouldn't come back on unfolding.
    if (!open && editing && texts.includes(editing)) editing = null;

    await setRowOpen(getFoldKey(id), open);
  }

  async function jumpTo(id: string) {
    const section = id as Id;
    await setRowOpen(getFoldKey(section), true);
    await tick();

    if (!list) return;

    list.scrollTop = elements[section]?.offsetTop ?? 0;
    jumpedTo = list.scrollTop;
    current = section;
  }

  /** Marks the section at the top of the page, unless a jump put it there. */
  function followScroll() {
    if (!list || Math.abs(list.scrollTop - jumpedTo) < 2) return;

    const top = list.scrollTop + 40;
    jumpedTo = -10;
    current = sections.findLast(({ id }) => (elements[id]?.offsetTop ?? 0) <= top)?.id ?? null;
  }

  function getTextName(field: NoteText) {
    if (field === "notes") return _loc("A5E.tabs.notes");
    if (field === "appearance") return _loc("A5E.details.appearance");
    if (field === "bio") return _loc("A5E.details.backstory");
    return _loc(`A5E.notesPage.texts.${field}`);
  }

  function finishEditing(field: NoteText) {
    if (editing === field) editing = null;
  }

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();
  let sheetIsLocked = getSheetIsLocked();

  const canChange = actor.isOwner && sheet.isEditable;
  const elements: Partial<Record<Id, HTMLElement>> = $state({});

  let list: HTMLElement | undefined;
  let jumpedTo = -10;
  let current: Id | null = $state(null);
  /** Holds the one text being written, saved before another opens. */
  let editing: NoteText | null = $state(null);

  let isEditing = $derived(canChange && !sheetIsLocked());
  let details: any = $derived(actor.reactive.system.details);
  let sections = $derived(
    getNoteSections(details, {
      editing: isEditing,
      viewer: !actor.isOwner,
      gm: game.user?.isGM ?? false,
    }),
  );
  let shownDetails = $derived(Object.entries(DETAIL_FIELDS).filter(([key]) => details[key]));
  let showRoll = $derived.by(() => {
    // Reads the formulas, which may come from the Heritage.
    [...actor.reactive.items];
    return canRollHeightAndWeight(details, actor.heightWeightFormulas, isEditing);
  });

  // Saves the open text on locking and unlocking.
  $effect.pre(() => {
    sheetIsLocked();
    untrack(() => (editing = null));
  });
</script>

{#snippet pencil(field: NoteText)}
  {#if canChange && editing !== field}
    {@const label = _loc("A5E.notesPage.edit", { name: getTextName(field) })}
    <button
      type="button"
      class="a5e-notes__pencil"
      aria-label={label}
      data-tooltip={label}
      onclick={() => (editing = field)}
    >
      <i class="fa-solid fa-pen" inert></i>
    </button>
  {/if}
{/snippet}

{#snippet body(field: NoteText, hint: string)}
  <NoteTextBody
    {actor}
    {field}
    {hint}
    {canChange}
    name={getTextName(field)}
    editing={editing === field}
    onDone={() => finishEditing(field)}
  />
{/snippet}

{#snippet detailBlock()}
  {#if isEditing}
    <div class="a5e-notes__fields">
      {#each Object.entries(DETAIL_FIELDS) as [key, label] (key)}
        <label>
          <span>{_loc(label)}</span>
          <input
            type="text"
            value={details[key]}
            autocomplete="off"
            onchange={({ currentTarget }) =>
              saveInput(
                currentTarget,
                currentTarget.value.trim(),
                () => updateDocumentDataFromField(actor, `system.details.${key}`, currentTarget.value),
                () => foundry.utils.getProperty(actor, `system.details.${key}`),
              )}
          />
        </label>
      {/each}

      {#if showRoll}
        <button
          type="button"
          class="a5e-notes__roll"
          data-tooltip={_loc("A5E.details.rollHeightAndWeight")}
          onclick={() => actor.rollHeightAndWeight()}
        >
          <i class="fa-solid fa-dice" inert></i>
          <span>{_loc("A5E.notesPage.rollBoth")}</span>
        </button>
      {/if}
    </div>
  {:else if shownDetails.length}
    <dl class="a5e-notes__details">
      {#each shownDetails as [key, label] (key)}
        <div>
          <dt>{_loc(label)}</dt>
          <dd>{details[key]}</dd>
        </div>
      {/each}
    </dl>
  {/if}
{/snippet}

<div class="a5e-notes">
  {#if sections.length}
    <div class="a5e-notes__switches">
      <QuickSwitch
        label={_loc("A5E.notesPage.jumpTo")}
        options={sections.map(({ id }) => ({
          id,
          label: _loc(`A5E.notesPage.switches.${id}`),
          icon: id === "gm" ? "fa-eye-slash" : undefined,
        }))}
        value={current ?? sections[0].id}
        onChange={jumpTo}
      />
    </div>
  {/if}

  <div class="a5e-notes__list" bind:this={list} onscroll={followScroll}>
    {#each sections as section (section.id)}
      {@const { id, texts } = section}
      {@const open = isOpen(id)}

      <section bind:this={elements[id]}>
        <header class="a5e-notes__heading">
          <h2>
            <button
              type="button"
              class="a5e-notes__toggle"
              aria-expanded={open}
              onclick={() => toggle(section)}
            >
              <i class="fa-solid fa-chevron-down" inert></i>
              <span>{_loc(`A5E.notesPage.sections.${id}`)}</span>
            </button>
          </h2>

          {#if id === "gm"}
            <span class="a5e-notes__hidden">
              <i class="fa-solid fa-eye-slash" inert></i>
              {_loc("A5E.notesPage.hiddenFromPlayers")}
            </span>
          {/if}

          {#if open && (id === "notes" || id === "bio" || id === "gm")}
            {@render pencil(texts[0])}
          {/if}
        </header>

        {#if open}
          <div class="a5e-notes__body">
            {#if id === "personality"}
              <div class="a5e-notes__boxes">
                {#each texts as field (field)}
                  <div class="a5e-notes__box">
                    <header>
                      <h3>{getTextName(field)}</h3>
                      {@render pencil(field)}
                    </header>
                    {@render body(field, _loc("A5E.notesPage.emptyBox"))}
                  </div>
                {/each}
              </div>
            {:else if id === "looks"}
              {@render detailBlock()}

              <!-- Lists no texts for viewers when there is nothing to read. -->
              {#each texts as field (field)}
                <header class="a5e-notes__subheading">
                  <h3>{getTextName(field)}</h3>
                  {@render pencil(field)}
                </header>
                {@render body(field, _loc("A5E.notesPage.empty"))}
              {/each}
            {:else}
              {@render body(texts[0], _loc("A5E.notesPage.empty"))}
            {/if}
          </div>
        {/if}
      </section>
    {:else}
      <p class="a5e-notes__none">{_loc("A5E.notesPage.noNotes")}</p>
    {/each}
  </div>
</div>

<style>
  .a5e-notes {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
  }

  .a5e-notes__switches {
    display: flex;
    flex: none;

    & > :global(*) {
      flex: 1;
    }

    & :global(button) {
      flex: 1;
    }
  }

  .a5e-notes__list {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
    overflow-y: auto;

    & > * {
      flex: none;
    }
  }

  .a5e-notes__pencil > i {
    margin: 0;
  }

  .a5e-notes__heading {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    border-bottom: 1px solid var(--a5e-color-edge);

    & h2 {
      flex: 1;
      min-width: 0;
      margin: 0;
      border: 0;
      font-family: var(--a5e-font-family-display);
      font-size: 1.3rem;
      line-height: 1.1;
    }
  }

  .a5e-notes__hidden {
    display: inline-flex;
    flex: none;
    gap: 0.3rem;
    align-items: center;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-sm);

    & i {
      margin: 0;
    }
  }

  .a5e-notes .a5e-notes__toggle {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    width: auto;
    height: auto;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--a5e-color-brass);
    font: inherit;

    & i {
      margin: 0;
      font-size: 0.625rem;
    }

    &[aria-expanded="false"] i {
      rotate: -90deg;
    }

    &:hover {
      color: var(--a5e-color-ink-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }

  .a5e-notes__body {
    padding-block: 0.45rem 0.35rem;
    padding-inline: 1.1rem 0.25rem;
  }

  .a5e-notes .a5e-notes__pencil {
    flex: none;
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
  }

  .a5e-notes__subheading,
  .a5e-notes__box header {
    display: flex;
    gap: 0.25rem;
    align-items: center;
    min-height: 1.4rem;

    & h3 {
      margin: 0;
      border: 0;
      color: var(--a5e-color-brass);
      font-size: var(--a5e-text-sm);
      font-weight: 600;
    }
  }

  .a5e-notes__boxes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.6rem;
  }

  .a5e-notes__box {
    min-width: 0;
    padding-block: 0.3rem 0.5rem;
    padding-inline: 0.6rem 0.4rem;
    border: 1px solid var(--a5e-color-line);
    border-radius: 4px;
    background: var(--a5e-color-stripe);

    & header {
      justify-content: space-between;
    }

    &:last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }
  }

  .a5e-notes__details {
    display: flex;
    flex-wrap: wrap;
    gap: 0.15rem 1.1rem;
    margin-block: 0 0.45rem;

    & div {
      display: flex;
      gap: 0.35rem;
      min-width: 0;
    }

    & dt {
      text-shadow: none;
      color: var(--a5e-color-brass);
    }

    & dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
  }

  .a5e-notes__fields {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
    gap: 0.4rem 0.6rem;
    margin-bottom: 0.45rem;

    & label {
      min-width: 0;
    }

    & span {
      color: var(--a5e-color-brass);
      font-size: var(--a5e-text-sm);
    }

    & input {
      width: 100%;
      height: 1.7rem;
      padding-inline: 0.4rem;
      border: 1px solid var(--a5e-color-edge);
      border-radius: 3px;
      background: var(--a5e-color-well);
      color: var(--a5e-color-ink-strong);
      text-overflow: ellipsis;
    }
  }

  .a5e-notes .a5e-notes__roll {
    align-self: end;
    width: auto;
    height: 1.7rem;
    min-height: 0;
    margin: 0;
    padding-inline: 0.3rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-size: var(--a5e-text-sm);

    & span {
      color: inherit;
    }

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }

  .a5e-notes__none {
    color: var(--a5e-color-ink-quiet);
  }
</style>
