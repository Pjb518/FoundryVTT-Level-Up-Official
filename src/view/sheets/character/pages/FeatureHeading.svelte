<!--
  @component
  The Class, Heritage or other item that heads a group of Features, with what can be done to it.
  A Class shows its Archetype, whose functions are in the same menu.
-->
<script lang="ts">
  import { getContext } from "svelte";
  import { deleteWithConfirmation } from "#utils/deleteWithConfirmation.ts";
  import type { RowGroup } from "../../rows/getRowFunctions.ts";
  import RowMenu from "../../rows/RowMenu.svelte";

  type Props = {
    item: any;
    /** The type's name, shown after items whose name doesn't say what they are. */
    typeLabel?: string;
    /** Adds a Feature to this group. Left out unless the sheet is unlocked. */
    onAdd?: () => unknown;
  };

  let { item, typeLabel, onAdd }: Props = $props();

  function getArchetype() {
    const items = [...actor.reactive.items];
    if (item.type !== "class") return null;

    return items.find((i: any) => i.type === "archetype" && i.system.class === item.slug) ?? null;
  }

  function getCommands(doc: any, name: string, editing: boolean) {
    const commands = [
      {
        id: `share-${doc.id}`,
        icon: "fa-solid fa-share",
        label: _loc("A5E.featuresPage.share", { name }),
        run: () => doc.shareItemDescription(null, {}),
      },
    ];

    if (editing) {
      commands.push(
        {
          id: `configure-${doc.id}`,
          icon: "fa-solid fa-gear",
          label: _loc("A5E.featuresPage.configure", { name }),
          run: () => doc.configureItem(),
        },
        {
          id: `delete-${doc.id}`,
          icon: "fa-solid fa-trash",
          label: _loc("A5E.featuresPage.delete", { name }),
          run: () => deleteWithConfirmation(doc),
        },
      );
    }

    return commands;
  }

  function getMenuGroups(): RowGroup[] {
    const editing = !sheetIsLocked();
    const groups: RowGroup[] = [{ commands: getCommands(item, item.name, editing) }];
    if (!archetype) return groups;

    const { name } = archetype;
    const open = {
      id: `open-${archetype.id}`,
      icon: "fa-solid fa-up-right-from-square",
      label: _loc("A5E.featuresPage.open", { name }),
      run: () => archetype.configureItem(),
    };
    groups.push({ commands: [open, ...getCommands(archetype, name, editing)] });

    return groups;
  }

  function openMenu(event: MouseEvent) {
    if (!actor.isOwner) return;

    event.preventDefault();

    const opener = event.currentTarget as HTMLElement;
    const rect = opener.getBoundingClientRect();
    const byKey = !event.clientX && !event.clientY;

    menu = {
      x: byKey ? rect.left : event.clientX,
      y: byKey ? rect.bottom : event.clientY,
      opener: opener.querySelector<HTMLElement>("button") ?? opener,
    };
  }

  function toggleMenu(event: MouseEvent) {
    const opener = event.currentTarget as HTMLElement;
    const rect = opener.getBoundingClientRect();

    menu = menu ? null : { x: rect.right, y: rect.bottom + 2, opener };
  }

  let actor: any = getContext("actor");
  let sheetIsLocked: () => boolean = getContext("sheetIsLocked");

  let menu: { x: number; y: number; opener: HTMLElement } | null = $state(null);

  let archetype: any = $derived.by(getArchetype);
  let name: string = $derived(item.reactive.name);
  let level: number = $derived(item.type === "class" ? item.reactive.system.classLevels : 0);
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="a5e-feature-heading" oncontextmenu={openMenu}>
  <h3>
    <button
      type="button"
      class="a5e-feature-heading__name"
      aria-label={_loc("A5E.featuresPage.open", { name })}
      onclick={() => item.configureItem()}
    >
      <img src={item.reactive.img} alt="" />
      <span>{name}</span>
    </button>
  </h3>

  {#if level}
    <span class="a5e-feature-heading__level">{level}</span>
  {/if}

  {#if archetype}
    <button
      type="button"
      class="a5e-feature-heading__archetype"
      aria-label={_loc("A5E.featuresPage.open", { name: archetype.reactive.name })}
      onclick={() => archetype.configureItem()}
    >
      · {archetype.reactive.name}
    </button>
  {/if}

  {#if typeLabel}
    <small>{typeLabel}</small>
  {/if}

  {#if actor.isOwner}
    <span class="a5e-feature-heading__tools">
      {#if onAdd}
        <button
          type="button"
          class="a5e-feature-heading__tool"
          aria-label={_loc("A5E.featuresPage.addTo", { name })}
          data-tooltip={_loc("A5E.featuresPage.addTo", { name })}
          onclick={onAdd}
        >
          <i class="fa-solid fa-plus" inert></i>
        </button>
        <button
          type="button"
          class="a5e-feature-heading__tool"
          aria-label={_loc("A5E.featuresPage.configure", { name })}
          data-tooltip={_loc("A5E.featuresPage.configure", { name })}
          onclick={() => item.configureItem()}
        >
          <i class="fa-solid fa-gear" inert></i>
        </button>
        <button
          type="button"
          class="a5e-feature-heading__tool"
          aria-label={_loc("A5E.featuresPage.delete", { name })}
          data-tooltip={_loc("A5E.featuresPage.delete", { name })}
          onclick={() => deleteWithConfirmation(item)}
        >
          <i class="fa-solid fa-trash" inert></i>
        </button>
      {/if}

      <button
        type="button"
        class="a5e-feature-heading__tool"
        aria-label={_loc("A5E.rows.options", { name })}
        aria-haspopup="menu"
        aria-expanded={!!menu}
        onclick={toggleMenu}
      >
        <i class="fa-solid fa-ellipsis-vertical" inert></i>
      </button>
    </span>
  {/if}
</div>

{#if menu}
  <RowMenu groups={getMenuGroups()} {name} {...menu} onClose={() => (menu = null)} />
{/if}

<style>
  .a5e-feature-heading {
    display: flex;
    flex: 1;
    gap: 0.35rem;
    align-items: center;
    min-width: 0;

    & h3 {
      min-width: 0;
      margin: 0;
      border: 0;
      color: var(--a5e-color-brass);
      font-family: var(--a5e-font-family-display);
      font-size: 1.3rem;
      line-height: 1.1;
    }

    & button {
      width: auto;
      height: auto;
      min-height: 0;
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: inherit;
      font: inherit;

      &:hover {
        background: var(--a5e-color-tint);
        color: var(--a5e-color-ink-strong);
      }

      &:focus-visible {
        outline: 2px solid var(--a5e-color-focus);
        outline-offset: -2px;
      }
    }

    & i {
      margin: 0;
    }

    & small {
      font-size: var(--a5e-text-xs);
    }
  }

  .a5e-feature-heading .a5e-feature-heading__name {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    max-width: 100%;

    & img {
      flex: none;
      width: 1.6rem;
      height: 1.6rem;
      border: 1px solid var(--a5e-color-frame);
      object-fit: cover;
    }

    & span {
      overflow: hidden;
      text-overflow: ellipsis;
      line-height: 1.25;
      white-space: nowrap;
    }
  }

  .a5e-feature-heading__level {
    color: var(--a5e-color-brass);
    font-family: var(--a5e-font-family-display);
    font-size: 1.3rem;
  }

  .a5e-feature-heading .a5e-feature-heading__archetype {
    min-width: 0;
    overflow: hidden;
    color: var(--a5e-color-brass);
    font-family: var(--a5e-font-family-display);
    font-size: 1.1rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .a5e-feature-heading__tools {
    display: flex;
    flex: none;
    margin-left: auto;
    padding-right: 0.25rem;
  }

  .a5e-feature-heading .a5e-feature-heading__tool {
    width: 1.4rem;
    height: 1.4rem;
    border-radius: 3px;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);
  }
</style>
