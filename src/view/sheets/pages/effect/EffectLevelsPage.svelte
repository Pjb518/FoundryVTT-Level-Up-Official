<script lang="ts">
  import { getContext } from "svelte";

  import FieldWrapper from "#view/snippets/FieldWrapper.svelte";
  import Section from "#view/snippets/Section.svelte";
  import EffectChangesPage from "./EffectChangesPage.svelte";

  const LEVEL_TYPES = {
    none: "None",
    additive: "Additive",
    override: "Override",
  };

  /** Updates the effect, reporting validation errors such as a level above the max. */
  async function update(data: Record<string, unknown>) {
    try {
      await effect.update(data as any);
    } catch (error) {
      ui.notifications?.error((error as Error).message);
    }
  }

  function addLevel() {
    const next = (levels.at(-1) ?? 0) + 1;
    selected = next;
    update({ [`system.level.levelChanges.${next}`]: [] });
  }

  function removeLevel(level: number) {
    selected = null;
    update({ [`system.level.levelChanges.${level}`]: _del });
  }

  let effect: ActiveEffect.Implementation = getContext("effect");
  let level = $derived((effect.reactive.system as any).level);

  let levels = $derived(
    Object.keys(level.levelChanges ?? {})
      .map(Number)
      .sort((a, b) => a - b),
  );

  let selected: number | null = $state(null);
  let current = $derived(
    selected !== null && levels.includes(selected) ? selected : (levels[0] ?? null),
  );
</script>

<div class="a5e-page-wrapper a5e-page-wrapper--scrollable">
  <Section heading="Level">
    <FieldWrapper --a5e-field-wrapper-direction="row">
      <select
        class="a5e-input a5e-input--slim a5e-input--fit"
        onchange={({ currentTarget }) =>
          update({ "system.level.levelType": currentTarget.value })}
      >
        {#each Object.entries(LEVEL_TYPES) as [value, label]}
          <option {value} selected={level.levelType === value}>{label}</option>
        {/each}
      </select>

      <input
        class="a5e-input a5e-input--slim a5e-input--small"
        type="number"
        min="1"
        aria-label="Current level"
        disabled={level.levelType === "none"}
        value={level.value}
        onchange={async ({ currentTarget }) => {
          await update({ "system.level.value": Number(currentTarget.value) });
          // Restore the input when the update is blocked
          currentTarget.value = String((effect.system as any).level.value);
        }}
      />

      /

      <input
        class="a5e-input a5e-input--slim a5e-input--small"
        type="number"
        min="1"
        placeholder="No max"
        aria-label="Max level"
        disabled={level.levelType === "none"}
        value={level.max ?? ""}
        onchange={({ currentTarget }) =>
          update({
            "system.level.max":
              currentTarget.value === "" ? null : Number(currentTarget.value),
          })}
      />
    </FieldWrapper>
  </Section>

  {#if level.levelType !== "none"}
    <Section heading="Level Changes">
      <ul class="a5e-level-tabs">
        {#each levels as lvl (lvl)}
          <li>
            <button
              type="button"
              class="a5e-button a5e-button--transparent"
              class:a5e-level-tabs__selected={lvl === current}
              onclick={() => (selected = lvl)}
            >
              {lvl}
            </button>
          </li>
        {/each}

        <li>
          <button
            type="button"
            class="a5e-button a5e-button--transparent"
            aria-label="Add Level"
            onclick={addLevel}
          >
            <i class="fa-solid fa-plus"></i>
          </button>
        </li>

        {#if current !== null}
          <li>
            <button
              type="button"
              class="a5e-button a5e-button--transparent"
              aria-label="Remove Level"
              onclick={() => removeLevel(current)}
            >
              <i class="fa-solid fa-trash"></i>
            </button>
          </li>
        {/if}
      </ul>

      {#if current !== null}
        {#key current}
          <EffectChangesPage path="system.level.levelChanges.{current}" />
        {/key}
      {/if}
    </Section>
  {/if}
</div>

<style lang="scss">
  // Keeps the level tabs above the changes editor
  .a5e-page-wrapper {
    --a5e-section-body-wrap: nowrap;
  }

  .a5e-level-tabs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--a5e-spacing-sm);
    margin: 0;
    padding: 0;
    list-style: none;

    &__selected {
      font-weight: bold;
      text-decoration: underline;
    }
  }
</style>
