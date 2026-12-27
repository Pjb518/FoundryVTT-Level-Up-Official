<!--
  @component
  Lists an actor's resources in aligned columns: less, value, maximum, then more or use.

  Takes one column, or more where it is given the width.
  A foldable list closes to its heading with a count, and remembers it.
-->
<script lang="ts">
  import { saveInput } from "#utils/saveInput.ts";
  import { getFoldKey } from "../list/foldKeys.ts";
  import { canModify } from "#utils/canModify.ts";
  import { isRowOpen, setRowOpen } from "#stores/rowPreferences.svelte.ts";
  import { getUnusedResourceSlug } from "#utils/getUnusedResourceSlug.ts";
  import GenericActorResourceConfigDialog from "#view/dialogs/actor/GenericActorResourceConfigDialog.svelte";
  import { GenericConfigDialog } from "#view/dialogs/initializers/GenericConfigDialog.svelte.ts";
  import { getResourceRows, type ResourceRow } from "./getResourceRows.ts";

  type Props = {
    actor: any;
    isLocked: boolean;
    foldable?: boolean;
  };

  function add() {
    const slug = getUnusedResourceSlug(actor.system.resources, "new-resource");

    actor.update({ [`system.resources.${slug}`]: { type: "uses", slug } });
  }

  function configure(key: string) {
    actor.dialogs.genericResources[key] ??= new GenericConfigDialog(
      actor,
      _loc("A5E.corePage.resourceDialog", { actor: actor.name }),
      GenericActorResourceConfigDialog,
      { source: key },
    );

    actor.dialogs.genericResources[key].render({ force: true });
  }

  function set(row: ResourceRow, value: number) {
    if (row.path) return actor.update({ [row.path]: value });
  }

  function onType(row: ResourceRow, input: HTMLInputElement) {
    const typed = input.value.trim();
    const number = Number(typed);
    const valid = typed !== "" && Number.isFinite(number);
    const value = Math.trunc(number);

    saveInput(
      input,
      valid ? value : typed,
      () => valid && set(row, value),
      () => foundry.utils.getProperty(actor, row.path as string),
    );
  }

  function use(row: ResourceRow) {
    actor.system.resources[row.resourceKey as string]?.useResource();
  }

  let { actor, isLocked, foldable = false }: Props = $props();

  let rows = $derived(getResourceRows(actor.reactive));
  let hideGeneric = $derived(
    actor.reactive.flags?.a5e?.hideGenericResources ?? actor.type === "npc",
  );
  // Leaves an empty list out for viewers, who have nothing to add.
  let isShown = $derived(rows.length || (actor.isOwner && !hideGeneric));
  let canChange = $derived(canModify(actor) && isLocked);
  let foldKey = $derived(getFoldKey(actor.uuid, "core", "resources"));
  let isOpen = $derived(!foldable || isRowOpen(foldKey, true));
</script>

{#snippet button(label: string, icon: string, disabled: boolean, onclick: () => void)}
  <button
    type="button"
    class="a5e-resources__button"
    aria-label={label}
    data-tooltip={label}
    data-tooltip-direction="UP"
    {disabled}
    {onclick}
  >
    <i class="fa-solid {icon}" inert></i>
  </button>
{/snippet}

{#if isShown}
  <section class="a5e-resources">
    <header class="a5e-resources__header">
      <h2 class="a5e-resources__heading">
        {#if foldable}
          <button
            type="button"
            class="a5e-resources__toggle"
            aria-expanded={isOpen}
            onclick={() => setRowOpen(foldKey, !isOpen)}
          >
            <i class="fa-solid {isOpen ? 'fa-chevron-down' : 'fa-chevron-right'}" inert></i>
            {_loc("A5E.corePage.resources")}
          </button>

          {#if !isOpen && rows.length}
            <span class="a5e-resources__count">{rows.length}</span>
          {/if}
        {:else}
          {_loc("A5E.corePage.resources")}
        {/if}
      </h2>

      {#if canModify(actor) && !hideGeneric}
        {@render button(_loc("A5E.corePage.addResource"), "fa-plus", false, add)}
      {/if}
    </header>

    {#if isOpen}
      <ul class="a5e-resources__list">
        {#each rows as row (row.key)}
          <li class="a5e-resources__row">
            <span class="a5e-resources__name">{row.name}</span>

            <span class="a5e-resources__slots" class:a5e-resources__slots--edit={!isLocked}>
              <span>
                {#if canChange && row.path && !row.dice}
                  {@render button(
                    _loc("A5E.corePage.spendResource", { name: row.name }),
                    "fa-minus",
                    (row.value ?? 0) <= 0,
                    () => set(row, Math.max(0, (row.value ?? 0) - 1)),
                  )}
                {/if}
              </span>

              {#if row.path}
                <input
                  class="a5e-resources__input"
                  type="text"
                  inputmode="numeric"
                  aria-label={row.name}
                  value={row.value}
                  disabled={!canModify(actor)}
                  onchange={({ currentTarget }) => onType(row, currentTarget)}
                />
              {:else if row.fromItem}
                <strong class="a5e-resources__value" data-tooltip={_loc("A5E.corePage.setOnItem")}>
                  {row.value ?? "–"}
                </strong>
              {/if}

              {#if row.dice}
                <strong class="a5e-resources__dice" class:a5e-resources__dice--wide={!row.path}>
                  {row.dice}
                </strong>
              {:else}
                <span class="a5e-resources__max">{row.max === null ? "" : `/ ${row.max}`}</span>
              {/if}

              <span>
                {#if canChange && row.usable}
                  {@render button(
                    _loc(row.dice ? "A5E.corePage.rollResource" : "A5E.corePage.useResource", {
                      name: row.name,
                    }),
                    "fa-dice-d20",
                    !!row.fromItem && !row.value,
                    () => use(row),
                  )}
                {:else if canChange && row.path}
                  {@render button(
                    _loc("A5E.corePage.regainResource", { name: row.name }),
                    "fa-plus",
                    !!row.max && (row.value ?? 0) >= row.max,
                    () => set(row, (row.value ?? 0) + 1),
                  )}
                {/if}
              </span>
            </span>

            {#if !isLocked && row.resourceKey}
              {@const key = row.resourceKey}
              {#if row.grantedBy}
                {@const hint = _loc("A5E.corePage.grantedBy", { name: row.grantedBy })}
                <span class="a5e-resources__config" role="img" aria-label={hint} data-tooltip={hint}>
                  <i class="fa-solid fa-circle-info" inert></i>
                </span>
              {:else}
                <span class="a5e-resources__config">
                  {@render button(
                    _loc("A5E.corePage.configureResource", { name: row.name }),
                    "fa-gear",
                    false,
                    () => configure(key),
                  )}
                </span>
              {/if}
            {/if}
          </li>
        {:else}
          <li class="a5e-resources__empty">{_loc("A5E.corePage.emptyResources")}</li>
        {/each}
      </ul>
    {/if}
  </section>
{/if}

<style>
  .a5e-resources {
    flex: none;
    font-size: var(--a5e-text-sm);

    & button {
      display: grid;
      flex: none;
      place-items: center;
      width: 1.1rem;
      height: 1.25rem;
      min-height: 0;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 3px;
      background: transparent;
      color: var(--a5e-color-ink);

      &:enabled:hover {
        background: var(--a5e-color-tint);
      }

      &:focus-visible {
        outline: 2px solid var(--a5e-color-focus);
      }

      &:disabled {
        opacity: 0.35;
      }
    }

    & i {
      margin: 0;
    }
  }

  .a5e-resources__header {
    display: flex;
    align-items: center;
    border-bottom: 1px solid var(--a5e-color-edge);
  }

  .a5e-resources__heading {
    flex: 1;
    margin: 0;
    border: 0;
    color: var(--a5e-color-brass);
    font-family: var(--a5e-font-family-display);
    font-size: var(--a5e-text-lg);
  }

  .a5e-resources .a5e-resources__toggle {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    width: auto;
    height: auto;
    color: inherit;
    font-family: inherit;
    font-size: inherit;

    & i {
      font-size: 0.7rem;
    }
  }

  .a5e-resources__count {
    margin-inline-start: 0.35rem;
    color: var(--a5e-color-ink-quiet);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);
  }

  .a5e-resources__list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
    column-gap: 0.6rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .a5e-resources__row {
    display: flex;
    gap: 0.2rem;
    align-items: center;
    min-height: 1.6rem;
    margin: 0;
    padding-inline-start: 0.25rem;
    border-bottom: 1px solid var(--a5e-color-line);
  }

  .a5e-resources__name {
    flex: 1;
    min-width: 0;
    line-height: 1.15;
    overflow-wrap: break-word;
    hyphens: auto;
  }

  .a5e-resources__slots {
    display: grid;
    flex: none;
    grid-template-columns: 1.1rem 1.6rem 1.6rem 1.1rem;
    align-items: center;

    &.a5e-resources__slots--edit {
      grid-template-columns: 0 1.6rem 1.6rem 0;
    }
  }

  .a5e-resources__input {
    width: 100%;
    height: 1.25rem;
    padding: 0;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink-strong);
    font-size: var(--a5e-text-sm);
    text-align: center;
  }

  .a5e-resources__value {
    text-align: center;
  }

  .a5e-resources__max {
    padding-inline-start: 0.1rem;
    color: var(--a5e-color-ink-quiet);
    white-space: nowrap;
  }

  .a5e-resources__dice {
    text-align: center;
    white-space: nowrap;

    &.a5e-resources__dice--wide {
      grid-column: 2 / 4;
    }
  }

  .a5e-resources__config {
    display: grid;
    flex: none;
    place-items: center;
    width: 1.4rem;
    color: var(--a5e-color-ink-quiet);
  }

  .a5e-resources__empty {
    grid-column: 1 / -1;
    margin: 0;
    padding: 0.4rem 0.25rem;
    color: var(--a5e-color-ink-quiet);
  }
</style>
