<script lang="ts">
  import { getContext } from "svelte";
  import { actorSheetTempSettings } from "#stores/ActorSheetTempSettingsStore.svelte.ts";
  import { createEffect } from "#utils/createActiveEffect.ts";
  import { filterEffects } from "#utils/view/filterEffects.ts";
  import { groupEffectsByType } from "#utils/view/groupEffectsByType.ts";
  import type { Tab } from "#view/navigation/data.ts";
  import SecondaryNavigationBar from "#view/navigation/SecondaryNavigationBar.svelte";
  import ActorConditionList from "#view/sheets/components/actor/ActorConditionList.svelte";
  import EffectCategory from "#view/sheets/components/effect/EffectCategory.svelte";
  import UtilityBar from "../../snippets/UtilityBar.svelte";

  function onAddIconClick() {
    createEffect(actor, { effectType: "passive" });
  }

  function sortHandler(reverse: boolean) {
    sheet._sortEmbeddedAlphabetically(effects, "ActiveEffect", reverse);
  }

  function updateCurrentTab(name: string) {
    const { uuid } = actor;
    actorSheetTempSettings[uuid].currentEffectsTab = name;
  }

  const tabs: Tab[] = [
    {
      name: "effects",
      label: "A5E.effects.conditionsTab.activeEffects",
    },
    {
      name: "conditions",
      label: "A5E.effects.conditionsTab.conditions",
    },
  ];

  let filterOptions = $state({
    searchTerm: "",
    showDescription: false,
  });

  let actor: any = getContext("actor");
  let sheet: any = getContext("sheet");

  let effects = $derived(filterEffects(actor.reactive, "", filterOptions));
  let categorizedEffects = $derived(groupEffectsByType(effects));

  const openCompendium = game.a5e.utils.openCompendium;
  const subTypes = CONFIG.A5E.activeEffectTypes;

  const showConditions = actor.type === "character";

  let currentTab = $derived(
    (showConditions &&
      tabs.find(
        (tab) => tab.name === actorSheetTempSettings[actor.uuid]?.currentEffectsTab,
      )) ||
      tabs[0],
  );
</script>

{#if showConditions}
  <SecondaryNavigationBar
    currentTab={currentTab.name}
    {tabs}
    onTabChange={updateCurrentTab}
  />
{/if}

{#if actor.isOwner && currentTab.name === "effects"}
  <UtilityBar
    bind:filterOptions
    showAddIcon={true}
    showSortButton={true}
    {onAddIconClick}
    {sortHandler}
  />
{/if}

{#if currentTab.name === "effects"}
  <section class="a5e-page-wrapper a5e-page-wrapper--item-list">
    {#each Object.entries(categorizedEffects) as [label, effectList]}
      {#if effectList.length > 0}
        <EffectCategory label={subTypes[label]} effects={effectList} />
      {/if}
    {/each}
  </section>
{/if}

{#if currentTab.name === "conditions"}
  <ActorConditionList />
{/if}
