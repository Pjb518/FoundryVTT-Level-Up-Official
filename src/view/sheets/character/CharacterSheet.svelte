<script lang="ts">
  import { setContext } from "svelte";
  import { actorSheetTempSettings } from "#stores/ActorSheetTempSettingsStore.svelte.ts";

  import LockToggle from "../frame/LockToggle.svelte";
  import SheetFrame from "../frame/SheetFrame.svelte";
  import TabBar from "../frame/TabBar.svelte";
  import Sidebar from "../sidebar/Sidebar.svelte";
  import { getCharacterTabs } from "./getCharacterTabs.ts";

  let { actor, sheet } = $props();

  function updateCurrentTab(name: string) {
    actorSheetTempSettings[actor.uuid].currentTab = name;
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

  // The old pages read these.
  setContext("actor", actor);
  setContext("sheet", sheet);
  setContext("sheetIsLocked", () => isLocked);
  setContext("interactionCurrentTab", () => currentInteractionTab);
</script>

{#snippet nav()}
  <TabBar {tabs} {currentTab} onTabChange={updateCurrentTab}>
    {#snippet end()}
      <LockToggle {actor} {isLocked} />
    {/snippet}
  </TabBar>
{/snippet}

{#snippet sidebar()}
  <Sidebar {actor} {isLocked} />
{/snippet}

{#snippet footer()}
  <currentTab.footerComponent />
{/snippet}

<SheetFrame {nav} {sidebar} footer={currentTab.footerComponent ? footer : undefined}>
  <currentTab.component />
</SheetFrame>
