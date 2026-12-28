<script lang="ts">
  import { tick } from "svelte";
  import { getSheetActor } from "#utils/sheets/sheetContext.ts";

  import CarryingCapacity from "#view/sheets/character/parts/CarryingCapacity.svelte";
  import { folded, setFolded } from "#stores/sheets/foldedSections.svelte.ts";
  import SettingRow from "#view/sheets/character/parts/SettingRow.svelte";
  import { getSettingSections, type SettingSection } from "#utils/sheets/character/settings.ts";

  type Id = SettingSection["id"];

  async function jumpTo(id: Id) {
    setFolded(id, false);
    await tick();

    if (!list) return;

    list.scrollTop = elements[id]?.offsetTop ?? 0;
    jumpedTo = list.scrollTop;
    current = id;
  }

  /** Marks the section at the top of the page, unless a jump put it there. */
  function followScroll() {
    if (!list || Math.abs(list.scrollTop - jumpedTo) < 2) return;

    const top = list.scrollTop + 8;
    jumpedTo = -10;
    current = sections.findLast(({ id }) => (elements[id]?.offsetTop ?? 0) <= top)?.id ?? "sheet";
  }

  const actor: any = getSheetActor();
  const sections = getSettingSections();
  const elements: Partial<Record<Id, HTMLElement>> = $state({});

  let list: HTMLElement | undefined;
  let jumpedTo = -10;
  let current: Id = $state("sheet");
</script>

<div class="a5e-settings">
  <nav class="a5e-settings__switches" aria-label={_loc("A5E.settingsPage.jumpTo")}>
    {#each sections as { id } (id)}
      <button
        type="button"
        class="a5e-settings__switch"
        aria-pressed={current === id}
        onclick={() => jumpTo(id)}
      >
        {_loc(`A5E.settingsPage.switches.${id}`)}
      </button>
    {/each}
  </nav>

  <div class="a5e-settings__list" bind:this={list} onscroll={followScroll}>
    {#each sections as { id, settings } (id)}
      {@const isFolded = folded[id] ?? false}

      <section bind:this={elements[id]}>
        <h2 class="a5e-settings__heading">
          <button
            type="button"
            class="a5e-settings__toggle"
            aria-expanded={!isFolded}
            onclick={() => setFolded(id, !isFolded)}
          >
            <i class="fa-solid fa-chevron-down" inert></i>
            <span>{_loc(`A5E.settingsPage.sections.${id}`)}</span>
          </button>
        </h2>

        {#if !isFolded}
          <ul class="a5e-settings__rows">
            {#each settings as setting (setting.path)}
              {#if setting.isShown?.(actor.reactive) ?? true}
                <SettingRow {actor} {setting} />
              {/if}
            {/each}

            {#if id === "inventory"}
              <CarryingCapacity {actor} />
            {/if}
          </ul>
        {/if}
      </section>
    {/each}
  </div>
</div>

<style>
  .a5e-settings {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.5rem;
    min-height: 0;
  }

  .a5e-settings__switches {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    overflow: hidden;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
  }

  .a5e-settings__switch {
    flex: 1 0 auto;
    width: auto;
    height: 1.7rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.4rem;
    border: 0;
    border-radius: 0;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-size: 0.8125rem;

    &:hover {
      background: var(--a5e-color-tint);
    }

    &[aria-pressed="true"] {
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }

  .a5e-settings__list {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }

  .a5e-settings__heading {
    margin: 0;
    border: 0;
    border-bottom: 1px solid var(--a5e-color-line);
    font-family: var(--a5e-font-family-display);
    font-size: 1.2rem;
  }

  .a5e-settings__toggle {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    justify-content: flex-start;
    width: 100%;
    height: 2rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.25rem;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--a5e-color-brass);
    font-family: inherit;
    font-size: inherit;

    & i {
      width: 1.1rem;
      margin: 0;
      font-size: 0.7rem;
      text-align: center;
      transition: rotate 150ms;
    }

    &[aria-expanded="false"] i {
      rotate: -90deg;
    }

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }

  .a5e-settings__rows {
    margin: 0;
    padding: 0.35rem 0 0.2rem;
    list-style: none;
  }
</style>
