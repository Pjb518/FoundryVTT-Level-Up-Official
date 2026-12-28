<script lang="ts">
  import { type Snippet } from "svelte";
  import { getSheetActor, getSheetApp } from "#utils/sheets/sheetContext.ts";
  import { createEffect } from "#utils/createActiveEffect.ts";
  import ListSection from "#view/sheets/shared/list/ListSection.svelte";
  import ListToolbar from "#view/sheets/shared/list/ListToolbar.svelte";
  import { createMatcher, getComparison, narrowList } from "#utils/sheets/lists/listTools.ts";
  import { getGroupFoldKey } from "#utils/sheets/lists/foldKeys.ts";
  import { getListView } from "#stores/sheets/listViews.svelte.ts";
  import EffectRow from "./SafeEffectRow.svelte";
  import {
    type EffectGroup,
    getEffectFilters,
    getEffectGroups,
    getEffectSorts,
    getEffectTags,
    getGroupName,
  } from "#utils/sheets/effects/getEffectList.ts";
  import { getSecondsLeft } from "#utils/sheets/effects/getTimeLeft.ts";
  import { saveEffectOrder } from "#utils/sheets/effects/sortEffects.ts";
  import { watchEffects } from "#utils/sheets/effects/watchEffects.ts";

  type Props = {
    /** Sits at the start of the toolbar. */
    switcher?: Snippet;
    /** Shows the item or Active Effect that gives an effect. */
    goTo: (source: any) => unknown;
  };

  function getGroups(): EffectGroup[] {
    watchEffects();
    for (const item of actor.reactive.items) item.reactive.system;
    return getEffectGroups(actor.reactive);
  }

  function getShownGroups() {
    return groups.flatMap((group) => {
      const { items } = narrowList(group.effects, { getChildren: () => [], matcher, compare });
      // Keeps plain Effects shown for those who can add to them.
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

  let { switcher, goTo }: Props = $props();

  const actor: any = getSheetActor();
  const sheet: any = getSheetApp();

  const view = getListView(`${actor.uuid}|effects`);
  const canChange = actor.isOwner && sheet.isEditable;
  const filterGroups = getEffectFilters();
  const sorts = getEffectSorts(getSecondsLeft);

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
        foldKey={getGroupFoldKey(actor.uuid, "effects", group.id)}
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
