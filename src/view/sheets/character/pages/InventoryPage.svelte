<!--
  @component
  Lists a creature's Objects by type, with their uses and weight.
-->
<script lang="ts">
  import { getContext } from "svelte";
  import { groupItemsByType } from "#utils/view/groupItemsByType.ts";
  import ItemRow from "../../rows/ItemRow.svelte";
  import RowUses from "../../rows/RowUses.svelte";

  function getObjects() {
    return [...actor.reactive.items]
      .filter((item: any) => item.type === "object")
      .filter((item: any) => !item.reactive.system.hidden || !sheetIsLocked())
      .sort((a: any, b: any) => a.sort - b.sort);
  }

  function getContents(container: any) {
    return objects.filter((item: any) => item.system.containerId === container.uuid);
  }

  function getHeading(type: string) {
    const { objectTypes, objectTypesPlural } = CONFIG.A5E;
    return _loc(objectTypesPlural[type] ?? objectTypes[type] ?? "A5E.Uncategorized");
  }

  /** Gets the weight of the whole stack, including what a container holds. */
  function getWeight(item: any) {
    actor.reactive;
    const { quantity, objectType } = item.reactive.system;
    const weight = objectType === "container" ? item.weight : item.weight * (quantity ?? 1);

    return Math.round(weight * 100) / 100;
  }

  let actor: any = getContext("actor");
  let sheetIsLocked: () => boolean = getContext("sheetIsLocked");

  let objects = $derived.by(getObjects);
  // Objects whose container is gone are listed by their type.
  let containers = $derived(new Set([...actor.reactive.items].map((item: any) => item.uuid)));
  let groups = $derived(
    Object.entries(
      groupItemsByType(
        objects.filter((item: any) => !containers.has(item.system.containerId)),
        "objectType",
      ),
    ).filter(([, items]) => (items as any[]).length) as [string, any[]][],
  );
  let showWeight = $derived(actor.reactive.flags?.a5e?.trackInventoryWeight ?? true);
</script>

{#snippet columns(item: any, usesActionId: string | null, isAction: boolean)}
  <span class="a5e-inventory__uses">
    <RowUses {item} actionId={usesActionId} />
  </span>

  {#if showWeight}
    <span class="a5e-inventory__weight">{isAction ? "" : getWeight(item) || ""}</span>
  {/if}
{/snippet}

<div class="a5e-inventory">
  {#each groups as [type, items] (type)}
    <section>
      <header class="a5e-inventory__heading">
        <h3>{getHeading(type)}</h3>
        <span class="a5e-inventory__uses">{_loc("A5E.rows.uses")}</span>
        {#if showWeight}
          <span class="a5e-inventory__weight">{_loc("A5E.rows.weight")}</span>
        {/if}
      </header>

      <ul class="a5e-inventory__list">
        {#each items as item (item.id)}
          <ItemRow {item} page="inventory" {columns} {getContents} contents={getContents(item)} />
        {/each}
      </ul>
    </section>
  {:else}
    <p class="a5e-inventory__empty">
      {_loc(actor.isOwner ? "A5E.rows.emptyInventory" : "A5E.rows.emptyInventoryView")}
    </p>
  {/each}
</div>

<style>
  .a5e-inventory {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.6rem;
    min-height: 0;
    overflow-y: auto;
  }

  .a5e-inventory__heading {
    display: flex;
    align-items: flex-end;
    padding-right: 1.3rem;
    border-bottom: 1px solid var(--a5e-color-edge);
    color: var(--a5e-color-ink-quiet);
    font-size: var(--a5e-text-xs);

    & h3 {
      flex: 1;
      margin: 0;
      border: 0;
      color: var(--a5e-color-brass);
      font-family: var(--a5e-font-family-display);
      font-size: 1.3rem;
      line-height: 1.1;
    }
  }

  .a5e-inventory__list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .a5e-inventory__uses {
    display: flex;
    justify-content: center;
    width: 6rem;
  }

  .a5e-inventory__weight {
    width: 3.25rem;
    text-align: center;
  }

  .a5e-inventory__empty {
    color: var(--a5e-color-ink-quiet);
  }
</style>
