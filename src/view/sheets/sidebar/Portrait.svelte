<!--
  @component
  An actor's picture with only the name on it, if anything.
-->
<script lang="ts">
  import { editDocumentImage } from "#utils/view/editDocumentImage.ts";

  import ActorName from "./ActorName.svelte";

  type Props = {
    actor: any;
    isLocked: boolean;
    showName?: boolean;
  };

  function showPicture() {
    new foundry.applications.apps.ImagePopout({
      src: actor.img,
      uuid: actor.uuid,
      window: { title: actor.name },
    }).render({ force: true });
  }

  let { actor, isLocked, showName = true }: Props = $props();

  let name = $derived(actor.reactive.name);
</script>

<div class="a5e-portrait" class:a5e-portrait--unnamed={!showName}>
  <img class="a5e-portrait__image" src={actor.reactive.img} alt={name} />

  <div class="a5e-portrait__buttons">
    {#if !isLocked}
      <button
        type="button"
        class="a5e-portrait__button"
        aria-label={_loc("A5E.sidebar.changePortrait")}
        data-tooltip={_loc("A5E.sidebar.changePortrait")}
        onclick={(event) => editDocumentImage(actor, { shiftKey: event.shiftKey })}
      >
        <i class="fa-solid fa-pen" inert></i>
      </button>
    {/if}

    <button
      type="button"
      class="a5e-portrait__button"
      aria-label={_loc("A5E.sidebar.viewPicture")}
      data-tooltip={_loc("A5E.sidebar.viewPicture")}
      onclick={showPicture}
    >
      <i class="fa-solid fa-expand" inert></i>
    </button>
  </div>

  {#if showName}
    <div class="a5e-portrait__name">
      <ActorName {actor} {isLocked} />
    </div>
  {/if}
</div>

<style>
  .a5e-portrait {
    position: relative;
    flex: none;
    height: 10rem;
    border-bottom: 1px solid var(--a5e-color-frame-edge);
    background: var(--a5e-color-frame-badge);

    /* Fades the picture under the name, so a bright one stays readable. */
    &::after {
      content: "";
      position: absolute;
      inset: auto 0 0;
      height: 5.5rem;
      background: linear-gradient(
        transparent,
        oklch(from var(--a5e-color-frame-badge) l c h / 0.75) 45%,
        oklch(from var(--a5e-color-frame-badge) l c h / 0.94)
      );
      pointer-events: none;
    }
  }

  .a5e-portrait__image {
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: 0;
    object-fit: cover;
    object-position: top;
  }

  .a5e-portrait__buttons {
    position: absolute;
    top: 0.375rem;
    right: 0.375rem;
    z-index: 1;
    display: flex;
    gap: 0.375rem;
  }

  .a5e-portrait__button {
    display: grid;
    place-content: center;
    width: 1.625rem;
    height: 1.625rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 1px solid var(--a5e-color-brass-ring);
    border-radius: 50%;
    background: var(--a5e-color-frame-badge);
    color: var(--a5e-color-brass-ring);
    font-size: 0.75rem;

    & i {
      margin: 0;
    }

    &:hover {
      background: var(--a5e-color-frame-badge);
      color: var(--a5e-color-frame-accent-ink);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }
  }

  .a5e-portrait__name {
    position: absolute;
    inset-inline: 0.5rem;
    bottom: 0.3rem;
    z-index: 1;
  }

  /* Without the name there is nothing to fade the picture for. */
  .a5e-portrait--unnamed::after {
    display: none;
  }
</style>
