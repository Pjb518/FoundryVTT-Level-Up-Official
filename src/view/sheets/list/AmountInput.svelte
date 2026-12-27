<!--
  @component
  Changes a number by typing it, or a change such as +5 or -1.
-->
<script lang="ts">
  import { saveInput } from "#utils/saveInput.ts";
  import { getTypedAmount } from "#utils/getTypedAmount.ts";

  type Props = {
    value: number;
    label: string;
    /** Returns the update, so the field can tell whether it went through. */
    onChange: (value: number) => unknown;
    /** Gets what was stored, where `value` is worked out from it. */
    getSaved?: () => unknown;
    disabled?: boolean;
  };

  function onType(input: HTMLInputElement) {
    const typed = getTypedAmount(input.value, value);
    saveInput(
      input,
      typed ?? input.value,
      () => typed !== null && typed !== value && onChange(typed),
      () => value,
      // Skips the stored value where nothing was saved, as it can differ from what is shown.
      typed !== null && typed !== value ? getSaved : undefined,
    );
  }

  let { value, label, onChange, getSaved, disabled = false }: Props = $props();

  let hint = $derived(_loc("A5E.inventoryStrip.typeAmount", { name: label }));
</script>

<input
  class="a5e-amount"
  type="text"
  autocomplete="off"
  aria-label={label}
  data-tooltip={disabled ? undefined : hint}
  data-tooltip-direction="UP"
  style:--a5e-amount-digits={String(value).length}
  {value}
  {disabled}
  onfocus={({ currentTarget }) => currentTarget.select()}
  onchange={({ currentTarget }) => onType(currentTarget)}
/>

<style>
  .a5e-amount {
    width: calc(var(--a5e-amount-digits) * 1ch + 0.75rem);
    min-width: 1.5rem;
    height: 1.25rem;
    padding: 0 0.2rem;
    border: 1px solid var(--a5e-color-edge);
    border-radius: 3px;
    background: var(--a5e-color-well);
    color: var(--a5e-color-ink-strong);
    font-size: var(--a5e-text-sm);
    text-align: center;

    &:disabled {
      border-color: transparent;
      background: transparent;
    }

    &:focus-visible {
      outline: 2px solid var(--a5e-color-focus);
    }
  }
</style>
