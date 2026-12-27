<!--
  @component
  Shows one setting: its box or field before the name, the explanation below and a reset button once changed.
-->
<script lang="ts">
  import { saveInput } from "#utils/saveInput.ts";
  import {
    getSettingValue,
    isSettingChanged,
    parseNumber,
    resetSetting,
    writeSetting,
    type Setting,
  } from "./settings.ts";

  type Props = {
    actor: any;
    setting: Setting;
    /** Reports a number while it is typed, null if empty, and undefined once saved. */
    onDraft?: (value: number | null | undefined) => void;
  };

  async function reset(button: HTMLElement) {
    const row = button.closest("li");

    await resetSetting(actor, setting);

    // Moves the focus to the setting itself, as the button is gone now.
    row?.querySelector<HTMLElement>("input, [aria-pressed='true']")?.focus({ preventScroll: true });
  }

  async function saveNumber(input: HTMLInputElement) {
    const number = parseNumber(setting, input.value);
    const read = () => getSettingValue(actor, setting);

    await saveInput(
      input,
      // Expects nothing of an emptied field, which goes back to the default.
      number === null ? true : Number(input.value),
      () => (number === null ? resetSetting(actor, setting) : writeSetting(actor, setting, number)),
      () => read() ?? "",
      number === null ? () => true : read,
    );
    onDraft?.(undefined);
  }

  let { actor, setting, onDraft }: Props = $props();

  const id = $props.id();
  const nameId = `${id}-name`;
  const hintId = `${id}-hint`;

  let value = $derived(getSettingValue(actor.reactive, setting));
  let isChanged = $derived(isSettingChanged(actor.reactive, setting));
  let name = $derived(_loc(setting.label));
</script>

{#snippet resetButton()}
  {#if isChanged}
    {@const hint = _loc(
      setting.followsWorld ? "A5E.settingsPage.followWorld" : "A5E.settingsPage.reset",
      { name },
    )}

    <button
      type="button"
      class="a5e-setting__reset"
      aria-label={hint}
      data-tooltip={hint}
      data-tooltip-direction="UP"
      onclick={({ currentTarget }) => reset(currentTarget)}
    >
      <i class="fa-solid fa-rotate-left" inert></i>
    </button>
  {/if}
{/snippet}

{#snippet hint()}
  <p class="a5e-setting__hint" id={hintId}>
    {_loc(setting.hint)}
    {#if setting.followsWorld && !isChanged}
      <b>{_loc("A5E.settingsPage.followsWorld")}</b>
    {/if}
  </p>
{/snippet}

<li class="a5e-setting a5e-setting--{setting.kind}" data-setting={setting.path}>
  {#if setting.kind === "ability"}
    <div class="a5e-setting__head">
      <span id={nameId}>{name}</span>
      {@render resetButton()}
    </div>

    <fieldset class="a5e-setting__choices" aria-labelledby={nameId} aria-describedby={hintId}>
      {#each Object.entries(CONFIG.A5E.abilities) as [key, label] (key)}
        <button
          type="button"
          class="a5e-setting__choice"
          aria-label={_loc(label)}
          aria-pressed={value === key}
          data-tooltip={_loc(label)}
          data-tooltip-direction="UP"
          onclick={() => writeSetting(actor, setting, key)}
        >
          {_loc(CONFIG.A5E.abilityAbbreviations[key as keyof typeof CONFIG.A5E.abilities])}
        </button>
      {/each}
    </fieldset>
  {:else}
    {#if setting.kind === "check"}
      <input
        {id}
        class="a5e-setting__check"
        type="checkbox"
        checked={Boolean(value)}
        aria-describedby={hintId}
        onchange={({ currentTarget }) =>
          saveInput(
            currentTarget,
            currentTarget.checked,
            () => writeSetting(actor, setting, currentTarget.checked),
            () => Boolean(getSettingValue(actor, setting)),
          )}
      />
    {:else}
      <input
        {id}
        class="a5e-setting__number"
        type="number"
        step={setting.integer ? 1 : "any"}
        min={setting.min}
        max={setting.max}
        value={value ?? ""}
        placeholder="–"
        aria-describedby={hintId}
        oninput={({ currentTarget }) => onDraft?.(parseNumber(setting, currentTarget.value))}
        onchange={({ currentTarget }) => saveNumber(currentTarget)}
      />
    {/if}

    <div class="a5e-setting__head">
      <label for={id}>{name}</label>
      {@render resetButton()}
    </div>
  {/if}

  {@render hint()}
</li>

<style>
  .a5e-setting {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.1rem 0.5rem;
    align-items: center;
    justify-items: start;
    margin: 0;
    padding: 0.25rem 0.5rem 0.25rem 1.4rem;
    font-size: 0.875rem;
  }

  .a5e-setting__head {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    min-width: 0;
    color: var(--a5e-color-ink-strong);

    & label {
      cursor: pointer;
    }
  }

  .a5e-setting__hint {
    grid-column: -2;
    margin: 0;
    color: var(--a5e-color-ink-quiet);
    font-size: 0.8125rem;
    line-height: 1.3;
  }

  .a5e-setting--ability {
    grid-template-columns: 1fr;

    & .a5e-setting__hint {
      grid-column: 1;
    }
  }

  .a5e-setting__number {
    width: 4.5rem;
    height: 1.7rem;
    padding: 0 0.25rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    text-align: center;
  }

  .a5e-setting__check {
    display: grid;
    place-content: center;
    width: 1.1rem;
    height: 1.1rem;
    margin: 0;
    padding: 0;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    appearance: none;
    cursor: pointer;

    &::before,
    &::after {
      content: none;
    }

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:checked {
      border-color: var(--a5e-color-accent);
      background: var(--a5e-color-accent);

      /* Draws the mark, as the icon font's name changes between Foundry versions. */
      &::after {
        content: "";
        width: 0.35rem;
        height: 0.65rem;
        border: solid var(--a5e-color-on-accent);
        border-width: 0 2px 2px 0;
        border-radius: 0;
        translate: 0 -0.0625rem;
        rotate: 45deg;
      }

      &:hover {
        background: var(--a5e-color-accent-strong);
      }
    }
  }

  .a5e-setting__check:focus-visible,
  .a5e-setting__number:focus-visible {
    outline: 2px solid var(--a5e-color-focus);
    outline-offset: 1px;
  }

  .a5e-setting__reset {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 1.3rem;
    height: 1.1rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--a5e-color-brass);
    font-size: 0.7rem;

    & i {
      margin: 0;
    }

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
    }
  }

  .a5e-setting__choices {
    display: flex;
    flex-wrap: wrap;
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
  }

  .a5e-setting__choice {
    width: auto;
    height: 1.7rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.6rem;
    border: 0;
    border-radius: 0;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-size: 0.8125rem;
    text-transform: capitalize;

    &:hover {
      background: var(--a5e-color-tint);
    }

    &[aria-pressed="true"] {
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }
</style>
