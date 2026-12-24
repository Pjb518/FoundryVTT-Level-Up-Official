<script lang="ts">
  import { getContext } from "svelte";
  import Checkbox from "#view/snippets/Checkbox.svelte";
  import FieldWrapper from "#view/snippets/FieldWrapper.svelte";
  import RadioGroup from "#view/snippets/RadioGroup.svelte";
  import Section from "#view/snippets/Section.svelte";

  // Converts a cleared number input to null
  function toNumber(value: string): number | null {
    return value === "" ? null : Number(value);
  }

  function update(path: string, value: unknown) {
    effect.update({ [path]: value });
  }

  let effect: ActiveEffect.Implementation = getContext("effect");
  let effectStore = $derived(effect.reactive.system);
  // Copies source data, since prepared durations turn null into Infinity
  let duration = $derived({ ...effect.reactive._source.duration });

  let durationFromAction = $derived(
    effect.type === "onUse" && effectStore.durationSource === "action",
  );

  const { A5E } = CONFIG;
  const localize = (key: string) => game.i18n.localize(key);

  const expiryEvents = Object.entries(ActiveEffect.EXPIRY_EVENTS)
    .map(([value, label]) => [value, localize(label as string)])
    .sort((a, b) => a[1].localeCompare(b[1]));
</script>

<div class="a5e-page-wrapper a5e-page-wrapper--scrollable">
  {#if effect.type === "onUse"}
    <Section heading="A5E.effects.config" --a5e-section-body-gap="0.75rem">
      <FieldWrapper>
        <Checkbox
          label="A5E.effects.default"
          checked={effectStore.default ?? true}
          onUpdateSelection={(value) =>
            // @ts-expect-error
            effect.update({ "system.default": value })}
        />
      </FieldWrapper>

      <FieldWrapper>
        <Checkbox
          label="A5E.effects.endsWithConcentration"
          checked={effectStore.endsWithConcentration ?? true}
          onUpdateSelection={(value) =>
            // @ts-expect-error
            effect.update({ "system.endsWithConcentration": value })}
        />
      </FieldWrapper>

      <RadioGroup
        heading="A5E.effects.applyTo.label"
        allowDeselect={false}
        options={Object.entries(A5E.effectApplyTo)}
        selected={effectStore.applyTo ?? "targets"}
        onUpdateSelection={(value) =>
          // @ts-expect-error
          effect.update({ "system.applyTo": value })}
      />

      <RadioGroup
        heading="A5E.effects.durationSource.label"
        allowDeselect={false}
        options={Object.entries(A5E.effectDurationSource)}
        selected={effectStore.durationSource ?? "effect"}
        onUpdateSelection={(value) =>
          // @ts-expect-error
          effect.update({ "system.durationSource": value })}
      />

      <FieldWrapper
        heading="A5E.effects.uses.label"
        hint="A5E.effects.uses.unlimited"
        --a5e-field-wrapper-direction="row"
        --a5e-field-wrapper-header-width="100%"
      >
        <input
          class="a5e-input a5e-input--slim a5e-input--small"
          type="number"
          min="0"
          placeholder={localize("A5E.effects.uses.value")}
          value={effectStore.uses?.value ?? ""}
          onchange={({ currentTarget }) =>
            effect.update({
              // @ts-expect-error
              "system.uses.value":
                currentTarget.value === "" ? null : Number(currentTarget.value),
            })}
        />

        /

        <input
          class="a5e-input a5e-input--slim a5e-input--small"
          type="number"
          min="1"
          placeholder={localize("A5E.effects.uses.max")}
          value={effectStore.uses?.max ?? ""}
          onchange={({ currentTarget }) => {
            const max = currentTarget.value === "" ? null : Number(currentTarget.value);
            // @ts-expect-error
            effect.update({ "system.uses.max": max, "system.uses.value": max });
          }}
        />
      </FieldWrapper>
    </Section>
  {/if}

  {#if effect.type === "passive"}
    <Section heading="A5E.effects.config" --a5e-section-body-gap="0.75rem">
      <RadioGroup
        heading="A5E.effects.activeWhen.label"
        hint="A5E.effects.activeWhen.hint"
        allowDeselect={false}
        options={Object.entries(A5E.effectActiveWhen)}
        selected={effectStore.activeWhen}
        onUpdateSelection={(value) => update("system.activeWhen", value)}
      />

      <FieldWrapper heading="A5E.effects.minLevel.label">
        <input
          class="a5e-input a5e-input--slim a5e-input--small"
          type="number"
          min="1"
          value={effectStore.minLevel?.value ?? ""}
          onchange={({ currentTarget }) =>
            update("system.minLevel.value", toNumber(currentTarget.value))}
        />
      </FieldWrapper>

      <RadioGroup
        heading="A5E.effects.minLevel.source"
        allowDeselect={false}
        options={Object.entries(A5E.effectMinLevelSource)}
        selected={effectStore.minLevel?.source}
        onUpdateSelection={(value) => update("system.minLevel.source", value)}
      />
    </Section>
  {:else}
    <Section heading="A5E.effects.duration.heading" --a5e-section-body-gap="0.5rem">
      <FieldWrapper
        heading="A5E.effects.duration.label"
        --a5e-field-wrapper-direction="row"
      >
        <input
          class="a5e-input a5e-input--slim a5e-input--small"
          type="number"
          min="0"
          disabled={durationFromAction}
          value={duration.value ?? ""}
          onchange={({ currentTarget }) =>
            update("duration.value", toNumber(currentTarget.value))}
        />

        <select
          class="a5e-input a5e-input--slim a5e-input--fit"
          disabled={durationFromAction}
          value={duration.units}
          onchange={({ currentTarget }) => update("duration.units", currentTarget.value)}
        >
          {#each CONST.ACTIVE_EFFECT_DURATION_UNITS.toReversed() as value}
            <option {value}>{localize(`EFFECT.DURATION.UNITS.${value}`)}</option>
          {/each}
        </select>
      </FieldWrapper>

      <FieldWrapper heading="A5E.effects.duration.expiry">
        <select
          class="a5e-input a5e-input--slim a5e-input--fit"
          value={duration.expiry ?? ""}
          onchange={({ currentTarget }) =>
            update("duration.expiry", currentTarget.value || null)}
        >
          <option value=""></option>

          {#each expiryEvents as [value, label]}
            <option {value}>{label}</option>
          {/each}
        </select>
      </FieldWrapper>
    </Section>
  {/if}
</div>
