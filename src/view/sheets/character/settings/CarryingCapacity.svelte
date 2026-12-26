<!--
  @component
  Folds the Carrying Capacity fields under their result, which follows while typing.
-->
<script lang="ts">
  import { calculateCarryCapacity } from "#utils/calculateCarryCapacity.ts";

  import SettingRow from "./SettingRow.svelte";
  import { getCarryingSettings, readSetting, type Setting } from "./settings.ts";

  type Props = {
    actor: any;
  };

  function getResult(): number {
    const { system } = actor.reactive;
    if (!draft) return system.attributes.carryingCapacity.value;

    const { setting, value } = draft;
    const name = setting.path.split(".").at(-1) as string;
    const prepared = system.attributes.carryingCapacity;
    let next = value ?? setting.fallback(actor);

    // Keeps what Effects add on top of the typed number.
    const stored = readSetting(actor, setting);
    if (typeof next === "number" && typeof stored === "number" && name !== "override") {
      next += prepared[name] - stored;
    }

    return calculateCarryCapacity(actor, { ...prepared, [name]: next }).value;
  }

  let { actor }: Props = $props();

  const settings = getCarryingSettings();

  let isOpen = $state(false);
  let draft: { setting: Setting; value: number | null } | null = $state.raw(null);
  let result = $derived(Math.round(getResult() * 10) / 10);
</script>

<li class="a5e-carrying">
  <h3 class="a5e-carrying__heading">
    <button
      type="button"
      class="a5e-carrying__toggle"
      aria-expanded={isOpen}
      onclick={() => (isOpen = !isOpen)}
    >
      <i class="fa-solid fa-chevron-down" inert></i>
      <span>
        {_loc("A5E.carryingCapacity.title")}:
        <b>{_loc("A5E.settingsPage.weight", { weight: String(result) })}</b>
      </span>
    </button>
  </h3>

  {#if isOpen}
    <ul class="a5e-carrying__fields">
      {#each settings as setting (setting.path)}
        <SettingRow
          {actor}
          {setting}
          onDraft={(value) => (draft = value === undefined ? null : { setting, value })}
        />
      {/each}
    </ul>
  {/if}
</li>

<style>
  .a5e-carrying {
    margin: 0;
  }

  .a5e-carrying__heading {
    margin: 0;
    border: 0;
    font-family: inherit;
    font-size: 0.875rem;
  }

  .a5e-carrying__toggle {
    display: flex;
    gap: 0.25rem;
    align-items: center;
    justify-content: flex-start;
    width: 100%;
    height: auto;
    min-height: 2.6rem;
    margin: 0;
    padding: 0.35rem 0.5rem 0.35rem 0.1rem;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--a5e-color-ink-strong);
    font-size: inherit;
    text-align: start;

    & i {
      width: 1.3rem;
      margin: 0;
      color: var(--a5e-color-brass);
      font-size: 0.7rem;
      text-align: center;
      transition: rotate 150ms;
    }

    &[aria-expanded="false"] i {
      rotate: -90deg;
    }

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }
  }

  .a5e-carrying__fields {
    margin: 0;
    padding: 0 0 0.35rem 1.2rem;
    list-style: none;
  }
</style>
