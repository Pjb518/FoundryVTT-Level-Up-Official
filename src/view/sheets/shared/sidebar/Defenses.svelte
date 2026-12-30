<script lang="ts">
  type Props = {
    actor: any;
  };

  let { actor }: Props = $props();

  let system = $derived(actor.reactive.system);
  let spellTooltip = $derived(actor.reactive.spellBooks.getSpellDCString(true));
  // Leaves out an NPC's basic maneuvers, which need no DC of their own.
  let showManeuverDC = $derived(
    actor.type !== "npc" ||
      [...actor.reactive.items].some((item) => item.type === "maneuver" && item.system.degree > 0),
  );
</script>

<dl class="a5e-defenses">
  {#if showManeuverDC}
    <div>
      <dt>{_loc("A5E.maneuvers.dc")}</dt>
      <dd>{system.attributes.maneuverDC}</dd>
    </div>
  {/if}

  <div data-tooltip={spellTooltip || null} data-tooltip-direction="UP">
    <dt>{_loc("A5E.spells.dc")}</dt>
    <dd>{system.attributes.spellDC}</dd>
  </div>

  <div>
    <dt>{_loc("A5E.sidebar.passivePerception")}</dt>
    <dd>{system.skills.prc.passive}</dd>
  </div>
</dl>

<style>
  .a5e-defenses {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 0.1rem;
    margin: auto 0 0;
    font-size: var(--a5e-text-sm);

    & div {
      display: flex;
      justify-content: space-between;
      gap: 0.5rem;
    }

    & dt {
      color: var(--a5e-color-frame-brass);
    }

    & dd {
      margin: 0;
      color: var(--a5e-color-frame-ink-strong);
      font-weight: var(--a5e-text-semibold);
    }
  }
</style>
