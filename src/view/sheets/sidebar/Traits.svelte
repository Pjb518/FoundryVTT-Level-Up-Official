<!-- biome-ignore-all lint/a11y/noNoninteractiveTabindex: The tooltip needs focus -->
<!--
  @component
  Shows the actor's traits as pills, where pointing at or focusing one names what gave it.
-->
<script lang="ts">
  import { determineIfPropertyModifiedByEffect } from "#utils/determineIfPropertyModifiedByEffect.ts";

  import { getTraitGroups, type TraitGroup, type TraitPill } from "./getTraitGroups.ts";

  type Props = {
    actor: any;
    isLocked: boolean;
  };

  function openConfig({ dialogMethod, propertyKey }: TraitGroup) {
    if (determineIfPropertyModifiedByEffect(actor, propertyKey)) {
      ui.notifications.warn(_loc("A5E.validations.warnings.modifiedByEffect"));
      return;
    }

    actor.reactive[dialogMethod]?.({ propertyKey });
  }

  function getTooltip(heading: string, { label, sources }: TraitPill) {
    const lines = sources.map(({ kind, name, level }) => {
      if (kind === "hand") return _loc("A5E.sidebar.traitSetByHand");

      const key = level ? "traitFromClass" : kind === "effect" ? "traitFromEffect" : "traitFrom";
      return game.i18n.format(`A5E.sidebar.${key}`, { name, level: `${level}` });
    });

    const [title, group, ...rest] = [label, _loc(heading), ...lines].map((text) =>
      foundry.utils.escapeHTML(text),
    );

    return `<strong>${title}</strong> <em>${group}</em><br>${rest.join("<br>")}`;
  }

  let { actor, isLocked }: Props = $props();

  let groups = $derived(
    getTraitGroups(actor.reactive).filter((group) => group.pills.length || !isLocked),
  );
</script>

<dl class="a5e-traits">
  {#each groups as group (group.id)}
    <div>
      <dt>
        {_loc(group.heading)}

        {#if !isLocked}
          {@const hint = game.i18n.format("A5E.sidebar.configureTrait", {
            trait: _loc(group.heading),
          })}

          <button
            type="button"
            class="a5e-traits__config"
            aria-label={hint}
            data-tooltip={hint}
            onclick={() => openConfig(group)}
          >
            <i class="fa-solid fa-gear" inert></i>
          </button>
        {/if}
      </dt>

      <dd>
        {#if group.pills.length}
          <ul>
            {#each group.pills as pill}
              <li>
                <!-- Focus lets keyboard users read where the trait came from. -->
                <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                <span
                  class="a5e-traits__pill"
                  tabindex="0"
                  data-tooltip={getTooltip(group.heading, pill)}
                  data-tooltip-direction="UP"
                  onfocus={({ currentTarget }) => game.tooltip.activate(currentTarget)}
                  onblur={() => game.tooltip.deactivate()}
                >
                  {pill.label}
                </span>
              </li>
            {/each}
          </ul>
        {:else}
          <i class="a5e-traits__none">{_loc("A5E.None")}</i>
        {/if}
      </dd>
    </div>
  {/each}
</dl>

<style>
  .a5e-traits {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 0.45rem;
    margin: 0;
    font-size: var(--a5e-text-sm);

    & dt {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      color: var(--a5e-color-frame-brass);
    }

    & dd {
      margin: 0;
    }

    & ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
      margin: 0.15rem 0 0;
      padding: 0;
      list-style: none;
    }

    & li {
      margin: 0;
    }
  }

  .a5e-traits__pill {
    display: block;
    padding: 0.05rem 0.375rem;
    border: 1px solid var(--a5e-color-frame-edge);
    border-radius: 2px;
    background: var(--a5e-color-frame-well);
    color: var(--a5e-color-frame-ink-strong);
    cursor: default;

    &:is(:hover, :focus-visible) {
      border-color: var(--a5e-color-frame-focus);
      background: var(--a5e-color-frame-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }
  }

  .a5e-traits__config {
    display: grid;
    flex: none;
    place-content: center;
    width: 1.4rem;
    height: 1.4rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--a5e-color-frame-ink);

    & i {
      margin: 0;
    }

    &:hover {
      background: var(--a5e-color-frame-tint);
      color: var(--a5e-color-frame-ink-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }
  }

  .a5e-traits__none {
    color: var(--a5e-color-frame-ink);
  }
</style>
