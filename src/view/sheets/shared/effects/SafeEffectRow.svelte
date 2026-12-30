<script lang="ts">
  import type { ComponentProps } from "svelte";
  import SheetBoundary from "#view/sheets/shared/frame/SheetBoundary.svelte";
  import EffectRow from "./EffectRow.svelte";

  let props: ComponentProps<typeof EffectRow> = $props();
</script>

<SheetBoundary
  name={props.effect?.name ?? ""}
  as="li"
  onOpen={() => props.effect.sheet.render(true)}
>
  <EffectRow {...props} />
</SheetBoundary>
