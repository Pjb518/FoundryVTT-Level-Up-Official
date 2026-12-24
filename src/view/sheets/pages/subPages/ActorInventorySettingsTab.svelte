<script lang="ts">
  import { getContext } from "svelte";
  import updateDocumentDataFromField from "#utils/updateDocumentDataFromField.ts";
  import Checkbox from "#view/snippets/Checkbox.svelte";
  import FieldWrapper from "#view/snippets/FieldWrapper.svelte";
  import RadioGroup from "#view/snippets/RadioGroup.svelte";
  import Section from "#view/snippets/Section.svelte";

  function updateCarryField(field: string, value: string | number | null) {
    actor.update({
      [`system.attributes.carryingCapacity.${field}`]: value,
    });
  }

  let actor: any = getContext("actor");

  const { weightColumnOptions } = CONFIG.A5E;

  let globalCurrencyWeightTrackingSelection = game.settings.get("a5e", "currencyWeight");

  let flags = $derived(actor.reactive.flags?.a5e ?? {});

  // Read the source so effects are not saved back as manual edits
  let stored = $derived({
    ...actor.reactive._source.system.attributes.carryingCapacity,
  });
</script>

<Section heading="Weight Column Options" --a5e-section-body-gap="0.75rem">
  <RadioGroup
    optionStyles="min-width:2rem; text-align: center;"
    options={Object.entries(weightColumnOptions)}
    selected={flags?.showWeightColumn ?? 0}
    onUpdateSelection={(value) =>
      updateDocumentDataFromField(actor, "flags.a5e.showWeightColumn", Number(value))}
  />
</Section>

<Section heading="Weight Tracking Options" --a5e-section-body-gap="0.75rem">
  <FieldWrapper>
    <Checkbox
      label="A5E.settings.trackInventoryWeight"
      checked={flags?.trackInventoryWeight ?? true}
      onUpdateSelection={(checked) => {
        updateDocumentDataFromField(actor, "flags.a5e.trackInventoryWeight", checked);
      }}
    />
  </FieldWrapper>

  {#if flags?.trackInventoryWeight ?? true}
    <FieldWrapper hint="A5E.settings.hints.trackCurrencyWeight">
      <Checkbox
        label="A5E.settings.trackCurrencyWeight"
        checked={flags?.trackCurrencyWeight ?? globalCurrencyWeightTrackingSelection}
        onUpdateSelection={(checked) => {
          updateDocumentDataFromField(actor, "flags.a5e.trackCurrencyWeight", checked);
        }}
      />
    </FieldWrapper>
  {/if}
</Section>

<Section heading="A5E.carryingCapacity.title" --a5e-section-body-gap="0.75rem">
  <FieldWrapper
    heading="A5E.carryingCapacity.ability"
    hint="A5E.carryingCapacity.hints.ability"
  >
    <RadioGroup
      options={Object.entries(CONFIG.A5E.abilities)}
      selected={stored.ability}
      onUpdateSelection={(value) => updateCarryField("ability", value)}
    />
  </FieldWrapper>

  {@render numberField("scoreBonus", stored.scoreBonus)}
  {@render numberField("sizeSteps", stored.sizeSteps, "1")}
  {@render numberField("multiplier", stored.multiplier, "any", 1)}
  {@render numberField("bonus", stored.bonus)}
  {@render numberField("bulkyBonus", stored.bulkyBonus, "1")}
  {@render numberField("override", stored.override, "any", null)}
</Section>

{#snippet numberField(
  name: string,
  value: number | null,
  step: string = "any",
  emptyValue: number | null = 0,
)}
  <FieldWrapper
    heading="A5E.carryingCapacity.{name}"
    hint="A5E.carryingCapacity.hints.{name}"
  >
    <input
      class="a5e-input a5e-input--small a5e-input--slim"
      type="number"
      {step}
      min={name === "multiplier" ? 0 : undefined}
      value={value ?? ""}
      onchange={({ currentTarget }) =>
        updateCarryField(
          name,
          currentTarget.value === "" ? emptyValue : Number(currentTarget.value),
        )}
    />
  </FieldWrapper>
{/snippet}
