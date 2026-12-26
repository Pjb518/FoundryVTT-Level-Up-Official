<!--
  @component
  The regular view's sidebar: who the actor is and how they are doing.
-->
<script lang="ts">
  import Badges from "./Badges.svelte";
  import Defenses from "./Defenses.svelte";
  import HitPoints from "./HitPoints.svelte";
  import Identity from "./Identity.svelte";
  import Portrait from "./Portrait.svelte";
  import Traits from "./Traits.svelte";

  type Props = {
    actor: any;
    isLocked: boolean;
  };

  let { actor, isLocked }: Props = $props();
</script>

<Portrait {actor} {isLocked} />
<Identity {actor} {isLocked} />

<div class="a5e-sidebar">
  <HitPoints {actor} {isLocked} />
  <Badges {actor} {isLocked} />

  {#if actor.isOwner}
    <div class="a5e-sidebar__actions">
      <button
        type="button"
        class="a5e-sidebar__rest"
        aria-label={_loc("A5E.rest.title")}
        data-tooltip={_loc("A5E.rest.title")}
        onclick={() => actor.triggerRest()}
      >
        <i class="fa-solid fa-campfire" inert></i>
      </button>
    </div>
  {/if}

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

  .a5e-sidebar__rest {
    display: grid;
    flex: none;
    place-content: center;
    width: 2rem;
    height: 2rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 1px solid var(--a5e-color-frame-edge);
    border-radius: 4px;
    background: var(--a5e-color-frame-well);
    color: var(--a5e-color-frame-ink);

    & i {
      margin: 0;
    }

    &:hover {
      background: var(--a5e-color-frame-tint);
      color: var(--a5e-color-frame-ink-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }
  }
</style>
