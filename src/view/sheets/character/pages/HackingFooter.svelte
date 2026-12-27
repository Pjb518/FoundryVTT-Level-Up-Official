<!--
  @component
  Shows the hacking countdown, changed only by hand and read only for viewers.
-->
<script lang="ts">
  import { saveInput } from "#utils/saveInput.ts";
  import { getContext } from "svelte";

  function set(value: number) {
    return actor.update({ "system.attributes.hackingCountdown": Math.max(0, Math.trunc(value)) });
  }

  function onType(input: HTMLInputElement) {
    const typed = input.value.trim();
    const number = Number(typed);
    const valid = typed !== "" && Number.isFinite(number);
    const value = Math.max(0, Math.trunc(number));

    saveInput(
      input,
      valid ? value : typed,
      () => valid && set(value),
      () => actor.system.attributes.hackingCountdown,
    );
  }

  let actor: any = getContext("actor");
  let sheet: any = getContext("sheet");

  const canChange = actor.isOwner && sheet.isEditable;

  let count: number = $derived(actor.reactive.system.attributes.hackingCountdown);
</script>

<div class="a5e-hacking-footer">
  <span>{_loc("A5E.hackingPage.countdown")}</span>

  {#if canChange}
    <button
      type="button"
      class="a5e-hacking-footer__step"
      aria-label={_loc("A5E.hackingPage.less")}
      data-tooltip={_loc("A5E.hackingPage.less")}
      data-tooltip-direction="UP"
      disabled={!count}
      onclick={() => set(count - 1)}
    >
      <i class="fa-solid fa-minus" inert></i>
    </button>
    <input
      class="a5e-hacking-footer__input"
      type="text"
      inputmode="numeric"
      aria-label={_loc("A5E.hackingPage.countdown")}
      value={count}
      onchange={({ currentTarget }) => onType(currentTarget)}
    />
  {:else}
    <strong>{count}</strong>
  {/if}

  <span>{_loc(count === 1 ? "A5E.hackingPage.unitOne" : "A5E.hackingPage.unitMany")}</span>

  {#if canChange}
    <button
      type="button"
      class="a5e-hacking-footer__step"
      aria-label={_loc("A5E.hackingPage.more")}
      data-tooltip={_loc("A5E.hackingPage.more")}
      data-tooltip-direction="UP"
      onclick={() => set(count + 1)}
    >
      <i class="fa-solid fa-plus" inert></i>
    </button>
  {/if}
</div>

<style>
  .a5e-hacking-footer {
    display: flex;
    gap: 0.35rem;
    align-items: center;
  }

  .a5e-hacking-footer__input {
    width: 2.5rem;
    height: 1.5rem;
    padding: 0 0.2rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink-strong);
    font-size: var(--a5e-text-sm);
    text-align: center;
  }

  .a5e-hacking-footer .a5e-hacking-footer__step {
    width: 1.5rem;
    height: 1.5rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 4px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);

    &:enabled:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
    }

    &:disabled {
      opacity: 0.45;
    }

    & i {
      margin: 0;
    }
  }
</style>
