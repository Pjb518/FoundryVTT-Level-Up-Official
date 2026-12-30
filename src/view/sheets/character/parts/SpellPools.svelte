<script lang="ts">
  import { getSheetActor, getSheetApp } from "#utils/sheets/sheetContext.ts";
  import { getSpellMaxKey, type SpellBookEntry } from "#utils/sheets/lists/spellBooks.ts";
  import AmountInput from "#view/sheets/shared/list/AmountInput.svelte";

  type Props = {
    /** Holds the books whose resources to show. */
    books: SpellBookEntry[];
    /** Lets the maximums be typed. */
    editing: boolean;
  };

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
    const shows = (key: string) => books.some((book) => book.config[key]);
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

  let { books, editing }: Props = $props();

  let actor: any = getSheetActor();
  let sheet: any = getSheetApp();

  const canChange = actor.isOwner && sheet.isEditable;
  const maxKey = getSpellMaxKey(actor);

  let pools = $derived.by(getPools);
</script>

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

<style>
  .a5e-spells-footer__group {
    display: flex;
    gap: 0.3rem;
    align-items: center;
    white-space: nowrap;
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
    border-radius: var(--a5e-radius-sm);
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
</style>
