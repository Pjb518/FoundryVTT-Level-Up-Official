<script lang="ts">
  import { getContext } from "svelte";
  import updateDocumentDataFromField from "#utils/updateDocumentDataFromField.ts";
  import Checkbox from "#view/snippets/Checkbox.svelte";
  import FieldWrapper from "#view/snippets/FieldWrapper.svelte";
  import RadioGroup from "#view/snippets/RadioGroup.svelte";
  import Section from "#view/snippets/Section.svelte";

  // start

  // value = number
  // units = string
  // expiry = string
  // expired = boolean
  let effect: ActiveEffect.Implementation = getContext("effect");
  let effectStore = $derived(effect.reactive.system);
  let duration = $derived(effect.reactive.duration);

  let durationFromAction = $derived(
    effect.type === "onUse" && effectStore.durationSource === "action",
  );

  const { A5E } = CONFIG;
  const localize = (key: string) => game.i18n.localize(key);
</script>

<div class="a5e-page-wrapper a5e-page-wrapper--scrollable">
  {#if effect.type === "onUse"}
    <Section heading="Effect Config">
      <FieldWrapper>
        <Checkbox
          label="A5E.effects.default"
          checked={effectStore.default ?? true}
          onUpdateSelection={(value) =>
            // @ts-expect-error
            effect.update({ "system.default": value })}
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

      <FieldWrapper>
        <Checkbox
          label="A5E.effects.endsWithConcentration"
          checked={effectStore.endsWithConcentration ?? false}
          onUpdateSelection={(value) =>
            // @ts-expect-error
            effect.update({ "system.endsWithConcentration": value })}
        />
      </FieldWrapper>

      <FieldWrapper
        heading="A5E.effects.uses.label"
        hint="A5E.effects.uses.unlimited"
        --a5e-field-wrapper-direction="row"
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

  <!-- Effect Start Summary -->
  <!-- Effect Duration -->
  <!-- Expiry Event -->

  <Section heading="Effect Duration" --a5e-section-body-gap="0.5rem">
    <!-- Effect Start Summary -->
    <FieldWrapper --a5e-field-wrapper-direction="row">
      <input
        class="a5e-input a5e-input--slim a5e-input--small"
        type="number"
        disabled={durationFromAction}
        value={duration.value ?? 0}
        onchange={({ currentTarget }) => {
          updateDocumentDataFromField(
            effect,
            "duration.value",
            Number(currentTarget.value),
          );
        }}
      />

      <select
        class="a5e-input a5e-input--slim a5e-input--fit"
        disabled={durationFromAction}
        onchange={({ currentTarget }) =>
          updateDocumentDataFromField(effect, "duration.units", currentTarget.value)}
      >
        {#each CONST.ACTIVE_EFFECT_DURATION_UNITS.toReversed() as value}
          <option {value} selected={duration.units === value}>
            {value.capitalize()}
          </option>
        {/each}
      </select>
    </FieldWrapper>

    <!-- TODO: Add expiry event -->
  </Section>
</div>
