<!--
  @component
  Shows one Bonus with what it applies to, where it is from, its value and a menu.

  Rows don't open. Needs the `actor` context.
-->
<script lang="ts">
  import { getContext } from "svelte";
  import RowMenu from "../../rows/RowMenu.svelte";
  import type { RowGroup } from "../../rows/getRowFunctions.ts";
  import type { Bonus } from "./getBonusList.ts";
  import { getBonusValue } from "./getBonusValue.ts";

  type Props = {
    bonus: Bonus;
    line: { short: string; full: string };
    functions: RowGroup[];
    draggable: boolean;
    /** Says where the dragged row would land on this one. */
    drop?: "before" | "after";
    ondragstart: (event: DragEvent) => void;
    ondragover: (event: DragEvent) => void;
    ondrop: (event: DragEvent) => void;
    ondragend: () => void;
  };

  function openMenu(event: MouseEvent) {
    if (!functions.length) return;
    event.preventDefault();

    const row = event.currentTarget as HTMLElement;
    const opener = row.querySelector<HTMLElement>("button") ?? row;
    // Places the menu by the row for the keyboard's menu key, which gives no position.
    const rect = (event.target as HTMLElement).getBoundingClientRect();
    const byKey = !event.clientX && !event.clientY;

    menu = {
      x: byKey ? rect.left : event.clientX,
      y: byKey ? rect.bottom : event.clientY,
      opener,
    };
  }

  function toggleMenu(event: MouseEvent) {
    const opener = event.currentTarget as HTMLElement;
    const rect = opener.getBoundingClientRect();

    menu = menu ? null : { x: rect.right, y: rect.bottom + 2, opener };
  }

  let {
    bonus,
    line,
    functions,
    draggable,
    drop,
    ondragstart,
    ondragover,
    ondrop,
    ondragend,
  }: Props = $props();

  const actor: any = getContext("actor");

  let menu: { x: number; y: number; opener: HTMLElement } | null = $state(null);

  let value = $derived.by(() => {
    actor.reactive.system;
    return getBonusValue(actor, bonus.type, bonus.data);
  });
  let optional = $derived(bonus.type !== "exertion" && bonus.data.default === false);
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<li
  class="a5e-bonus-row"
  data-bonus-id={bonus.id}
  data-drop={drop}
  {draggable}
  {ondragstart}
  {ondragover}
  {ondrop}
  {ondragend}
  oncontextmenu={openMenu}
>
  <img src={bonus.img} alt="" draggable="false" />

  <div class="a5e-bonus-row__main">
    <div class="a5e-bonus-row__title">
      <span class="a5e-bonus-row__name" data-tooltip={bonus.name}>{bonus.name}</span>

      {#if optional}
        <span class="a5e-bonus-row__tag" data-tooltip={_loc("A5E.bonusesPage.optionalHint")}>
          {_loc("A5E.bonusesPage.optional")}
        </span>
      {/if}
    </div>

    <span class="a5e-bonus-row__facts" data-tooltip={line.full}>{line.short}</span>
  </div>

  <span
    class="a5e-bonus-row__value"
    class:a5e-bonus-row__value--missing={value.missing}
    data-tooltip={value.hint || undefined}
  >
    {value.text}
  </span>

  {#if functions.length}
    <button
      type="button"
      class="a5e-bonus-row__more"
      aria-label={_loc("A5E.rows.options", { name: bonus.name })}
      aria-haspopup="menu"
      aria-expanded={!!menu}
      onclick={toggleMenu}
    >
      <i class="fa-solid fa-ellipsis-vertical" inert></i>
    </button>
  {/if}

  {#if menu}
    <RowMenu groups={functions} name={bonus.name} {...menu} onClose={() => (menu = null)} />
  {/if}
</li>

<style>
  .a5e-bonus-row {
    display: grid;
    grid-template-columns: 2.375rem minmax(0, 1fr) auto 1.3rem;
    align-items: center;
    min-height: 2.375rem;
    margin: 0;
    border-bottom: 1px solid var(--a5e-color-line);
    list-style: none;

    &:nth-child(even) {
      background: var(--a5e-color-stripe);
    }

    &[data-drop="before"] {
      box-shadow: inset 0 2px 0 var(--a5e-color-accent);
    }

    &[data-drop="after"] {
      box-shadow: inset 0 -2px 0 var(--a5e-color-accent);
    }

    & img {
      width: 2.375rem;
      height: 2.375rem;
      border: 1px solid var(--a5e-color-frame);
      border-radius: 0;
      background: var(--a5e-color-frame);
      object-fit: cover;
    }
  }

  .a5e-bonus-row__main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding-left: 0.5rem;
    line-height: 1.2;
  }

  .a5e-bonus-row__title {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    min-width: 0;
  }

  .a5e-bonus-row__name,
  .a5e-bonus-row__facts {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .a5e-bonus-row__name {
    color: var(--a5e-color-ink-strong);
    font-size: 0.9rem;
    font-weight: var(--a5e-text-semibold);
  }

  .a5e-bonus-row__tag {
    flex: none;
    padding: 0 0.2rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 2px;
    color: var(--a5e-color-brass);
    font-size: 0.6875rem;
    line-height: 1.2;
  }

  .a5e-bonus-row__facts {
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
  }

  .a5e-bonus-row__value {
    padding: 0 0.5rem;
    color: var(--a5e-color-ink-strong);
    font-size: 0.9375rem;
    font-weight: var(--a5e-text-semibold);
    white-space: nowrap;

    &.a5e-bonus-row__value--missing {
      color: var(--a5e-color-warn);
      font-size: var(--a5e-text-sm);
    }
  }

  .a5e-bonus-row .a5e-bonus-row__more {
    width: 1.3rem;
    height: 100%;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--a5e-color-ink-quiet);

    &:hover {
      background: var(--a5e-color-tint);
      color: var(--a5e-color-ink-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }

    & i {
      margin: 0;
    }
  }
</style>
