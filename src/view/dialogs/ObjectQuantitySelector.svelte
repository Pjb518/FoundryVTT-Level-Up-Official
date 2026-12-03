<script lang="ts">
  import RangeSlider from "svelte-range-slider-pips";
  import FieldWrapper from "#view/snippets/FieldWrapper.svelte";

  type Props = {
    dialog: any;
    item: Item.OfType<"object">;
  };

  function onSubmit() {
    dialog.submit(selectedQuantity);
  }

  let { dialog, item }: Props = $props();

  let itemStore = $derived(item.reactive.system);
  let selectedQuantity = $state(1);
</script>

<div class="a5e-quantity-selector">
  <FieldWrapper
    heading="Quantity ({selectedQuantity})"
    --a5e-field-wrapper-header-width="100%"
  >
    <RangeSlider
      --range-handle="var(--a5e-color-primary)"
      --range-handle-focus="var(--a5e-color-primary)"
      --range-handle-inactive="var(--a5e-color-primary)"
      --range-pip="var(--a5e-color-text-medium)"
      --range-slider="#c8c6be"
      first={"label"}
      last={"label"}
      min={0}
      max={itemStore.quantity || 0}
      pips={true}
      pipstep={1}
      range={true}
      springValues={{ stiffness: 1, damping: 1 }}
      step={1}
      value={selectedQuantity}
      on:change={({ detail }) => (selectedQuantity = detail.value)}
    ></RangeSlider>
  </FieldWrapper>

  <button type="button" class="a5e-button" onclick={onSubmit}> Select Quantity </button>
</div>

<style lang="scss">
  .a5e-quantity-selector {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.75rem;
  }
</style>
