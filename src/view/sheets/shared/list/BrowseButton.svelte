<script lang="ts">
  import {
    CompendiumBrowser,
    type CompendiumBrowserTab,
  } from "#view/dialogs/initializers/CompendiumBrowser.svelte.ts";
  import { getBrowserSearch } from "#utils/sheets/lists/getBrowserSearch.ts";
  import type { FilterGroup } from "#utils/sheets/lists/listTools.ts";
  import type { ListView } from "#stores/sheets/listViews.svelte.ts";

  type Props = {
    tab: CompendiumBrowserTab;
    view: ListView;
    filterGroups: FilterGroup[];
  };

  let { tab, view, filterGroups }: Props = $props();
</script>

<button
  type="button"
  class="a5e-browse-button"
  onclick={() =>
    CompendiumBrowser.openWithFilters(tab, getBrowserSearch(tab, view, filterGroups))}
>
  <i class="fa-solid fa-book-atlas" inert></i>
  {_loc("A5E.listTools.browseShort")}
</button>

<style>
  .a5e-browse-button {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    width: auto;
    margin: 0.5rem auto 0;
  }
</style>
