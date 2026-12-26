<!--
  @component
  The three badges: AC as a shield, initiative as a d20 and inspiration as a round seal.
-->
<script lang="ts">
  import { pressedKeys } from "#stores/pressedKeysStore.svelte.ts";
  import { getACComponents } from "#utils/getACComponents.ts";
  import { getKeyPressAsOptions } from "#utils/view/getKeyPressAsOptions.ts";

  import getDefaultInitiativeFormula from "../../../combat/getDefaultInitiativeFormula.ts";
  import { getDeterministicBonus } from "../../../dice/getDeterministicBonus.ts";
  import InspirationBadge from "./InspirationBadge.svelte";

  type Props = {
    actor: any;
    isLocked: boolean;
  };

  function rollInitiative() {
    const rollOptions = getKeyPressAsOptions(pressedKeys, {
      reverseAlt: game.settings.get("a5e", "reverseInitiativeAltBehavior") as boolean,
    });

    actor.rollInitiative({ createCombatants: true, initiativeOptions: { rollOptions } });
  }

  let { actor, isLocked }: Props = $props();

  let ac = $derived(actor.reactive.system.attributes.ac.value);
  let acTooltip = $derived(getACComponents(actor.reactive) || _loc("A5E.sidebar.armorClass"));

  // Leaves out dice, which a badge can't show.
  let initiative = $derived(
    getDeterministicBonus(getDefaultInitiativeFormula(actor.reactive), actor.getRollData()) ?? 0,
  );
</script>

{#snippet shield()}
  <svg class="a5e-badge__shape" viewBox="0 0 48 54" aria-hidden="true">
    <path d="M24 2 45 8V28C45 39 36 47 24 52 12 47 3 39 3 28V8Z" />
  </svg>
{/snippet}

{#snippet die()}
  <svg class="a5e-badge__shape" viewBox="0 0 48 54" aria-hidden="true">
    <path d="M24 2 46 15V39L24 52 2 39V15Z" />
    <path class="a5e-badge__facet" d="M24 2 9 17H39ZM9 17 2 39H46L39 17M9 17 2 15M39 17 46 15M2 39 24 52 46 39" />
  </svg>
{/snippet}

{#snippet face(value: string | number, label: string)}
  <b class="a5e-badge__value">{value}</b>
  <span class="a5e-badge__label">{_loc(label)}</span>
  {#if !isLocked}
    <i class="fa-solid fa-gear a5e-badge__gear" inert></i>
  {/if}
{/snippet}

<div class="a5e-badges">
  {#if !isLocked}
    <button
      type="button"
      class="a5e-badge"
      aria-label={_loc("A5E.armorClass.headings.configurationTitle")}
      data-tooltip={_loc("A5E.armorClass.headings.configurationTitle")}
      onclick={() => actor.configureArmorClass()}
    >
      {@render shield()}
      {@render face(ac, "A5E.sidebar.ac")}
    </button>

    <button
      type="button"
      class="a5e-badge"
      aria-label={_loc("A5E.initiative.configurationTitle")}
      data-tooltip={_loc("A5E.initiative.configurationTitle")}
      onclick={() => actor.configureInitiative()}
    >
      {@render die()}
      {@render face(initiative < 0 ? initiative : `+${initiative}`, "A5E.sidebar.initiative")}
    </button>
  {:else}
    <div class="a5e-badge" data-tooltip={acTooltip} data-tooltip-direction="UP">
      {@render shield()}
      {@render face(ac, "A5E.sidebar.ac")}
    </div>

    <svelte:element
      this={actor.isOwner ? "button" : "div"}
      type={actor.isOwner ? "button" : undefined}
      role={actor.isOwner ? "button" : undefined}
      class="a5e-badge"
      data-tooltip={_loc(actor.isOwner ? "A5E.rollLabels.initiative" : "A5E.initiative.title")}
      onclick={actor.isOwner ? rollInitiative : undefined}
    >
      {@render die()}
      {@render face(initiative < 0 ? initiative : `+${initiative}`, "A5E.sidebar.initiative")}
    </svelte:element>
  {/if}

  {#if actor.type === "character"}
    <!-- Stored as yes or no until the data becomes a number. -->
    <InspirationBadge
      value={Number(actor.reactive.system.attributes.inspiration)}
      max={1}
      onchange={actor.isOwner
        ? (value) => actor.update({ "system.attributes.inspiration": value > 0 })
        : undefined}
    />
  {/if}
</div>

<style>
  .a5e-badges {
    display: flex;
    flex: none;
    justify-content: space-between;
    gap: 0.25rem;
    align-items: center;
  }

  .a5e-badge {
    position: relative;
    display: grid;
    flex: none;
    place-content: center;
    justify-items: center;
    width: 3.25rem;
    height: 3.65rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--a5e-color-frame-ink-strong);
    line-height: 1;
  }

  .a5e-badge__shape {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: var(--a5e-color-frame-badge);
    stroke: var(--a5e-color-brass-ring);
    stroke-width: 2;
  }

  .a5e-badge__facet {
    fill: none;
    stroke-width: 1;
    opacity: 0.38;
  }

  button.a5e-badge {
    &:hover {
      background: transparent;
      color: var(--a5e-color-frame-ink-strong);

      & .a5e-badge__shape {
        fill: var(--a5e-color-frame-accent-deep);
        stroke: var(--a5e-color-frame-accent-ink);
      }
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }
  }

  .a5e-badge__value,
  .a5e-badge__label {
    position: relative;
  }

  .a5e-badge__value {
    font-size: 1.4rem;
  }

  .a5e-badge__label {
    color: var(--a5e-color-frame-brass);
    font-size: var(--a5e-text-xs);
  }

  .a5e-badge__gear {
    position: absolute;
    top: 0;
    right: 0;
    margin: 0;
    color: var(--a5e-color-frame-brass);
    font-size: var(--a5e-text-xs);
  }
</style>
