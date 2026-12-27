<!--
  @component
  The combat view's header: the sidebar's vitals across the top, with traits behind a button.
-->
<script lang="ts">
  import { canModify } from "#utils/canModify.ts";
  import type { SheetView } from "#stores/sheetView.svelte.ts";

  import ViewSwitch from "../frame/ViewSwitch.svelte";
  import ActorName from "../sidebar/ActorName.svelte";
  import Badges from "../sidebar/Badges.svelte";
  import Defenses from "../sidebar/Defenses.svelte";
  import HitPoints from "../sidebar/HitPoints.svelte";
  import Identity from "../sidebar/Identity.svelte";
  import Portrait from "../sidebar/Portrait.svelte";
  import RestButton from "../sidebar/RestButton.svelte";
  import Traits from "../sidebar/Traits.svelte";

  type Props = {
    actor: any;
    isLocked: boolean;
    view: SheetView;
    onViewChange: (view: SheetView) => void;
  };

  let { actor, isLocked, view, onViewChange }: Props = $props();

  const id = $props.id();

  let showTraits = $state(false);
</script>

<header class="a5e-combat-header">
  <div class="a5e-combat-header__art">
    <Portrait {actor} {isLocked} showName={false} />
  </div>

  <div class="a5e-combat-header__body">
    <div class="a5e-combat-header__identity">
      <div class="a5e-combat-header__name">
        <ActorName {actor} {isLocked} />
      </div>

      <Identity {actor} {isLocked} />

      <div class="a5e-combat-header__views">
        <ViewSwitch {view} {onViewChange} />
      </div>
    </div>

    <div class="a5e-combat-header__vitals">
      <Badges {actor} {isLocked} />
      <HitPoints {actor} {isLocked} />

      {#if canModify(actor)}
        <RestButton {actor} withLabel />
      {/if}
    </div>

    <div class="a5e-combat-header__line">
      <button
        type="button"
        class="a5e-combat-header__traits"
        aria-expanded={showTraits}
        aria-controls="{id}-traits"
        onclick={() => (showTraits = !showTraits)}
      >
        <i class="fa-solid {showTraits ? 'fa-chevron-up' : 'fa-chevron-down'}" inert></i>
        {_loc("A5E.sidebar.traits")}
      </button>

      <Defenses {actor} />
    </div>
  </div>

  {#if showTraits}
    <div class="a5e-combat-header__drawer" id="{id}-traits">
      <Traits {actor} {isLocked} />
    </div>
  {/if}
</header>

<style>
  .a5e-combat-header {
    position: relative;
    display: flex;
    flex: none;
    background: var(--a5e-gradient-bar);
    border-bottom: 1px solid var(--a5e-color-frame-edge);
    color: var(--a5e-color-frame-ink);
  }

  .a5e-combat-header__art {
    position: relative;
    flex: none;
    width: 9.5rem;

    & :global(.a5e-portrait) {
      position: absolute;
      inset: 0;
      height: auto;
      border: 0;
      background: transparent;
    }

    & :global(.a5e-portrait__image) {
      mask-image: linear-gradient(90deg, black 72%, transparent);
    }
  }

  .a5e-combat-header__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.4rem;
    min-width: 0;
    padding-block: 0.35rem 0.5rem;
    padding-inline: 0.25rem 0.6rem;
  }

  .a5e-combat-header__identity {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.2rem 0.75rem;
    align-items: center;

    & :global(.a5e-identity) {
      padding: 0;
    }
  }

  .a5e-combat-header__name {
    grid-column: 1 / -1;
  }

  .a5e-combat-header__views {
    display: flex;
  }

  .a5e-combat-header__vitals {
    display: flex;
    gap: 0.75rem;
    align-items: center;

    & :global(.a5e-hp) {
      flex: 1;
      min-width: 0;
    }
  }

  .a5e-combat-header__line {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.75rem;
    align-items: center;
    justify-content: space-between;

    & :global(.a5e-defenses) {
      flex-flow: row wrap;
      gap: 0 0.75rem;
      margin: 0;
    }
  }

  .a5e-combat-header__traits {
    display: flex;
    flex: none;
    gap: 0.35rem;
    align-items: center;
    width: auto;
    height: 1.6rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.6rem;
    border: 1px solid var(--a5e-color-frame-edge);
    border-radius: 4px;
    background: var(--a5e-color-frame-well);
    color: var(--a5e-color-frame-ink);
    font-size: var(--a5e-text-sm);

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

  /* Lies over the page, so opening it moves nothing. */
  .a5e-combat-header__drawer {
    position: absolute;
    inset-inline: 0.5rem;
    top: 100%;
    z-index: 10;
    max-height: 20rem;
    padding: 0.75rem;
    overflow-y: auto;
    border: 1px solid var(--a5e-color-frame-edge);
    border-top: 0;
    border-radius: 0 0 4px 4px;
    background: var(--a5e-color-frame);
    box-shadow: 0 6px 14px var(--a5e-color-shadow);

    & :global(.a5e-traits) {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.75rem;
    }
  }
</style>
