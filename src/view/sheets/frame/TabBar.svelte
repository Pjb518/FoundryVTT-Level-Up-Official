<!--
  @component
  Shows a frame's pages as icon tabs, with the name on the active one.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Tab } from "#view/navigation/data.ts";

  type Props = {
    tabs: Tab[];
    currentTab: Tab;
    onTabChange: (name: string) => void;
    /** Controls at the far end, such as the lock. */
    end?: Snippet;
  };

  let { tabs, currentTab, onTabChange, end }: Props = $props();
</script>

<div class="a5e-tab-bar">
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
          data-tooltip={isCurrent ? undefined : text}
          data-tooltip-direction="UP"
          onclick={() => onTabChange(name)}
        >
          <i class={icon} inert></i>

          {#if isCurrent}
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
    background: linear-gradient(var(--a5e-color-frame-accent), var(--a5e-color-frame-accent-deep));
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
    flex: none;
    gap: 0.4rem;
    align-items: center;
    justify-content: center;
    width: auto;
    min-width: 2.25rem;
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
    flex: 0 1 auto;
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
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
</style>
