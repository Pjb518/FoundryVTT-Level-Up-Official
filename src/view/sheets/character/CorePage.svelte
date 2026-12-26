<!--
  @component
  The Core page: abilities across the top, then skills beside resources and favorites.
-->
<script lang="ts">
  import { getContext } from "svelte";

  import AbilityCards from "../core/AbilityCards.svelte";
  import SkillList from "../core/SkillList.svelte";
  import ActorCorePage from "../pages/ActorCorePage.svelte";

  const actor: any = getContext("actor");
  const sheetIsLocked: () => boolean = getContext("sheetIsLocked");

  let isLocked = $derived(sheetIsLocked());
</script>

<div class="a5e-core">
  <AbilityCards {actor} {isLocked} />

  <div class="a5e-core__columns">
    <div class="a5e-core__main">
      <ActorCorePage showSkills={false} />
    </div>

    <SkillList {actor} {isLocked} />
  </div>
</div>

<style>
  .a5e-core {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
    container: core-page / inline-size;
  }

  .a5e-core__columns {
    display: grid;
    flex: 1;
    grid-template-columns: minmax(0, 1fr) 11.75rem;
    grid-template-rows: minmax(0, 1fr);
    gap: 0.6rem;
    min-height: 0;
  }

  .a5e-core__main {
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow-y: auto;
  }

  @container core-page (max-width: 36rem) {
    .a5e-core__columns {
      grid-template-columns: minmax(0, 1fr) 10.25rem;
    }
  }

  /* A wide window has room for two columns of skills. */
  @container core-page (min-width: 60rem) {
    .a5e-core__columns {
      grid-template-columns: minmax(0, 1fr) 22rem;
    }
  }
</style>
