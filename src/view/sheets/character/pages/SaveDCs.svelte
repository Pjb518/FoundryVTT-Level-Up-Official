<!--
  @component
  Shows the Maneuver DC and Spell DC Bonuses, as fields in edit mode and plain text otherwise.

  Needs the `actor` context.
-->
<script lang="ts">
  import { saveInput } from "#utils/saveInput.ts";
  import { getContext } from "svelte";
  import { determineIfPropertyModifiedByEffect } from "#utils/determineIfPropertyModifiedByEffect.ts";
  import updateDocumentDataFromField from "#utils/updateDocumentDataFromField.ts";
  import { getBonusValue } from "./getBonusValue.ts";

  type Props = {
    editing: boolean;
  };

  function getFields() {
    const doc = actor.reactive;

    return (["maneuverDC", "spellDC"] as const).map((key) => {
      const path = `system.bonuses.${key}`;
      const formula = String(doc.system.bonuses[key] ?? "").trim();

      return {
        key,
        path,
        formula,
        value: getBonusValue(actor, "dc", { formula }),
        fromEffect: determineIfPropertyModifiedByEffect(doc, path),
      };
    });
  }

  let { editing }: Props = $props();

  const actor: any = getContext("actor");

  let fields = $derived.by(getFields);
  let shown = $derived(fields.filter((field) => editing || field.formula));
</script>

{#if shown.length}
  <section class="a5e-save-dcs" aria-label={_loc("A5E.bonusesPage.saveDCs")}>
    <h3>{_loc("A5E.bonusesPage.saveDCs")}</h3>

    {#each shown as field (field.key)}
      {@const label = _loc(`A5E.bonusesPage.${field.key}`)}

      {#if editing}
        {@const warning = field.fromEffect
          ? _loc("A5E.validations.warnings.modifiedByEffect")
          : undefined}
        <label data-tooltip={warning}>
          {label}
          <input
            type="text"
            name={field.path}
            value={field.formula}
            placeholder={_loc("A5E.bonusesPage.noBonus")}
            autocomplete="off"
            spellcheck="false"
            disabled={field.fromEffect}
            onchange={({ currentTarget }) =>
              saveInput(
                currentTarget,
                currentTarget.value.trim(),
                () => updateDocumentDataFromField(actor, field.path, currentTarget.value),
                () => foundry.utils.getProperty(actor, field.path),
              )}
          />
          {#if warning}
            <i class="fa-solid fa-triangle-exclamation" role="img" aria-label={warning}></i>
          {/if}
        </label>
      {:else}
        <p>
          {label}
          <b data-tooltip={field.value.hint || undefined}>{field.value.text}</b>
        </p>
      {/if}
    {/each}
  </section>
{/if}

<style>
  .a5e-save-dcs {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    gap: 0.3rem 1.25rem;
    align-items: center;
    padding: 0.35rem 0.5rem;
    border: 1px solid var(--a5e-color-line);
    border-radius: 4px;
    background: var(--a5e-color-stripe);
    font-size: var(--a5e-text-sm);

    & h3 {
      margin: 0;
      border: 0;
      color: var(--a5e-color-brass);
      font-family: var(--a5e-font-family-display);
      font-size: 1.15rem;
      line-height: 1.2;
    }

    & p {
      margin: 0;
    }

    & b {
      margin-left: 0.25rem;
      font-size: 0.9375rem;
    }

    & label {
      display: flex;
      flex: 1 1 auto;
      gap: 0.4rem;
      align-items: center;
      white-space: nowrap;
    }

    & input {
      flex: 1;
      width: 5rem;
      min-width: 3rem;
      height: 1.6rem;
    }

    & i {
      margin: 0;
      color: var(--a5e-color-warn);
    }
  }
</style>
