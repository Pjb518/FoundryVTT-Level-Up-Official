<script lang="ts">
  import { tick } from "svelte";
  import {
    getSheetActor,
    getSheetApp,
    getSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";

  import { getCombatId } from "#stores/sheets/getCombatId.svelte.ts";
  import { watchEffects } from "#utils/sheets/effects/watchEffects.ts";
  import { getCharacterTabs } from "./getCharacterTabs.ts";
  import { getFindEntries, type FindEntry } from "#utils/sheets/character/getFindEntries.ts";
  import { getTextName, isGmSection } from "#utils/sheets/notes/getNotesPage.ts";
  import { findMatches } from "#utils/sheets/character/matchFind.ts";
  import {
    findQuotes,
    getSearchableTexts,
    revealQuote,
    type Quote,
    type SearchableText,
  } from "#utils/sheets/character/noteQuotes.ts";

  type Match = FindEntry & { quote?: Quote };

  type Props = {
    /** Leaves the button out for a caller with its own, which calls `toggle`. */
    hasButton?: boolean;
    isOpen?: boolean;
  };

  export function toggle() {
    if (isOpen) closePanel();
    else openPanel();
  }

  async function openPanel() {
    opener = document.activeElement as HTMLElement | null;
    query = "";
    marked = 0;
    texts = [];
    isOpen = true;
    texts = await getSearchableTexts(actor);
  }

  function closePanel() {
    isOpen = false;
    opener?.focus({ preventScroll: true });
  }

  function run(match: Match) {
    closePanel();
    match.run();
  }

  function getEntries(): FindEntry[] {
    watchEffects();
    const doc = actor.reactive;
    for (const item of doc.items) item.reactive.system;
    const id = getCombatId(actor);

    return getFindEntries({
      actor: doc,
      sheet,
      isLocked: sheetIsLocked(),
      tabs: getCharacterTabs(doc),
      round: id ? (game.combats?.get(id)?.round ?? null) : null,
    });
  }

  function getMatches(): Match[] {
    const quotes: Match[] = findQuotes(texts, query).map((quote) => ({
      name: `${quote.before}${quote.found}${quote.after}`,
      kind: getTextName(quote.field, actor.type === "npc"),
      side: "",
      icon: isGmSection(quote.section) ? "fa-solid fa-eye-slash" : "fa-solid fa-file-lines",
      quote,
      run: () => revealQuote(sheet, actor, quote),
    }));

    return findMatches<Match>(entries, query, quotes);
  }

  function getHint() {
    if (!actor.isOwner) return _loc("A5E.find.hintView");
    return _loc(sheetIsLocked() ? "A5E.find.hint" : "A5E.find.hintOpen");
  }

  /** Says whether the key is meant for this sheet and no text field. */
  function opensPanel(event: KeyboardEvent) {
    if (event.key !== "/" || isOpen || event.metaKey || (event.ctrlKey && !event.altKey)) {
      return false;
    }

    const target = event.target as HTMLElement;
    if (target.closest?.("input, textarea, select, [contenteditable]:not([contenteditable='false'])")) {
      return false;
    }

    // Leaves the key to the window in front when nothing is focused.
    if (target === document.body) return (ui as any).activeWindow === sheet;

    return !!sheet.element?.contains(target);
  }

  function onWindowKeyDown(event: KeyboardEvent) {
    if (!opensPanel(event)) return;

    event.preventDefault();
    event.stopPropagation();
    openPanel();
  }

  /** Says whether this is this sheet's button, which may be the caller's. */
  function isButton(node: Node) {
    return !!sheet.element?.contains(node) && !!(node as Element).closest?.(".a5e-find__open");
  }

  function onPointerDown(event: PointerEvent) {
    const target = event.target as Node;
    if (!isOpen || panel?.contains(target) || isButton(target)) return;

    isOpen = false;
  }

  /** Closes it when Tab leaves it, as Escape would then close the window. */
  function onFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next && !panel?.contains(next) && !isButton(next)) isOpen = false;
  }

  /** Keeps these keys from Foundry, which would close the window on Escape. */
  async function onPanelKeyDown(event: KeyboardEvent) {
    const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
    if (!["Escape", "Enter", "ArrowDown", "ArrowUp"].includes(event.key)) return;

    event.preventDefault();
    event.stopPropagation();

    if (event.key === "Escape") return closePanel();
    if (!matches.length) return;
    if (event.key === "Enter") return run(matches[at]);

    marked = (at + steps[event.key] + matches.length) % matches.length;
    await tick();
    panel?.querySelector("[aria-selected='true']")?.scrollIntoView({ block: "nearest" });
  }

  function focusSearch(input: HTMLInputElement) {
    input.focus({ preventScroll: true });
  }

  const actor: any = getSheetActor();
  const sheet: any = getSheetApp();
  const sheetIsLocked = getSheetIsLocked();
  const id = $props.id();

  let { hasButton = true, isOpen = $bindable(false) }: Props = $props();
  let panel: HTMLElement | undefined = $state();
  let opener: HTMLElement | null = null;

  let query = $state("");
  let marked = $state(0);
  let texts: SearchableText[] = $state.raw([]);

  let entries = $derived(isOpen ? getEntries() : []);
  let matches = $derived(isOpen ? getMatches() : []);
  let at = $derived(Math.min(marked, Math.max(0, matches.length - 1)));
</script>

<svelte:window onkeydowncapture={onWindowKeyDown} onpointerdowncapture={onPointerDown} />

{#if hasButton}
  <button
    type="button"
    class="a5e-find__open a5e-bare-button"
    aria-label={_loc("A5E.find.button")}
    aria-haspopup="dialog"
    aria-expanded={isOpen}
    data-tooltip={_loc("A5E.find.button")}
    data-tooltip-direction="UP"
    onclick={toggle}
  >
    <i class="fa-solid fa-magnifying-glass" inert></i>
  </button>
{/if}

{#if isOpen}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    bind:this={panel}
    class="a5e-find"
    role="dialog"
    tabindex="-1"
    aria-label={_loc("A5E.find.title")}
    onkeydown={onPanelKeyDown}
    onfocusout={onFocusOut}
  >
    <input
      {@attach focusSearch}
      type="text"
      class="a5e-find__input"
      role="combobox"
      placeholder={_loc("A5E.find.title")}
      aria-label={_loc("A5E.find.title")}
      aria-controls="{id}-matches"
      aria-expanded={!!matches.length}
      aria-activedescendant={matches.length ? `${id}-${at}` : undefined}
      autocomplete="off"
      spellcheck="false"
      value={query}
      oninput={({ currentTarget }) => {
        query = currentTarget.value;
        marked = 0;
      }}
    />

    {#if !query.trim()}
      <p class="a5e-find__none">{getHint()}</p>
    {:else if !matches.length}
      <p class="a5e-find__none">{_loc("A5E.find.none")}</p>
    {:else}
      <div class="a5e-find__list" id="{id}-matches" role="listbox" aria-label={_loc("A5E.find.matches")}>
        {#each matches as match, index (index)}
          <button
            type="button"
            class={["a5e-find__match", { "a5e-find__match--marked": index === at }]}
            id="{id}-{index}"
            role="option"
            aria-selected={index === at}
            tabindex="-1"
            onclick={() => run(match)}
          >
            {#if match.img}
              <img src={match.img} alt="" />
            {:else}
              <i class={match.icon} inert></i>
            {/if}

            <span class="a5e-find__name">
              {#if match.quote}
                {match.quote.before}<mark>{match.quote.found}</mark>{match.quote.after}
              {:else}
                {match.name}
              {/if}
            </span>

            <span class="a5e-find__side">{match.side}</span>
            <em class="a5e-find__kind">{match.kind}</em>
          </button>
        {/each}
      </div>
    {/if}
  </div>
{/if}

<style>
  .a5e-find__open {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: auto;
    min-width: 2.25rem;
    height: 2.5rem;
    margin-inline-start: auto;
    border-radius: 0;
    color: var(--a5e-color-frame-brass);
    font-size: 0.9rem;

    &:hover {
      background: var(--a5e-color-frame-tint);
      color: var(--a5e-color-frame-ink-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: -2px;
    }
  }

  /* Places it at the foot above the lock when the tabs run down the side. */
  :global(.a5e-tab-bar--vertical) .a5e-find__open {
    margin: auto 0 0;
  }

  .a5e-find {
    position: absolute;
    z-index: 6;
    top: 3rem;
    left: 50%;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    width: min(23rem, calc(100% - 1rem));
    max-height: calc(100% - 3.5rem);
    padding: 0.4rem;
    translate: -50% 0;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-page);
    box-shadow: 0 6px 14px var(--a5e-color-shadow);
    color: var(--a5e-color-ink);
  }

  .a5e-find__input {
    flex: none;
    width: 100%;
    height: 2rem;
    font-size: 0.9375rem;
  }

  .a5e-find__none {
    margin: 0;
    padding: 0.35rem 0.4rem;
    color: var(--a5e-color-ink-quiet);
  }

  .a5e-find__list {
    min-height: 0;
    margin: 0;
    padding: 0;
    overflow-y: auto;
  }

  .a5e-find__match {
    display: grid;
    grid-template-columns: 1.6rem minmax(0, 1fr) fit-content(35%) auto;
    gap: 0.4rem;
    align-items: center;
    width: 100%;
    height: auto;
    min-height: 1.9rem;
    margin: 0;
    padding: 0.1rem 0.4rem 0.1rem 0.15rem;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--a5e-color-ink);
    font-size: var(--a5e-text-sm);
    text-align: left;

    & img {
      width: 1.5rem;
      height: 1.5rem;
      border: 0;
      border-radius: 3px;
    }

    & i {
      justify-self: center;
      margin: 0;
      color: var(--a5e-color-brass);
    }

    &:hover {
      background: var(--a5e-color-tint);
    }
  }

  .a5e-find__match--marked {
    background: var(--a5e-color-tint);
    box-shadow: inset 0 0 0 1px var(--a5e-color-accent-ink);
  }

  .a5e-find__name,
  .a5e-find__side {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .a5e-find__name mark {
    background: transparent;
    color: var(--a5e-color-accent-ink);
    font-weight: var(--a5e-text-semibold);
  }

  .a5e-find__side,
  .a5e-find__kind {
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
  }
</style>
