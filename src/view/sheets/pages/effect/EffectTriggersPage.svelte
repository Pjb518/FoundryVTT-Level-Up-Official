<script lang="ts">
  import { getContext } from "svelte";

  const TURN_EVENTS = new Set(["turnStart", "turnEnd"]);
  const EFFECT_GONE_EVENTS = new Set(["remove"]);

  function save(next: any[]) {
    // @ts-expect-error
    effect.update({ "system.triggers": next });
  }

  function addTrigger() {
    save([...triggers, {}]);
  }

  function deleteTrigger(idx: number) {
    save(triggers.filter((_, i) => i !== idx));
  }

  function updateTrigger(idx: number, path: string, value: unknown) {
    const next = foundry.utils.deepClone(triggers);
    foundry.utils.setProperty(next[idx], path, value);
    save(next);
  }

  function actionsFor(event: string): [string, string][] {
    if (!EFFECT_GONE_EVENTS.has(event)) return actions;
    return actions.filter(([key]) => !A5E.effectTriggerActions[key]?.requiresEffect);
  }

  function updateEvent(idx: number, event: string) {
    const next = foundry.utils.deepClone(triggers);
    next[idx].event = event;

    // Swaps out actions the new event can't run
    const valid = actionsFor(event);
    if (!valid.some(([key]) => key === next[idx].action?.type)) {
      foundry.utils.setProperty(next[idx], "action.type", valid[0]?.[0]);
    }

    save(next);
  }

  function dropMacro(idx: number, event: DragEvent) {
    event.preventDefault();
    try {
      const { type, uuid } = JSON.parse(event.dataTransfer?.getData("text/plain") ?? "");
      if (type === "Macro") updateTrigger(idx, "action.macro", uuid);
    } catch {}
  }

  function entries(record: Record<string, any>): [string, string][] {
    return Object.entries(record).map(([key, label]) => [
      key,
      _loc(typeof label === "string" ? label : (label?.label ?? label?.name ?? key)),
    ]);
  }

  let effect: ActiveEffect.Implementation = getContext("effect");
  let triggers: any[] = $derived(effect.reactive.system.triggers ?? []);

  const { A5E } = CONFIG;
  const events = entries(A5E.effectTriggerEvents).filter(
    ([key]) => effect.type !== "passive" || !["apply", "remove"].includes(key),
  );

  const actions = entries(A5E.effectTriggerActions);
  const abilities = entries(A5E.abilities);
  const damageTypes = entries(A5E.damageTypes);
  const conditions = entries(A5E.conditions)
    .filter(([id]) => !/^generic\d+$/.test(id))
    .sort((a, b) => a[1].localeCompare(b[1]));
</script>

{#snippet selectField(label, value, options, onchange, blank = false)}
  <div class="a5e-trigger-field">
    <h3 class="a5e-trigger-field__heading">{_loc(label)}</h3>

    <select
      class="a5e-input a5e-input--slim"
      {value}
      onchange={({ currentTarget }) => onchange(currentTarget.value || null)}
    >
      {#if blank}
        <option value=""></option>
      {/if}

      {#each options as [key, optionLabel]}
        <option value={key}>{optionLabel}</option>
      {/each}
    </select>
  </div>
{/snippet}

<div class="a5e-sticky-page">
  <section class="a5e-page-wrapper a5e-page-wrapper--scrollable">
    <ul class="a5e-item-list">
      {#each triggers as trigger, idx (trigger._id ?? idx)}
        {@const action = trigger.action ?? {}}
        {@const rollsFormula =
          A5E.effectTriggerActions[action.type]?.rollsFormula !== false}

        <li class="a5e-item a5e-item--effect-config a5e-trigger">
          <button
            type="button"
            class="a5e-button a5e-button--transparent a5e-trigger__delete"
            aria-label={_loc("A5E.effects.triggers.delete")}
            onclick={() => deleteTrigger(idx)}
          >
            <i class="fa-solid fa-trash"></i>
          </button>

          <div class="a5e-trigger__row">
            {@render selectField(
              "A5E.effects.triggers.fields.event",
              trigger.event,
              events,
              (v) => updateEvent(idx, v),
            )}

            {#if TURN_EVENTS.has(trigger.event)}
              {@render selectField(
                "A5E.effects.triggers.fields.whose",
                trigger.whose,
                [
                  ["self", _loc("A5E.effects.triggers.whose.self")],
                  ["source", _loc("A5E.effects.triggers.whose.source")],
                ],
                (v) => updateTrigger(idx, "whose", v),
              )}
            {/if}

            {@render selectField(
              "A5E.effects.triggers.fields.action",
              action.type,
              actionsFor(trigger.event),
              (v) => updateTrigger(idx, "action.type", v),
            )}
          </div>

          <div class="a5e-trigger__row">
            {#if rollsFormula}
              <div class="a5e-trigger-field a5e-trigger-field--grow">
                <h3 class="a5e-trigger-field__heading">
                  {_loc("A5E.effects.triggers.fields.formula")}
                </h3>

                <input
                  class="a5e-input a5e-input--slim"
                  type="text"
                  value={action.formula ?? ""}
                  onchange={({ currentTarget }) =>
                    updateTrigger(idx, "action.formula", currentTarget.value)}
                />
              </div>

              {@render selectField(
                "A5E.effects.triggers.fields.dataTarget",
                action.dataTarget,
                [
                  ["source", _loc("A5E.effects.triggers.dataTarget.source")],
                  ["self", _loc("A5E.effects.triggers.dataTarget.self")],
                ],
                (v) => updateTrigger(idx, "action.dataTarget", v),
              )}
            {/if}

            {#if action.type === "damage"}
              {@render selectField(
                "A5E.effects.triggers.fields.damageType",
                action.damageType ?? "",
                damageTypes,
                (v) => updateTrigger(idx, "action.damageType", v),
                true,
              )}
            {/if}

            {#if action.type === "save"}
              {@render selectField(
                "A5E.effects.triggers.fields.ability",
                action.ability ?? "",
                abilities,
                (v) => updateTrigger(idx, "action.ability", v ?? ""),
                true,
              )}

              <div class="a5e-trigger-field">
                <h3 class="a5e-trigger-field__heading">
                  {_loc("A5E.effects.triggers.fields.dc")}
                </h3>

                <input
                  class="a5e-input a5e-input--slim a5e-input--small"
                  type="number"
                  min="1"
                  value={action.dc ?? ""}
                  onchange={({ currentTarget }) =>
                    updateTrigger(
                      idx,
                      "action.dc",
                      currentTarget.value ? Number(currentTarget.value) : null,
                    )}
                />
              </div>
            {/if}

            {#if action.type === "applyCondition"}
              {@render selectField(
                "A5E.effects.triggers.fields.condition",
                action.condition ?? "",
                conditions,
                (v) => updateTrigger(idx, "action.condition", v ?? ""),
                true,
              )}
            {/if}

            {#if action.type === "macro"}
              <div class="a5e-trigger-field a5e-trigger-field--grow">
                <h3 class="a5e-trigger-field__heading">
                  {_loc("A5E.effects.triggers.fields.macro")}
                </h3>

                <input
                  class="a5e-input a5e-input--slim"
                  type="text"
                  placeholder={_loc("A5E.effects.triggers.macroHint")}
                  value={action.macro ?? ""}
                  ondrop={(event) => dropMacro(idx, event)}
                  onchange={({ currentTarget }) =>
                    updateTrigger(idx, "action.macro", currentTarget.value || null)}
                />
              </div>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  </section>

  <div class="a5e-sticky-add-button">
    <button
      type="button"
      class="a5e-button a5e-button--transparent"
      aria-label={_loc("A5E.effects.triggers.add")}
      onclick={addTrigger}
    >
      <i class="fa-solid fa-plus"></i>
    </button>
  </div>
</div>

<style lang="scss">
  .a5e-trigger {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--a5e-spacing-sm);

    &__delete {
      position: absolute;
      top: 0.5rem;
      right: 0.5rem;
      color: var(--a5e-button-gray);
    }

    &__row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--a5e-spacing-md);
      padding-right: 2rem;
    }
  }

  .a5e-trigger-field {
    display: flex;
    flex-direction: column;
    gap: 0.275rem;

    &--grow {
      flex: 1;
    }

    &__heading {
      margin: var(--a5e-spacing-none);
      font-size: var(--a5e-text-sm);
      font-weight: bold;
    }
  }

  .a5e-sticky-page {
    display: flex;
    flex-direction: column;
    height: 99%;
  }

  .a5e-sticky-add-button {
    display: flex;
    justify-content: space-around;
    align-items: center;
    color: var(--a5e-button-gray);
  }
</style>
