<script lang="ts">
  import { formatModifier } from "#utils/formatModifier.ts";
  import {
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";
  import { getMaxPreparedSpells } from "#utils/getMaxPreparedSpells.ts";
  import AmountInput from "#view/sheets/shared/list/AmountInput.svelte";
  import { getPreparedTally } from "#utils/sheets/lists/getSpellList.ts";
  import { getOpenSpellBook, getSpellBooks } from "#utils/sheets/lists/spellBooks.ts";

  interface Pool {
    key: string;
    label: string;
    /** Holds null for a resource that only has a maximum. */
    current: number | null;
    max: number;
    currentPath: string;
    /** Stays empty where the maximum isn't typed. */
    maxPath: string;
    regain?: () => unknown;
    regainHint?: string;
  }

  function getPools(): Pool[] {
    const { attributes, spellResources, classes } = actor.reactive.system;
    const shows = (key: string) => openBooks.some((book) => book.config[key]);
    const startingClass = classes?.startingClass;
    const pools: Pool[] = [];

    const addResource = (key: string, label: string, hasCurrent = true) => {
      const { current, max } = spellResources[key];

      pools.push({
        key,
        label: _loc(label),
        current: hasCurrent ? current : null,
        max,
        currentPath: `system.spellResources.${key}.current`,
        maxPath: `system.spellResources.${key}.${maxKey}`,
      });
    };

    if (shows("showArtifactCharges")) {
      addResource("artifactCharges", "A5E.spells.spellcasting.artifactCharges");
    }
    if (shows("showSpellInventions")) {
      addResource("inventions", "A5E.spells.spellcasting.inventions", false);
    }

    if (startingClass === "psyknight") {
      const { current, max } = attributes.exertion;

      pools.push({
        key: "exertion",
        label: _loc("A5E.spells.spellcasting.psionicPoints"),
        current,
        max,
        currentPath: "system.attributes.exertion.current",
        // Skips typing the maximum with a Class to calculate it.
        maxPath: actor.reactive.automationAvailable ? "" : "system.attributes.exertion.max",
        regain: () => actor.recoverExertionUsingHitDice(),
        regainHint: _loc("A5E.exertion.rechargeFromHitDice"),
      });
    } else if (shows("showSpellPoints")) {
      addResource("points", "A5E.spells.spellcasting.points");

      if (startingClass === "psion") {
        Object.assign(pools.at(-1)!, {
          regain: () => actor.recoverPsionicPointsUsingHitDice(),
          regainHint: _loc("A5E.psionicDisciplines.rechargeFromHitDice"),
        });
      }
    }

    return pools;
  }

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
  // NPCs have no Classes to override, so they store the maximum itself.
  const maxKey = npc ? "max" : "override";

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
  let pools = $derived.by(getPools);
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

{#each pools as pool (pool.key)}
  <span class="a5e-spells-footer__group">
    <span>{pool.label}</span>

    {#if pool.current !== null}
      <AmountInput
        label={_loc("A5E.spellsPage.current", { name: pool.label })}
        value={pool.current}
        disabled={!canChange}
        onChange={(value) => update(pool.currentPath, value)}
      />
      <span>/</span>
    {/if}

    {#if editing && pool.maxPath}
      <AmountInput
        label={_loc("A5E.spellsPage.maximum", { name: pool.label })}
        value={pool.max}
        onChange={(value) => update(pool.maxPath, value)}
        getSaved={() => foundry.utils.getProperty(actor, pool.maxPath)}
      />
    {:else}
      <span>{pool.max}</span>
    {/if}

    {#if canChange && pool.regain && (pool.current ?? 0) < pool.max}
      <button
        type="button"
        class="a5e-spells-footer__regain"
        aria-label={pool.regainHint}
        data-tooltip={pool.regainHint}
        data-tooltip-direction="UP"
        onclick={pool.regain}
      >
        <i class="fa-solid fa-bolt" inert></i>
        <span>{_loc("A5E.maneuversPage.regain")}</span>
      </button>
    {/if}
  </span>
{/each}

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
    {@const book = openBooks[0]}
    {@const mod =
      book?.mod ?? actor.reactive.system.abilities[attributes.spellcasting || "int"].check.mod}
    <span>
      {_loc("A5E.spellsPage.spellAttack")}
      <strong>{formatModifier(attributes.prof + mod)}</strong>
    </span>
    <span>{_loc("A5E.spells.dc")} <strong>{book?.dc ?? attributes.spellDC}</strong></span>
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

  .a5e-spells-footer__group .a5e-spells-footer__regain {
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
    width: auto;
    height: 1.5rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.5rem;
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
      outline-offset: 0;
    }
  }

  .a5e-spells-footer__stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.6rem;
    margin-left: auto;
  }
</style>
