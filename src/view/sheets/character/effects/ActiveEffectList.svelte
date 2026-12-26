<!--
  @component
  Shows the old sheet's effect list, until the Active Effects part is rebuilt.
-->
<script lang="ts">
  import { getContext } from "svelte";
  import { createEffect } from "#utils/createActiveEffect.ts";
  import { filterEffects } from "#utils/view/filterEffects.ts";
  import { groupEffectsByType } from "#utils/view/groupEffectsByType.ts";
  import EffectCategory from "#view/sheets/components/effect/EffectCategory.svelte";
  import UtilityBar from "#view/snippets/UtilityBar.svelte";

  function onAddIconClick() {
    createEffect(actor, { effectType: "passive" });
  }

  function sortHandler(reverse: boolean) {
    sheet._sortEmbeddedAlphabetically(effects, "ActiveEffect", reverse);
  }

  const actor: any = getContext("actor");
  const sheet: any = getContext("sheet");
  const subTypes = CONFIG.A5E.activeEffectTypes;

  let filterOptions = $state({
    searchTerm: "",
    searchDescription: false,
  });

  let effects = $derived(filterEffects(actor.reactive, "", filterOptions));
  let categorizedEffects = $derived(groupEffectsByType(effects));
</script>

{#if actor.isOwner}
  <UtilityBar
    bind:filterOptions
    showAddIcon={true}
    showSortButton={true}
    {onAddIconClick}
    {sortHandler}
  />
{/if}

<section class="a5e-page-wrapper a5e-page-wrapper--item-list">
  {#each Object.entries(categorizedEffects) as [label, effectList]}
    {#if effectList.length > 0}
      <EffectCategory label={subTypes[label]} effects={effectList} />
    {/if}
  {/each}
</section>
