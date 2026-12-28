<script lang="ts">
  import ItemRow from "#view/sheets/shared/rows/SafeItemRow.svelte";
  import RowUses from "#view/sheets/shared/rows/RowUses.svelte";
  import { getFavoriteRolls } from "#utils/sheets/core/getFavoriteRolls.ts";

  type Props = {
    actor: any;
    isLocked: boolean;
  };

  function getFavorites() {
    return [...actor.reactive.items]
      .filter((item: any) => item.reactive.system.favorite === true)
      .filter((item: any) => !item.system.hidden || !isLocked)
      .sort((a: any, b: any) => a.sort - b.sort);
  }

  let { actor, isLocked }: Props = $props();

  let favorites = $derived.by(getFavorites);
</script>

{#snippet columns(item: any, actionId: string | null)}
  {@const rolls = getFavoriteRolls(actor.reactive, item.reactive, actionId)}

  <!-- Keeps empty cells, so the row's text stops before the columns. -->
  <span class="a5e-favorites__roll">{rolls.roll}</span>
  <span class="a5e-favorites__formula" data-tooltip={rolls.damage || undefined}>
    {rolls.formula}
  </span>
  <span class="a5e-favorites__uses">
    <RowUses {item} {actionId} />
  </span>
{/snippet}

<section class="a5e-favorites">
  <header class={["a5e-favorites__header", { "a5e-favorites__header--owner": actor.isOwner }]}>
    <h2 class="a5e-favorites__heading">{_loc("A5E.corePage.favorites")}</h2>

    {#if favorites.length}
      <span class="a5e-favorites__roll">{_loc("A5E.corePage.rollColumn")}</span>
      <span class="a5e-favorites__formula">{_loc("A5E.corePage.formulaColumn")}</span>
      <span class="a5e-favorites__uses">{_loc("A5E.rows.uses")}</span>
    {/if}
  </header>

  <ul class="a5e-favorites__list">
    {#each favorites as item (item.id)}
      <ItemRow {item} page="core" {columns} />
    {:else}
      <li class="a5e-favorites__empty">
        {_loc(actor.isOwner ? "A5E.corePage.emptyFavorites" : "A5E.corePage.emptyFavoritesView")}
      </li>
    {/each}
  </ul>
</section>

<style>
  .a5e-favorites {
    flex: none;
    container: favorites / inline-size;
  }

  .a5e-favorites__header {
    display: flex;
    align-items: flex-end;
    border-bottom: 1px solid var(--a5e-color-edge);
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);

    &.a5e-favorites__header--owner {
      padding-right: 1.3rem;
    }
  }

  .a5e-favorites__heading {
    flex: 1;
    margin: 0;
    border: 0;
    color: var(--a5e-color-brass);
    font-family: var(--a5e-font-family-display);
    font-size: var(--a5e-text-lg);
  }

  .a5e-favorites__list {
    margin: 0;
    padding: 0;
    list-style: none;

    /* Moves a row's marks under a name they would squeeze out. */
    & :global(.a5e-item-row__title) {
      flex-wrap: wrap;
    }
  }

  .a5e-favorites__roll,
  .a5e-favorites__formula,
  .a5e-favorites__uses {
    flex: none;
    overflow: hidden;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .a5e-favorites__roll {
    width: 3.25rem;
  }

  .a5e-favorites__formula {
    width: 4rem;
  }

  .a5e-favorites__uses {
    display: flex;
    justify-content: center;
    width: 3.75rem;
  }

  span.a5e-favorites__roll,
  span.a5e-favorites__formula {
    font-weight: var(--a5e-text-semibold);
  }

  /* Wraps a long formula rather than cutting it off. */
  span.a5e-favorites__formula {
    line-height: 1.15;
    overflow-wrap: anywhere;
    white-space: normal;
  }

  .a5e-favorites__header span {
    font-weight: normal;
  }

  .a5e-favorites__empty {
    margin: 0;
    padding: 0.75rem 0.5rem;
    color: var(--a5e-color-ink-quiet);
  }

  /* Puts the cells under the name when narrow, so that names stay readable. */
  @container favorites (max-width: 23rem) {
    .a5e-favorites__header span {
      display: none;
    }

    .a5e-favorites__list {
      & :global(.a5e-item-row__art),
      & :global(.a5e-item-row__more) {
        grid-row: 1 / span 2;
      }

      & :global(.a5e-item-row__main) {
        grid-area: 1 / 2 / 2 / span 2;
      }

      & :global(.a5e-item-row__columns) {
        grid-area: 2 / 2 / 3 / span 2;
        gap: 0.5rem;
        padding-left: 0.5rem;
      }
    }

    .a5e-favorites__list :is(.a5e-favorites__roll, .a5e-favorites__formula, .a5e-favorites__uses) {
      width: auto;

      &:empty {
        display: none;
      }
    }

    .a5e-favorites__list .a5e-favorites__formula {
      flex: 0 1 auto;
      min-width: 0;
      text-align: left;
    }
  }
</style>
