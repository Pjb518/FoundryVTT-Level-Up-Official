<!--
  @component
  Opens the compendium browser from an empty page, with the page's search and filters.
-->
<script lang="ts">
  import {
    CompendiumBrowser,
    type CompendiumBrowserTab,
  } from "../../dialogs/initializers/CompendiumBrowser.svelte.ts";
  import { getBrowserSearch } from "./getBrowserSearch.ts";
  import type { FilterGroup } from "./listTools.ts";
  import type { ListView } from "./listViews.svelte.ts";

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
