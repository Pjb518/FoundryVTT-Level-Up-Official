<script lang="ts">
  import { getContext } from "svelte";
  import { calculateInventoryWeight } from "#utils/calculateInventoryWeight.ts";
  import { getVehicleCapacity } from "#utils/getVehicleCapacity.ts";

  let actor: any = getContext("actor");

  let inventoryWeight = $derived(calculateInventoryWeight(actor.reactive));
  let carryCapacity = $derived(
    actor.type === "vehicle"
      ? getVehicleCapacity(actor.reactive).carry
      : actor.reactive.system.attributes.carryingCapacity?.value,
  );
  let encumbrancePercentage = $derived(
    Math.min((inventoryWeight / carryCapacity) * 100, 100),
  );
</script>

<div
  class="a5e-actor-track-container"
  style="background-color: var(--a5e-inventory-track-container-background);"
>
  <div
    class="a5e-actor-track-container--color"
    style:background-color={encumbrancePercentage === 100
      ? "var(--a5e-color-error)"
      : "#0b5a2f"}
    style:width={`${Math.min(encumbrancePercentage, 100)}%`}
  >
    <div class="a5e-actor-track-text-container">
      <span>
        {inventoryWeight?.toFixed(1)}
        {_loc("A5E.objects.weightLbs")}
      </span>

      /

      <span>
        {carryCapacity}
        {_loc("A5E.objects.weightLbs")}
      </span>

      {#if encumbrancePercentage === 100}
        <span>
          {_loc("A5E.conditions.encumbered.name")}
        </span>
      {/if}
    </div>
  </div>
</div>

<style lang="scss">
  .a5e-actor-track-container {
    border: var(--a5e-border-width-thin) solid var(--a5e-color-border-subtle);
    flex: 0 0 100%;
    position: relative;
    height: 1rem;
    width: 100%;
    border-radius: var(--a5e-border-radius-standard);
    background-color: var(--a5e-inventory-track-container-background);

    &--color {
      height: 100%;
      border-radius: var(--a5e-border-radius-standard);
      text-shadow: 0 0 2px var(--a5e-inventory-track-shadow);
    }
  }

  .a5e-actor-track-text-container {
    display: flex;
    gap: var(--a5e-spacing-sm);

    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);

    color: var(--a5e-inventory-track-color);
    font-size: var(--a5e-text-sm);
  }
</style>
