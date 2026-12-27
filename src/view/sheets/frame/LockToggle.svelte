<!--
  @component
  Switches an actor's sheet between play and edit mode.

  Those who don't own it only see "View only", and a locked compendium leaves nothing to switch.
-->
<script lang="ts">
  import { canModify } from "#utils/canModify.ts";
  import { toggleSheetLockedState } from "#utils/view/toggleSheetLockedState.ts";

  type Props = {
    actor: any;
    isLocked: boolean;
  };

  let { actor, isLocked }: Props = $props();
</script>

{#if canModify(actor)}
  {@const hint = _loc(isLocked ? "A5E.sheet.unlock" : "A5E.sheet.lock")}

  <button
    type="button"
    class="a5e-lock-toggle"
    class:a5e-lock-toggle--open={!isLocked}
    aria-label={hint}
    aria-pressed={!isLocked}
    data-tooltip={hint}
    data-tooltip-direction="UP"
    onclick={() => toggleSheetLockedState(actor)}
  >
    <i class="fa-solid {isLocked ? 'fa-lock' : 'fa-lock-open'}" inert></i>

    {#if !isLocked}
      <span class="a5e-lock-toggle__label">{_loc("A5E.sheet.editing")}</span>
    {/if}
  </button>
{:else if !actor.isOwner}
  <span class="a5e-lock-toggle a5e-lock-toggle--view" data-tooltip={_loc("A5E.sheet.viewOnlyHint")}>
    <i class="fa-solid fa-eye" inert></i>
    <span class="a5e-lock-toggle__label">{_loc("A5E.sheet.viewOnly")}</span>
  </span>
{/if}

<style>
  .a5e-lock-toggle {
    display: inline-flex;
    flex: none;
    gap: 0.4rem;
    align-items: center;
    justify-content: center;
    width: auto;
    min-width: 2.25rem;
    height: 2.5rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.6rem;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--a5e-color-frame-brass);
    font-family: var(--a5e-font-family-primary);
    font-size: 0.9rem;

    & i {
      margin: 0;
    }
  }

  button.a5e-lock-toggle {
    &:hover {
      background: var(--a5e-color-frame-tint);
      color: var(--a5e-color-frame-ink-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: -2px;
    }
  }

  button.a5e-lock-toggle--open {
    background: var(--a5e-color-unlocked);
    color: var(--a5e-color-on-unlocked);
    font-weight: var(--a5e-text-semibold);

    &:hover {
      background: var(--a5e-color-unlocked);
      color: var(--a5e-color-on-unlocked);
      filter: brightness(1.1);
    }
  }
</style>
