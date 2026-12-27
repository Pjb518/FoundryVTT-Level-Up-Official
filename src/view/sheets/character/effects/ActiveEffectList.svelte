<!--
  @component
  A Character's Active Effects by type under the list toolbar, with the inactive ones at the bottom.
-->
<script lang="ts">
  import { getContext, tick, type Snippet } from "svelte";
  import { actorSheetTempSettings } from "#stores/ActorSheetTempSettingsStore.svelte.ts";
  import { createEffect } from "#utils/createActiveEffect.ts";
  import ListSection from "../../list/ListSection.svelte";
  import ListToolbar from "../../list/ListToolbar.svelte";
  import { createMatcher, getComparison, narrowList } from "../../list/listTools.ts";
  import { getListView } from "../../list/listViews.svelte.ts";
  import EffectRow from "./EffectRow.svelte";
  import {
    type EffectGroup,
    getEffectFilters,
    getEffectGroups,
    getEffectSorts,
    getEffectTags,
    getGroupName,
  } from "./getEffectList.ts";
  import { getSecondsLeft } from "./getTimeLeft.ts";
  import { saveEffectOrder } from "./sortEffects.ts";
  import { watchEffects } from "./watchEffects.ts";

  type Props = {
    /** Sits at the start of the toolbar. */
    switcher?: Snippet;
  };

  let { switcher }: Props = $props();

  function getGroups(): EffectGroup[] {
    watchEffects();
    for (const item of actor.reactive.items) item.reactive.system;
    return getEffectGroups(actor.reactive);
  }

  function getShownGroups() {
    return groups.flatMap((group) => {
      const { items } = narrowList(group.effects, { getChildren: () => [], matcher, compare });
      // Plain Effects always show for those who can add to them.
      const hint = group.id === "plain" && canChange && !matcher.narrowed && !items.length;

      return items.length || hint ? [{ id: group.id, effects: items, hint }] : [];
    });
  }

  async function keepOrder() {
    await saveEffectOrder(
      groups.flatMap((group) =>
        [...group.effects]
          .sort(compare)
          .map((effect, index) => ({ effect, sort: (index + 1) * CONST.SORT_INTEGER_DENSITY })),
      ),
    );
  }

  async function share(effect: any) {
    const text = await foundry.applications.ux.TextEditor.implementation.enrichHTML(
      effect.description || _loc("A5E.NoDescription"),
      { secrets: false, relativeTo: effect, rollData: actor.getRollData() },
    );

    const chatData = {
      author: game.user?.id,
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<h3>${foundry.utils.escapeHTML(effect.name)}</h3>${text}`,
    };

    ChatMessage.applyMode(chatData, game.settings.get("core", "messageMode") as any);
    await ChatMessage.create(chatData);
  }

  /** Opens the page that lists the item and brings its row into view. */
  async function goTo(item: any) {
    const pages: Record<string, string> = {
      object: "inventory",
      maneuver: "maneuvers",
      spell: "spells",
    };

    actorSheetTempSettings[actor.uuid].currentTab = pages[item.type] ?? "features";
    await tick();

    const row = sheet.element.querySelector(`[data-item-id="${item.id}"]`) as HTMLElement | null;
    row?.scrollIntoView({ block: "center" });
    row?.querySelector<HTMLElement>("[data-row-toggle]")?.focus({ preventScroll: true });
  }

  const actor: any = getContext("actor");
  const sheet: any = getContext("sheet");

  const view = getListView(`${actor.uuid}|effects`);
  const canChange = actor.isOwner && sheet.isEditable;
  const filterGroups = getEffectFilters();
  const sorts = getEffectSorts(getSecondsLeft);
  const addOptions = [
    { value: "plain", label: _loc("A5E.effectsPage.add"), icon: "fa-solid fa-plus" },
  ];

  let compare = $derived(getComparison(sorts.find((order) => order.id === view.sort)));
  let sorted = $derived(sorts.some((order) => order.id === view.sort && order.compare));
  let matcher = $derived(
    createMatcher({
      groups: filterGroups,
      choices: view.choices,
      search: view.search,
      getName: (effect) => effect.name,
      getTags: getEffectTags,
    }),
  );
  let groups = $derived.by(getGroups);
  let shown = $derived.by(getShownGroups);
</script>

<div class="a5e-effects">
  <ListToolbar
    {view}
    searchLabel={_loc("A5E.effectsPage.search")}
    {filterGroups}
    {sorts}
    quickSwitch={switcher}
    onKeepOrder={canChange ? keepOrder : undefined}
    add={canChange
      ? {
          label: _loc("A5E.effectsPage.add"),
          options: addOptions,
          onAdd: () => createEffect(actor),
        }
      : undefined}
  />

  <div class="a5e-effects__list" data-sorted={sorted ? "" : undefined}>
    {#each shown as group (group.id)}
      {#snippet headings()}
        <span class="a5e-effects__column">
          {#if group.effects.some((effect) => Number.isFinite(getSecondsLeft(effect)))}
            {_loc("A5E.effectsPage.timeLeft")}
          {/if}
        </span>
        <span class="a5e-effects__column">
          {#if group.effects.some((effect) => effect.type === "onUse" && effect.system.uses?.max)}
            {_loc("A5E.rows.uses")}
          {/if}
        </span>
        <span class="a5e-effects__spacer"></span>
      {/snippet}

      <ListSection
        title={getGroupName(group.id)}
        count={group.effects.length}
        foldKey={`${actor.uuid}|effects|group:${group.id}`}
        forceOpen={matcher.narrowed}
        columns={headings}
      >
        {#each group.effects as effect (effect.uuid)}
          <EffectRow {effect} group={group.id} {share} {goTo} />
        {/each}

        {#if group.hint}
          <li class="a5e-effects__empty">{_loc("A5E.effectsPage.plainHint")}</li>
        {/if}
      </ListSection>
    {:else}
      <p class="a5e-effects__empty">
        {_loc(matcher.narrowed ? "A5E.listTools.noMatch" : "A5E.effectsPage.empty")}
      </p>
    {/each}
  </div>
</div>

<style>
  .a5e-effects {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
  }

  .a5e-effects__list {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
    overflow-y: auto;

    & > :global(*) {
      flex: none;
    }
  }

  .a5e-effects__column {
    width: 6rem;
    text-align: center;
  }

  /* Stands over the switches, the menu's width being the heading's padding. */
  .a5e-effects__spacer {
    width: 3rem;
  }

  .a5e-effects__empty {
    padding: 0.35rem 0.5rem;
    color: var(--a5e-color-ink-quiet);
    list-style: none;
  }
</style>
