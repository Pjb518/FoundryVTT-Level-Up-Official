<!--
  @component
  A creature's coins and load above its Objects, warning about each limit it is over.

  Takes the actor, so NPCs can use it too. Attunement and Supply show only where the actor has them.
-->
<script lang="ts">
  import AmountInput from "../list/AmountInput.svelte";
  import { getLoad } from "./getLoad.ts";

  type Props = {
    actor: any;
    isLocked: boolean;
    canChange: boolean;
  };

  let { actor, isLocked, canChange }: Props = $props();

  function update(path: string, value: number) {
    actor.update({ [path]: value });
  }

  const useCredits = game.settings.get("a5e", "useCredits") as boolean;
  const showImplants = game.settings.get("a5e", "showVRCImplants") as boolean;
  const coins = useCredits
    ? [["cr", "credits"]]
    : [
        ["pp", "platinum"],
        ["gp", "gold"],
        ["ep", "electrum"],
        ["sp", "silver"],
        ["cp", "copper"],
      ];

  let load = $derived(getLoad(actor.reactive));
  let showWeight = $derived(actor.reactive.flags?.a5e?.trackInventoryWeight ?? true);
  // The stored number, so an Effect isn't saved back as a manual change.
  let storedAttunementMax = $derived(
    actor.reactive._source.system.attributes.attunement?.max ?? 0,
  );
  let supplyTooltip = $derived(
    _loc("A5E.inventoryStrip.supplyTooltip", {
      free: String(load.freeSupply),
      extra: String(load.extraSupply),
    }),
  );
</script>

{#snippet warning(text: string)}
  <i
    class="fa-solid fa-triangle-exclamation"
    role="img"
    aria-label={text}
    data-tooltip={text}
    data-tooltip-direction="UP"
  ></i>
{/snippet}

{#snippet supplyStep(change: number, icon: string, label: string)}
  <button
    type="button"
    class="a5e-inventory-strip__step"
    aria-label={label}
    data-tooltip={label}
    data-tooltip-direction="UP"
    disabled={load.supply + change < 0}
    onclick={() => update("system.supply", load.supply + change)}
  >
    <i class="fa-solid {icon}" inert></i>
  </button>
{/snippet}

<section class="a5e-inventory-strip" aria-label={_loc("A5E.inventoryStrip.label")}>
  <div class="a5e-inventory-strip__row">
    {#each coins as [key, name] (key)}
      <span class="a5e-inventory-strip__coin">
        <AmountInput
          label={_loc(`A5E.currency.${name}`)}
          value={actor.reactive.system.currency[key] ?? 0}
          disabled={!canChange}
          onChange={(value) => update(`system.currency.${key}`, value)}
        />
        <span class="a5e-inventory-strip__name" aria-hidden="true">
          {_loc(`A5E.inventoryStrip.coins.${key}`)}
        </span>
      </span>
    {/each}
  </div>

  <div class="a5e-inventory-strip__row">
    {#if actor.type === "character"}
      <div class="a5e-inventory-strip__item">
        <span
          class="a5e-inventory-strip__name"
          data-tooltip={supplyTooltip}
          data-tooltip-direction="UP"
        >
          {_loc("A5E.supply.title")}
        </span>

        {#if canChange}
          {@render supplyStep(-1, "fa-minus", _loc("A5E.inventoryStrip.useSupply"))}
        {/if}
        <AmountInput
          label={_loc("A5E.supply.title")}
          value={load.supply}
          disabled={!canChange}
          onChange={(value) => update("system.supply", value)}
        />
        {#if canChange}
          {@render supplyStep(1, "fa-plus", _loc("A5E.inventoryStrip.addSupply"))}
        {/if}

        {#if load.supplyInObjects}
          <span class="a5e-inventory-strip__note">
            {_loc("A5E.inventoryStrip.inObjects", { count: String(load.supplyInObjects) })}
          </span>
        {/if}
      </div>
    {/if}

    {#if showWeight}
      <div
        class="a5e-inventory-strip__item a5e-inventory-strip__item--weight"
        class:a5e-inventory-strip__item--over={load.encumbered}
      >
        <span class="a5e-inventory-strip__name">{_loc("A5E.rows.weight")}</span>
        <span class="a5e-inventory-strip__value">
          {_loc("A5E.inventoryStrip.weightValue", {
            value: String(load.weight),
            max: String(load.capacity),
          })}
        </span>
        {#if load.encumbered}
          <span>{_loc("A5E.conditions.encumbered.name")}</span>
        {/if}
        <progress
          class="a5e-inventory-strip__bar"
          aria-label={_loc("A5E.rows.weight")}
          value={Math.min(load.weight, load.capacity)}
          max={load.capacity || 1}
        ></progress>
      </div>
    {/if}

    {#if load.attunement}
      {@const over = load.attunement.current > load.attunement.max}
      <div class="a5e-inventory-strip__item" class:a5e-inventory-strip__item--over={over}>
        <span class="a5e-inventory-strip__name">{_loc("A5E.rows.attuned")}</span>
        <span class="a5e-inventory-strip__value">{load.attunement.current} /</span>
        {#if !isLocked && canChange}
          <AmountInput
            label={_loc("A5E.inventoryStrip.maxAttuned")}
            value={storedAttunementMax}
            onChange={(value) => update("system.attributes.attunement.max", value)}
          />
        {:else}
          <span class="a5e-inventory-strip__value">{load.attunement.max}</span>
        {/if}
        {#if over}
          {@render warning(_loc("A5E.inventoryStrip.overAttunement"))}
        {/if}
      </div>
    {/if}

    <div
      class="a5e-inventory-strip__item"
      class:a5e-inventory-strip__item--over={load.bulky > load.bulkyLimit}
    >
      <span
        class="a5e-inventory-strip__name"
        data-tooltip={_loc("A5E.inventoryStrip.bulkyTooltip")}
        data-tooltip-direction="UP"
      >
        {_loc("A5E.objects.bulky")}
      </span>
      <span class="a5e-inventory-strip__value">{load.bulky} / {load.bulkyLimit}</span>
      {#if load.bulky > load.bulkyLimit}
        {@render warning(_loc("A5E.inventoryStrip.overBulky"))}
      {/if}
    </div>

    {#if showImplants}
      <div
        class="a5e-inventory-strip__item"
        class:a5e-inventory-strip__item--over={load.implants > load.implantLimit}
      >
        <span class="a5e-inventory-strip__name">{_loc("A5E.objects.implant")}</span>
        <span class="a5e-inventory-strip__value">{load.implants} / {load.implantLimit}</span>
        {#if load.implants > load.implantLimit}
          {@render warning(_loc("A5E.inventoryStrip.overImplants"))}
        {/if}
      </div>
    {/if}
  </div>
</section>

<style>
  .a5e-inventory-strip {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    padding-bottom: 0.45rem;
    border-bottom: 1px solid var(--a5e-color-edge);
    font-size: var(--a5e-text-sm);

    & i {
      margin: 0;
    }
  }

  .a5e-inventory-strip__row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 1.25rem;
    align-items: center;

    &:first-child {
      gap: 0.35rem;
    }
  }

  .a5e-inventory-strip__coin {
    display: flex;
    flex: 0 1 5.25rem;
    gap: 0.25rem;
    align-items: center;
    justify-content: flex-end;
    min-width: 0;
    height: 1.6rem;
    padding-right: 0.35rem;
    border: 1px solid var(--a5e-color-line);
    border-radius: 4px;
    background: var(--a5e-color-well);

    & :global(input) {
      flex: 1;
      min-width: 0;
      border: 0;
      background: transparent;
      text-align: right;
    }
  }

  .a5e-inventory-strip__item {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    min-height: 1.6rem;
    white-space: nowrap;

    &.a5e-inventory-strip__item--over {
      color: var(--a5e-color-warn);
      font-weight: var(--a5e-text-semibold);
    }
  }

  .a5e-inventory-strip__item--weight {
    flex: 1;
  }

  .a5e-inventory-strip__name {
    color: var(--a5e-color-brass);
    font-weight: normal;
  }

  .a5e-inventory-strip__note {
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
  }

  .a5e-inventory-strip .a5e-inventory-strip__step {
    display: grid;
    place-items: center;
    width: 1.2rem;
    height: 1.2rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--a5e-color-ink-quiet);
    font-size: 0.625rem;

    &:hover:not(:disabled) {
      background: var(--a5e-color-tint);
    }

    &:disabled {
      opacity: 0.4;
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
    }
  }

  .a5e-inventory-strip__bar {
    flex: 1;
    min-width: 3rem;
    height: 0.55rem;
    overflow: hidden;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    appearance: none;

    &::-webkit-progress-bar {
      background: transparent;
    }

    &::-webkit-progress-value {
      background: var(--a5e-color-accent);
    }

    &::-moz-progress-bar {
      background: var(--a5e-color-accent);
    }
  }

  .a5e-inventory-strip__item--over .a5e-inventory-strip__bar {
    &::-webkit-progress-value {
      background: var(--a5e-color-hp-empty);
    }

    &::-moz-progress-bar {
      background: var(--a5e-color-hp-empty);
    }
  }
</style>
