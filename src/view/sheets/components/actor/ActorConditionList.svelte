<script lang="ts">
  import { getContext } from "svelte";

  import type { Condition } from "#managers/ConditionManager.ts";

  // Types
  type ConditionRow = (typeof conditions)[number];

  /** Uses the track hints for leveled conditions, showing the top level's at level 0 */
  function getRulesText({ id, description }: Condition, level: number) {
    if (!manager.isLeveled(id)) return description ?? "";

    const replaced =
      id === "fatigue" && game.settings.get("a5e", "replaceFatigueAndStrife");
    const track = replaced ? "exhaustion" : id;

    return _loc(`A5E.tracks.${track}.hints.${level || manager.getMaxLevel(id)}`);
  }

  function getLockReason(doc: any, id: string, effect: any, active: boolean) {
    if (effect?.riderOf.length) {
      const hosts = effect.riderOf.map((hostId: string) => doc.effects.get(hostId)?.name);
      const effects =
        hosts.filter(Boolean).join(", ") ||
        _loc("A5E.effects.conditionsTab.anotherEffect");

      return _loc("A5E.effects.conditionsTab.comesWith", { effects });
    }

    if (active && !effect) return _loc("A5E.effects.conditionsTab.passiveEffect");
    if (!active && manager.isImmune(doc, id))
      return _loc("A5E.effects.conditionsTab.immune", { actor: doc.name });

    return "";
  }

  function toggle(condition: ConditionRow) {
    if (condition.locked) return;
    // Match the large token icon used by HP automation
    const overlay = ["dead", "unconscious"].includes(condition.id);
    actor.toggleStatusEffect(condition.id, { active: !condition.active, overlay });
  }

  function step(condition: ConditionRow, delta: number) {
    if (condition.locked) return;
    actor.changeConditionLevel(condition.id, delta);
  }

  const actor: Actor.OfType<"character"> = getContext("actor");
  const manager = game.a5e.ConditionManager;

  const definitions: Condition[] = [...manager.conditions.values()]
    .filter(({ id }) => !id.startsWith("generic"))
    .sort((a, b) => a.name.localeCompare(b.name));

  let conditions = $derived.by(() => {
    const doc = actor.reactive;

    return definitions.map((definition) => {
      const { id, _id, name, img } = definition;
      const effect = doc.effects.get(_id);
      const active = !!effect || doc.statuses.has(id);
      const leveled = manager.isLeveled(id);
      const level: number = effect?.system.level?.value ?? 0;
      const lockReason = getLockReason(doc, id, effect, active);

      return {
        id,
        name,
        img,
        active,
        leveled,
        level,
        max: manager.getMaxLevel(id) ?? Infinity,
        locked: !!lockReason || !doc.isOwner,
        lockReason,
        tooltip: `<strong>${name}</strong>${getRulesText(definition, level)}${lockReason ? `<p><em>${lockReason}</em></p>` : ""}`,
      };
    });
  });
</script>

{#snippet label(condition: ConditionRow)}
  <img
    class="condition__img"
    src={condition.img}
    alt=""
    data-tooltip={condition.tooltip}
    data-tooltip-direction="UP"
  />
  <span class="condition__name">{condition.name}</span>

  {#if condition.lockReason}
    <i class="fa-solid fa-lock"></i>
  {/if}
{/snippet}

<section class="conditions">
  {#each conditions as condition (condition.id)}
    <div
      class={[
        "condition",
        {
          "condition--active": condition.active,
          "condition--locked": condition.locked,
        },
      ]}
    >
      {#if condition.leveled}
        <div class="condition__main">
          {@render label(condition)}
        </div>

        <div class="condition__stepper">
          <button
            type="button"
            aria-label={_loc("A5E.effects.conditionsTab.lower", {
              condition: condition.name,
            })}
            disabled={condition.locked || condition.level <= 0}
            onclick={() => step(condition, -1)}
          >
            <i class="fa-solid fa-minus"></i>
          </button>

          <span>{condition.level}</span>

          <button
            type="button"
            aria-label={_loc("A5E.effects.conditionsTab.raise", {
              condition: condition.name,
            })}
            disabled={condition.locked || condition.level >= condition.max}
            onclick={() => step(condition, 1)}
          >
            <i class="fa-solid fa-plus"></i>
          </button>
        </div>
      {:else}
        <button
          type="button"
          class="condition__main condition__main--toggle"
          aria-pressed={condition.active}
          aria-disabled={condition.locked}
          onclick={() => toggle(condition)}
        >
          {@render label(condition)}
        </button>
      {/if}
    </div>
  {/each}
</section>

<style lang="scss">
  .conditions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--a5e-spacing-sm);
    overflow-y: auto;
    padding: var(--a5e-spacing-sm);
  }

  .condition {
    display: flex;
    align-items: center;
    gap: var(--a5e-spacing-sm);
    padding-inline: 0.5rem;
    min-height: 2.25rem;
    border: var(--a5e-border-width-thin) solid var(--a5e-color-border-subtle);
    border-radius: var(--a5e-border-radius-standard);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);
    line-height: var(--a5e-line-height-snug);
    color: var(--a5e-color-condition-text);

    button {
      color: inherit;
    }

    &--active {
      background-color: var(--a5e-button-primary);
      color: var(--a5e-text-color-white);
    }

    &--locked {
      border-style: dashed;

      .condition__main--toggle {
        cursor: not-allowed;
      }
    }

    &__main {
      display: flex;
      flex: 1;
      align-items: center;
      gap: var(--a5e-spacing-sm);
      min-width: 0;
      padding: 0;
      border: none;
      background: transparent;
      font: inherit;
      text-align: left;

      &--toggle {
        cursor: pointer;
      }
    }

    &__img {
      width: 1.5rem;
      aspect-ratio: 1 / 1;
      border: none;
      border-radius: 50%;
      background-color: rgba(0 0 0 / 0.6);
      // Core turns pointer events off for button children
      pointer-events: auto;
    }

    &__name {
      flex: 1;
    }

    &__stepper {
      display: flex;
      align-items: center;
      gap: 0.25rem;

      button {
        width: 1.25rem;
        min-height: 1.25rem;
        padding: 0;
        border: none;
        background: transparent;
        cursor: pointer;

        &:disabled {
          opacity: 0.35;
          cursor: default;
        }
      }
    }
  }
</style>
