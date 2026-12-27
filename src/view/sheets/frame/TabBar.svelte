<!--
  @component
  Shows a frame's pages as icon tabs, with the name on the active one.

  Down the side, the active one is filled instead of named.
-->
<script lang="ts">
  import { type Snippet, tick } from "svelte";
  import type { Tab } from "#view/navigation/data.ts";

  type Props = {
    tabs: Tab[];
    currentTab: Tab;
    onTabChange: (name: string) => void;
    /** Controls at the far end, such as the lock. */
    end?: Snippet;
    vertical?: boolean;
  };

  /** Puts focus back when changing page moved the tab bar, as between the combat and regular layouts. */
  async function changeTab(tab: HTMLElement, name: string) {
    const sheet = tab.closest(".application");
    onTabChange(name);
    await tick();

    if (tab.isConnected) return;
    sheet?.querySelector<HTMLElement>('.a5e-tab-bar [aria-current="page"]')?.focus({ preventScroll: true });
  }

  let { tabs, currentTab, onTabChange, end, vertical = false }: Props = $props();
</script>

<div class="a5e-tab-bar" class:a5e-tab-bar--vertical={vertical}>
  <nav class="a5e-tab-bar__tabs" aria-label={_loc("A5E.sheet.pages")}>
    {#each tabs as { name, label, icon, display, count } (name)}
      {#if display ?? true}
        {@const text = _loc(label ?? name)}
        {@const isCurrent = name === currentTab.name}

        <button
          type="button"
          class="a5e-tab-bar__tab"
          class:a5e-tab-bar__tab--current={isCurrent}
          aria-label={count ? `${text} (${count})` : text}
          aria-current={isCurrent ? "page" : undefined}
          data-tooltip={text}
          data-tooltip-direction={vertical ? "RIGHT" : "UP"}
          onclick={({ currentTarget }) => changeTab(currentTarget, name)}
        >
          <i class={icon} inert></i>

          {#if isCurrent && !vertical}
            <span class="a5e-tab-bar__label">{text}</span>
          {/if}

          {#if count}
            <span class="a5e-tab-bar__count">{count}</span>
          {/if}
        </button>
      {/if}
    {/each}
  </nav>

  {@render end?.()}
</div>

<style>
  .a5e-tab-bar {
    display: flex;
    flex: none;
    align-items: stretch;
    justify-content: space-between;
    min-width: 0;
    background: var(--a5e-gradient-bar);
    border-bottom: 1px solid var(--a5e-color-frame-border);
  }

  .a5e-tab-bar__tabs {
    display: flex;
    min-width: 0;
    padding-inline-start: 0.25rem;
  }

  .a5e-tab-bar__tab {
    position: relative;
    display: inline-flex;
    /* Gives up width long before the open tab does. */
    flex: 0 100 auto;
    /* Wraps a name that does not fit out of sight, so it is never cut. */
    flex-wrap: wrap;
    gap: 0.4rem;
    align-content: flex-start;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    width: auto;
    min-width: 1.5rem;
    height: 2.5rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.55rem;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--a5e-color-frame-brass);
    font-family: var(--a5e-font-family-primary);
    font-size: 0.9rem;

    & i {
      margin: 0;
      font-size: 1rem;
      line-height: 2.5rem;
    }

    &:hover {
      background: var(--a5e-color-frame-tint);
      color: var(--a5e-color-frame-ink-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: -2px;
    }
  }

  .a5e-tab-bar__tab--current {
    flex-shrink: 1;
    min-width: 2.25rem;
    color: var(--a5e-color-frame-ink-strong);
    font-weight: var(--a5e-text-semibold);

    &::after {
      content: "";
      position: absolute;
      inset: auto 0.3rem 0;
      height: 3px;
      background: var(--a5e-color-frame-accent-ink);
    }
  }

  .a5e-tab-bar__count {
    min-width: 1rem;
    padding: 0 0.2rem;
    border-radius: 0.5rem;
    background: var(--a5e-color-frame-ink-strong);
    color: var(--a5e-color-frame);
    font-size: 0.6875rem;
    line-height: 1rem;
    text-align: center;
  }

  .a5e-tab-bar__label {
    white-space: nowrap;
  }

  /* Lifts counts out of the line, to make room for every tab at 700px wide. */
  @container (max-width: 50rem) {
    .a5e-tab-bar__count {
      position: absolute;
      top: 0.15rem;
      right: 0;
    }
  }

  .a5e-tab-bar--vertical {
    flex-direction: column;
    width: 2.75rem;
    min-height: 0;
    padding-block: 0.375rem;
    background: var(--a5e-gradient-rail);
    border-right: 1px solid var(--a5e-color-frame-border);
    border-bottom: 0;

    & .a5e-tab-bar__tabs {
      flex-direction: column;
      min-height: 0;
      padding: 0;
      overflow-y: auto;
    }

    & .a5e-tab-bar__tab {
      flex: none;
    }

    & .a5e-tab-bar__tab--current {
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);

      &::after {
        content: none;
      }
    }

    & .a5e-tab-bar__count {
      position: absolute;
      top: 0.15rem;
      right: 0.2rem;
    }

    /* Shows only the lock's icon on the rail, with its name kept on the button. */
    & :global(.a5e-lock-toggle) {
      padding: 0;
    }

    & :global(.a5e-lock-toggle__label) {
      display: none;
    }
  }
</style>
