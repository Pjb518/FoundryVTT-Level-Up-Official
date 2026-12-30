<script lang="ts">
  import type { SheetView } from "#stores/sheetView.svelte.ts";

  import ItemRow from "#view/sheets/shared/rows/SafeItemRow.svelte";
  import SheetBoundary from "#view/sheets/shared/frame/SheetBoundary.svelte";
  import CompactHeader from "./CompactHeader.svelte";

  type Props = {
    actor: any;
    sheet: any;
    onViewChange: (view: SheetView) => void;
  };

  function getFeatures(): any[] {
    const items = [...actor.reactive.items].filter((item: any) => item.type === "feature");
    return items.sort((a: any, b: any) => a.sort - b.sort);
  }

  let { actor, sheet, onViewChange }: Props = $props();

  let features = $derived.by(getFeatures);
</script>

<div class="a5e-compact">
  <SheetBoundary name={_loc("A5E.boundary.header")}>
    <CompactHeader {actor} {sheet} {onViewChange} />
  </SheetBoundary>

  <!-- Keeps rows from being dragged to reorder, which is for Full. -->
  <div class="a5e-compact__body" data-sorted>
    <SheetBoundary name={_loc("A5E.TabFeatures")}>
      <ul class="a5e-compact__list">
        {#each features as item (item.id)}
          <ItemRow {item} page="compact" hasFavoriteMark={false} />
        {/each}
      </ul>
    </SheetBoundary>
  </div>
</div>

<style>
  .a5e-compact {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }

  .a5e-compact__body {
    flex: 1 1 auto;
    min-height: 6rem;
    padding: 0.35rem 0.5rem 0.5rem;
    overflow-y: auto;
  }

  .a5e-compact__list {
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
