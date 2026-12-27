<!--
  @component
  Shows the facts under the picture: classes or level, proficiency and XP.
-->
<script lang="ts">
  import { saveInput } from "#utils/saveInput.ts";
  import { formatModifier } from "#utils/formatModifier.ts";
  import { canModify } from "#utils/canModify.ts";
  import getRequiredExperiencePoints from "#utils/getRequiredExperiencePoints.ts";

  type Props = {
    actor: any;
    isLocked: boolean;
  };

  let { actor, isLocked }: Props = $props();

  let isCharacter = $derived(actor.type === "character");
  let system = $derived(actor.reactive.system);
  let classes = $derived(Object.values(actor.reactive.classes ?? {}) as any[]);
  let level = $derived(classes.length ? actor.reactive.levels.character : system.details.level);
  let showXP = $derived(isCharacter && (actor.reactive.flags?.a5e?.showXP ?? true));
</script>

<p class="a5e-identity">
  {#if isCharacter}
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
            onchange={({ currentTarget }) =>
              saveInput(
                currentTarget,
                Number(currentTarget.value),
                () => actor.update({ "system.details.level": Number(currentTarget.value) }),
                () => actor.system.details.level,
              )}
          />
        {/if}
      </span>
    {/if}
  {/if}

  <span>
    {_loc("A5E.sidebar.proficiency")}
    <b>{formatModifier(Number(system.attributes.prof))}</b>
  </span>

  {#if showXP}
    <span class="a5e-identity__field">
      {_loc("A5E.sidebar.xp")}

      <input
        type="number"
        class="a5e-identity__input"
        min="0"
        aria-label={_loc("A5E.sidebar.currentXP")}
        data-tooltip={_loc("A5E.sidebar.currentXP")}
        readonly={!canModify(actor)}
        value={system.details.xp}
        onchange={({ currentTarget }) =>
          saveInput(
            currentTarget,
            Number(currentTarget.value),
            () => actor.update({ "system.details.xp": Number(currentTarget.value) }),
            () => actor.system.details.xp,
          )}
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
