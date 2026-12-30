<script lang="ts">
  import type { Snippet } from "svelte";
  import { cubicOut } from "svelte/easing";
  import { prefersReducedMotion } from "svelte/motion";
  import { slide } from "svelte/transition";
  import type { Tab } from "#view/navigation/data.ts";
  import { keepFocus } from "#utils/sheets/dom/keepFocus.ts";

  type Props = {
    tabs: Tab[];
    currentTab: Tab;
    onTabChange: (name: string) => void;
    /** Controls at the far end, such as the lock. */
    end?: Snippet;
    vertical?: boolean;
  };

  /** Slides the marker over from the last open tab. */
  function glide(node: HTMLElement) {
    const to = node.getBoundingClientRect();
    if (!from || !to.width || !to.height) return { duration: 0 };

    const x = from.left - to.left;
    const y = from.top - to.top;
    const stretch = from.width / to.width - 1;

    return {
      duration,
      easing: cubicOut,
      css: (_t: number, u: number) =>
        `transform: translate(${u * x}px, ${u * y}px) scaleX(${1 + u * stretch})`,
    };
  }

  let { tabs, currentTab, onTabChange, end, vertical = false }: Props = $props();

  let nav: HTMLElement;
  let from: DOMRect | undefined;

  let currentName = $derived(currentTab.name);
  let duration = $derived(prefersReducedMotion.current ? 0 : 250);

  // Measures the marker before the change removes it from the last tab.
  $effect.pre(() => {
    void currentName;
    from = nav?.querySelector(".a5e-tab-bar__marker")?.getBoundingClientRect();
  });
</script>

<div class={["a5e-tab-bar", { "a5e-tab-bar--vertical": vertical }]}>
  <nav bind:this={nav} class="a5e-tab-bar__tabs" aria-label={_loc("A5E.sheet.pages")}>
    {#each tabs as { name, label, icon, display, count } (name)}
      {#if display ?? true}
        {@const text = _loc(label ?? name)}
        {@const isCurrent = name === currentName}

        <button
          type="button"
          class={["a5e-tab-bar__tab", { "a5e-tab-bar__tab--current": isCurrent }]}
          aria-label={count ? `${text} (${count})` : text}
          aria-current={isCurrent ? "page" : undefined}
          data-tooltip={text}
          data-tooltip-direction={vertical ? "RIGHT" : "UP"}
          onclick={({ currentTarget }) =>
            keepFocus(currentTarget, '.a5e-tab-bar [aria-current="page"]', () => onTabChange(name))}
        >
          {#if isCurrent}
            <span class="a5e-tab-bar__marker" in:glide></span>
          {/if}

          <i class={icon} inert></i>

          {#if isCurrent && !vertical}
            <span
              class="a5e-tab-bar__label"
              transition:slide={{ axis: "x", duration, easing: cubicOut }}
            >
              {text}
            </span>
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
    /* Keeps the marker behind the icons but above the bar. */
    isolation: isolate;
  }

  .a5e-tab-bar__tab {
    position: relative;
    display: inline-flex;
    /* Gives up width long before the open tab does. */
    flex: 0 100 auto;
    /* Wraps a name that does not fit out of sight, so it is never cut. */
    flex-wrap: wrap;
    align-content: flex-start;
    align-items: center;
    justify-content: center;
    /* Clips the wrapped name only, so the marker can cross from another tab. */
    overflow: visible clip;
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
    transition: var(--a5e-transition-colors);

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
  }

  .a5e-tab-bar__marker {
    position: absolute;
    z-index: -1;
    inset: auto 0.3rem 0;
    height: 3px;
    background: var(--a5e-color-frame-accent-ink);
    transform-origin: 0 0;
    pointer-events: none;
  }

  .a5e-tab-bar__count {
    min-width: 1rem;
    margin-inline-start: 0.4rem;
    padding: 0 0.2rem;
    border-radius: 0.5rem;
    background: var(--a5e-color-frame-ink-strong);
    color: var(--a5e-color-frame);
    font-size: 0.6875rem;
    line-height: 1rem;
    text-align: center;
  }

  .a5e-tab-bar__label {
    padding-inline-start: 0.4rem;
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
      overflow: visible;
    }

    & .a5e-tab-bar__tab--current {
      background: transparent;
      color: var(--a5e-color-on-accent);
    }

    & .a5e-tab-bar__marker {
      inset: 0;
      height: auto;
      background: var(--a5e-color-accent);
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
