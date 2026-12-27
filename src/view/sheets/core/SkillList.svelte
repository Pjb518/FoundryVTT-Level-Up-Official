<!--
  @component
  Lists an actor's skills, with each one's specialties opening under it.

  It takes one column, or more where it is given the width.
-->
<script lang="ts">
  import { isSkillOpen, toggleSkillOpen } from "#stores/openSkillsStore.svelte.ts";
  import { pressedKeys } from "#stores/pressedKeysStore.svelte.ts";
  import { getKeyPressAsOptions } from "#utils/view/getKeyPressAsOptions.ts";
  import { getNextProficiency, getSkillRows, type SkillRow } from "./getCoreRows.ts";

  type Props = {
    actor: any;
    isLocked: boolean;
  };

  function cycleProficiency(skillKey: string) {
    const current = actor.system.skills[skillKey].proficient;

    actor.update({ [`system.skills.${skillKey}.proficient`]: getNextProficiency(current) });
  }

  function getRollLabel(skill: SkillRow) {
    const level = proficiencyLabels[skill.proficiency];

    return [
      _loc("A5E.corePage.rollSkill", { skill: skill.name }),
      skill.modifier,
      level && _loc(level),
      skill.die && _loc("A5E.corePage.expertiseDie", { die: skill.die }),
      skill.cause,
    ]
      .filter(Boolean)
      .join(", ");
  }

  function roll(skillKey: string) {
    actor.rollSkillCheck(skillKey, getKeyPressAsOptions(pressedKeys));
  }

  function rollSpecialty(skillKey: string, speciality: string) {
    actor.rollSkillCheck(skillKey, {
      expertiseDice: 1,
      speciality,
      ...getKeyPressAsOptions(pressedKeys),
    });
  }

  const proficiencyLabels = {
    none: null,
    jack: "A5E.ProficiencyJack",
    proficient: "A5E.ProficiencyProficient",
    expertise: "A5E.ProficiencyExpertise",
  };

  let { actor, isLocked }: Props = $props();

  const flowsDownColumns = game.settings.get("a5e", "skillListFlowDirection") === "column";

  let skills = $derived(getSkillRows(actor.reactive));
  let showPassive = $derived(isLocked && (actor.reactive.flags?.a5e?.showPassiveScores ?? true));
</script>

<section
  class="a5e-skills"
  class:a5e-skills--edit={!isLocked}
  class:a5e-skills--passive={showPassive}
  class:a5e-skills--advantage={pressedKeys.Shift}
  class:a5e-skills--disadvantage={pressedKeys.Control}
>
  <header class="a5e-skills__header">
    <h2 class="a5e-skills__heading">{_loc("A5E.skillLabels.titlePlural")}</h2>

    <span class="a5e-skills__column">{_loc("A5E.corePage.modifierColumn")}</span>

    {#if showPassive}
      <span class="a5e-skills__column a5e-skills__column--passive">
        {_loc("A5E.corePage.passiveColumn")}
      </span>
    {/if}
  </header>

  <!-- Columns in a box of fixed height would spill sideways, so the box around the list scrolls. -->
  <div class="a5e-skills__scroll">
  <ul class="a5e-skills__list" class:a5e-skills__list--down={flowsDownColumns}>
    {#each skills as skill (skill.key)}
      {@const isOpen = skill.specialties.length > 0 && isSkillOpen(actor.uuid, skill.key)}

      <li class="a5e-skills__item" data-skill={skill.key}>
        <div class="a5e-skills__line" class:a5e-skills__line--specialties={skill.specialties.length}>
          {#if isLocked}
            <button
              type="button"
              class="a5e-skills__row a5e-skills__roll"
              aria-label={getRollLabel(skill)}
              data-tooltip={skill.cause}
              data-tooltip-direction="UP"
              disabled={!actor.isOwner}
              onclick={() => roll(skill.key)}
            >
              {@render dot(skill)}
              {@render name(skill)}
              <strong class="a5e-skills__number">{skill.modifier}</strong>

              {#if showPassive}
                <span
                  class="a5e-skills__number a5e-skills__passive"
                  data-tooltip={_loc("A5E.skillLabels.passiveScore", { skill: skill.name })}
                  data-tooltip-direction="UP"
                >
                  {skill.passive}
                </span>
              {/if}
            </button>
          {:else}
            {@const change = _loc("A5E.corePage.changeProficiency", { skill: skill.name })}
            {@const configure = _loc("A5E.skillLabels.configurationTooltip", { skill: skill.name })}

            <div class="a5e-skills__row">
              <button
                type="button"
                class="a5e-skills__toggle"
                aria-label={change}
                data-tooltip={proficiencyLabels[skill.proficiency] ?? change}
                data-tooltip-direction="UP"
                onclick={() => cycleProficiency(skill.key)}
              >
                {@render dot(skill)}
              </button>

              {@render name(skill)}
              <strong class="a5e-skills__number">{skill.modifier}</strong>

              <button
                type="button"
                class="a5e-skills__gear"
                aria-label={configure}
                data-tooltip={configure}
                data-tooltip-direction="UP"
                onclick={() => actor.configureSkill({ skillKey: skill.key })}
              >
                <i class="fa-solid fa-gear" inert></i>
              </button>
            </div>
          {/if}

          {#if skill.specialties.length}
            <button
              type="button"
              class="a5e-skills__caret"
              aria-label={_loc("A5E.corePage.specialties", { skill: skill.name })}
              aria-expanded={isOpen}
              onclick={() => toggleSkillOpen(actor.uuid, skill.key)}
            >
              <i class="fa-solid {isOpen ? 'fa-chevron-down' : 'fa-chevron-right'}" inert></i>
            </button>
          {/if}
        </div>

        {#if isOpen}
          <ul class="a5e-skills__specialties">
            {#each skill.specialties as specialty (specialty.name)}
              <li class="a5e-skills__item" data-specialty={specialty.name}>
                {#if isLocked}
                  <button
                    type="button"
                    class="a5e-skills__specialty a5e-skills__roll"
                    data-tooltip={skill.cause}
                    data-tooltip-direction="UP"
                    disabled={!actor.isOwner}
                    onclick={() => rollSpecialty(skill.key, specialty.name)}
                  >
                    <span>{specialty.name}</span>
                    <em class="a5e-skills__die">{specialty.die}</em>
                  </button>
                {:else}
                  <div class="a5e-skills__specialty">
                    <span>{specialty.name}</span>
                    <em class="a5e-skills__die">{specialty.die}</em>
                  </div>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ul>
  </div>
</section>

{#snippet dot(skill: SkillRow)}
  <span class="a5e-skills__dot a5e-skills__dot--{skill.proficiency}"></span>
{/snippet}

{#snippet name(skill: SkillRow)}
  <span
    class="a5e-skills__name"
    class:a5e-skills__name--proficient={skill.proficiency === "proficient" ||
      skill.proficiency === "expertise"}
  >
    {skill.name}

    {#if skill.die}
      <em class="a5e-skills__die">{skill.die}</em>
    {/if}
  </span>
{/snippet}

<style>
  .a5e-skills {
    --number-width: 1.7rem;
    --end-width: 0rem;
    --row-height: 1.4rem;

    display: flex;
    flex-direction: column;
    min-height: 0;
    font-size: var(--a5e-text-sm);
  }

  .a5e-skills--passive {
    --end-width: 1.8rem;
  }

  .a5e-skills--edit {
    --end-width: 1.4rem;
  }

  .a5e-skills__header {
    display: flex;
    flex: none;
    align-items: baseline;
    border-bottom: 1px solid var(--a5e-color-edge);
  }

  .a5e-skills__heading {
    flex: 1;
    margin: 0;
    border: 0;
    color: var(--a5e-color-brass);
    font-family: var(--a5e-font-family-display);
    font-size: var(--a5e-text-lg);
  }

  .a5e-skills__column {
    width: var(--number-width);
    color: var(--a5e-color-ink-quiet);
    font-size: 0.75rem;
    text-align: center;
  }

  .a5e-skills__column--passive {
    width: var(--end-width);
  }

  .a5e-skills__scroll {
    min-height: 0;
    overflow-y: auto;
  }

  .a5e-skills__list,
  .a5e-skills__specialties {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* Orders skills across rows by default, or down the columns with the list direction setting. */
  .a5e-skills__list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
    align-content: start;
    align-items: start;
    column-gap: 0.75rem;
  }

  .a5e-skills__list--down {
    display: block;
    columns: 10rem;
    column-gap: 0.75rem;
  }

  .a5e-skills__item {
    margin: 0;
    break-inside: avoid;
  }

  .a5e-skills__list > .a5e-skills__item {
    border-bottom: 1px solid var(--a5e-color-line);
  }

  .a5e-skills__line {
    position: relative;
  }

  .a5e-skills__row,
  .a5e-skills__specialty,
  .a5e-skills__toggle,
  .a5e-skills__gear,
  .a5e-skills__caret {
    width: auto;
    height: auto;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--a5e-color-ink);
    font-family: var(--a5e-font-family-primary);
    font-size: inherit;
    line-height: var(--a5e-line-height-tight);
  }

  .a5e-skills__row {
    display: grid;
    grid-template-columns: 0.9rem minmax(0, 1fr) var(--number-width) var(--end-width);
    align-items: center;
    width: 100%;
    height: var(--row-height);
    padding-inline-start: 0.15rem;
    text-align: left;
  }

  .a5e-skills__dot {
    box-sizing: border-box;
    justify-self: center;
    width: 0.5rem;
    height: 0.5rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 50%;
  }

  .a5e-skills__dot--proficient,
  .a5e-skills__dot--expertise {
    border-color: var(--a5e-color-accent-ink);
    background: var(--a5e-color-accent-ink);
  }

  .a5e-skills__dot--expertise {
    outline: 1.5px solid var(--a5e-color-accent-ink);
    outline-offset: 1.5px;
  }

  .a5e-skills__dot--jack {
    border-color: var(--a5e-color-accent-ink);
    background: linear-gradient(90deg, var(--a5e-color-accent-ink) 50%, transparent 50%);
  }

  .a5e-skills__name {
    overflow: hidden;
    padding-inline-start: 0.25rem;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .a5e-skills__name--proficient {
    color: var(--a5e-color-ink-strong);
    font-weight: var(--a5e-text-semibold);
  }

  .a5e-skills__line--specialties .a5e-skills__name {
    padding-inline-end: 1.3rem;
  }

  .a5e-skills__number {
    text-align: center;
  }

  .a5e-skills__passive,
  .a5e-skills__die {
    color: var(--a5e-color-ink-quiet);
    font-size: 0.75rem;
  }

  .a5e-skills__toggle,
  .a5e-skills__gear {
    display: grid;
    place-items: center;
    height: var(--row-height);

    & i {
      margin: 0;
    }
  }

  .a5e-skills__caret {
    position: absolute;
    top: 0;
    right: calc(var(--number-width) + var(--end-width));
    display: grid;
    place-items: center;
    width: 1.3rem;
    height: var(--row-height);
    color: var(--a5e-color-ink-quiet);
    font-size: 0.625rem;

    & i {
      margin: 0;
    }
  }

  .a5e-skills__specialties {
    margin-inline-start: 0.45rem;
    border-inline-start: 1px solid var(--a5e-color-edge);
  }

  .a5e-skills__specialty {
    display: grid;
    grid-template-columns: minmax(0, 1fr) var(--number-width) var(--end-width);
    align-items: center;
    width: 100%;
    min-height: var(--row-height);
    padding-inline-start: 0.9rem;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .a5e-skills__specialty .a5e-skills__die {
    text-align: center;
  }

  .a5e-skills button:focus-visible {
    outline: 2px solid var(--a5e-color-focus);
    outline-offset: -2px;
  }

  .a5e-skills button:disabled {
    cursor: default;
    opacity: 1;
  }

  .a5e-skills button:enabled:hover {
    background: var(--a5e-color-tint);
    box-shadow: none;
  }

  .a5e-skills--advantage button.a5e-skills__roll:enabled:hover {
    background: var(--a5e-color-roll-advantage);

    &,
    & * {
      color: var(--a5e-color-on-accent);
    }
  }

  .a5e-skills--disadvantage button.a5e-skills__roll:enabled:hover {
    background: var(--a5e-color-roll-disadvantage);

    &,
    & * {
      color: var(--a5e-color-on-accent);
    }
  }

  /* Hides the passive column when the sheet is too narrow, as in the design. */
  @container core-page (max-width: 35rem) {
    .a5e-skills--passive {
      --end-width: 0rem;
    }

    .a5e-skills__passive,
    .a5e-skills__column--passive {
      display: none;
    }
  }
</style>
