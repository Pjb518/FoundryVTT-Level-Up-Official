<script lang="ts">
  import { setContext, untrack } from "svelte";
  import { actorSheetTempSettings } from "#stores/ActorSheetTempSettingsStore.svelte.ts";
  import {
    followFight,
    getSheetView,
    setSheetView,
    type SheetView,
  } from "#stores/sheetView.svelte.ts";

  import AbilityCards from "../core/AbilityCards.svelte";
  import { getFightId } from "../frame/getFightId.svelte.ts";

  import LockToggle from "../frame/LockToggle.svelte";
  import SheetFrame from "../frame/SheetFrame.svelte";
  import TabBar from "../frame/TabBar.svelte";
  import Sidebar from "../sidebar/Sidebar.svelte";
  import CombatHeader from "./CombatHeader.svelte";
  import { getCharacterTabs } from "./getCharacterTabs.ts";

  let { actor, sheet } = $props();

  function updateCurrentTab(name: string) {
    actorSheetTempSettings[actor.uuid].currentTab = name;
  }

  function changeView(next: SheetView) {
    setSheetView(actor.uuid, next);

    // The other pages look the same in both views, so combat shows on Core.
    if (next === "combat") updateCurrentTab("core");
  }

  const interactionTabs = ["basicAction", "downtime", "journey", "other"];

  let tabs = $derived(getCharacterTabs(actor));
  let currentTab = $derived(
    tabs.find(
      (tab) =>
        (tab.display ?? true) && tab.name === actorSheetTempSettings[actor.uuid]?.currentTab,
    ) ?? tabs[0],
  );

  let currentInteractionTab = $derived(
    interactionTabs.find(
      (name) => name === actorSheetTempSettings[actor.uuid]?.currentInteractionTab,
    ) ?? "journey",
  );

  let isLocked = $derived(!actor.isOwner || (actor.reactive.flags?.a5e?.sheetIsLocked ?? true));

  let view = $derived(getSheetView(actor.uuid));
  let fightId = $derived(getFightId(actor));
  let isCombatLayout = $derived(view === "combat" && currentTab.name === "core");

  // Runs before the page is drawn, so a sheet opened during a fight never shows the old view.
  $effect.pre(() => {
    const id = fightId;

    untrack(() => {
      if (followFight(actor.uuid, id)) updateCurrentTab("core");
    });
  });

  // The old pages read these.
  setContext("actor", actor);
  setContext("sheet", sheet);
  setContext("sheetIsLocked", () => isLocked);
  setContext("interactionCurrentTab", () => currentInteractionTab);
  setContext("isCombatView", () => isCombatLayout);
</script>

{#snippet nav()}
  <TabBar {tabs} {currentTab} onTabChange={updateCurrentTab} vertical={isCombatLayout}>
    {#snippet end()}
      <LockToggle {actor} {isLocked} />
    {/snippet}
  </TabBar>
{/snippet}

{#snippet sidebar()}
  <Sidebar {actor} {isLocked} {view} onViewChange={changeView} />
{/snippet}

{#snippet header()}
  <CombatHeader {actor} {isLocked} {view} onViewChange={changeView} />
{/snippet}

{#snippet abilities()}
  <AbilityCards {actor} {isLocked} compact />
{/snippet}

{#snippet footer()}
  <currentTab.footerComponent />
{/snippet}

<SheetFrame
  {nav}
  sidebar={isCombatLayout ? undefined : sidebar}
  header={isCombatLayout ? header : undefined}
  footer={isCombatLayout ? abilities : currentTab.footerComponent ? footer : undefined}
  rail={isCombatLayout}
>
  <currentTab.component />
</SheetFrame>
