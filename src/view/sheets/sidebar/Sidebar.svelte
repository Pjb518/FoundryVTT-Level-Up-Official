<!--
  @component
  The regular view's sidebar: who the actor is and how they are doing.
-->
<script lang="ts">
  import { canModify } from "#utils/canModify.ts";
  import type { SheetView } from "#stores/sheetView.svelte.ts";

  import ViewSwitch from "../frame/ViewSwitch.svelte";
  import Badges from "./Badges.svelte";
  import Defenses from "./Defenses.svelte";
  import HitPoints from "./HitPoints.svelte";
  import Identity from "./Identity.svelte";
  import Portrait from "./Portrait.svelte";
  import RestButton from "./RestButton.svelte";
  import Traits from "./Traits.svelte";

  type Props = {
    actor: any;
    isLocked: boolean;
    view: SheetView;
    onViewChange: (view: SheetView) => void;
  };

  let { actor, isLocked, view, onViewChange }: Props = $props();
</script>

<Portrait {actor} {isLocked} />
<Identity {actor} {isLocked} />

<div class="a5e-sidebar">
  <HitPoints {actor} {isLocked} />
  <Badges {actor} {isLocked} />

  <div class="a5e-sidebar__actions">
    <ViewSwitch {view} {onViewChange} />

    {#if canModify(actor)}
      <RestButton {actor} />
    {/if}
  </div>

  <Traits {actor} {isLocked} />
  <Defenses {actor} />
</div>

<style>
  .a5e-sidebar {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
    padding: 0.5rem;
    overflow-y: auto;
  }

  .a5e-sidebar__actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.375rem;
  }
</style>
