<!--
  @component
  A number that is changed by typing it, or a change such as +5 or -1.
-->
<script lang="ts">
  import { getTypedAmount } from "#utils/getTypedAmount.ts";

  type Props = {
    value: number;
    label: string;
    onChange: (value: number) => void;
    disabled?: boolean;
  };

  let { value, label, onChange, disabled = false }: Props = $props();

  function onType(input: HTMLInputElement) {
    const typed = getTypedAmount(input.value, value);
    input.value = String(typed ?? value);
    if (typed !== null && typed !== value) onChange(typed);
  }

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
