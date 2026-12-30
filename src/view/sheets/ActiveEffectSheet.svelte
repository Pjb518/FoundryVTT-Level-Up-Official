<script lang="ts">
  import { setContext } from "svelte";

  import type { Tab } from "#view/navigation/data.ts";
  import NavigationBar from "#view/navigation/NavigationBar.svelte";
  import EffectSheetHeader from "./components/effect/EffectSheetHeader.svelte";
  import EffectChangesPage from "./pages/effect/EffectChangesPage.svelte";
  import EffectDescriptionPage from "./pages/effect/EffectDescriptionPage.svelte";
  import EffectLevelsPage from "./pages/effect/EffectLevelsPage.svelte";
  import EffectPropertiesPage from "./pages/effect/EffectPropertiesPage.svelte";
  import EffectRidersPage from "./pages/effect/EffectRidersPage.svelte";
  import EffectTriggersPage from "./pages/effect/EffectTriggersPage.svelte";

  type Props = {
    document: ActiveEffect;
    sheet: any;
  };

  function updateCurrentTab(name: string) {
    const newTabName = name ?? "description";
    currentTab = tabs.find((tab) => tab.name === newTabName) ?? tabs[0];
  }

  let { document, sheet }: Props = $props();

  let effect = document;

  const tabs: Tab[] = $state([
    {
      name: "description",
      label: "A5E.tabs.description",
      icon: "fa-solid fa-info-circle",
      component: EffectDescriptionPage,
    },
    {
      name: "properties",
      label: "A5E.tabs.properties",
      icon: "fa-solid fa-cog",
      component: EffectPropertiesPage,
    },
    {
      name: "effects",
      label: "A5E.tabs.changes",
      icon: "fa-solid fa-magic",
      component: EffectChangesPage,
    },
    {
      name: "levels",
      label: "A5E.tabs.levels",
      icon: "fa-solid fa-layer-group",
      component: EffectLevelsPage,
      display: effect.type === "condition",
    },
    {
      name: "triggers",
      label: "A5E.tabs.triggers",
      icon: "fa-solid fa-bolt",
      component: EffectTriggersPage,
    },
    {
      name: "riders",
      label: "A5E.tabs.riders",
      icon: "fa-solid fa-gift",
      component: EffectRidersPage,
      display: effect.type !== "passive",
    },
  ]);

  let currentTab = $derived(tabs[0]);

  setContext("effect", effect);
  setContext("sheet", sheet);
</script>

<main class="a5e-effect-sheet">
  <EffectSheetHeader />

  <NavigationBar {currentTab} {tabs} showLock={false} onTabChange={updateCurrentTab} />

  <!-- Disables every field for viewers. -->
  <fieldset class="a5e-effect-sheet__page" disabled={!sheet.isEditable}>
    <currentTab.component />
  </fieldset>
</main>

<style lang="scss">
  .a5e-effect-sheet {
    position: relative;
    width: 100%;
    height: 100%;

    display: grid;
    grid-template-areas:
      "header"
      "primaryNavigation"
      "page";

    grid-template-rows: min-content min-content minmax(0, 1fr);
    gap: var(--a5e-spacing-sm);

    padding: var(--a5e-spacing-sm);

    &__page {
      grid-area: page;
      min-width: 0;
      margin: 0;
      padding: 0 var(--a5e-spacing-sm);
      border: 0;
      overflow-y: hidden;
      min-height: 0;
      height: 100%;
    }
  }
</style>
