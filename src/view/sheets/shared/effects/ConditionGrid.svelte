<script lang="ts">
  import { getConditionTiles, isConditionActive } from "#utils/view/conditionStates.ts";

  import type { Condition } from "#managers/ConditionManager.ts";

  type Props = {
    actor: any;
    /** Shows only what is active, as small icons for Compact's header. */
    activeOnly?: boolean;
    /** Lists Active Effects to show after the icons. */
    effects?: any[];
    onOpenEffect?: (effect: any) => void;
    onAdd?: () => void;
  };

  type Tile = (typeof tiles)[number];

  /** Uses the track hints for leveled conditions, showing the top level's at level 0. */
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

  function getSpellName(effect: any): string | undefined {
    const uuid = effect?.system.origin?.item;
    return uuid ? (fromUuidSync(uuid, { strict: false }) as any)?.name : undefined;
  }

  function getTooltip(name: string, lines: string[], rules: string) {
    const extra = lines
      .filter(Boolean)
      .map((line) => `<p><em>${foundry.utils.escapeHTML(line)}</em></p>`)
      .join("");

    return `<strong>${foundry.utils.escapeHTML(name)}</strong>${rules}${extra}`;
  }

  function toggle(tile: Tile) {
    if (tile.lockReason) return;

    // Matches the large token icon used by HP automation.
    const overlay = ["dead", "unconscious"].includes(tile.id);
    actor.toggleStatusEffect(tile.id, { active: !tile.active, overlay });
  }

  /** Lowers a level, or removes a condition without levels. */
  function lower(tile: Tile) {
    if (tile.leveled) step(tile, -1);
    else toggle(tile);
  }

  function canStep(tile: Tile, delta: number) {
    const next = tile.level + delta;
    return !tile.lockReason && next >= 0 && next <= tile.max;
  }

  function step(tile: Tile, delta: number) {
    if (!canStep(tile, delta)) return;
    actor.changeConditionLevel(tile.id, delta);
  }

  let {
    actor,
    activeOnly = false,
    effects = [],
    onOpenEffect,
    onAdd,
  }: Props = $props();

  const manager = game.a5e.ConditionManager;
  const definitions = getConditionTiles();

  let tiles = $derived.by(() => {
    const doc = actor.reactive;

    return definitions.map((definition) => {
      const { id, _id, img } = definition;
      const name = _loc(definition.name);
      const effect = doc.effects.get(_id);
      const active = isConditionActive(doc, definition);
      const level: number = effect?.system.level?.value ?? 0;
      const lockReason = getLockReason(doc, id, effect, active);

      const spell = id === "concentration" && active ? getSpellName(effect) : undefined;
      // Gives those who can't end it only the spell's name.
      const hintKey = doc.isEditable && !lockReason ? "endConcentration" : "onSpell";
      const spellHint = spell
        ? _loc(`A5E.effects.conditionsTab.${hintKey}`, { spell })
        : "";

      return {
        id,
        name,
        img,
        active,
        level,
        leveled: manager.isLeveled(id),
        max: manager.getMaxLevel(id) ?? Infinity,
        lockReason,
        tooltip: getTooltip(name, [spellHint, lockReason], getRulesText(definition, level)),
      };
    });
  });

  let isOwner = $derived(actor.reactive.isEditable);
  let activeTiles = $derived(tiles.filter((tile) => tile.active));
</script>

{#snippet label(tile: Tile)}
  <img class="a5e-condition__img" src={tile.img} alt="" />
  <span class="a5e-condition__name">{tile.name}</span>

  {#if tile.lockReason}
    <i class="fa-solid fa-lock a5e-condition__lock" inert></i>
  {/if}
{/snippet}

{#snippet icon(tile: Tile)}
  <img class="a5e-condition__img" src={tile.img} alt="" />

  {#if tile.leveled}
    <b class="a5e-condition-icon__level">{tile.level}</b>
  {/if}

  {#if tile.lockReason}
    <i class="fa-solid fa-lock a5e-condition-icon__lock" inert></i>
  {/if}
{/snippet}

{#if activeOnly}
  {#if activeTiles.length || effects.length}
    <ul class="a5e-condition-icons" aria-label={_loc("A5E.effects.conditionsTab.conditions")}>
      {#each activeTiles as tile (tile.id)}
        {@const name = tile.leveled ? `${tile.name} ${tile.level}` : tile.name}

        <li data-tooltip={tile.tooltip} data-tooltip-direction="UP">
          {#if isOwner}
            <button
              type="button"
              class={["a5e-condition-icon", { "a5e-condition-icon--locked": tile.lockReason }]}
              aria-label={tile.lockReason ? `${name}. ${tile.lockReason}` : name}
              aria-disabled={!!tile.lockReason}
              onclick={() => lower(tile)}
            >
              {@render icon(tile)}
            </button>
          {:else}
            <span class="a5e-condition-icon" role="img" aria-label={name}>
              {@render icon(tile)}
            </span>
          {/if}
        </li>
      {/each}

      {#each effects as effect (effect.uuid)}
        <li data-tooltip={foundry.utils.escapeHTML(effect.name)} data-tooltip-direction="UP">
          <button
            type="button"
            class="a5e-condition-icon"
            aria-label={effect.name}
            onclick={() => onOpenEffect?.(effect)}
          >
            <img class="a5e-condition__img" src={effect.img} alt="" />
          </button>
        </li>
      {/each}

      {#if isOwner && onAdd}
        {@const add = _loc("A5E.effects.conditionsTab.add")}

        <li>
          <button
            type="button"
            class="a5e-condition-icon a5e-condition-icon--add"
            aria-label={add}
            data-tooltip={add}
            onclick={onAdd}
          >
            <i class="fa-solid fa-plus" inert></i>
          </button>
        </li>
      {/if}
    </ul>
  {/if}
{:else}
  <ul class="a5e-conditions">
    {#each tiles as tile (tile.id)}
      <li
        class={[
          "a5e-condition",
          {
            "a5e-condition--active": tile.active,
            "a5e-condition--locked": tile.lockReason,
          },
        ]}
        data-condition-id={tile.id}
        data-tooltip={tile.tooltip}
        data-tooltip-direction="UP"
      >
        {#if tile.leveled || !isOwner}
          <div class="a5e-condition__main">
            {@render label(tile)}
          </div>
        {:else}
          <button
            type="button"
            class="a5e-condition__main a5e-condition__button"
            aria-label={tile.lockReason ? `${tile.name}. ${tile.lockReason}` : undefined}
            aria-pressed={tile.active}
            aria-disabled={!!tile.lockReason}
            onclick={() => toggle(tile)}
          >
            {@render label(tile)}
          </button>
        {/if}

        {#if tile.leveled}
          <div class="a5e-condition__stepper">
            {#if isOwner}
              {@const lowerLabel = _loc("A5E.effects.conditionsTab.lower", { condition: tile.name })}

              <button
                type="button"
                class="a5e-condition__step a5e-bare-button"
                aria-label={lowerLabel}
                aria-disabled={!canStep(tile, -1)}
                onclick={() => step(tile, -1)}
              >
                <i class="fa-solid fa-minus" inert></i>
              </button>
            {/if}

            <span class="a5e-condition__level">{tile.level}</span>

            {#if isOwner}
              {@const raise = _loc("A5E.effects.conditionsTab.raise", { condition: tile.name })}

              <button
                type="button"
                class="a5e-condition__step a5e-bare-button"
                aria-label={raise}
                aria-disabled={!canStep(tile, 1)}
                onclick={() => step(tile, 1)}
              >
                <i class="fa-solid fa-plus" inert></i>
              </button>
            {/if}
          </div>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .a5e-conditions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-auto-rows: max-content;
    gap: 0.3rem;
    min-height: 0;
    margin: 0;
    padding: 0 0 0.5rem;
    overflow-y: auto;
    list-style: none;
  }

  .a5e-condition {
    display: flex;
    align-items: stretch;
    min-width: 0;
    min-height: 2.1rem;
    margin: 0;
    border: 1px solid var(--a5e-color-line);
    border-radius: 4px;
    background: var(--a5e-color-stripe);
    color: var(--a5e-color-ink);
    font-family: var(--a5e-font-family-primary);
    font-size: 0.875rem;
  }

  .a5e-condition__main {
    display: flex;
    flex: 1;
    gap: 0.45rem;
    align-items: center;
    justify-content: flex-start;
    min-width: 0;
    padding: 0 0.45rem;
  }

  .a5e-condition__button {
    width: auto;
    height: auto;
    min-height: 0;
    margin: 0;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;

    &:hover {
      background: var(--a5e-color-tint);
      color: inherit;
    }
  }

  .a5e-condition__img {
    flex: none;
    width: 1.5rem;
    height: 1.5rem;
    padding: 0.15rem;
    border: 0;
    border-radius: 50%;
    background: var(--a5e-color-icon-disc);
  }

  .a5e-condition__name {
    flex: 1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .a5e-condition__lock {
    flex: none;
    margin: 0;
    font-size: 0.75rem;
  }

  .a5e-condition__stepper {
    display: flex;
    flex: none;
    align-items: center;
    padding-inline-end: 0.2rem;
  }

  .a5e-condition__level {
    min-width: 1rem;
    text-align: center;
  }

  .a5e-condition__step {
    display: grid;
    place-items: center;
    width: 1.35rem;
    height: 1.35rem;
    border-radius: 3px;
    color: inherit;
    font-size: 0.6875rem;

    &[aria-disabled="true"] {
      opacity: 0.4;
    }

    &:hover:not([aria-disabled="true"]) {
      background: var(--a5e-color-tint);
      color: inherit;
    }
  }

  .a5e-condition--active {
    border-color: var(--a5e-color-accent);
    background: var(--a5e-color-accent);
    color: var(--a5e-color-on-accent);
    font-weight: var(--a5e-text-semibold);

    & .a5e-condition__button:hover,
    & .a5e-condition__step:hover:not([aria-disabled="true"]) {
      background: var(--a5e-color-accent-strong);
    }

    & button:focus-visible {
      outline-color: var(--a5e-color-on-accent);
    }
  }

  .a5e-condition--locked {
    border-style: dashed;
    border-color: var(--a5e-color-edge);

    & .a5e-condition__button {
      cursor: not-allowed;

      &:hover {
        background: transparent;
      }
    }
  }

  /* Keeps the level off the edge for viewers, who get no steppers. */
  .a5e-condition__stepper:not(:has(button)) {
    padding-inline-end: 0.5rem;
  }

  /* Takes the colors of Compact's header, where these sit. */
  .a5e-condition-icons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin: 0;
    padding: 0;
    list-style: none;

    & li {
      margin: 0;
    }
  }

  .a5e-condition-icon {
    position: relative;
    display: grid;
    place-content: center;
    width: 1.6rem;
    height: 1.6rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 1px solid var(--a5e-color-frame-edge);
    border-radius: var(--a5e-radius-sm);
    background: var(--a5e-color-frame-well);
    color: var(--a5e-color-frame-ink-strong);

    & i {
      margin: 0;
    }
  }

  button.a5e-condition-icon:hover {
    border-color: var(--a5e-color-brass-ring);
    background: var(--a5e-color-frame-tint);
    color: var(--a5e-color-frame-ink-strong);
  }

  .a5e-condition-icon .a5e-condition__img {
    width: 1.3rem;
    height: 1.3rem;
  }

  .a5e-condition-icon--locked {
    border-style: dashed;
  }

  button.a5e-condition-icon--locked {
    cursor: not-allowed;
  }

  .a5e-condition-icon--add {
    border-style: dashed;
    color: var(--a5e-color-frame-brass);
  }

  .a5e-condition-icon__level,
  .a5e-condition-icon__lock {
    position: absolute;
    bottom: -0.2rem;
    min-width: 0.9rem;
    border-radius: var(--a5e-radius-full);
    background: var(--a5e-color-frame-badge);
    color: var(--a5e-color-frame-ink-strong);
    font-size: 0.6875rem;
    line-height: 0.9rem;
    text-align: center;
  }

  .a5e-condition-icon__level {
    right: -0.2rem;
  }

  .a5e-condition-icon i.a5e-condition-icon__lock {
    left: -0.2rem;
    font-size: 0.5625rem;
  }

  @container (max-width: 775px) {
    .a5e-condition__main {
      gap: 0.35rem;
      padding-inline: 0.35rem;
      font-size: 0.8125rem;
    }

    .a5e-conditions .a5e-condition__img {
      width: 1.3rem;
      height: 1.3rem;
    }

    .a5e-condition:has(.a5e-condition__stepper) .a5e-condition__main {
      gap: 0.25rem;
      padding-inline: 0.25rem 0;
    }

    .a5e-condition__step {
      width: 1.05rem;
    }

    .a5e-condition__level {
      min-width: 0.7rem;
    }
  }
</style>
