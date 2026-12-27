<!--
  @component
  Shows the joined buttons of a list page's quick switch, one of them chosen.
-->
<script lang="ts">
  type Props = {
    label: string;
    options: { id: string; label: string; icon?: string }[];
    value: string;
    onChange: (id: string) => void;
  };

  let { label, options, value, onChange }: Props = $props();
</script>

<!-- biome-ignore lint/a11y/useSemanticElements: A fieldset brings its own box and legend -->
<div class="a5e-quick-switch" role="group" aria-label={label}>
  {#each options as option (option.id)}
    <button
      type="button"
      class="a5e-quick-switch__option"
      aria-pressed={value === option.id}
      onclick={() => onChange(option.id)}
    >
      {#if option.icon}
        <i class="fa-solid {option.icon}" inert></i>
      {/if}
      {option.label}
    </button>
  {/each}
</div>

<style>
  .a5e-quick-switch {
    display: flex;
    flex: none;
  }

  .a5e-quick-switch .a5e-quick-switch__option {
    width: auto;
    height: 1.7rem;
    min-height: 0;
    margin: 0;
    padding: 0 0.5rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 0;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink);
    font-family: var(--a5e-font-family-primary);
    font-size: var(--a5e-text-sm);

    &:first-child {
      border-radius: 4px 0 0 4px;
    }

    &:last-child {
      border-radius: 0 4px 4px 0;
    }

    &:hover {
      background: var(--a5e-color-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
      outline-offset: -2px;
    }

    &[aria-pressed="true"] {
      border-color: var(--a5e-color-accent);
      background: var(--a5e-color-accent);
      color: var(--a5e-color-on-accent);
    }
  }
</style>
