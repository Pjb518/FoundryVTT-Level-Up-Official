<!--
  @component
  Groups rows under a heading that folds, remembered per player.

  A folded group shows how many it holds.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { isRowOpen, setRowOpen } from "#stores/rowPreferences.svelte.ts";

  type Props = {
    title: string;
    count: number;
    /** Keeps what is folded apart between actors, pages and groups. */
    foldKey: string;
    /** Opens the group whatever is remembered, such as while searching. */
    forceOpen?: boolean;
    /** Draws column headings on the right. */
    columns?: Snippet;
    /** Takes the place of the title, beside a fold button of its own. */
    heading?: Snippet;
    /** Controls after the title. */
    tools?: Snippet;
    /** Keeps rows from being dragged to reorder outside this group. */
    sortGroup?: boolean;
    children: Snippet;
  };

  let {
    title,
    count,
    foldKey,
    forceOpen = false,
    columns,
    heading,
    tools,
    sortGroup = false,
    children,
  }: Props = $props();

  let open = $derived(forceOpen || isRowOpen(foldKey, true));
</script>

{#snippet fold()}
  <button
    type="button"
    class="a5e-list-section__fold"
    aria-label={heading ? title : undefined}
    aria-expanded={open}
    disabled={forceOpen}
    onclick={() => setRowOpen(foldKey, !open)}
  >
    <i class="fa-solid fa-chevron-down" inert></i>
    {#if !heading}
      <span>{title}</span>
      {#if !open}
        <span class="a5e-list-section__count">{count}</span>
      {/if}
    {/if}
  </button>
{/snippet}

<section data-sort-group={sortGroup ? "" : undefined}>
  <header class="a5e-list-section__heading">
    {#if heading}
      <div class="a5e-list-section__custom">
        {@render fold()}
        {@render heading()}
        {#if !open}
          <span class="a5e-list-section__count">{count}</span>
        {/if}
      </div>
    {:else}
      <h3>{@render fold()}</h3>
    {/if}

    {@render tools?.()}

    {#if open && count}
      {@render columns?.()}
    {/if}
  </header>

  {#if open}
    <ul class="a5e-list-section__list">
      {@render children()}
    </ul>
  {/if}
</section>

<style>
  .a5e-list-section__heading {
    display: flex;
    align-items: flex-end;
    padding-right: 1.3rem;
    border-bottom: 1px solid var(--a5e-color-edge);
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);

    & h3 {
      flex: 1;
      min-width: 0;
      margin: 0;
      border: 0;
      color: var(--a5e-color-brass);
      font-family: var(--a5e-font-family-display);
      font-size: 1.3rem;
      line-height: 1.1;
    }
  }

  .a5e-list-section__custom {
    display: flex;
    flex: 1;
    gap: 0.35rem;
    align-items: center;
    min-width: 0;
    color: var(--a5e-color-brass);
  }

  .a5e-list-section__heading .a5e-list-section__fold {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    width: auto;
    height: auto;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;

    &:hover:not(:disabled) {
      color: var(--a5e-color-ink-strong);
    }

    &:disabled {
      cursor: default;
      opacity: 1;
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }

    & i {
      margin: 0;
      font-size: 0.625rem;
    }

    &[aria-expanded="false"] i {
      rotate: -90deg;
    }
  }

  .a5e-list-section__count {
    color: var(--a5e-color-ink-quiet);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);
  }

  .a5e-list-section__list {
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
