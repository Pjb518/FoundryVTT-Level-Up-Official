<script lang="ts">
  import type { Snippet } from "svelte";
  import type { SheetView } from "#stores/sheetView.svelte.ts";

  import { diesAtZero } from "#utils/diesAtZero.ts";
  import { actorSheetTempSettings } from "#stores/ActorSheetTempSettingsStore.svelte.ts";
  import { pressedKeys } from "#stores/pressedKeysStore.svelte.ts";
  import { getSkillRows, type SkillRow } from "#utils/sheets/core/getCoreRows.ts";
  import { revealSource } from "#utils/sheets/character/reveal.ts";
  import { getTraitGroups } from "#utils/sheets/core/getTraitGroups.ts";
  import { getEffectGroups } from "#utils/sheets/effects/getEffectList.ts";
  import { watchEffects } from "#utils/sheets/effects/watchEffects.ts";
  import { getNoteSections } from "#utils/sheets/notes/getNotesPage.ts";
  import { openPage } from "#utils/sheets/openPage.ts";
  import { getSheetIsLocked } from "#utils/sheets/sheetContext.ts";
  import { getKeyPressAsOptions } from "#utils/view/getKeyPressAsOptions.ts";

  import AbilityCards from "#view/sheets/shared/core/AbilityCards.svelte";
  import ConditionGrid from "#view/sheets/shared/effects/ConditionGrid.svelte";
  import LockToggle from "#view/sheets/shared/frame/LockToggle.svelte";
  import ActorName from "#view/sheets/shared/sidebar/ActorName.svelte";
  import Badges from "#view/sheets/shared/sidebar/Badges.svelte";
  import HitPoints from "#view/sheets/shared/sidebar/HitPoints.svelte";
  import Identity from "#view/sheets/shared/sidebar/Identity.svelte";
  import Portrait from "#view/sheets/shared/sidebar/Portrait.svelte";

  type Props = {
    actor: any;
    sheet: any;
    onViewChange?: (view: SheetView) => void;
    /** Says whether "Find anything" is open. */
    isFinding?: boolean;
    onFind?: () => void;
    /** Takes the place of the buttons for Find, Notes and Full. */
    tools?: Snippet;
    /** Takes the place of the creature's facts under the name. */
    children?: Snippet;
  };

  /** Reads hit points, or the Condition alone for an actor without them. */
  function getIsDead(): boolean {
    const { attributes } = actor.reactive.system;
    if (!attributes) return actor.reactive.statuses.has("dead");

    return attributes.hp.value <= 0 && diesAtZero(actor.reactive);
  }

  /** Moves the window by the header, as Compact has no title bar. */
  function dragWindow(event: PointerEvent) {
    if (event.button !== 0 || isControl(event)) return;

    sheet.window.header.dispatchEvent(new PointerEvent("pointerdown", event));
  }

  function minimize(event: MouseEvent) {
    if (!isControl(event)) sheet.minimize();
  }

  function isControl(event: Event): boolean {
    return !!(event.target as HTMLElement).closest("button, input, select, a, [draggable='true']");
  }

  /** Keeps the space the window's buttons take, which modules add to. */
  function reserveControls(space: HTMLElement) {
    const controls: HTMLElement = sheet.window.header;
    const observer = new ResizeObserver(() => (space.style.width = `${controls.offsetWidth}px`));
    observer.observe(controls);

    return () => observer.disconnect();
  }

  function hasSkill({ proficiency, die }: SkillRow): boolean {
    return proficiency === "proficient" || proficiency === "expertise" || !!die;
  }

  function getPills(id: string): string {
    const group = traits.find((group) => group.id === id);
    return group?.pills.map((pill) => pill.label).join(", ") ?? "";
  }

  /** Lists what the Conditions icons don't: temporary effects and conditions without a tile. */
  function getEffects() {
    watchEffects();

    return getEffectGroups(actor.reactive)
      .filter((group) => group.id !== "inactive")
      .flatMap((group) => group.effects)
      .filter((effect) => effect.isTemporary || effect.type === "condition");
  }

  function addCondition() {
    openPage(actor, "effects");
    actorSheetTempSettings[actor.uuid].currentEffectsTab = "conditions";
  }

  function getInfo() {
    const perception = game.i18n.format("A5E.sidebar.passivePerceptionValue", {
      value: `${actor.reactive.system.skills.prc.passive}`,
    });

    return [
      ["A5E.sidebar.senses", [getPills("senses"), perception].filter(Boolean).join(", ")],
      ["A5E.sidebar.immune", getPills("damageImmunities")],
      ["A5E.sidebar.resists", getPills("damageResistances")],
      ["A5E.sidebar.vulnerable", getPills("damageVulnerabilities")],
      ["A5E.sidebar.unaffected", getPills("conditionImmunities")],
      ["A5E.sidebar.conditionResists", getPills("conditionResistances")],
      ["A5E.sidebar.languages", getPills("languages")],
    ].filter(([, value]) => value);
  }

  let {
    actor,
    sheet,
    onViewChange,
    isFinding = false,
    onFind,
    tools,
    children,
  }: Props = $props();

  const isLocked = getSheetIsLocked();

  let traits = $derived(getTraitGroups(actor.reactive));
  let skills = $derived(getSkillRows(actor.reactive).filter(hasSkill));
  let info = $derived.by(getInfo);
  let effects = $derived.by(getEffects);
  let isDead = $derived.by(getIsDead);
  let hasNotes = $derived(
    getNoteSections(actor.reactive.system.details, {
      editing: false,
      viewer: !actor.isOwner,
      gm: game.user?.isGM ?? false,
      npc: true,
    }).length > 0,
  );
</script>

{#snippet tool(label: string, icon: string, onclick: () => void)}
  <button
    type="button"
    class="a5e-compact-header__tool"
    aria-label={_loc(label)}
    data-tooltip={_loc(label)}
    {onclick}
  >
    <i class="fa-solid {icon}" inert></i>
  </button>
{/snippet}

<!-- Leaves minimizing and moving by keyboard to the window's own buttons. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<header
  class={["a5e-compact-header", { "a5e-compact-header--dead": isDead }]}
  onpointerdown={dragWindow}
  ondblclick={minimize}
>
  <div class="a5e-compact-header__top">
    <div class="a5e-compact-header__art">
      <Portrait {actor} isLocked={isLocked()} showName={false} />
    </div>

    <div class="a5e-compact-header__identity">
      <div class="a5e-compact-header__side">
        <span class="a5e-compact-header__controls" {@attach reserveControls}></span>

        <div class="a5e-compact-header__tools">
          {#if actor.isToken}
            <i
              class="fa-solid fa-user-secret a5e-compact-header__token"
              role="img"
              aria-label={_loc("A5E.sheet.tokenSheet")}
              data-tooltip={_loc("A5E.sheet.tokenSheet")}
            ></i>
          {/if}

          {#if tools}
            {@render tools()}
          {:else}
            <button
              type="button"
              class="a5e-compact-header__tool a5e-find__open"
              aria-label={_loc("A5E.find.button")}
              aria-haspopup="dialog"
              aria-expanded={isFinding}
              data-tooltip={_loc("A5E.find.button")}
              onclick={onFind}
            >
              <i class="fa-solid fa-magnifying-glass" inert></i>
            </button>

            {#if hasNotes}
              {@render tool("A5E.sidebar.readNotes", "fa-book", () => openPage(actor, "notes"))}
            {/if}

            {@render tool("A5E.sheet.openFull", "fa-expand", () => onViewChange?.("regular"))}
          {/if}

          <LockToggle {actor} isLocked={isLocked()} />
        </div>
      </div>

      <ActorName {actor} isLocked={isLocked()} />

      {#if children}
        {@render children()}
      {:else}
        <Identity {actor} isLocked compact />
      {/if}
    </div>
  </div>

  {#if !children}
    <div class="a5e-compact-header__vitals">
      <Badges {actor} isLocked />

      <div class="a5e-compact-header__health">
        <HitPoints {actor} isLocked compact />

        {#if getPills("movement")}
          <p class="a5e-compact-header__speed">
            <span>{_loc("A5E.sidebar.speed")}</span>
            {getPills("movement")}
          </p>
        {/if}
      </div>
    </div>

    <ConditionGrid
      {actor}
      activeOnly
      {effects}
      onOpenEffect={(effect) => revealSource(sheet, actor, effect)}
      onAdd={addCondition}
    />

    <AbilityCards {actor} isLocked compact />

    <dl class="a5e-compact-header__info">
      {#if skills.length}
        <dt>{_loc("A5E.sidebar.skills")}</dt>
        <dd class="a5e-compact-header__skills">
          {#each skills as skill (skill.key)}
            <button
              type="button"
              class="a5e-compact-header__skill"
              data-skill={skill.key}
              aria-label={_loc("A5E.corePage.rollSkill", { skill: skill.name })}
              data-tooltip={skill.cause}
              disabled={!actor.isOwner}
              onclick={() => actor.rollSkillCheck(skill.key, getKeyPressAsOptions(pressedKeys))}
            >
              {skill.name}
              <b>{skill.modifier}</b>
              {#if skill.die}
                <small>+{skill.die}</small>
              {/if}
            </button>
          {/each}
        </dd>
      {/if}

      {#each info as [label, value] (label)}
        <dt>{_loc(label)}</dt>
        <dd>{value}</dd>
      {/each}
    </dl>
  {/if}
</header>

<style>
  .a5e-compact-header {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 0.35rem;
    /* Scrolls only in a window too short to leave the body its minimum height. */
    max-height: calc(100% - 6rem);
    padding: 0.4rem 0.6rem;
    overflow-y: auto;
    background: var(--a5e-gradient-bar);
    border-bottom: 1px solid var(--a5e-color-frame-edge);
    color: var(--a5e-color-frame-ink);
    font-size: var(--a5e-text-sm);
    line-height: 1.2;
    cursor: move;
    /* Keeps a drag of the window from selecting text. */
    user-select: none;

    /* Keeps the parts from shrinking into each other when the window is short. */
    & > :global(*) {
      flex: none;
    }

    & button:not(:disabled) {
      cursor: pointer;
    }
  }

  .a5e-compact-header__top {
    display: flex;
    gap: 0.6rem;
    align-items: flex-start;

    /* Keeps the full width where the header is all there is. */
    &:only-child {
      grid-column: 1 / -1;
    }
  }

  .a5e-compact-header__art {
    flex: none;
    width: 3.75rem;

    & :global(.a5e-portrait) {
      height: 3.75rem;
      overflow: hidden;
      border: 1px solid var(--a5e-color-brass-ring);
      border-radius: var(--a5e-radius-sm);
    }

    & :global(.a5e-portrait__buttons) {
      top: 0.15rem;
      right: 0.15rem;
      opacity: 0;
    }

    & :global(.a5e-portrait:is(:hover, :focus-within) .a5e-portrait__buttons) {
      opacity: 1;
    }
  }

  .a5e-compact-header__identity {
    flex: 1;
    min-width: 0;

    & :global(.a5e-actor-name) {
      display: block;
      font-size: 1.75rem;
      line-height: 0.95;
    }

    & :global(.a5e-actor-name--long) {
      font-size: 1.4rem;
    }

    & :global(.a5e-identity) {
      padding: 0.15rem 0 0;
    }
  }

  /* Floats, so only the name gives up room and the lines under it use the full width. */
  .a5e-compact-header__side {
    display: flex;
    float: right;
    flex-direction: column;
    gap: 0.15rem;
    align-items: flex-end;
    margin-left: 0.4rem;
  }

  .a5e-compact-header__controls {
    height: 1.5rem;
  }

  .a5e-compact-header__tools {
    display: flex;
    gap: 0.15rem;
    align-items: center;

    & :global(.a5e-lock-toggle) {
      min-width: 1.6rem;
      height: 1.6rem;
      padding: 0 0.3rem;
    }

    /* Keeps the icons and their tooltips, without the words. */
    & :global(.a5e-lock-toggle__label) {
      display: none;
    }
  }

  .a5e-compact-header__tool {
    display: grid;
    flex: none;
    place-content: center;
    width: 1.6rem;
    height: 1.6rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--a5e-color-frame-brass);

    &:hover {
      background: var(--a5e-color-frame-tint);
      color: var(--a5e-color-frame-ink-strong);
    }
  }

  .a5e-compact-header__token {
    margin: 0 0.25rem;
    color: var(--a5e-color-frame-brass);
  }

  .a5e-compact-header button:focus-visible {
    outline: 2px solid var(--a5e-color-frame-focus);
    outline-offset: 1px;
  }

  .a5e-compact-header__vitals {
    display: flex;
    gap: 0.5rem;
    align-items: center;

    & :global(.a5e-badge) {
      width: 2.75rem;
      height: 3.1rem;
    }

    & :global(.a5e-badge__value) {
      font-size: var(--a5e-text-lg);
    }

    /* Shows Elite in the type line instead. */
    & :global(.a5e-badge--elite) {
      display: none;
    }
  }

  .a5e-compact-header__health {
    flex: 1;
    min-width: 0;

    /* Puts temporary hit points beside the bar, while death saves take a line of their own. */
    & :global(.a5e-hp) {
      flex-flow: row wrap;
      align-items: center;
    }

    & :global(.a5e-hp__bar) {
      flex: 1 1 8rem;
    }

    & :global(.a5e-death) {
      flex-basis: 100%;
    }
  }

  .a5e-compact-header--dead :global(.a5e-portrait__image) {
    filter: grayscale(1) brightness(0.75);
  }

  .a5e-compact-header__speed {
    margin: 0.15rem 0 0;

    & span {
      margin-right: 0.2rem;
      color: var(--a5e-color-frame-brass);
    }
  }

  /* Takes the header's colors, and stacks each check on its save to fit six cards. */
  .a5e-compact-header :global(.a5e-abilities.a5e-abilities--compact) {
    gap: 0.25rem;
  }

  .a5e-compact-header :global(.a5e-abilities.a5e-abilities--compact .a5e-abilities__card) {
    display: flex;
    flex-direction: column;
    border-color: var(--a5e-color-frame-edge);
    background: var(--a5e-color-frame-well);
  }

  .a5e-compact-header :global(.a5e-abilities.a5e-abilities--compact .a5e-abilities__check) {
    gap: 0.25rem;
    height: 1.5rem;
    color: var(--a5e-color-frame-ink-strong);
  }

  .a5e-compact-header :global(.a5e-abilities.a5e-abilities--compact .a5e-abilities__name) {
    color: var(--a5e-color-frame-brass);
    font-size: var(--a5e-text-sm);
  }

  .a5e-compact-header :global(.a5e-abilities.a5e-abilities--compact .a5e-abilities__save) {
    height: 1.3rem;
    border-left: 0;
    border-top: 1px solid var(--a5e-color-frame-edge);
  }

  .a5e-compact-header
    :global(.a5e-abilities.a5e-abilities--compact .a5e-abilities__save:not(.a5e-abilities__save--proficient)) {
    background: transparent;
    color: var(--a5e-color-frame-ink);
  }

  .a5e-compact-header
    :global(.a5e-abilities.a5e-abilities--compact .a5e-abilities__save--proficient) {
    box-shadow: inset 0 0 0 1px var(--a5e-color-brass-ring);
  }

  .a5e-compact-header__info {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.1rem 0.6rem;
    margin: 0;

    & dt {
      color: var(--a5e-color-frame-brass);
    }

    & dd {
      margin: 0;
      color: var(--a5e-color-frame-ink-strong);
      overflow-wrap: anywhere;
    }
  }

  .a5e-compact-header__skills {
    display: flex;
    flex-wrap: wrap;
    column-gap: 0.25rem;
  }

  /* Lines the names up with the other values, past the buttons' padding. */
  .a5e-compact-header__info .a5e-compact-header__skills {
    margin-left: -0.25rem;
  }

  .a5e-compact-header__skill {
    display: inline-flex;
    gap: 0.2rem;
    align-items: baseline;
    width: auto;
    height: auto;
    min-height: 0;
    margin: 0;
    padding: 0 0.25rem;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: inherit;
    font-size: inherit;
    line-height: inherit;
    white-space: nowrap;

    &:hover:not(:disabled) {
      background: var(--a5e-color-frame-tint);
      color: var(--a5e-color-frame-ink-strong);
    }

    &:disabled {
      opacity: 1;
    }
  }

  /* Sets the identity beside the vitals when wide, so the header gets lower instead of stretched. */
  @container (min-width: 640px) {
    .a5e-compact-header {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 1rem;
      align-items: start;

      & > :global(.a5e-condition-icons) {
        grid-column: 1 / -1;
      }
    }
  }
</style>
