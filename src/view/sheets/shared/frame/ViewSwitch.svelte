<script lang="ts">
  import type { SheetView } from "#stores/sheetView.svelte.ts";
  import { keepFocus } from "#utils/sheets/dom/keepFocus.ts";

  type Props = {
    view: SheetView;
    onViewChange: (view: SheetView) => void;
    /** Offers an NPC's Compact and Full in place of a Character's two views. */
    npc?: boolean;
  };

  let { view, onViewChange, npc = false }: Props = $props();

  let views = $derived<{ key: SheetView; label: string; icon: string }[]>(
    npc
      ? [
          { key: "compact", label: "A5E.sheet.viewCompact", icon: "fa-compress" },
          { key: "regular", label: "A5E.sheet.viewFull", icon: "fa-expand" },
        ]
      : [
          { key: "regular", label: "A5E.sheet.viewRegular", icon: "fa-user" },
          { key: "combat", label: "A5E.sheet.viewCombat", icon: "fa-swords" },
        ],
  );
</script>

<!-- biome-ignore lint/a11y/useSemanticElements: a fieldset brings form styling -->
<div class="a5e-view-switch" role="group" aria-label={_loc("A5E.sheet.view")}>
  {#each views as { key, label, icon } (key)}
    <button
      type="button"
      class="a5e-view-switch__button"
      aria-pressed={view === key}
      onclick={({ currentTarget }) =>
        keepFocus(currentTarget, '.a5e-view-switch [aria-pressed="true"]', () => onViewChange(key))}
    >
      <i class="fa-solid {icon}" inert></i>
      <span>{_loc(label)}</span>
    </button>
  {/each}
</div>

<style>
  .a5e-view-switch {
    display: flex;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    border: 1px solid var(--a5e-color-frame-edge);
    border-radius: 4px;
    background: var(--a5e-color-frame-well);
    /* Keeps both words in the sidebar, beside the rest button. */
    font-size: 0.8125rem;
  }

  .a5e-view-switch__button {
    display: flex;
    flex: 1 1 auto;
    gap: 0.25rem;
    align-items: center;
    justify-content: center;
    width: auto;
    min-width: 0;
    height: 1.875rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.2rem;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--a5e-color-frame-ink);
    font-size: inherit;
    white-space: nowrap;

    & i {
      /* Evens out icons, which Font Awesome 7 gives the same wide box. */
      --fa-width: auto;
      margin: 0;
    }

    & span {
      overflow: hidden;
      text-overflow: ellipsis;
    }

    &:hover {
      background: var(--a5e-color-frame-tint);
      color: var(--a5e-color-frame-ink-strong);
    }

    &[aria-pressed="true"] {
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);
      font-weight: var(--a5e-text-semibold);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: -2px;
    }
  }
</style>
