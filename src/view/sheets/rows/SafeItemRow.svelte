<!--
  @component
  Draws an ItemRow that fails on its own, so one bad item can't take down its list.
-->
<script lang="ts">
  import type { ComponentProps } from "svelte";
  import SheetBoundary from "../frame/SheetBoundary.svelte";
  import ItemRow from "./ItemRow.svelte";

  let props: ComponentProps<typeof ItemRow> = $props();
</script>

<SheetBoundary
  name={props.item?.name ?? ""}
  as="li"
  onOpen={() => props.item.sheet.render(true)}
>
  <ItemRow {...props} />
</SheetBoundary>
