<script lang="ts">
  import { saveInput } from "#utils/view/saveInput.ts";
  import { displayCr, parseCr } from "#utils/challengeRating.ts";
  import { prepareCreatureSize } from "#utils/view/helpers/prepareCreatureSize.ts";
  import { prepareCreatureTypes } from "#utils/view/helpers/prepareCreatureTypes.ts";
  import { prepareXP } from "#utils/view/helpers/prepareXP.ts";
  import { formatModifier } from "#utils/formatModifier.ts";
  import getRequiredExperiencePoints from "#utils/getRequiredExperiencePoints.ts";

  type Props = {
    actor: any;
    isLocked: boolean;
    /** Shows an NPC as Compact's header does, without proficiency. */
    compact?: boolean;
  };

  /** Puts the saved number back when the field is emptied, which would otherwise save 0. */
  function updateNumber(key: "level" | "xp", input: HTMLInputElement) {
    const typed = input.value;

    saveInput(
      input,
      typed && Number(typed),
      () => typed && actor.update({ [`system.details.${key}`]: Number(typed) }),
      () => actor.system.details[key],
    );
  }

  function updateCr(input: HTMLInputElement) {
    const cr = parseCr(input.value);

    saveInput(
      input,
      cr === null ? input.value : displayCr(cr),
      () => cr !== null && actor.update({ "system.details.cr": cr }),
      () => displayCr(actor.system.details.cr),
    );
  }

  /** Lists size, creature types, swarm and squad, as a stat block names a creature. */
  function getTypeLine() {
    const { creatureTypes, isSquad, isSwarm } = system.details;
    // Copies the types, as preparing sorts them in place.
    const types = prepareCreatureTypes({
      system: { details: { creatureTypes: [...creatureTypes], isSquad, isSwarm } },
    });

    return `${prepareCreatureSize(actor.reactive)[0] ?? ""} ${types.join(", ")}`.trim();
  }

  let { actor, isLocked, compact = false }: Props = $props();

  let isCharacter = $derived(actor.type === "character");
  let system = $derived(actor.reactive.system);
  let classes = $derived(Object.values(actor.reactive.classes ?? {}) as any[]);
  let level = $derived(classes.length ? actor.reactive.levels.character : system.details.level);
  let showXP = $derived(isCharacter && (actor.reactive.flags?.a5e?.showXP ?? true));
</script>

<p class="a5e-identity">
  {#if actor.type === "npc"}
    <span class="a5e-identity__type">
      {getTypeLine()}{#if compact && actor.reactive.hasPlayerOwner}{" · "}{_loc("A5E.sidebar.companion")}{/if}
    </span>

    <span class="a5e-identity__field">
      {_loc("A5E.sidebar.cr")}

      {#if isLocked}
        <b>{displayCr(system.details.cr)}</b>
      {:else}
        <input
          type="text"
          class="a5e-identity__input"
          aria-label={_loc("A5E.sidebar.cr")}
          value={displayCr(system.details.cr)}
          autocomplete="off"
          onchange={({ currentTarget }) => updateCr(currentTarget)}
        />
      {/if}
    </span>

    <span>
      {_loc("A5E.sidebar.xp")}
      <b>{prepareXP(actor.reactive)?.toLocaleString(game.i18n.lang)}</b>
    </span>

    {#if compact && system.details.elite}
      <strong class="a5e-identity__elite">
        <i class="fa-solid fa-skull" inert></i>
        {_loc("A5E.details.creature.labels.elite")}
      </strong>
    {/if}
  {:else if isCharacter}
    {#if classes.length}
      <span class="a5e-identity__classes" data-tooltip="{_loc('A5E.sidebar.level')} {level}">
        {#each classes as cls, index (cls.id)}
          {index ? " / " : ""}{cls.name} <b>{cls.classLevels}</b>
        {/each}
      </span>
    {:else}
      <span class="a5e-identity__field">
        {_loc("A5E.sidebar.level")}

        {#if isLocked}
          <b>{level}</b>
        {:else}
          <input
            type="number"
            class="a5e-identity__input"
            min="0"
            aria-label={_loc("A5E.sidebar.level")}
            value={level}
            onchange={({ currentTarget }) => updateNumber("level", currentTarget)}
          />
        {/if}
      </span>
    {/if}
  {/if}

  {#if !compact}
    <span>
      {_loc("A5E.sidebar.proficiency")}
      <b>{formatModifier(Number(system.attributes.prof))}</b>
    </span>
  {/if}

  {#if showXP}
    <span class="a5e-identity__field">
      {_loc("A5E.sidebar.xp")}

      <input
        type="number"
        class="a5e-identity__input"
        min="0"
        aria-label={_loc("A5E.sidebar.currentXP")}
        data-tooltip={_loc("A5E.sidebar.currentXP")}
        readonly={!actor.isEditable}
        value={system.details.xp}
        onchange={({ currentTarget }) => updateNumber("xp", currentTarget)}
      />

      <span data-tooltip={_loc("A5E.sidebar.requiredXP")}>
        / {getRequiredExperiencePoints(actor.reactive)}
      </span>
    </span>
  {/if}
</p>

<style>
  .a5e-identity {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    gap: 0.1rem 0.75rem;
    align-items: center;
    margin: 0;
    padding: 0.35rem 0.5rem 0;
    color: var(--a5e-color-frame-brass);
    font-size: var(--a5e-text-sm);

    & b {
      color: var(--a5e-color-frame-ink-strong);
    }
  }

  .a5e-identity__type {
    width: 100%;
    color: var(--a5e-color-frame-ink-strong);
  }

  .a5e-identity__elite {
    display: inline-flex;
    gap: 0.25rem;
    align-items: center;
    margin-left: auto;
    padding: 0 0.45rem;
    border-radius: var(--a5e-radius-full);
    background: var(--a5e-color-brass-ring);
    color: var(--a5e-color-frame-badge);
    font-size: var(--a5e-text-xs);

    & i {
      margin: 0;
    }
  }

  .a5e-identity__field {
    display: inline-flex;
    gap: 0.25rem;
    align-items: center;
    white-space: nowrap;
  }

  input.a5e-identity__input {
    width: auto;
    min-width: 2ch;
    max-width: 8ch;
    height: 1.25rem;
    padding: 0;
    border: 0;
    border-bottom: 1px solid var(--a5e-color-frame-line);
    border-radius: 0;
    background: transparent;
    color: var(--a5e-color-frame-ink-strong);
    font-size: inherit;
    font-weight: var(--a5e-text-semibold);
    text-align: center;
    appearance: textfield;
    field-sizing: content;

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }
  }
</style>
