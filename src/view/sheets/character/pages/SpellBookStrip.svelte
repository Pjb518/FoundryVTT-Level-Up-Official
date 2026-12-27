<!--
  @component
  Shows the spell books as tabs, with "All" first, and edits them in edit mode.

  A spell dropped on a book's tab moves to it, which the sheet class handles.
-->
<script lang="ts">
  import { getContext } from "svelte";
  import { actorSheetTempSettings } from "#stores/ActorSheetTempSettingsStore.svelte.ts";
  import { DeletionConfirmationDialog } from "#view/dialogs/initializers/DeletionConfirmationDialog.svelte.ts";
  import { GenericConfigDialog } from "#view/dialogs/initializers/GenericConfigDialog.svelte.ts";
  import SpellBookConfig from "../../components/actor/SpellBookConfig.svelte";

  type Props = {
    books: { id: string; name: string; isDefault: boolean }[];
    /** Holds a book's id or "all". */
    open: string;
    /** Shows the add, configure and delete buttons. */
    editing: boolean;
  };

  function openBook(id: string) {
    const settings = actorSheetTempSettings[actor.uuid];
    settings.showAllSpellBooks = id === "all";
    // Sends new and dropped spells to the default book while every book shows.
    settings.currentSpellBook = (id === "all" ? actor.spellBooks.default?._id : id) ?? "";
  }

  async function addBook() {
    const id = await actor.spellBooks.add({});
    openBook(id);
    configureBook(id);
  }

  async function configureBook(spellBookId: string) {
    const dialog = new GenericConfigDialog(
      actor,
      _loc("A5E.spellsPage.configureTitle"),
      SpellBookConfig,
      { spellBookId, showPreparedMaximum: true },
    );

    await dialog.render(true);
  }

  async function deleteBook(id: string) {
    const book = actor.spellBooks.get(id);
    if (!book) return;

    const { name } = book;
    const count = book.spells.size;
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
    const result: any = await (dialog as any).promise;
    if (!result?.confirmDeletion) return;

    const wasOpen = open === id;
    await actor.spellBooks.remove(id);

    const next = actor.spellBooks.default?._id ?? "";
    const settings = actorSheetTempSettings[actor.uuid];
    if (wasOpen || settings.currentSpellBook === id) settings.currentSpellBook = next;
  }

  let { books, open, editing }: Props = $props();

  let actor: any = getContext("actor");

  let tabs = $derived([
    ...(books.length > 1
      ? [{ id: "all", name: _loc("A5E.spellsPage.all"), isDefault: false }]
      : []),
    ...books,
  ]);
</script>

<nav class="a5e-spell-books" aria-label={_loc("A5E.spellsPage.books")}>
  {#each tabs as book (book.id)}
    <span
      class="a5e-spell-books__tab"
      class:a5e-spell-books__tab--open={open === book.id}
      data-spell-book={book.id === "all" ? undefined : book.id}
    >
      <button
        type="button"
        class="a5e-spell-books__name"
        aria-current={open === book.id ? "true" : undefined}
        data-tooltip={book.isDefault
          ? _loc("A5E.spellsPage.defaultBook", { name: book.name })
          : undefined}
        onclick={() => openBook(book.id)}
      >
        {book.name}
      </button>

      {#if editing && book.id !== "all"}
        {@const configure = _loc("A5E.spellsPage.configureBook", { name: book.name })}
        {@const remove = _loc("A5E.spellsPage.deleteBook", { name: book.name })}
        <button
          type="button"
          class="a5e-spell-books__tool"
          aria-label={configure}
          data-tooltip={configure}
          onclick={() => configureBook(book.id)}
        >
          <i class="fa-solid fa-gear" inert></i>
        </button>
        <button
          type="button"
          class="a5e-spell-books__tool"
          aria-label={remove}
          data-tooltip={remove}
          onclick={() => deleteBook(book.id)}
        >
          <i class="fa-solid fa-trash" inert></i>
        </button>
      {/if}
    </span>
  {/each}

  {#if editing}
    <button
      type="button"
      class="a5e-spell-books__tool"
      aria-label={_loc("A5E.spellsPage.addBook")}
      data-tooltip={_loc("A5E.spellsPage.addBook")}
      onclick={addBook}
    >
      <i class="fa-solid fa-plus" inert></i>
    </button>
  {/if}
</nav>

<style>
  .a5e-spell-books {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    gap: 0.15rem;
    align-items: center;
    border-bottom: 1px solid var(--a5e-color-edge);

    & button {
      width: auto;
      min-height: 0;
      margin: 0;
      border: 0;
      background: transparent;

      &:hover {
        background: var(--a5e-color-tint);
        color: var(--a5e-color-ink-strong);
      }

      &:focus-visible {
        outline: 2px solid var(--a5e-color-focus);
        outline-offset: -2px;
      }
    }

    & i {
      margin: 0;
    }
  }

  .a5e-spell-books__tab {
    display: flex;
    align-items: center;
    min-width: 0;
    border-bottom: 3px solid transparent;
  }

  .a5e-spell-books__tab--open {
    border-bottom-color: var(--a5e-color-accent-ink);
  }

  .a5e-spell-books .a5e-spell-books__name {
    height: 1.8rem;
    padding: 0 0.65rem;
    overflow: hidden;
    color: var(--a5e-color-ink);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .a5e-spell-books .a5e-spell-books__tab--open .a5e-spell-books__name {
    color: var(--a5e-color-ink-strong);
    font-weight: var(--a5e-text-semibold);
  }

  .a5e-spell-books .a5e-spell-books__tool {
    width: 1.4rem;
    height: 1.4rem;
    padding: 0;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
  }
</style>
