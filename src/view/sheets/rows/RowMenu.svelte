<!--
  @component
  The menu of a row or a toolbar button, opened at a point of the window and kept inside its sheet.
-->
<script lang="ts">
  import type { RowCommand, RowGroup } from "./getRowFunctions.ts";

  type Props = {
    groups: RowGroup[];
    /** The row's name. */
    name?: string;
    /** Names a menu that is not a row's. */
    label?: string;
    x: number;
    y: number;
    opener: HTMLElement;
    onClose: () => void;
  };

  let { groups, name, label, x, y, opener, onClose }: Props = $props();

  function getItems(): HTMLButtonElement[] {
    return [...(menu?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
  }

  function close(returnFocus = true) {
    if (returnFocus) opener.focus({ preventScroll: true });
    onClose();
  }

  function run(command: RowCommand) {
    close();
    command.run();
  }

  /** Keeps keys from Foundry, which would close the window or move tokens. */
  function onKeyDown(event: KeyboardEvent) {
    event.stopPropagation();

    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      close();
      return;
    }

    const items = getItems();
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = {
      ArrowDown: (at + 1) % items.length,
      ArrowUp: at <= 0 ? items.length - 1 : at - 1,
      Home: 0,
      End: items.length - 1,
    }[event.key];

    if (next === undefined) return;

    event.preventDefault();
    items[next].focus();
  }

  function onOutside(event: Event) {
    const target = event.target as Node;
    if (menu?.contains(target)) return;
    // The menu button closes the menu itself.
    if (event.type === "pointerdown" && opener.contains(target)) return;

    close(false);
  }

  /** Shows the menu above everything, then moves it inside the sheet. */
  function place(node: HTMLDivElement) {
    if (!node.matches(":popover-open")) node.showPopover();

    const box = (opener.closest(".application") ?? document.body).getBoundingClientRect();
    node.style.maxHeight = `${box.height - 8}px`;

    const width = node.offsetWidth;
    const height = node.offsetHeight;
    node.style.left = `${Math.max(box.left + 4, Math.min(x, box.right - width - 4))}px`;
    node.style.top = `${Math.max(box.top + 4, Math.min(y, box.bottom - height - 4))}px`;

    node.querySelector("button")?.focus({ preventScroll: true });
  }

  let menu: HTMLDivElement | undefined = $state();
</script>

<svelte:window onpointerdowncapture={onOutside} onwheelcapture={onOutside} onresize={() => close(false)} />

<div
  bind:this={menu}
  {@attach place}
  class="a5e-row-menu"
  popover="manual"
  role="menu"
  tabindex="-1"
  aria-label={label ?? _loc("A5E.rows.options", { name })}
  onkeydown={onKeyDown}
  oncontextmenu={(event) => {
    event.preventDefault();
    event.stopPropagation();
  }}
>
  {#each groups as group (group.commands[0].id)}
    <!-- biome-ignore lint/a11y/useSemanticElements: A fieldset is not a menu group -->
    <div class="a5e-row-menu__group" role="group" aria-label={group.label}>
      {#if group.asList}
        <span class="a5e-row-menu__heading" aria-hidden="true">{group.label}</span>
      {/if}
      {#each group.commands as command (command.id)}
        <!-- biome-ignore lint/a11y/useAriaPropsSupportedByRole: Only choices get aria-checked -->
        <button
          type="button"
          class="a5e-row-menu__item"
          role={command.checked === undefined ? "menuitem" : "menuitemradio"}
          aria-checked={command.checked}
          tabindex="-1"
          onclick={() => run(command)}
        >
          <i class={command.icon} inert></i>
          <span>{command.label}</span>
          {#if command.checked}
            <i class="fa-solid fa-check a5e-row-menu__check" inert></i>
          {/if}
        </button>
      {/each}
    </div>
  {/each}
</div>

<style>
  .a5e-row-menu {
    position: fixed;
    inset: auto;
    min-width: 12rem;
    max-width: 18rem;
    margin: 0;
    padding: 0.25rem;
    overflow-y: auto;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-popover);
    color: var(--a5e-color-ink);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);
    box-shadow: 0 6px 14px var(--a5e-color-shadow);

    & i {
      flex: none;
      width: 1rem;
      margin: 0;
      text-align: center;
    }
  }

  .a5e-row-menu__group + .a5e-row-menu__group {
    margin-top: 0.25rem;
    padding-top: 0.25rem;
    border-top: 1px solid var(--a5e-color-line);
  }

  .a5e-row-menu__heading {
    display: block;
    padding: 0.1rem 0.4rem;
    color: var(--a5e-color-brass);
    font-size: var(--a5e-text-xs);
  }

  .a5e-row-menu__item {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    justify-content: flex-start;
    width: 100%;
    height: auto;
    min-height: 1.75rem;
    margin: 0;
    padding: 0.2rem 0.4rem;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: inherit;
    font: inherit;
    line-height: 1.2;
    text-align: left;

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }

  .a5e-row-menu__item .a5e-row-menu__check {
    margin-left: auto;
  }
</style>
