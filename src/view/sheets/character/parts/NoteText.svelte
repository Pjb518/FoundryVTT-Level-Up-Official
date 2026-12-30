<script lang="ts">
  import { fromAction } from "svelte/attachments";
  import { foldHeadings } from "#utils/sheets/notes/foldHeadings.ts";
  import { isBlank } from "#utils/sheets/notes/getNotesPage.ts";
  import { noteEditor } from "#utils/sheets/notes/noteEditor.ts";

  type Props = {
    actor: any;
    field: string;
    name: string;
    /** Stands in for a text with nothing in it. */
    hint: string;
    canChange: boolean;
    editing: boolean;
    onDone: () => void;
    /** Holds where the text is stored, if not among the actor's details. */
    path?: string;
  };

  function revealSecret(event: Event) {
    const block = event.target as any;
    if (block.tagName !== "SECRET-BLOCK") return;

    // Keeps it from the sheet's own form.
    event.stopPropagation();

    const stored = foundry.utils.getProperty(actor._source, path) as string;
    void actor.update({ [path]: block.toggleRevealed(stored) });
  }

  /** Hides the reveal buttons from those who can't use them. */
  function setRevealable(node: HTMLElement) {
    for (const block of node.querySelectorAll("secret-block")) {
      (block as any).revealable = canChange;
    }
  }

  let {
    actor,
    field,
    name,
    hint,
    canChange,
    editing,
    onDone,
    path = `system.details.${field}`,
  }: Props = $props();

  let content: string = $derived((foundry.utils.getProperty(actor.reactive, path) as string) ?? "");
  let enriched: string | null = $state(null);

  $effect(() => {
    const source = content;

    foundry.applications.ux.TextEditor.implementation
      .enrichHTML(source, {
        secrets: actor.isOwner,
        rollData: actor.getRollData(),
        relativeTo: actor,
      })
      .then((html: string) => {
        if (source === content) enriched = html;
      });
  });
</script>

{#if enriched !== null}
  {#if editing}
    <div
      class="a5e-note__editor"
      {@attach fromAction(noteEditor, () => ({
        actor,
        path,
        name,
        enriched: enriched!,
        onDone,
      }))}
    ></div>
  {:else if isBlank(enriched)}
    <p class="a5e-note__hint">{hint}</p>
  {:else}
    {#key enriched}
      <div
        class="a5e-note__text"
        data-note={field}
        {@attach fromAction(foldHeadings, () => `${actor.uuid}|notes|${field}`)}
        {@attach setRevealable}
        onchange={revealSecret}
      >
        {@html enriched}
      </div>
    {/key}
  {/if}
{/if}

<style>
  .a5e-note__hint {
    margin: 0;
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-sm);
  }

  .a5e-note__editor {
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);

    & :global(prose-mirror) {
      min-height: 12rem;
    }
  }

  .a5e-note__text {
    max-width: 72ch;
    line-height: 1.5;
    overflow-wrap: anywhere;

    /* Foundry's link color can't be read on the light page. */
    & :global(a:not(.content-link, .inline-roll)) {
      color: var(--a5e-color-brass);
      text-decoration: underline;
    }

    & :global(:is(h1, h2, h3, h4)) {
      margin-block: 0.5rem 0.25rem;
      border: 0;
    }

    & :global(.a5e-note__fold) {
      display: inline-block;
      width: 1.1rem;
      height: auto;
      min-height: 0;
      margin: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--a5e-color-brass);
      font-size: 0.625rem;
      vertical-align: middle;
    }

    & :global(.a5e-note__fold[aria-expanded="false"] i) {
      rotate: -90deg;
    }

    & :global(.a5e-note__fold:focus-visible) {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: 0;
    }

    & :global([hidden]) {
      display: none;
    }
  }
</style>
