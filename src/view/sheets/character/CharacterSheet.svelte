<script lang="ts">
  import { untrack } from "svelte";
  import {
    setIsCombatView,
    setSheetActor,
    setSheetApp,
    setSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";
  import { actorSheetTempSettings } from "#stores/ActorSheetTempSettingsStore.svelte.ts";
  import { sheetTheme } from "#stores/sheetTheme.svelte.ts";
  import {
    followCombat,
    getSheetView,
    type SheetView,
    setSheetView,
  } from "#stores/sheetView.svelte.ts";

  import AbilityCards from "#view/sheets/shared/core/AbilityCards.svelte";
  import { changeNpcView, getNpcView } from "#utils/sheets/npcView.ts";
  import CompactView from "#view/sheets/character/compact/CompactView.svelte";
  import { getCombatId } from "#stores/sheets/getCombatId.svelte.ts";
  import LockToggle from "#view/sheets/shared/frame/LockToggle.svelte";
  import SheetBoundary from "#view/sheets/shared/frame/SheetBoundary.svelte";
  import SheetFrame from "#view/sheets/shared/frame/SheetFrame.svelte";
  import TabBar from "#view/sheets/shared/frame/TabBar.svelte";
  import Sidebar from "#view/sheets/shared/sidebar/Sidebar.svelte";
  import CombatHeader from "./CombatHeader.svelte";
  import FindAnything from "./FindAnything.svelte";
  import { getCharacterTabs } from "./getCharacterTabs.ts";

  function updateCurrentTab(name: string) {
    actorSheetTempSettings[actor.uuid].currentTab = name;
  }

  function changeView(next: SheetView) {
    if (actor.type === "npc") return changeNpcView(actor, next);

    setSheetView(actor.uuid, next);

    // Shows combat on Core, as the other pages look the same in both views.
    if (next === "combat") updateCurrentTab("core");
  }

  let { actor, sheet } = $props();

  let tabs = $derived(getCharacterTabs(actor));
  let currentTab = $derived(
    tabs.find(
      (tab) =>
        (tab.display ?? true) &&
        tab.name === actorSheetTempSettings[actor.uuid]?.currentTab,
    ) ?? tabs[0],
  );

  // Keeps NPCs out of the combat view, and leaves their sheet alone in a fight.
  let hasCombatView = $derived(actor.type === "character");

  let view: SheetView = $derived(hasCombatView ? getSheetView(actor.uuid) : getNpcView(actor));
  // Compact has no edit mode, whatever is stored.
  let isLocked = $derived(
    view === "compact" ||
      !actor.isEditable ||
      (actor.reactive.flags?.a5e?.sheetIsLocked ?? true),
  );
  let combatId = $derived(getCombatId(actor));
  let isCombatLayout = $derived(view === "combat" && currentTab.name === "core");

  // Follows the player's navigation setting for tabs down the side, in either view.
  let isSideNav = $derived(sheetTheme.navigation === "side");

  // Runs before the page is drawn, so a sheet opened during a combat never shows the old view.
  $effect.pre(() => {
    const id = combatId;

    untrack(() => {
      if (hasCombatView && followCombat(actor.uuid, id)) updateCurrentTab("core");
    });
  });

  // Sizes the window for the view, which Characters' windows leave alone.
  $effect(() => {
    const next = view;

    if (actor.type === "npc") untrack(() => sheet.applyNpcView(next));
  });

  // Shares these with the pages and their parts.
  setSheetActor(actor);
  setSheetApp(sheet);
  setSheetIsLocked(() => isLocked);
  setIsCombatView(() => isCombatLayout);
</script>

{#snippet nav()}
  <TabBar
    {tabs}
    {currentTab}
    onTabChange={updateCurrentTab}
    vertical={isCombatLayout || isSideNav}
  >
    {#snippet end()}
      <SheetBoundary name={_loc("A5E.boundary.find")}>
        <FindAnything />
      </SheetBoundary>
      <LockToggle {actor} {isLocked} />
    {/snippet}
  </TabBar>
{/snippet}

{#snippet sidebar()}
  <SheetBoundary name={_loc("A5E.boundary.sidebar")}>
    <Sidebar {actor} {isLocked} {view} onViewChange={changeView} />
  </SheetBoundary>
{/snippet}

{#snippet header()}
  <SheetBoundary name={_loc("A5E.boundary.header")}>
    <CombatHeader {actor} {isLocked} {view} onViewChange={changeView} />
  </SheetBoundary>
{/snippet}

{#snippet pageName()}
  <h2 class="a5e-page-name">{_loc(currentTab.label ?? currentTab.name)}</h2>
{/snippet}

{#snippet abilities()}
  <SheetBoundary name={_loc("A5E.boundary.abilities")}>
    <AbilityCards {actor} {isLocked} compact />
  </SheetBoundary>
{/snippet}

{#snippet footer()}
  <!-- Starts over on another page, so one page's error doesn't stay up on the next. -->
  {#key currentTab.name}
    <SheetBoundary name={_loc("A5E.boundary.footer")}>
      <currentTab.footerComponent />
    </SheetBoundary>
  {/key}
{/snippet}

{#if view === "compact"}
  <CompactView {actor} {sheet} onViewChange={changeView} />
{:else}
  <SheetFrame
    {nav}
    sidebar={isCombatLayout ? undefined : sidebar}
    header={isCombatLayout ? header : isSideNav ? pageName : undefined}
    footer={isCombatLayout ? abilities : currentTab.footerComponent ? footer : undefined}
    rail={isCombatLayout || isSideNav}
  >
    {#key currentTab.name}
      <SheetBoundary name={_loc(currentTab.label ?? currentTab.name)}>
        <currentTab.component />
      </SheetBoundary>
    {/key}
  </SheetFrame>
{/if}

<style>
  .a5e-page-name {
    flex: none;
    margin: 0;
    padding: 0.35rem 0.75rem;
    background: var(--a5e-gradient-bar);
    border: 0;
    border-bottom: 1px solid var(--a5e-color-frame-border);
    color: var(--a5e-color-frame-brass);
    font-family: var(--a5e-font-family-display);
    font-size: 1.3rem;
    line-height: 1.1;
  }
</style>
