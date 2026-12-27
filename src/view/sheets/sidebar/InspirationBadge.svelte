<!--
  @component
  Shows a round seal with a number, with minus and plus when it can be changed.
-->
<script lang="ts">
  type Props = {
    value: number;
    max?: number;
    onchange?: (value: number) => void;
  };

  let { value, max = Number.POSITIVE_INFINITY, onchange }: Props = $props();
</script>

<div class="a5e-inspiration">
  <div class="a5e-inspiration__seal" data-tooltip={_loc("A5E.consumers.inspiration")}>
    <svg class="a5e-inspiration__shape" viewBox="0 0 48 54" aria-hidden="true">
      <circle cx="24" cy="27" r="22.5" />
      <path
        class="a5e-inspiration__star"
        d="M24 7l5.9 12 13.2 1.9-9.6 9.3 2.3 13.1L24 37.1l-11.8 6.2 2.3-13.1-9.6-9.3L18.1 19z"
      />
    </svg>
    <b class="a5e-inspiration__value">{value}</b>
    <span class="a5e-inspiration__label">{_loc("A5E.sidebar.inspiration")}</span>
  </div>

  {#if onchange}
    <div class="a5e-inspiration__steps">
      <button
        type="button"
        class="a5e-inspiration__step"
        aria-label={_loc("A5E.sidebar.addInspiration")}
        data-tooltip={_loc("A5E.sidebar.addInspiration")}
        disabled={value >= max}
        onclick={() => onchange(value + 1)}
      >
        <i class="fa-solid fa-plus" inert></i>
      </button>

      <button
        type="button"
        class="a5e-inspiration__step"
        aria-label={_loc("A5E.sidebar.removeInspiration")}
        data-tooltip={_loc("A5E.sidebar.removeInspiration")}
        disabled={value <= 0}
        onclick={() => onchange(value - 1)}
      >
        <i class="fa-solid fa-minus" inert></i>
      </button>
    </div>
  {/if}
</div>

<style>
  .a5e-inspiration {
    display: flex;
    flex: none;
    gap: 0.15rem;
    align-items: center;
  }

  .a5e-inspiration__seal {
    position: relative;
    display: grid;
    place-content: center;
    justify-items: center;
    width: 3.25rem;
    height: 3.65rem;
    color: var(--a5e-color-frame-ink-strong);
    line-height: 1;
  }

  .a5e-inspiration__shape {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: var(--a5e-color-frame-badge);
    stroke: var(--a5e-color-brass-ring);
    stroke-width: 2;
  }

  .a5e-inspiration__star {
    fill: none;
    stroke-width: 1;
    opacity: 0.6;
  }

  .a5e-inspiration__value,
  .a5e-inspiration__label {
    position: relative;
  }

  .a5e-inspiration__value {
    font-size: 1.3rem;
  }

  .a5e-inspiration__label {
    color: var(--a5e-color-frame-brass);
    font-size: var(--a5e-text-2xs);
  }

  .a5e-inspiration__steps {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .a5e-inspiration__step {
    display: grid;
    place-content: center;
    width: 1.1rem;
    height: 1.1rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 3px;
    background: var(--a5e-color-frame-well);
    color: var(--a5e-color-frame-brass);
    font-size: var(--a5e-text-xs);

    & i {
      margin: 0;
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-frame-focus);
      outline-offset: 1px;
    }

    &:disabled {
      opacity: 0.4;
    }

    &:not(:disabled):hover {
      background: var(--a5e-color-frame-tint);
      color: var(--a5e-color-frame-ink-strong);
    }
  }
</style>
