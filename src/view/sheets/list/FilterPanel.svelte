<!--
  @component
  Shows a list's filters as chips that cycle through "show only", "hide" and off.

  It opens under its button and stays inside the sheet.
-->
<script lang="ts">
  import { cycleFilter, type FilterChoices, type FilterGroup } from "./listTools.ts";

  type Props = {
    groups: FilterGroup[];
    choices: FilterChoices;
    opener: HTMLElement;
    onClose: () => void;
  };

  function close(returnFocus = true) {
    if (returnFocus) opener.focus({ preventScroll: true });
    onClose();
  }

  function cycle(key: string) {
    choices[key] = cycleFilter(choices[key]);
  }

  function isAllShown(group: FilterGroup) {
    return group.options.every((option) => choices[option.key] === "show");
  }

  function toggleAll(group: FilterGroup) {
    const choice = isAllShown(group) ? undefined : "show";
    for (const option of group.options) choices[option.key] = choice;
  }

  function clearAll() {
    for (const key of Object.keys(choices)) choices[key] = undefined;
  }

  function isOpen(group: FilterGroup) {
    return !group.folded || !!unfolded[group.id];
  }

  function getShownOptions(group: FilterGroup) {
    if (!group.folded) return group.options;
    const term = (searches[group.id] ?? "").trim().toLocaleLowerCase();

    return group.options.filter((option) => option.label.toLocaleLowerCase().includes(term));
  }

  /** Clears the search before Escape closes the panel. */
  function onSearchKeyDown(event: KeyboardEvent, id: string) {
    if (event.key !== "Escape" || !searches[id]) return;

    event.preventDefault();
    event.stopPropagation();
    searches[id] = "";
  }

  function getChipLabel(name: string, key: string) {
    const state = { show: "A5E.listTools.chipShown", hide: "A5E.listTools.chipHidden" };
    const choice = choices[key];

    return _loc(choice ? state[choice] : "A5E.listTools.chipOff", { name });
  }

  /** Keeps keys from Foundry, which would close the window or move tokens. */
  function onKeyDown(event: KeyboardEvent) {
    event.stopPropagation();

    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  function onOutside(event: Event) {
    const target = event.target as Node;
    if (panel?.contains(target)) return;
    // Leaves the filter button to close the panel itself.
    if (event.type === "pointerdown" && opener.contains(target)) return;

    close(false);
  }

  function onFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next && next !== opener && !panel?.contains(next)) close(false);
  }

  function place(node: HTMLDivElement) {
    if (!node.matches(":popover-open")) node.showPopover();

    const box = (opener.closest(".application") ?? document.body).getBoundingClientRect();
    const anchor = opener.getBoundingClientRect();
    const top = anchor.bottom + 4;
    const left = Math.min(anchor.right - node.offsetWidth, box.right - node.offsetWidth - 4);

    node.style.top = `${top}px`;
    node.style.left = `${Math.max(box.left + 4, left)}px`;
    node.style.maxHeight = `${box.bottom - top - 4}px`;

    node.querySelector("button")?.focus({ preventScroll: true });
  }

  let { groups, choices, opener, onClose }: Props = $props();

  let panel: HTMLDivElement | undefined = $state();
  let unfolded: Record<string, boolean> = $state({});
  let searches: Record<string, string> = $state({});
</script>

<svelte:window onpointerdowncapture={onOutside} onwheelcapture={onOutside} onresize={() => close(false)} />

<div
  bind:this={panel}
  {@attach place}
  class="a5e-filter-panel"
  popover="manual"
  role="dialog"
  tabindex="-1"
  aria-label={_loc("A5E.listTools.filters")}
  onkeydown={onKeyDown}
  onfocusout={onFocusOut}
>
  {#each groups as group (group.id)}
    <!-- biome-ignore lint/a11y/useSemanticElements: A fieldset brings its own box and legend -->
    <div role="group" aria-label={group.label}>
      <header class="a5e-filter-panel__header">
        <h3>
          {#if group.folded}
            <button
              type="button"
              class="a5e-filter-panel__fold"
              aria-expanded={isOpen(group)}
              onclick={() => (unfolded[group.id] = !isOpen(group))}
            >
              <i class="fa-solid {isOpen(group) ? 'fa-chevron-down' : 'fa-chevron-right'}" inert></i>
              {group.label}
            </button>
          {:else}
            {group.label}
          {/if}
        </h3>
        <button type="button" class="a5e-filter-panel__all" onclick={() => toggleAll(group)}>
          {_loc(isAllShown(group) ? "A5E.listTools.clear" : "A5E.listTools.all")}
        </button>
      </header>

      {#if isOpen(group)}
        {@const options = getShownOptions(group)}
        {#if group.folded}
          <input
            type="search"
            class="a5e-filter-panel__search"
            value={searches[group.id] ?? ""}
            placeholder={_loc("A5E.listTools.search")}
            aria-label={_loc("A5E.listTools.searchGroup", { name: group.label })}
            autocomplete="off"
            oninput={({ currentTarget }) => (searches[group.id] = currentTarget.value)}
            onkeydown={(event) => onSearchKeyDown(event, group.id)}
          />
        {/if}

        <div class="a5e-filter-panel__chips">
          {#each options as option (option.key)}
            {@const choice = choices[option.key]}
            {@const count = option.count === undefined ? "" : ` (${option.count})`}
            <button
              type="button"
              class="a5e-filter-panel__chip"
              class:a5e-filter-panel__chip--show={choice === "show"}
              class:a5e-filter-panel__chip--hide={choice === "hide"}
              aria-label={getChipLabel(`${option.label}${count}`, option.key)}
              onclick={() => cycle(option.key)}
            >
              {#if choice}
                <i class="fa-solid {choice === 'show' ? 'fa-check' : 'fa-xmark'}" inert></i>
              {/if}
              <span>{option.label}</span>
              {#if option.count !== undefined}
                <small>{option.count}</small>
              {/if}
            </button>
          {:else}
            <span>{_loc("A5E.listTools.noMatch")}</span>
          {/each}
        </div>
      {/if}
    </div>
  {/each}

  <button
    type="button"
    class="a5e-filter-panel__chip"
    disabled={!Object.values(choices).some(Boolean)}
    onclick={clearAll}
  >
    {_loc("A5E.listTools.clearAll")}
  </button>
</div>

<style>
  .a5e-filter-panel {
    position: fixed;
    inset: auto;
    width: 23rem;
    margin: 0;
    padding: 0.6rem;
    overflow-y: auto;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-popover);
    color: var(--a5e-color-ink);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);
    box-shadow: 0 6px 14px var(--a5e-color-shadow);

    &:popover-open {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      align-items: flex-start;
    }

    & [role="group"] {
      width: 100%;
    }

    & button {
      width: auto;
      min-height: 0;
      margin: 0;
      font-family: var(--a5e-font-family-primary);

      &:focus-visible {
        outline: 2px solid var(--a5e-color-focus);
        outline-offset: 1px;
      }
    }

    & i {
      margin: 0;
    }
  }

  .a5e-filter-panel__header {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    margin-bottom: 0.2rem;

    & h3 {
      margin: 0;
      border: 0;
      color: var(--a5e-color-brass);
      font-family: var(--a5e-font-family-display);
      font-size: 1.1rem;
    }
  }

  .a5e-filter-panel .a5e-filter-panel__all {
    height: auto;
    padding: 0 0.3rem;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--a5e-color-ink-quiet);
    font-size: 0.75rem;
    text-decoration: underline;
    text-underline-offset: 2px;

    &:hover {
      background: var(--a5e-color-tint);
      color: var(--a5e-color-ink-strong);
    }
  }

  .a5e-filter-panel .a5e-filter-panel__fold {
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
    height: auto;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;

    & i {
      width: 0.8em;
      font-size: 0.7em;
    }
  }

  .a5e-filter-panel .a5e-filter-panel__search {
    width: 100%;
    height: 1.5rem;
    margin: 0 0 0.3rem;
    padding: 0 0.5rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink-strong);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);

    &::placeholder {
      color: var(--a5e-color-ink-quiet);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }

  .a5e-filter-panel__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }

  .a5e-filter-panel .a5e-filter-panel__chip {
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
    height: 1.5rem;
    padding: 0 0.5rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: transparent;
    color: var(--a5e-color-ink);
    font-size: var(--a5e-text-sm);

    &:hover:not(:disabled) {
      background: var(--a5e-color-tint);
    }

    &:disabled {
      opacity: 0.6;
    }

    &.a5e-filter-panel__chip--show {
      border-color: var(--a5e-color-accent);
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);
    }

    &.a5e-filter-panel__chip--hide {
      border-color: var(--a5e-color-warn);
      color: var(--a5e-color-warn);
      text-decoration: line-through;
    }
  }
</style>
