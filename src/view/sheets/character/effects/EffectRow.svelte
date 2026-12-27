<!--
  @component
  Shows one Active Effect with its source, time left, uses, switch and menu.

  Clicking the art posts it to chat, and clicking the row opens it in place. Needs the `actor`, `sheet` and `sheetIsLocked` contexts.
-->
<script lang="ts">
  import { getContext } from "svelte";
  import { showRowButtons } from "#stores/rowPreferences.svelte.ts";
  import { endStance } from "#utils/activeStance.ts";
  import { getFightId } from "../../frame/getFightId.svelte.ts";
  import RowMenu from "../../rows/RowMenu.svelte";
  import RowUses from "../../rows/RowUses.svelte";
  import { getChangeFacts, getRiderFacts, getTriggerFacts } from "./getEffectFacts.ts";
  import { getEffectFunctions } from "./getEffectFunctions.ts";
  import {
    getLockReason,
    getSource,
    getWaitingReason,
    isConcentrationEffect,
    isStanceRow,
    isLegacyCopy,
  } from "./getEffectList.ts";
  import { getTimeLeft } from "./getTimeLeft.ts";
  import { watchEffects } from "./watchEffects.ts";

  type Props = {
    effect: any;
    group: string;
    share: (effect: any) => unknown;
    goTo: (item: any) => unknown;
  };

  function getRound(): number | null {
    const id = getFightId(actor);
    return id ? (game.combats?.get(id)?.round ?? null) : null;
  }

  function getRow() {
    watchEffects();
    actor.reactive;

    const concentration = isConcentrationEffect(actor, effect);
    const waiting = getWaitingReason(effect);
    const inactive = group === "inactive";

    return {
      name: effect.name as string,
      img: (effect.img ?? "icons/svg/aura.svg") as string,
      concentration,
      legacy: isLegacyCopy(effect),
      inactive,
      waiting,
      details: [
        inactive ? _loc(`A5E.effectsPage.types.${effect.type}`) : "",
        getSource(actor, effect),
      ].filter(Boolean),
      time: getTimeLeft(effect, getRound(), concentration),
      hasUses: effect.type === "onUse" && !!effect.system.uses?.max,
      stance: isStanceRow(actor, effect),
      lock: getLockReason(effect),
      on: !effect.disabled,
    };
  }

  function getFacts() {
    watchEffects();

    return [
      { label: "A5E.effectsPage.changesHeading", lines: getChangeFacts(effect) },
      { label: "A5E.effectsPage.triggersHeading", lines: getTriggerFacts(effect) },
      { label: "A5E.effectsPage.comesWithHeading", lines: getRiderFacts(effect) },
    ].filter((fact) => fact.lines.length);
  }

  function getDescription(text: string) {
    return foundry.applications.ux.TextEditor.implementation.enrichHTML(text, {
      secrets: actor.isOwner,
      relativeTo: effect,
      rollData: actor.getRollData(),
    });
  }

  function onClick(event: MouseEvent) {
    const control = (event.target as HTMLElement).closest("button, input, select, a");
    if (!control || control.hasAttribute("data-row-toggle")) open = !open;
  }

  function openMenu(event: MouseEvent) {
    if (!actor.isOwner) return;
    if ((event.target as HTMLElement).closest("input")) return;

    event.preventDefault();

    const row = event.currentTarget as HTMLElement;
    const opener = row.querySelector<HTMLElement>("[data-row-toggle]") ?? row;
    // Places the menu by the row for the keyboard's menu key, which gives no position.
    const rect = (event.target as HTMLElement).getBoundingClientRect();
    const byKey = !event.clientX && !event.clientY;

    menu = {
      x: byKey ? rect.left : event.clientX,
      y: byKey ? rect.bottom : event.clientY,
      opener,
    };
  }

  function toggleMenu(event: MouseEvent) {
    const opener = event.currentTarget as HTMLElement;
    const rect = opener.getBoundingClientRect();

    menu = menu ? null : { x: rect.right, y: rect.bottom + 2, opener };
  }

  function onDragStart(event: DragEvent) {
    event.stopPropagation();

    const data = { ...effect.toDragData(), parentId: effect.parent?.id };
    event.dataTransfer?.setData("text/plain", JSON.stringify(data));
  }

  let { effect, group, share, goTo }: Props = $props();

  const actor: any = getContext("actor");
  const sheet: any = getContext("sheet");
  const sheetIsLocked: () => boolean = getContext("sheetIsLocked");

  const canChange = actor.isOwner && sheet.isEditable;

  let open = $state(false);
  let menu: { x: number; y: number; opener: HTMLElement } | null = $state(null);

  let row = $derived.by(getRow);
  let description = $derived.by(() => {
    watchEffects();
    return String(effect.description ?? "");
  });
  let facts = $derived.by(() => (open ? getFacts() : []));
  let functions = $derived.by(() => {
    watchEffects();
    actor.reactive;
    return getEffectFunctions(actor, effect, {
      canChange,
      editing: !sheetIsLocked(),
      share,
      goTo,
    });
  });
</script>

<li
  class="a5e-effect-row"
  class:a5e-effect-row--inactive={row.inactive}
  data-effect-uuid={effect.uuid}
  data-effect-group={group}
>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="a5e-effect-row__line"
    class:a5e-effect-row__line--open={open}
    draggable={canChange}
    ondragstart={onDragStart}
    onclick={onClick}
    oncontextmenu={openMenu}
  >
    <button
      type="button"
      class="a5e-effect-row__art"
      aria-label={_loc("A5E.rows.postToChat", { name: row.name })}
      disabled={!actor.isOwner}
      onclick={() => share(effect)}
    >
      <img src={row.img} alt="" />
      <i class="fa-solid fa-comment" inert></i>
    </button>

    <div class="a5e-effect-row__main">
      <div class="a5e-effect-row__title">
        <button type="button" class="a5e-effect-row__name" data-row-toggle aria-expanded={open}>
          {row.name}
        </button>

        {#if row.concentration}
          {@const hint = _loc("A5E.SpellConcentration")}
          <span class="a5e-effect-row__tag" role="img" aria-label={hint} data-tooltip={hint}>
            {_loc("A5E.spells.concentrationAbbr")}
          </span>
        {/if}

        {#if row.legacy}
          <span class="a5e-effect-row__tag a5e-effect-row__tag--warn">
            {_loc("A5E.effectsPage.legacy")}
          </span>
        {/if}
      </div>

      {#if row.waiting || row.details.length}
        <div class="a5e-effect-row__facts">
          {#if row.waiting}
            <b>{row.waiting}</b>
          {/if}
          <span>{row.details.join(" · ")}</span>
        </div>
      {/if}
    </div>

    <span class="a5e-effect-row__time">
      {#if row.time}
        <span class="a5e-effect-row__timeTag" data-tooltip={row.time.tooltip}>
          <i class="fa-regular fa-clock" inert></i>
          {row.time.short}
        </span>
      {/if}
    </span>

    <span class="a5e-effect-row__uses">
      {#if row.hasUses}
        <RowUses item={effect} />
      {/if}
    </span>

    <span class="a5e-effect-row__state">
      {#if !canChange}
        <!-- Leaves viewers without a switch. -->
      {:else if row.stance}
        <button
          type="button"
          class="a5e-effect-row__button"
          aria-label={_loc("A5E.stance.end", { name: row.name })}
          onclick={() => endStance(actor)}
        >
          {_loc("A5E.effectsPage.end")}
        </button>
      {:else if row.lock}
        <i
          class="fa-solid fa-lock"
          role="img"
          aria-label={row.lock}
          data-tooltip={row.lock}
        ></i>
      {:else}
        {@const hint = _loc(row.on ? "A5E.effectsPage.turnOff" : "A5E.effectsPage.turnOn")}
        <button
          type="button"
          class="a5e-effect-row__switch"
          role="switch"
          aria-checked={row.on}
          aria-label={row.name}
          data-tooltip={hint}
          onclick={() => effect.toggleActiveState()}
        ></button>
      {/if}
    </span>

    {#if actor.isOwner}
      <button
        type="button"
        class="a5e-effect-row__more"
        aria-label={_loc("A5E.rows.options", { name: row.name })}
        aria-haspopup="menu"
        aria-expanded={!!menu}
        onclick={toggleMenu}
      >
        <i class="fa-solid fa-ellipsis-vertical" inert></i>
      </button>
    {/if}
  </div>

  {#if open}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="a5e-effect-row__body" oncontextmenu={openMenu}>
      {#await getDescription(description || _loc("A5E.NoDescription")) then html}
        <div>{@html html}</div>
      {/await}

      {#if facts.length}
        <dl class="a5e-effect-row__list">
          {#each facts as fact (fact.label)}
            <dt>{_loc(fact.label)}</dt>
            <dd>
              {#each fact.lines as line, index (index)}
                <div>{line}</div>
              {/each}
            </dd>
          {/each}
        </dl>
      {/if}

      {#if showRowButtons() && functions.length}
        <div class="a5e-effect-row__buttons">
          {#each functions.flatMap((part) => part.commands) as command (command.id)}
            <button type="button" class="a5e-effect-row__button" onclick={() => command.run()}>
              <i class={command.icon} inert></i>
              <span>{command.label}</span>
            </button>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  {#if menu}
    <RowMenu groups={functions} name={row.name} {...menu} onClose={() => (menu = null)} />
  {/if}
</li>

<style>
  .a5e-effect-row {
    margin: 0;
    border-bottom: 1px solid var(--a5e-color-line);
    list-style: none;

    &:nth-child(even) {
      background: var(--a5e-color-stripe);
    }

    & button {
      min-height: 0;
      margin: 0;

      &:focus-visible {
        outline: 2px solid var(--a5e-color-focus);
        outline-offset: -2px;
      }
    }

    & i {
      margin: 0;
    }
  }

  .a5e-effect-row__line {
    display: grid;
    grid-template-columns: 2.375rem minmax(0, 1fr) 6rem 6rem 3rem 1.3rem;
    align-items: center;
    min-height: 2.375rem;
    cursor: pointer;

    &:hover,
    &.a5e-effect-row__line--open {
      background: var(--a5e-color-row-hover);
    }
  }

  .a5e-effect-row--inactive :is(.a5e-effect-row__art img, .a5e-effect-row__main, .a5e-effect-row__time) {
    opacity: 0.55;
  }

  .a5e-effect-row .a5e-effect-row__art {
    position: relative;
    display: block;
    width: 2.375rem;
    height: 2.375rem;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--a5e-color-frame);
    border-radius: 0;
    background: var(--a5e-color-frame);

    & img {
      display: block;
      width: 100%;
      height: 100%;
      border: 0;
      object-fit: cover;
    }

    & i {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      background: var(--a5e-color-frame-well);
      color: var(--a5e-color-frame-ink-strong);
      font-size: 1.25rem;
      opacity: 0;
    }

    &:not(:disabled):is(:hover, :focus-visible) i {
      opacity: 1;
    }
  }

  .a5e-effect-row__main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding-left: 0.5rem;
    line-height: 1.2;
  }

  .a5e-effect-row__title {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    min-width: 0;
  }

  .a5e-effect-row .a5e-effect-row__name {
    display: block;
    flex: 0 1 auto;
    width: auto;
    min-width: 0;
    height: auto;
    padding: 0;
    overflow: hidden;
    border: 0;
    background: transparent;
    color: var(--a5e-color-ink-strong);
    font-family: var(--a5e-font-family-primary);
    font-size: 0.9rem;
    font-weight: var(--a5e-text-semibold);
    line-height: 1.2;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .a5e-effect-row__tag {
    flex: none;
    padding: 0 0.2rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 2px;
    color: var(--a5e-color-brass);
    font-size: 0.6875rem;
    line-height: 1.2;
    white-space: nowrap;

    &.a5e-effect-row__tag--warn {
      border-color: var(--a5e-color-warn);
      color: var(--a5e-color-warn);
    }
  }

  .a5e-effect-row__facts {
    display: flex;
    gap: 0.35rem;
    min-width: 0;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
    white-space: nowrap;

    & b {
      flex: none;
      color: var(--a5e-color-ink);
    }

    & span {
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  .a5e-effect-row__time,
  .a5e-effect-row__uses,
  .a5e-effect-row__state {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
  }

  .a5e-effect-row__timeTag {
    display: inline-flex;
    gap: 0.25rem;
    align-items: center;
    padding: 0 0.3rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    color: var(--a5e-color-ink);
    white-space: nowrap;
  }

  .a5e-effect-row .a5e-effect-row__switch {
    position: relative;
    width: 2rem;
    height: 1.1rem;
    padding: 0;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 0.55rem;
    background: var(--a5e-color-well);

    &::before {
      content: "";
      position: absolute;
      top: 2px;
      left: 2px;
      width: 0.75rem;
      height: 0.75rem;
      border-radius: 50%;
      background: var(--a5e-color-ink-quiet);
    }

    &[aria-checked="true"] {
      border-color: var(--a5e-color-accent);
      background: var(--a5e-color-accent);

      &::before {
        left: calc(100% - 0.75rem - 2px);
        background: var(--a5e-color-on-accent);
      }
    }
  }

  .a5e-effect-row .a5e-effect-row__more {
    width: 1.3rem;
    height: 100%;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--a5e-color-ink-quiet);

    &:hover {
      background: var(--a5e-color-tint);
      color: var(--a5e-color-ink-strong);
    }
  }

  .a5e-effect-row__body {
    padding: 0.35rem 0.5rem 0.5rem 2.875rem;
    background: var(--a5e-color-row-hover);
    font-size: var(--a5e-text-sm);

    & :global(p) {
      margin-block: 0.25rem;
    }
  }

  .a5e-effect-row__list {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 0.15rem 0.75rem;
    margin: 0.35rem 0 0;
    overflow-wrap: anywhere;

    & dt {
      color: var(--a5e-color-brass);
      font-weight: var(--a5e-text-semibold);
    }

    & dd {
      margin: 0;
    }
  }

  .a5e-effect-row__buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    margin-top: 0.375rem;
  }

  .a5e-effect-row .a5e-effect-row__button {
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
    width: auto;
    height: 1.375rem;
    padding: 0 0.4rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-family: var(--a5e-font-family-primary);
    font-size: 0.75rem;

    &:hover {
      background: var(--a5e-color-tint);
    }
  }
</style>
