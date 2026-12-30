<script lang="ts">
  import { getSheetActor } from "#utils/sheets/sheetContext.ts";
  import AmountInput from "#view/sheets/shared/list/AmountInput.svelte";

  let actor: any = getSheetActor();

  let favorPoints = $derived(actor.reactive.system.attributes.favorPoints);
</script>

<div class="a5e-features-footer">
  <span>{_loc("A5E.consumers.favorPoints")}</span>

  <AmountInput
    label={_loc("A5E.consumers.favorPoints")}
    value={favorPoints.current}
    disabled={!actor.isEditable}
    onChange={(value) => actor.update({ "system.attributes.favorPoints.current": value })}
  />
  <span>/ {favorPoints.max}</span>
</div>

<style>
  .a5e-features-footer {
    display: flex;
    gap: 0.35rem;
    align-items: center;
  }
</style>
