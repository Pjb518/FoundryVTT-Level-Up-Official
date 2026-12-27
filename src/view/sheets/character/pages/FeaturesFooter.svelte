<!--
  @component
  Shows favor points, the same value as on Core.
-->
<script lang="ts">
  import { getContext } from "svelte";
  import { canModify } from "#utils/canModify.ts";

  function onType(input: HTMLInputElement) {
    const value = Number(input.value);
    if (input.value.trim() === "" || !Number.isFinite(value)) input.value = String(favorPoints.current ?? 0);
    else actor.update({ "system.attributes.favorPoints.current": Math.max(0, Math.trunc(value)) });
  }

  let actor: any = getContext("actor");

  let favorPoints = $derived(actor.reactive.system.attributes.favorPoints);
</script>

<label class="a5e-features-footer">
  <span>{_loc("A5E.consumers.favorPoints")}</span>

  <input
    class="a5e-features-footer__input"
    type="text"
    inputmode="numeric"
    value={favorPoints.current}
    disabled={!canModify(actor)}
    onchange={({ currentTarget }) => onType(currentTarget)}
  />
  <span>/ {favorPoints.max}</span>
</label>

<style>
  .a5e-features-footer {
    display: flex;
    gap: 0.35rem;
    align-items: center;
  }

  .a5e-features-footer__input {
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
</style>
