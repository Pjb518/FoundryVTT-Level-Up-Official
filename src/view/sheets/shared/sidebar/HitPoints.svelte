<script lang="ts">
  import { saveInput } from "#utils/view/saveInput.ts";
  import computeTotalAvailableHitDice from "#utils/computeTotalAvailableHitDice.ts";
  import { parseNumberEntry } from "#utils/view/parseNumberEntry.ts";
  import { rollHitPoints } from "#utils/rollHitPoints.ts";

  import DeathSaves from "./DeathSaves.svelte";

  type Props = {
    actor: any;
    isLocked: boolean;
    /** Leaves out bonus hit points and Hit Dice, for Compact's header. */
    compact?: boolean;
  };

  function updateCurrent(input: HTMLInputElement) {
    const entry = parseNumberEntry(input.value);
    const read = () => actor.system.attributes.hp.value;

    if (!entry) saveInput(input, input.value, () => {}, read);
    else if (!entry.isDelta) {
      const save = () => actor.update({ "system.attributes.hp.value": entry.value });
      saveInput(input, entry.value, save, read);
    } else applyChange(input, entry.value);
  }

  /** Counts temporary hit points too, as damage takes those first. */
  function applyChange(input: HTMLInputElement, amount: number) {
    const total = () => `${actor.system.attributes.hp.value}/${actor.system.attributes.hp.temp}`;
    const before = total();

    saveInput(
      input,
      true,
      () => (amount < 0 ? actor.applyDamage(-amount) : amount > 0 && actor.applyHealing(amount)),
      () => actor.system.attributes.hp.value,
      () => !amount || total() !== before,
    );
  }

  async function rollNewHitPoints() {
    const flavor = game.i18n.format("A5E.sidebar.hpRollFlavor", { name: actor.name });
    await rollHitPoints(actor, { flavor, post: true });

    // Adds what bonuses put on top of the rolled maximum.
    await actor.update({ "system.attributes.hp.value": actor.system.attributes.hp.max });
  }

  let { actor, isLocked, compact = false }: Props = $props();

  // Bonus hit points can be negative.
  const allExtras = [
    { key: "temp", label: "A5E.sidebar.temp", min: 0 },
    { key: "bonus", label: "A5E.sidebar.bonus", min: undefined },
  ] as const;

  let extras = $derived(compact ? allExtras.slice(0, 1) : allExtras);
  let hp = $derived(actor.reactive.system.attributes.hp);
  let fraction = $derived(hp.max > 0 ? Math.clamp(hp.value / hp.max, 0, 1) : 0);
  let barTotal = $derived(Math.max(hp.max + hp.temp, 1));

  let isNpc = $derived(actor.type === "npc");
  let diesAtZero = $derived(isNpc && !actor.reactive.flags?.a5e?.deathSaves);
  let formula = $derived(isNpc ? actor.reactive.hitPointFormula.replace("+ -", "- ") : "");

  let availableHitDice = $derived(computeTotalAvailableHitDice(actor.reactive));
  let totalHitDice = $derived(
    Object.values(actor.reactive.system.attributes.hitDice).reduce(
      (sum: number, die: any) => sum + die.total,
      0,
    ),
  );
</script>

<div class="a5e-hp">
  <div class="a5e-hp__bar" style="--fraction: {fraction}">
    <span class="a5e-hp__fill" style="width: {(100 * Math.max(hp.value, 0)) / barTotal}%"></span>
    <span class="a5e-hp__fill a5e-hp__fill--temp" style="width: {(100 * hp.temp) / barTotal}%"></span>

    <span class="a5e-hp__label">{_loc("A5E.sidebar.hp")}</span>

    <span class="a5e-hp__value">
      <input
        type="text"
        class="a5e-hp__current"
        aria-label={_loc("A5E.hitPoints.current")}
        data-tooltip={_loc("A5E.sidebar.hpHint")}
        data-tooltip-direction="UP"
        value={hp.value}
        readonly={!actor.isEditable}
        disabled={!isLocked}
        autocomplete="off"
        onfocus={({ currentTarget }) => currentTarget.select()}
        onchange={({ currentTarget }) => updateCurrent(currentTarget)}
      />
      <span>/ {hp.max}</span>
    </span>
  </div>

  {#if !isLocked}
    {#if formula}
      <div class="a5e-hp__formula">
        <span>{formula}</span>
        <button
          type="button"
          class="a5e-hp__roll"
          aria-label={_loc("A5E.sidebar.rollHitPoints")}
          data-tooltip={_loc("A5E.sidebar.rollHitPoints")}
          onclick={rollNewHitPoints}
        >
          <i class="fa-solid fa-dice-d20" inert></i>
        </button>
      </div>
    {/if}

    <button type="button" class="a5e-hp__config" onclick={() => actor.configureHealth()}>
      <i class="fa-solid fa-gear" inert></i>
      {_loc("A5E.hitPoints.configurationTooltip")}
    </button>
  {:else if hp.value <= 0}
    {#if diesAtZero}
      <strong class="a5e-hp__dead">{_loc("A5E.sidebar.dead")}</strong>
    {:else}
      <DeathSaves {actor} />
    {/if}
  {:else}
    <div class="a5e-hp__extras">
      {#each extras as { key, label, min } (key)}
        <label class="a5e-hp__extra">
          {_loc(label)}
          <input
            type="number"
            class="a5e-hp__small"
            {min}
            value={hp[key]}
            readonly={!actor.isEditable}
            onfocus={({ currentTarget }) => currentTarget.select()}
            onchange={({ currentTarget }) =>
              saveInput(
                currentTarget,
                Number(currentTarget.value),
                () => actor.update({ [`system.attributes.hp.${key}`]: Number(currentTarget.value) }),
                () => actor.system.attributes.hp[key],
              )}
          />
        </label>
      {/each}

      {#if !compact}
        <span data-tooltip={_loc("A5E.hitDice.remaining")}>
          {_loc("A5E.sidebar.hitDice")} <b>{availableHitDice}</b> / {totalHitDice}
        </span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .a5e-hp {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 0.25rem;
  }

  .a5e-hp__bar {
    position: relative;
    display: flex;
    height: 1.9rem;
    overflow: hidden;
    border: 1px solid var(--a5e-color-frame-edge);
    border-radius: 3px;
    background: var(--a5e-color-frame-well);
  }

  .a5e-hp__fill {
    height: 100%;
    background: color-mix(
      in oklab,
      var(--a5e-color-hp-full) calc(min(1, var(--fraction) * 1.6) * 100%),
      var(--a5e-color-hp-empty)
    );
  }

  .a5e-hp__fill--temp {
    background: var(--a5e-color-hp-temp);
  }

  .a5e-hp__label,
  .a5e-hp__value {
    position: absolute;
    top: 50%;
    translate: 0 -50%;
    color: var(--a5e-color-frame-ink-strong);
    text-shadow: 0 0 3px var(--a5e-color-frame-badge), 0 1px 2px var(--a5e-color-frame-badge);
  }

  .a5e-hp__label {
    left: 0.4rem;
    font-size: var(--a5e-text-sm);
    pointer-events: none;
  }

  .a5e-hp__value {
    left: 50%;
    display: flex;
    gap: 0.15rem;
    align-items: center;
    font-weight: var(--a5e-text-semibold);
    translate: -50% -50%;
    white-space: nowrap;
  }

  input.a5e-hp__current {
    width: 3.2rem;
    height: 1.5rem;
    padding: 0;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: inherit;
    font-size: 1.3rem;
    font-weight: inherit;
    text-align: center;
    text-shadow: inherit;

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: -1px;
    }
  }

  .a5e-hp__extras {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.25rem;
    align-items: center;
    color: var(--a5e-color-frame-ink-quiet);
    font-size: var(--a5e-text-sm);
    white-space: nowrap;

    & b {
      color: var(--a5e-color-frame-ink-strong);
    }
  }

  .a5e-hp__extra {
    display: inline-flex;
    gap: 0.2rem;
    align-items: center;
  }

  input.a5e-hp__small {
    width: 2.1rem;
    height: 1.4rem;
    padding: 0;
    border: 1px solid var(--a5e-color-frame-line);
    border-radius: 3px;
    background: var(--a5e-color-frame-well);
    color: var(--a5e-color-frame-ink-strong);
    font-size: inherit;
    text-align: center;
    appearance: textfield;

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }
  }

  .a5e-hp__formula {
    display: flex;
    gap: 0.35rem;
    justify-content: center;
    align-items: center;
    color: var(--a5e-color-frame-ink-strong);
    font-size: var(--a5e-text-sm);
  }

  .a5e-hp__roll {
    display: grid;
    flex: none;
    place-content: center;
    width: 1.6rem;
    height: 1.6rem;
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

  .a5e-hp__dead {
    color: var(--a5e-color-frame-ink-strong);
    font-family: var(--a5e-font-family-display);
    font-size: var(--a5e-text-xl);
    text-align: center;
  }

  .a5e-hp__config {
    display: flex;
    gap: 0.35rem;
    justify-content: center;
    align-items: center;
    width: 100%;
    min-height: 1.6rem;
    height: auto;
    margin: 0;
    padding: 0.15rem 0.35rem;
    border: 1px solid var(--a5e-color-frame-edge);
    border-radius: 4px;
    background: var(--a5e-color-frame-well);
    color: var(--a5e-color-frame-ink);
    font-size: var(--a5e-text-sm);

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
