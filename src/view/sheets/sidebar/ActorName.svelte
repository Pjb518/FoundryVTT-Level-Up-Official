<!--
  @component
  Shows an actor's name in the frame, as a field in edit mode.
-->
<script lang="ts">
  import { saveInput } from "#utils/saveInput.ts";
  type Props = {
    actor: any;
    isLocked: boolean;
  };

  function updateName(input: HTMLInputElement) {
    const value = input.value.trim();

    // Skips an empty name, which Foundry rejects.
    saveInput(
      input,
      value,
      () => value && actor.update({ name: value }),
      () => actor.name,
    );
  }

  let { actor, isLocked }: Props = $props();

  let name = $derived(actor.reactive.name);
  let isLong = $derived(name.length > 16);
</script>

{#if isLocked}
  <h2 class="a5e-actor-name" class:a5e-actor-name--long={isLong} title={name}>
    {name}
  </h2>
{:else}
  <input
    type="text"
    class="a5e-actor-name a5e-actor-name--input"
    class:a5e-actor-name--long={isLong}
    aria-label={_loc("A5E.sidebar.name")}
    value={name}
    spellcheck="false"
    autocomplete="off"
    onchange={({ currentTarget }) => updateName(currentTarget)}
  />
{/if}

<style>
  .a5e-actor-name {
    display: -webkit-box;
    width: 100%;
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

  .a5e-actor-name--long {
    font-size: 1.4rem;
  }

  input.a5e-actor-name--input {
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
