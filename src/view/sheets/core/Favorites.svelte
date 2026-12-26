<!--
  @component
  Lists an actor's favorite items, in the order of the items.

  Needs the `actor`, `sheet` and `sheetIsLocked` contexts, for the rows.
-->
<script lang="ts">
  import ItemRow from "../rows/ItemRow.svelte";
  import RowUses from "../rows/RowUses.svelte";
  import { getFavoriteRolls } from "./getFavoriteRolls.ts";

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

{#snippet columns(item: any, usesActionId: string | null, isAction: boolean)}
  {@const rolls = getFavoriteRolls(actor.reactive, item.reactive, isAction ? usesActionId : null)}
  {@const source = usesActionId ? item.reactive.actions.get(usesActionId) : item.reactive.system}
  {@const hasUses = !!source.uses?.max}

  <!-- Leading empty cells are left out, so the row's text can run on over them. -->
  {#if rolls.roll}
    <span class="a5e-favorites__roll">{rolls.roll}</span>
  {/if}

  {#if rolls.roll || rolls.formula}
    <span class="a5e-favorites__formula" data-tooltip={rolls.damage || undefined}>
      {rolls.formula}
    </span>
  {/if}

  {#if rolls.roll || rolls.formula || hasUses}
    <span class="a5e-favorites__uses">
      <RowUses {item} actionId={usesActionId} />
    </span>
  {/if}
{/snippet}

<section class="a5e-favorites">
  <header class="a5e-favorites__header" class:a5e-favorites__header--owner={actor.isOwner}>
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
    width: 2.6rem;
  }

  .a5e-favorites__formula {
    width: 3.5rem;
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

  .a5e-favorites__header span {
    font-weight: normal;
  }

  .a5e-favorites__empty {
    margin: 0;
    padding: 0.75rem 0.5rem;
    color: var(--a5e-color-ink-quiet);
  }
</style>
