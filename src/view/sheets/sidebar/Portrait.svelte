<!--
  @component
  An actor's picture with only the name on it.
-->
<script lang="ts">
  import { editDocumentImage } from "#utils/view/editDocumentImage.ts";

  type Props = {
    actor: any;
    isLocked: boolean;
  };

  function showPicture() {
    new foundry.applications.apps.ImagePopout({
      src: actor.img,
      uuid: actor.uuid,
      window: { title: actor.name },
    }).render({ force: true });
  }

  function updateName(input: HTMLInputElement) {
    const value = input.value.trim();

    // Foundry rejects an empty name.
    if (!value) input.value = actor.name;
    else actor.update({ name: value });
  }

  let { actor, isLocked }: Props = $props();

  let name = $derived(actor.reactive.name);
  let isLong = $derived(name.length > 16);
</script>

<div class="a5e-portrait">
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

  {#if isLocked}
    <h2 class="a5e-portrait__name" class:a5e-portrait__name--long={isLong} title={name}>
      {name}
    </h2>
  {:else}
    <input
      type="text"
      class="a5e-portrait__name a5e-portrait__name--input"
      class:a5e-portrait__name--long={isLong}
      aria-label={_loc("A5E.sidebar.name")}
      value={name}
      spellcheck="false"
      autocomplete="off"
      onchange={({ currentTarget }) => updateName(currentTarget)}
    />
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
    bottom: 0.3rem;
    left: 0.5rem;
    z-index: 1;
    display: -webkit-box;
    width: calc(100% - 1rem);
    margin: 0;
    overflow: hidden;
    border: 0;
    color: var(--a5e-color-frame-ink-strong);
    font-family: var(--a5e-font-family-display);
    font-size: 2rem;
    line-height: 1;
    overflow-wrap: anywhere;
    text-shadow: 0 1px 3px var(--a5e-color-frame-badge);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  .a5e-portrait__name--long {
    font-size: 1.4rem;
  }

  input.a5e-portrait__name--input {
    display: block;
    height: 2.2rem;
    padding: 0;
    border-bottom: 1px solid var(--a5e-color-frame-brass);
    border-radius: 0;
    background: transparent;

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }
  }
</style>
