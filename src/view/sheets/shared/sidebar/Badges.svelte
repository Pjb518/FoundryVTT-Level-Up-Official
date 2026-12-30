<script lang="ts">
  import { formatModifier } from "#utils/formatModifier.ts";
  import { getACComponents } from "#utils/getACComponents.ts";
  import { rollInitiative } from "#utils/view/rollInitiative.ts";

  import getDefaultInitiativeFormula from "#combat/getDefaultInitiativeFormula.ts";
  import { getDeterministicBonus } from "#dice/getDeterministicBonus.ts";
  import InspirationBadge from "./InspirationBadge.svelte";

  type Props = {
    actor: any;
    isLocked: boolean;
  };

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
    <path d="M24 1.5 46 7v20c0 12-8.5 20-22 25.5C10.5 47 2 39 2 27V7z" />
    <path
      class="a5e-badge__facet"
      d="M24 6 42 10.5V27c0 9.5-6.5 16-18 21C12.5 43 6 36.5 6 27V10.5z"
    />
  </svg>
{/snippet}

{#snippet die()}
  <svg class="a5e-badge__shape" viewBox="0 0 48 54" aria-hidden="true">
    <path d="M24 1.5 46 14v26L24 52.5 2 40V14z" />
    <path
      class="a5e-badge__facet"
      d="M24 1.5 37 18H11zM11 18l13 22 13-22M2 14l9 4-9 22 22 0 22 0-9-22 9-4M24 40v12.5"
    />
  </svg>
{/snippet}

{#snippet face(value: string | number, label: string)}
  <b class="a5e-badge__value">{value}</b>
  <span class="a5e-badge__label">{_loc(label)}</span>
  {#if !isLocked}
    <i class="fa-solid fa-gear a5e-badge__gear" inert></i>
  {/if}
{/snippet}

{#snippet elite()}
  <svg class="a5e-badge__shape" viewBox="0 0 48 54" aria-hidden="true">
    <circle cx="24" cy="27" r="22.5" />
  </svg>
  <b class="a5e-badge__value"><i class="fa-solid fa-skull" inert></i></b>
  <span class="a5e-badge__label">{_loc("A5E.details.creature.labels.elite")}</span>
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
      {@render face(formatModifier(initiative), "A5E.sidebar.initiative")}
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
      onclick={actor.isOwner ? () => rollInitiative(actor) : undefined}
    >
      {@render die()}
      {@render face(formatModifier(initiative), "A5E.sidebar.initiative")}
    </svelte:element>
  {/if}

  {#if actor.type === "character"}
    <!-- Reads the yes or no that is stored until the data becomes a number. -->
    <InspirationBadge
      value={Number(actor.reactive.system.attributes.inspiration)}
      max={1}
      onchange={actor.isEditable
        ? (value) => actor.update({ "system.attributes.inspiration": value > 0 })
        : undefined}
    />
  {:else if actor.type === "npc"}
    {#if !isLocked}
      {@const pressed = actor.reactive.system.details.elite}

      <button
        type="button"
        class="a5e-badge a5e-badge--elite"
        aria-pressed={pressed}
        onclick={() => actor.update({ "system.details.elite": !pressed })}
      >
        {@render elite()}
      </button>
    {:else if actor.reactive.system.details.elite}
      <div class="a5e-badge a5e-badge--elite">
        {@render elite()}
      </div>
    {/if}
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

  .a5e-badge--elite[aria-pressed="false"] {
    opacity: 0.5;
  }

  button.a5e-badge--elite[aria-pressed="true"] .a5e-badge__shape {
    fill: var(--a5e-color-frame-accent-deep);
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
