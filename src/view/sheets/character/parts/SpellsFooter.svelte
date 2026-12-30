<script lang="ts">
  import { formatModifier } from "#utils/formatModifier.ts";
  import {
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";
  import { getMaxPreparedSpells } from "#utils/getMaxPreparedSpells.ts";
  import AmountInput from "#view/sheets/shared/list/AmountInput.svelte";
  import SpellPools from "./SpellPools.svelte";
  import { getPreparedTally } from "#utils/sheets/lists/getSpellList.ts";
  import {
    getOpenSpellBook,
    getSpellBooks,
    getSpellStats,
  } from "#utils/sheets/lists/spellBooks.ts";

  function update(path: string, value: number) {
    return actor.update({ [path]: Math.max(0, Math.trunc(value)) });
  }

  // Keeps a book's own maximum, while the rest share the actor's.
  function setMaxPrepared(value: number) {
    return update(getMaxPreparedPath(), value);
  }

  function getMaxPreparedPath(): string {
    const [book] = openBooks;

    return book?.maxPrepared
      ? `system.spellBooks.${book.id}.config.maxPrepared`
      : "system.spellResources.maxPrepared";
  }

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();
  let sheetIsLocked = getSheetIsLocked();

  const canChange = actor.isOwner && sheet.isEditable;
  const npc = actor.type === "npc";

  let editing = $derived(canChange && !sheetIsLocked());
  let books = $derived(getSpellBooks(actor));
  let open = $derived(getOpenSpellBook(actor, books));
  let openBooks = $derived(open === "all" ? books : books.filter((book) => book.id === open));
  let attributes = $derived(actor.reactive.system.attributes);
  let tally = $derived(
    getPreparedTally(
      [...actor.reactive.items]
        .filter((item: any) => item.type === "spell")
        .map((item: any) => item.reactive),
      books,
      getMaxPreparedSpells(actor.reactive),
      open,
    ),
  );
  let typesMaxPrepared = $derived(editing && open !== "all");
</script>

{#if tally.count || tally.max || typesMaxPrepared}
  <span
    class={[
      "a5e-spells-footer__group",
      { "a5e-spells-footer__group--over": tally.over },
    ]}
    data-tooltip={_loc(tally.over ? "A5E.spellsPage.over" : "A5E.spellsPage.notCounted")}
    data-tooltip-direction="UP"
  >
    <span>{_loc("A5E.spellsPage.prepared")}</span>
    <strong>{tally.count}</strong>
    <span>/</span>
    {#if typesMaxPrepared}
      <AmountInput
        label={_loc("A5E.spellsPage.maximumPrepared")}
        value={tally.max}
        onChange={setMaxPrepared}
        getSaved={() => foundry.utils.getProperty(actor, getMaxPreparedPath())}
      />
    {:else}
      <span>{tally.max || "–"}</span>
    {/if}
  </span>
{/if}

{#if npc}
  {@const label = _loc("A5E.spells.spellcasting.casterLevel")}

  <span class="a5e-spells-footer__group">
    <span>{label}</span>

    {#if editing}
      <AmountInput
        {label}
        value={attributes.casterLevel}
        onChange={(value) => update("system.attributes.casterLevel", value)}
        getSaved={() => actor.system.attributes.casterLevel}
      />
    {:else}
      <span>{attributes.casterLevel || "–"}</span>
    {/if}
  </span>
{/if}

<SpellPools books={openBooks} {editing} />

<span class="a5e-spells-footer__stats">
  {#if openBooks.length > 1}
    <span>{_loc("A5E.spells.dc")}</span>
    {#each openBooks as book (book.id)}
      <span
        data-tooltip="{_loc('A5E.spellsPage.spellAttack')} {formatModifier(
          attributes.prof + book.mod,
        )}"
        data-tooltip-direction="UP"
      >
        {book.name} <strong>{book.dc}</strong>
      </span>
    {/each}
  {:else}
    {@const { dc, attack } = getSpellStats(actor, openBooks[0])}
    <span>
      {_loc("A5E.spellsPage.spellAttack")}
      <strong>{formatModifier(attack)}</strong>
    </span>
    <span>{_loc("A5E.spells.dc")} <strong>{dc}</strong></span>
  {/if}
</span>

<style>
  .a5e-spells-footer__group {
    display: flex;
    gap: 0.3rem;
    align-items: center;
    white-space: nowrap;
  }

  .a5e-spells-footer__group--over {
    color: var(--a5e-color-warn);
  }

  .a5e-spells-footer__stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.6rem;
    margin-left: auto;
  }
</style>
