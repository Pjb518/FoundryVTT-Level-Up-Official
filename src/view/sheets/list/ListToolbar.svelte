<!--
  @component
  Shows a list page's search, quick switch, filter, sort, add and compendium controls.

  What it holds is a view setting. Only "Keep this order" writes to the actor.
-->
<script lang="ts">
  import type { Snippet } from "svelte";

  import {
    CompendiumBrowser,
    type CompendiumBrowserTab,
  } from "../../dialogs/initializers/CompendiumBrowser.svelte.ts";

  import type { RowGroup } from "../rows/getRowFunctions.ts";
  import RowMenu from "../rows/RowMenu.svelte";
  import FilterPanel from "./FilterPanel.svelte";
  import { getBrowserSearch } from "./getBrowserSearch.ts";
  import { countFilters, type FilterGroup, type SortOrder } from "./listTools.ts";
  import type { ListView } from "./listViews.svelte.ts";

  type Props = {
    view: ListView;
    searchLabel: string;
    filterGroups: FilterGroup[];
    sorts: SortOrder[];
    quickSwitch?: Snippet;
    /** Saves what is shown as "my order". Left out for those who may not. */
    onKeepOrder?: () => unknown;
    /** Holds what Add offers, left out for those who may not add. */
    add?: {
      label: string;
      /** Lists the choices, left out when there is only one thing for the button to add. */
      options?: { value: string; label: string; icon: string }[];
      onAdd: (value: string) => unknown;
    };
    /** Names the browser section of what the page lists, offered to those who may add. */
    compendium?: CompendiumBrowserTab;
  };

  async function keepOrder() {
    await onKeepOrder?.();
    view.sort = "mine";
  }

  function getSortGroups(): RowGroup[] {
    const groups: RowGroup[] = [
      {
        label: _loc("A5E.listTools.sort"),
        commands: sorts.map(({ id, label, icon }) => ({
          id,
          label,
          icon,
          checked: id === sort.id,
          run: () => {
            view.sort = id;
          },
        })),
      },
    ];

    if (onKeepOrder && sort.compare && !view.search.trim() && !filterCount) {
      const label = _loc("A5E.listTools.keepOrder");
      groups.push({
        commands: [{ id: "keep", label, icon: "fa-solid fa-floppy-disk", run: keepOrder }],
      });
    }

    return groups;
  }

  function getAddGroups(): RowGroup[] {
    if (!add) return [];
    const { options, onAdd } = add;

    const commands = options?.map((o) => ({ ...o, id: o.value, run: () => onAdd(o.value) }));

    return [{ commands: commands ?? [] }];
  }

  function browse(tab: CompendiumBrowserTab) {
    CompendiumBrowser.openWithFilters(tab, getBrowserSearch(tab, view, filterGroups));
  }

  function toggleMenu(event: MouseEvent, kind: "sort" | "add") {
    const opener = event.currentTarget as HTMLElement;
    const rect = opener.getBoundingClientRect();

    menu = menu?.kind === kind ? null : { kind, opener, x: rect.left, y: rect.bottom + 4 };
  }

  function toggleFilters(event: MouseEvent) {
    filterOpener = filterOpener ? null : (event.currentTarget as HTMLElement);
  }

  /** Clears the search before Escape reaches Foundry, which would close the window. */
  function onSearchKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape" || !view.search) return;

    event.preventDefault();
    event.stopPropagation();
    view.search = "";
  }

  let {
    view,
    searchLabel,
    filterGroups,
    sorts,
    quickSwitch,
    onKeepOrder,
    add,
    compendium,
  }: Props = $props();

  let menu: { kind: "sort" | "add"; opener: HTMLElement; x: number; y: number } | null =
    $state(null);
  let filterOpener: HTMLElement | null = $state(null);

  let sort = $derived(sorts.find((order) => order.id === view.sort) ?? sorts[0]);
  let filterCount = $derived(countFilters(filterGroups, view.choices));
</script>

<div class="a5e-list-toolbar">
  {@render quickSwitch?.()}

  <label class="a5e-list-toolbar__search">
    <i class="fa-solid fa-magnifying-glass" inert></i>
    <input
      type="search"
      value={view.search}
      placeholder={_loc("A5E.listTools.search")}
      aria-label={searchLabel}
      autocomplete="off"
      oninput={({ currentTarget }) => (view.search = currentTarget.value)}
      onkeydown={onSearchKeyDown}
    />
  </label>

  {#if filterGroups.length}
    <button
      type="button"
      class="a5e-list-toolbar__button"
      aria-label={filterCount
        ? `${_loc("A5E.listTools.filter")} (${filterCount})`
        : _loc("A5E.listTools.filter")}
      aria-haspopup="dialog"
      aria-expanded={!!filterOpener}
      onclick={toggleFilters}
    >
      <i class="fa-solid fa-filter" inert></i>
      <span class="a5e-list-toolbar__label">{_loc("A5E.listTools.filter")}</span>
      {#if filterCount}
        <span class="a5e-list-toolbar__count">{filterCount}</span>
      {/if}
    </button>
  {/if}

  <button
    type="button"
    class="a5e-list-toolbar__button"
    aria-label={_loc("A5E.listTools.sortedBy", { name: sort.label })}
    aria-haspopup="menu"
    aria-expanded={menu?.kind === "sort"}
    onclick={(event) => toggleMenu(event, "sort")}
  >
    <i class="fa-solid fa-arrow-down-wide-short" inert></i>
    <span>{sort.label}</span>
    <i class="fa-solid fa-chevron-down" inert></i>
  </button>

  {#if add}
    <button
      type="button"
      class="a5e-list-toolbar__button"
      aria-label={add.label}
      aria-haspopup={add.options ? "menu" : undefined}
      aria-expanded={add.options ? menu?.kind === "add" : undefined}
      onclick={(event) => (add.options ? toggleMenu(event, "add") : add.onAdd(""))}
    >
      <i class="fa-solid fa-plus" inert></i>
      <span class="a5e-list-toolbar__label">{_loc("A5E.listTools.add")}</span>
    </button>

    {#if compendium}
      {@const label = _loc("A5E.listTools.browse")}
      <button
        type="button"
        class="a5e-list-toolbar__button"
        aria-label={label}
        data-tooltip={label}
        onclick={() => browse(compendium)}
      >
        <i class="fa-solid fa-book-atlas" inert></i>
      </button>
    {/if}
  {/if}
</div>

{#if filterOpener}
  <FilterPanel
    groups={filterGroups}
    choices={view.choices}
    opener={filterOpener}
    onClose={() => (filterOpener = null)}
  />
{/if}

{#if menu}
  {#key menu.kind}
    <RowMenu
      groups={menu.kind === "sort" ? getSortGroups() : getAddGroups()}
      label={menu.kind === "sort" ? _loc("A5E.listTools.sort") : (add?.label ?? "")}
      x={menu.x}
      y={menu.y}
      opener={menu.opener}
      onClose={() => (menu = null)}
    />
  {/key}
{/if}

<style>
  .a5e-list-toolbar {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;

    & i {
      flex: none;
      margin: 0;
    }
  }

  .a5e-list-toolbar__search {
    display: flex;
    flex: 1;
    gap: 0.35rem;
    align-items: center;
    min-width: 6rem;
    height: 1.7rem;
    padding: 0 0.5rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink-quiet);

    &:focus-within {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }

    & input {
      flex: 1;
      min-width: 0;
      height: 100%;
      margin: 0;
      padding: 0;
      border: 0;
      outline: 0;
      background: transparent;
      box-shadow: none;
      color: var(--a5e-color-ink-strong);
      font-family: var(--a5e-font-family-primary);
      font-size: var(--a5e-text-sm);

      &::placeholder {
        color: var(--a5e-color-ink-quiet);
      }
    }
  }

  .a5e-list-toolbar .a5e-list-toolbar__button {
    display: inline-flex;
    flex: none;
    gap: 0.35rem;
    align-items: center;
    width: auto;
    height: 1.7rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.6rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);
    white-space: nowrap;

    &:hover {
      background: var(--a5e-color-tint);
      color: var(--a5e-color-ink-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }

  .a5e-list-toolbar__count {
    min-width: 1rem;
    padding: 0 0.2rem;
    border-radius: 0.5rem;
    background: var(--a5e-color-ink);
    color: var(--a5e-color-page);
    font-size: 0.6875rem;
    line-height: 1rem;
    text-align: center;
  }

  @container (max-width: 775px) {
    .a5e-list-toolbar__label {
      display: none;
    }
  }
</style>
