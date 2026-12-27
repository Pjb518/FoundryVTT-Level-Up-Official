<!--
  @component
  Shows favor points, the same value as on Core.
-->
<script lang="ts">
  import { saveInput } from "#utils/saveInput.ts";
  import { getContext } from "svelte";
  import { canModify } from "#utils/canModify.ts";

  function onType(input: HTMLInputElement) {
    const typed = input.value.trim();
    const number = Number(typed);
    const valid = typed !== "" && Number.isFinite(number);
    const value = Math.max(0, Math.trunc(number));

    saveInput(
      input,
      valid ? value : typed,
      () => valid && actor.update({ "system.attributes.favorPoints.current": value }),
      () => actor.system.attributes.favorPoints.current,
    );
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
    aria-label={_loc("A5E.consumers.favorPoints")}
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
