<script lang="ts">
  import { tick, untrack } from "svelte";
  import { RestManager } from "#managers/RestManager.ts";
  import { changeRank, getRanks, type Rank } from "#utils/followerRank.ts";
  import createItem from "#utils/createItem.ts";
  import { getButtonAnchor, type Anchor } from "#utils/sheets/dom/popups.ts";
  import { isWritten } from "#utils/sheets/notes/getNotesPage.ts";
  import { command } from "#utils/sheets/rows/rowCommands.ts";
  import { editDocumentImage } from "#utils/view/editDocumentImage.ts";
  import type { RowGroup } from "#utils/sheets/rows/getRowFunctions.ts";
  import {
    setSheetActor,
    setSheetApp,
    setSheetIsLocked,
  } from "#utils/sheets/sheetContext.ts";

  import AddButton from "#view/sheets/shared/list/AddButton.svelte";
  import SheetBoundary from "#view/sheets/shared/frame/SheetBoundary.svelte";
  import ItemRow from "#view/sheets/shared/rows/SafeItemRow.svelte";
  import RowMenu from "#view/sheets/shared/rows/RowMenu.svelte";
  import RowUses from "#view/sheets/shared/rows/RowUses.svelte";
  import NoteText from "#view/sheets/character/parts/NoteText.svelte";
  import CompactHeader from "./CompactHeader.svelte";

  function getRankName(rank: string): string {
    return _loc(`A5E.follower.experienceTypes.${rank}`);
  }

  function getFollowed() {
    const uuid: string | null = actor.reactive.system.follows;
    if (!uuid) return null;

    const target: any = fromUuidSync(uuid as any);
    if (!target) return { name: _loc("A5E.follower.missing"), img: "", target: null };

    const { name, img } = target.reactive;
    return { name, img, target };
  }

  /** Puts focus back after its control went away, as Tab can't leave the page's body. */
  async function keepFocus(selector: string) {
    await tick();
    const { activeElement, body } = root!.ownerDocument;
    if (activeElement === body) root!.querySelector<HTMLElement>(selector)?.focus();
  }

  async function stopFollowing() {
    await actor.update({ "system.follows": null });
    await keepFocus(".a5e-follower__menu");
  }

  function finishWriting(field: string) {
    editing = null;
    keepFocus(`[data-edit="${field}"]`);
  }

  function isPicture(event: Event): boolean {
    return (
      actor.isOwner &&
      actor.isEditable &&
      (event.target as HTMLElement).matches(".a5e-portrait__image")
    );
  }

  /** Keeps viewers from rolling through links in texts, and changes a clicked picture. */
  function onClickCapture(event: MouseEvent) {
    if (isPicture(event)) return editDocumentImage(actor, { shiftKey: event.shiftKey });

    const rolls = ".a5e-enricher, a.inline-roll";
    if (actor.isOwner || !(event.target as HTMLElement).closest(rolls)) return;

    event.preventDefault();
    event.stopPropagation();
  }

  /** Keeps a press on the picture from moving the window, which would end in a click. */
  function onPointerDownCapture(event: PointerEvent) {
    if (isPicture(event)) event.stopPropagation();
  }

  function getMenuGroups(): RowGroup[] {
    // Reads each item, so a use spent while the menu is open counts.
    for (const item of actor.reactive.items) item.reactive.system;
    const updates = RestManager.getUsesUpdates(actor, DAILY);

    const newDay = command("newDay", "fa-sun", _loc("A5E.follower.newDay"), () =>
      actor.updateEmbeddedDocuments("Item", updates),
    );
    const dead = command(
      "dead",
      isDead ? "fa-heart" : "fa-skull",
      _loc(isDead ? "A5E.follower.notDead" : "A5E.follower.dead"),
      () => actor.toggleStatusEffect("dead", { active: !isDead, overlay: true }),
    );
    const groups = [{ commands: [{ ...newDay, disabled: !updates.length }, dead] }];

    if (actor.reactive.system.follows) {
      const stop = _loc("A5E.follower.stopFollowing");
      groups.push({ commands: [command("stop", "fa-xmark", stop, stopFollowing)] });
    }

    return groups;
  }

  /** Ignores clicks while a swap runs, which would add the Feature twice. */
  async function setRank(uuid: string) {
    if (isChangingRank) return;

    isChangingRank = true;
    await changeRank(actor, features[0], uuid);
    isChangingRank = false;
  }

  /** Starts writing on a click on a text, which its links and buttons keep. */
  function write(event: MouseEvent, field: string) {
    if (isLocked || (event.target as HTMLElement).closest("a, button, .ProseMirror")) return;

    editing = field;
  }

  const TEXTS = ["personality", "quirk", "motivation"];
  const DAILY = ["day", "shortRest", "longRest"];

  let { actor, sheet } = $props();

  let isChangingRank = false;
  let root: HTMLElement | undefined = $state();
  let menu: Anchor | null = $state(null);
  /** Names the text being written, if any. */
  let editing: string | null = $state(null);

  let isLocked = $derived(
    !actor.isEditable || (actor.reactive.flags?.a5e?.sheetIsLocked ?? true),
  );
  let features: any[] = $derived(actor.reactive.system.features);
  let type: string = $derived(actor.reactive.system.followerType);
  let rank: string = $derived(actor.reactive.system.experienceType);
  let ranks: Rank[] = $derived(features.length ? getRanks(features[0]) : []);
  // Shows every rank for a homebrew Feature, whose type the compendium doesn't have.
  let dots: string[] = $derived(
    ranks.length ? ranks.map((r) => r.rank) : [...CONFIG.A5E.FOLLOWER_EXPERIENCE_RANKS],
  );
  let isDead: boolean = $derived(actor.reactive.statuses.has("dead"));
  let followed = $derived.by(getFollowed);
  let menuGroups = $derived(menu ? getMenuGroups() : []);
  let texts = $derived(
    TEXTS.filter(
      (field) => !isLocked || isWritten(actor.reactive.system[field], !actor.isOwner),
    ),
  );

  // Stays the same for as long as the window is open.
  setSheetActor(untrack(() => actor));
  setSheetApp(untrack(() => sheet));
  setSheetIsLocked(() => isLocked);

  $effect(() => sheet.applyView("compact"));

  // Saves the text being written on locking, as taking its editor away does.
  $effect(() => {
    if (isLocked) editing = null;
  });
</script>

{#snippet tools()}
  {#if actor.isEditable}
    <button
      type="button"
      class="a5e-follower__menu"
      aria-label={_loc("A5E.rows.options", { name: actor.reactive.name })}
      aria-haspopup="menu"
      aria-expanded={!!menu}
      onclick={(event) => (menu = menu ? null : getButtonAnchor(event))}
    >
      <i class="fa-solid fa-ellipsis-vertical" inert></i>
    </button>
  {/if}
{/snippet}

{#snippet identity()}
  {#if features.length}
    <p class="a5e-follower__line">
      <span>
        {[type && _loc(CONFIG.A5E.followerTypes[type] ?? type), getRankName(rank)]
          .filter(Boolean)
          .join(" · ")}
      </span>

      <span class="a5e-follower__ranks">
        {#each dots as dot, index (dot)}
          {@const filled = index <= dots.indexOf(rank)}
          {#if ranks.length && !isLocked}
            <button
              type="button"
              class={["a5e-follower__dot", { "a5e-follower__dot--filled": filled }]}
              aria-label={getRankName(dot)}
              aria-pressed={dot === rank}
              data-tooltip={getRankName(dot)}
              onclick={() => dot !== rank && setRank(ranks[index].uuid)}
            ></button>
          {:else}
            <span
              class={["a5e-follower__dot", { "a5e-follower__dot--filled": filled }]}
              aria-hidden="true"
            ></span>
          {/if}
        {/each}
      </span>
    </p>
  {/if}

  {#if isDead}
    <p class="a5e-follower__line">
      <i class="fa-solid fa-skull" inert></i>
      {_loc("A5E.follower.dead")}
    </p>
  {/if}

  {#if followed}
    <p class="a5e-follower__line">
      {_loc("A5E.follower.follows")}
      <button
        type="button"
        class="a5e-follower__followed"
        disabled={!followed.target?.testUserPermission(game.user, "LIMITED")}
        onclick={() => followed.target.sheet.render(true)}
      >
        {#if followed.img}
          <img src={followed.img} alt="" />
        {/if}
        {followed.name}
      </button>

      {#if !isLocked}
        <button
          type="button"
          class="a5e-follower__stop"
          aria-label={_loc("A5E.follower.stopFollowing")}
          data-tooltip={_loc("A5E.follower.stopFollowing")}
          onclick={stopFollowing}
        >
          <i class="fa-solid fa-xmark" inert></i>
        </button>
      {/if}
    </p>
  {:else if !isLocked}
    <p class="a5e-follower__line a5e-follower__line--empty">
      {_loc("A5E.follower.followsNobody")}
    </p>
  {/if}
{/snippet}

{#snippet columns(item: any, actionId: string | null)}
  {#if actor.isOwner}
    <RowUses {item} {actionId} showPeriod />
  {/if}
{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  bind:this={root}
  class={["a5e-follower", { "a5e-follower--owned": actor.isOwner && actor.isEditable }]}
  onclickcapture={onClickCapture}
  onpointerdowncapture={onPointerDownCapture}
>
  <SheetBoundary name={_loc("A5E.boundary.header")}>
    <CompactHeader {actor} {sheet} {tools}>{@render identity()}</CompactHeader>
  </SheetBoundary>

  <!-- Keeps rows from being dragged to reorder, as rank sets their order. -->
  <div class="a5e-follower__body" data-sorted>
    <SheetBoundary name={_loc("A5E.tabs.features")}>
      {#if features.length}
        <ul class="a5e-follower__features">
          <!-- Draws a new leading row afresh, so it starts open. -->
          {#each features as item, index (index ? item.id : `lead-${item.id}`)}
            <ItemRow
              {item}
              page="follower"
              {columns}
              hasFavoriteMark={false}
              startsOpen={index === 0}
            />
          {/each}
        </ul>
      {:else}
        <p class="a5e-follower__empty">{_loc(actor.isOwner ? "A5E.follower.drop" : "A5E.follower.noFeature")}</p>
      {/if}

      {#if !isLocked}
        <AddButton
          label={_loc("A5E.follower.addFeature")}
          onclick={() => createItem(actor, "feature", "followerFeature")}
        />
      {/if}
    </SheetBoundary>

    {#each texts as field (field)}
      {@const name = _loc(`A5E.follower.${field}`)}
      <SheetBoundary {name}>
        <section class="a5e-follower__text">
          <h3>
            {name}
            {#if !isLocked && editing !== field}
              <button
                type="button"
                data-edit={field}
                aria-label={_loc("A5E.follower.editText", { name })}
                onclick={() => (editing = field)}
              >
                <i class="fa-solid fa-pen" inert></i>
              </button>
            {/if}
          </h3>

          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div onclick={(event) => write(event, field)}>
            <NoteText
              {actor}
              {field}
              path="system.{field}"
              {name}
              hint={_loc("A5E.follower.writeHint")}
              canChange={actor.isOwner && actor.isEditable}
              editing={editing === field}
              onDone={() => finishWriting(field)}
            />
          </div>
        </section>
      </SheetBoundary>
    {/each}
  </div>

  {#if menu}
    <RowMenu
      groups={menuGroups}
      label={_loc("A5E.rows.options", { name: actor.name })}
      {...menu}
      onClose={() => (menu = null)}
    />
  {/if}
</div>

<style>
  .a5e-follower {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;

    & button {
      min-height: 0;
      margin: 0;
    }
  }

  .a5e-follower--owned :global(.a5e-portrait__image) {
    cursor: pointer;
  }

  .a5e-follower__body {
    flex: 1 1 auto;
    min-height: 6rem;
    padding: 0.35rem 0.5rem 0.5rem;
    overflow-y: auto;
  }

  .a5e-follower__line {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    align-items: center;
    margin: 0.15rem 0 0;
    color: var(--a5e-color-frame-ink);
  }

  .a5e-follower__line--empty {
    justify-content: center;
    padding: 0.2rem;
    border: 1px dashed var(--a5e-color-frame-edge);
  }

  .a5e-follower__ranks {
    display: inline-flex;
    gap: 0.25rem;
  }

  .a5e-follower .a5e-follower__dot {
    display: inline-block;
    width: 0.65rem;
    height: 0.65rem;
    padding: 0;
    border: 1.5px solid var(--a5e-color-frame-brass);
    border-radius: 50%;
    background: transparent;
  }

  .a5e-follower .a5e-follower__dot--filled {
    background: var(--a5e-color-frame-brass);
  }

  .a5e-follower .a5e-follower__followed,
  .a5e-follower .a5e-follower__stop,
  .a5e-follower :global(.a5e-follower__menu) {
    display: inline-flex;
    gap: 0.25rem;
    align-items: center;
    justify-content: center;
    width: auto;
    min-width: 1.6rem;
    height: 1.6rem;
    padding: 0 0.25rem;
    border: 0;
    background: transparent;
    color: var(--a5e-color-frame-ink-strong);

    &:hover:not(:disabled) {
      background: var(--a5e-color-frame-tint);
    }

    & img {
      width: 1.3rem;
      height: 1.3rem;
      border: 0;
      border-radius: 50%;
      object-fit: cover;
    }
  }

  .a5e-follower .a5e-follower__followed {
    min-width: 0;
    max-width: 100%;
    height: auto;
    min-height: 1.6rem;
    line-height: 1.2;
    text-align: start;
    overflow-wrap: anywhere;

    & img {
      flex: none;
    }
  }

  .a5e-follower .a5e-follower__dot:focus-visible,
  .a5e-follower .a5e-follower__followed:focus-visible,
  .a5e-follower .a5e-follower__stop:focus-visible {
    outline: 2px solid var(--a5e-color-frame-focus);
    outline-offset: 1px;
  }

  .a5e-follower__features {
    margin: 0;
    padding: 0;
    list-style: none;

    /* Leaves out the start of the text, which an opened row shows whole. */
    & :global(.a5e-item-row__line--open .a5e-item-row__facts) {
      display: none;
    }
  }

  .a5e-follower__empty {
    color: var(--a5e-color-ink-quiet);
    text-align: center;
  }

  .a5e-follower__text {
    & h3 {
      display: flex;
      gap: 0.35rem;
      align-items: center;
      /* Keeps the height of the pencil, so unlocking moves nothing. */
      min-height: 1.4rem;
      margin: 0.5rem 0 0.15rem;
      border: 0;
      color: var(--a5e-color-brass);
      font-size: var(--a5e-text-sm);
    }

    & h3 button {
      width: 1.4rem;
      height: 1.4rem;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--a5e-color-ink-quiet);

      &:hover {
        background: var(--a5e-color-tint);
      }
    }

    & :global(.a5e-note__editor prose-mirror) {
      min-height: 7rem;
    }
  }
</style>
