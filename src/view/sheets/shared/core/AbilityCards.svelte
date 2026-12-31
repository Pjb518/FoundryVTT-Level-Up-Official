<script lang="ts">
  import { saveInput } from "#utils/view/saveInput.ts";
  import { pressedKeys } from "#stores/pressedKeysStore.svelte.ts";
  import { getKeyPressAsOptions } from "#utils/view/getKeyPressAsOptions.ts";
  import { getAbilityRows } from "#utils/sheets/core/getCoreRows.ts";

  type Props = {
    actor: any;
    isLocked: boolean;
    compact?: boolean;
  };

  function getTooltip(label: string, cause: string | null) {
    return cause ? `${_loc(label)}. ${cause}` : _loc(label);
  }

  function rollCheck(abilityKey: string) {
    actor.rollAbilityCheck(abilityKey, getKeyPressAsOptions(pressedKeys));
  }

  function rollSave(abilityKey: string) {
    actor.rollSavingThrow(abilityKey, getKeyPressAsOptions(pressedKeys));
  }

  /** Puts the saved score back when the field is emptied, which would otherwise save 0. */
  function updateScore(abilityKey: string, field: HTMLInputElement) {
    const typed = field.value.trim();

    saveInput(
      field,
      typed ? Number(typed) : typed,
      () => typed && actor.update({ [`system.abilities.${abilityKey}.value`]: Number(typed) }),
      () => actor._source.system.abilities[abilityKey].value,
    );
  }

  function toggleSaveProficiency(abilityKey: string, proficient: boolean) {
    actor.update({ [`system.abilities.${abilityKey}.save.proficient`]: !proficient });
  }

  /** Tab walks the edit controls across the cards a row at a time: gears, scores, then saves. */
  function tabByRow(list: HTMLUListElement) {
    function onKeydown(event: KeyboardEvent) {
      if (event.key !== "Tab") return;

      const controls = [".a5e-abilities__gear", ".a5e-abilities__field", "button.a5e-abilities__save"]
        .flatMap((selector) => [...list.querySelectorAll<HTMLElement>(selector)]);
      const index = controls.indexOf(event.target as HTMLElement);
      const next = index < 0 ? undefined : controls[index + (event.shiftKey ? -1 : 1)];

      // Past either end the browser's own order already leaves the list.
      if (!next) return;

      event.preventDefault();
      next.focus();
    }

    list.addEventListener("keydown", onKeydown);
    return () => list.removeEventListener("keydown", onKeydown);
  }

  let { actor, isLocked, compact = false }: Props = $props();

  let abilities = $derived(getAbilityRows(actor.reactive));
</script>

<ul
  {@attach isLocked ? undefined : tabByRow}
  class={[
    "a5e-abilities",
    {
      "a5e-abilities--compact": compact && isLocked,
      "a5e-abilities--advantage": pressedKeys.Shift,
      "a5e-abilities--disadvantage": pressedKeys.Control,
    },
  ]}
>
  {#each abilities as ability (ability.key)}
    <li class="a5e-abilities__card" data-ability={ability.key}>
      {#if isLocked}
        <button
          type="button"
          class="a5e-abilities__check a5e-abilities__roll"
          aria-label={`${ability.name}: ${_loc("A5E.rollLabels.abilityCheck")} ${ability.check}`}
          data-tooltip={getTooltip("A5E.rollLabels.abilityCheck", ability.checkCause)}
          data-tooltip-direction="UP"
          disabled={!actor.isOwner}
          onclick={() => rollCheck(ability.key)}
        >
          <span class="a5e-abilities__name">{ability.key}</span>
          <strong class="a5e-abilities__modifier">{ability.check}</strong>
          <small class="a5e-abilities__score">{ability.value}</small>
        </button>
      {:else}
        {@const configure = _loc("A5E.skillLabels.configurationTooltip", { skill: ability.name })}

        <div class="a5e-abilities__check">
          <span class="a5e-abilities__name">{ability.key}</span>

          <button
            type="button"
            class="a5e-abilities__gear"
            aria-label={configure}
            data-tooltip={configure}
            data-tooltip-direction="UP"
            onclick={() => actor.configureAbilityScore({ abilityKey: ability.key })}
          >
            <i class="fa-solid fa-gear" inert></i>
          </button>

          <input
            class="a5e-abilities__field"
            type="number"
            aria-label={_loc("A5E.corePage.abilityScore", { ability: ability.name })}
            value={ability.sourceValue}
            placeholder="10"
            onchange={({ currentTarget }) =>
              updateScore(ability.key, currentTarget)}
          />

          <strong>{ability.check}</strong>
        </div>
      {/if}

      {#if isLocked}
        <button
          type="button"
          class={[
            "a5e-abilities__save a5e-abilities__roll",
            { "a5e-abilities__save--proficient": ability.saveProficient },
          ]}
          aria-label={`${ability.name}: ${_loc("A5E.rollLabels.savingThrow")} ${ability.save}`}
          data-tooltip={getTooltip("A5E.rollLabels.savingThrow", ability.saveCause)}
          data-tooltip-direction="DOWN"
          disabled={!actor.isOwner}
          onclick={() => rollSave(ability.key)}
        >
          <i class="{ability.saveProficient ? 'fa-solid' : 'fa-regular'} fa-shield" inert></i>
          <span>{_loc("A5E.corePage.save")}</span>
          <strong>{ability.save}</strong>
        </button>
      {:else}
        {@const toggle = _loc("A5E.corePage.saveProficiency", { ability: ability.name })}

        <button
          type="button"
          class={[
            "a5e-abilities__save",
            { "a5e-abilities__save--proficient": ability.saveProficient },
          ]}
          aria-label={toggle}
          aria-pressed={ability.saveProficient}
          data-tooltip={toggle}
          data-tooltip-direction="DOWN"
          onclick={() => toggleSaveProficiency(ability.key, ability.saveProficient)}
        >
          <i class="{ability.saveProficient ? 'fa-solid' : 'fa-regular'} fa-shield" inert></i>
          <span>{_loc("A5E.corePage.save")}</span>
          <strong>{ability.save}</strong>
        </button>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .a5e-abilities {
    display: grid;
    flex: none;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 0.375rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .a5e-abilities__card {
    display: flex;
    flex-direction: column;
    margin: 0;
    overflow: hidden;
    border: 1px solid var(--a5e-color-edge);
    border-radius: var(--a5e-radius-sm);
    background: var(--a5e-color-stripe);
  }

  .a5e-abilities__check,
  .a5e-abilities__save,
  .a5e-abilities__gear {
    width: auto;
    height: auto;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--a5e-color-ink);
    font-family: var(--a5e-font-family-primary);
    line-height: 1;
    transition: background 120ms, color 120ms;
  }

  .a5e-abilities__check {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    padding-block: 0.15rem 0.2rem;
  }

  .a5e-abilities__name {
    color: var(--a5e-color-brass);
    font-family: var(--a5e-font-family-display);
    font-size: 1.05rem;
    text-transform: uppercase;
  }

  .a5e-abilities__modifier {
    font-size: 1.5rem;
  }

  .a5e-abilities__score {
    position: absolute;
    top: 0.25rem;
    right: 0.3rem;
    color: var(--a5e-color-ink-quiet);
    font-size: 0.75rem;
  }

  .a5e-abilities__gear {
    position: absolute;
    top: 0.2rem;
    right: 0.2rem;
    color: var(--a5e-color-ink-quiet);
    font-size: 0.75rem;
  }

  .a5e-abilities__field {
    box-sizing: border-box;
    width: 2.75rem;
    height: 1.5rem;
    margin-block: 0.1rem;
    padding: 0;
    border: 1px solid var(--a5e-color-edge);
    border-radius: var(--a5e-radius-sm);
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-size: 1.1rem;
    text-align: center;
  }

  .a5e-abilities__save {
    display: flex;
    gap: 0.3rem;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 1.4rem;
    border-top: 1px solid var(--a5e-color-line);
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-sm);

    & i {
      margin: 0;
    }

    &:hover {
      background: var(--a5e-color-tint);
      color: var(--a5e-color-ink);
    }
  }

  .a5e-abilities__save--proficient {
    background: var(--a5e-color-accent);
    color: var(--a5e-color-on-accent);

    &:hover {
      background: var(--a5e-color-accent-strong);
      color: var(--a5e-color-on-accent);
    }
  }

  button.a5e-abilities__roll:enabled:hover {
    box-shadow: none;
  }

  button.a5e-abilities__check:enabled:hover {
    background: var(--a5e-color-tint);
  }

  .a5e-abilities button:focus-visible {
    outline: 2px solid var(--a5e-color-focus);
    outline-offset: -2px;
  }

  .a5e-abilities button:disabled {
    cursor: default;
    opacity: 1;
  }

  .a5e-abilities--compact {
    width: 100%;

    & .a5e-abilities__card {
      display: grid;
      grid-template-columns: 1.25fr 1fr;
    }

    & .a5e-abilities__check {
      flex-direction: row;
      gap: 0.35rem;
      justify-content: center;
      height: 1.75rem;
      padding: 0;
    }

    & .a5e-abilities__modifier {
      font-size: 1.15rem;
    }

    & .a5e-abilities__score,
    & .a5e-abilities__save span {
      display: none;
    }

    & .a5e-abilities__save {
      height: 1.75rem;
      border-top: 0;
      border-left: 1px solid var(--a5e-color-line);
    }
  }

  .a5e-abilities--advantage button.a5e-abilities__roll:enabled:hover {
    background: var(--a5e-color-roll-advantage);
    color: var(--a5e-color-on-accent);

    & * {
      color: var(--a5e-color-on-accent);
    }
  }

  .a5e-abilities--disadvantage button.a5e-abilities__roll:enabled:hover {
    background: var(--a5e-color-roll-disadvantage);
    color: var(--a5e-color-on-accent);

    & * {
      color: var(--a5e-color-on-accent);
    }
  }
</style>
