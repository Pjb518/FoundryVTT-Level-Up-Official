<script lang="ts">
  import { getContext } from "svelte";

  import { pressedKeys } from "#stores/pressedKeysStore.svelte.ts";
  import updateDocumentDataFromField from "#utils/updateDocumentDataFromField.ts";
  import { getKeyPressAsOptions } from "#utils/view/getKeyPressAsOptions.ts";

  let actor: Creature = getContext("actor");

  let isBlind = game.settings.get("a5e", "blindDeathSaves");
  let death = $derived(actor.reactive.system.attributes.death);
</script>

<div class="a5e-actor-death-saves">
  <button
    type="button"
    class="a5e-actor-death-saves__button"
    aria-label="Increase Death Success"
    onclick={() =>
      updateDocumentDataFromField(
        actor,
        "system.attributes.death.success",
        death.success + 1,
      )}
  >
    <i class="fa-solid fa-check"></i>
  </button>

  {#if !isBlind || game.user.isGM}
    <input
      class="a5e-input a5e-input--slim a5e-actor-death-saves__input"
      type="number"
      name="system.attributes.death.success"
      placeholder="0"
      min="0"
      data-tooltip="A5E.deathSavingThrow.success"
      data-tooltip-direction="UP"
      value={death.success}
      onchange={({ currentTarget }) =>
        updateDocumentDataFromField(
          actor,
          currentTarget.name,
          Number(currentTarget.value),
        )}
    />
  {/if}

  <div
    class="a5e-actor-death-saves__icon u-align-center u-flex u-flex-col u-pos-relative"
  >
    <button
      type="button"
      class="a5e-actor-death-saves__button"
      data-tooltip="A5E.deathSavingThrow.roll"
      data-tooltip-direction="UP"
      aria-label="Roll Death Saving Throw"
      onclick={() => actor.rollDeathSavingThrow(getKeyPressAsOptions(pressedKeys))}
    >
      <i class="fas fa-skull a5e-js-roll-death-saving-throw"></i>
    </button>
  </div>

  {#if !isBlind || game.user.isGM}
    <input
      class="a5e-input a5e-input--slim a5e-actor-death-saves__input"
      type="number"
      name="system.attributes.death.failure"
      data-dtype="Number"
      placeholder="0"
      min="0"
      data-tooltip="A5E.deathSavingThrow.failure"
      data-tooltip-direction="UP"
      value={death.failure}
      onchange={({ currentTarget }) =>
        updateDocumentDataFromField(
          actor,
          currentTarget.name,
          Number(currentTarget.value),
        )}
    />
  {/if}

  <button
    type="button"
    class="a5e-actor-death-saves__button"
    aria-label="Increase Death Failures"
    onclick={() =>
      updateDocumentDataFromField(
        actor,
        "system.attributes.death.failure",
        death.failure + 1,
      )}
  >
    <i class="icon fas fa-times"> </i>
  </button>
</div>

<style lang="scss">
  .a5e-actor-death-saves {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--a5e-spacing-sm);

    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    z-index: 5;
    min-width: 85%;

    border-radius: 5px;
    padding: var(--a5e-spacing-sm);

    background: rgba(139, 37, 37, 0.85);
    color: rgba(255 255 255 / 0.75);

    &__icon {
      cursor: pointer;
      font-size: var(--a5e-text-lg);
      transition: var(--a5e-transition-standard);

      &:hover {
        color: #fff;
      }
    }

    &__button {
      padding: var(--a5e-spacing-none);
      margin: var(--a5e-spacing-none);
      background: transparent;
      color: inherit;
      border: var(--a5e-border-width-none);

      &:hover,
      &:focus {
        box-shadow: none;
      }
    }

    &__input {
      border: var(--a5e-border-width-none);
      background: transparent;
      color: inherit;
      font-size: var(--a5e-text-md);
      text-align: center;
      padding: var(--a5e-spacing-none);

      &:active,
      &:focus {
        box-shadow: none;
      }
    }
  }
</style>
