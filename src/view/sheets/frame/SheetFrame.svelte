<!--
  @component
  Lays out a framed actor sheet: an optional sidebar beside the tabs, the page and its footer.
-->
<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    nav: Snippet;
    children: Snippet;
    sidebar?: Snippet;
    footer?: Snippet;
  };

  let { nav, children, sidebar, footer }: Props = $props();
</script>

<div class="a5e-frame">
  {#if sidebar}
    <aside class="a5e-frame__sidebar">{@render sidebar()}</aside>
  {/if}

  <div class="a5e-frame__main">
    {@render nav()}

    <section class="a5e-frame__page">{@render children()}</section>

    {#if footer}
      <footer class="a5e-frame__footer">{@render footer()}</footer>
    {/if}
  </div>
</div>

<style>
  .a5e-frame {
    display: flex;
    width: 100%;
    height: 100%;
    min-height: 0;
    container-type: inline-size;
  }

  .a5e-frame__sidebar {
    display: flex;
    flex: none;
    flex-direction: column;
    width: 12.75rem;
    min-height: 0;
    background: linear-gradient(var(--a5e-color-frame-accent) 13rem, var(--a5e-color-frame));
    color: var(--a5e-color-frame-ink);
  }

  .a5e-frame__main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .a5e-frame__page {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding-block: 1rem 0.5rem;
    padding-inline: var(--a5e-spacing-sm);
    overflow: hidden;
  }

  .a5e-frame__footer {
    display: flex;
    flex-wrap: wrap;
    gap: var(--a5e-spacing-sm);
    align-items: center;
    justify-content: space-between;
    padding-block: 0.5rem;
    padding-inline: var(--a5e-spacing-sm);
    border-top: 1px solid var(--a5e-color-line);
    font-size: var(--a5e-text-sm);
  }
</style>
