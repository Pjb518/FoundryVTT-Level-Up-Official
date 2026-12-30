<script lang="ts">
  type Props = {
    label: string;
    onclick: () => unknown;
    class?: string;
  };

  let { label, onclick, class: className }: Props = $props();
</script>

<button
  type="button"
  class={["a5e-add-button", className]}
  aria-label={label}
  data-tooltip={label}
  {onclick}
>
  <i class="fa-solid fa-plus" inert></i>
</button>

<style>
  .a5e-add-button {
    width: 1.4rem;
    height: 1.4rem;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--a5e-color-ink-quiet);

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }

    & i {
      margin: 0;
    }
  }
</style>
