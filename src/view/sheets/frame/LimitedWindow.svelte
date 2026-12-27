<!--
  @component
  Shows those with limited permission an actor's picture, name and, if the world allows it, its text.
-->
<script lang="ts">
  type Props = {
    actor: any;
    sheet: any;
  };

  // Hides secret blocks from limited viewers.
  function enrich(text: string) {
    return foundry.applications.ux.TextEditor.enrichHTML(text, {
      secrets: false,
      relativeTo: actor,
      rollData: actor.getRollData(),
    });
  }

  // Moves the window back on screen, as it measured itself before the text arrived.
  function refit(_node: HTMLElement) {
    sheet.setPosition();
  }

  let { actor, sheet }: Props = $props();

  const showText = game.settings.get("a5e", "showDescriptionOnLimitedPerms") ?? false;

  let text: string = $derived(showText ? (actor.reactive.system.details.bio ?? "") : "");
</script>

<div class="a5e-limited">
  <header class="a5e-limited__head">
    <img class="a5e-limited__picture" src={actor.reactive.img} alt={actor.reactive.name} />
    <h1 class="a5e-limited__name">{actor.reactive.name}</h1>
  </header>

  {#if text}
    {#await enrich(text) then html}
      <div class="a5e-limited__text" use:refit>{@html html}</div>
    {/await}
  {/if}
</div>

<style>
  .a5e-limited__head {
    position: relative;
    background: var(--a5e-color-frame-badge);
  }

  .a5e-limited__picture {
    display: block;
    width: 100%;
    height: min(26rem, 55vh);
    border: 0;
    border-radius: 0;
    object-fit: contain;
    object-position: 50% 100%;
    mask-image: linear-gradient(var(--a5e-color-frame) 60%, transparent 97%);
  }

  .a5e-limited__name {
    position: absolute;
    inset: auto 1rem 0.75rem;
    margin: 0;
    border: 0;
    color: var(--a5e-color-frame-ink-strong);
    font-family: var(--a5e-font-family-display);
    font-size: 2.6rem;
    line-height: 1;
    text-align: center;
    text-shadow: 0 1px 3px var(--a5e-color-shadow);
    overflow-wrap: anywhere;
  }

  .a5e-limited__text {
    max-height: 30vh;
    padding-block: 0.9rem 1.1rem;
    padding-inline: 1.1rem;
    border-top: 1px solid var(--a5e-color-edge);
    font-size: var(--a5e-text-md);
    line-height: 1.45;
    overflow-y: auto;

    /* Removes Foundry's button for hiding a secret, which does nothing here. */
    & :global(secret-block button.reveal) {
      display: none;
    }

    /* Restores the spacing that the old sheet styles remove. */
    & :global(:is(p, h1, h2, h3, h4, h5, h6, ul, ol)) {
      margin-block: 0 0.6em;
    }

    & > :global(:first-child) {
      margin-top: 0;
    }

    & > :global(:last-child) {
      margin-bottom: 0;
    }
  }
</style>
