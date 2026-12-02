<script lang="ts">
  import { getContext } from "svelte";

  import updateDocumentDataFromField from "#utils/updateDocumentDataFromField.ts";

  import DropArea from "#view/snippets/DropArea.svelte";

  async function deleteEquipment(uuid: string) {
    const child = await fromUuid(uuid);
    if (item.actor) {
      await child?.update({ "system.containerId": "" });
      docs = getDocs();
    }
    else await item.containerItems?.removeRef(string);
  }

  function updateCurrency(denom: string, v: string) {
    const value = Number.parseInt(v, 10);
    const current = itemStore.currency[denom] ?? 0;
    const updated = Math.max(current + value, 0);
    updateDocumentDataFromField(item, `system.currency.${denom}`, updated);
  }

  async function add({ uuid }: { uuid: string }) {
    let child: any;

    try {
      const doc = await Item.fromDropData({ uuid });

      if (doc?.type !== "object") {
        ui.notifications.error("Document must be an Object.");
        return;
      }

      if (item.actor) {
        if (doc.actor?.uuid === item.actor.uuid) {
          // @ts-expect-error
          await doc.update({ "system.containerId": item.uuid });
        } else {
          const d = doc.toObject() as unknown as Item.OfType<"object">;
          d.system.containerId = item.uuid ?? "";
          await item.actor.createEmbeddedDocuments("Item", [d]);
        }

      docs = getDocs();
      } else item.containerItems?.addRef(uuid);
    } catch (err) {
      ui.notifications.error(String(err), { console: true });
      return;
    }
  }

  function getDocs() {
    itemStore;
    if (item.actor) {
      return [...(item.reactive.containerItems ?? [])].map((i) => [
        i.id,
        i,
        i.system.quantity,
      ]);
    }

    return (
      item.reactive.containerItems?.rawEntries
        .map(([id, e]) => [id, fromUuidSync(e.uuid), e.quantity])
        .filter(([, d]) => !!d) ?? []
    );
  }

  let item: Item.OfType<"object"> = getContext("item");
  let itemStore = $derived(item.reactive.system);

  let docs = $derived(getDocs(itemStore));

  let coins = $derived(Object.entries(itemStore.currency ?? {}));
</script>

<article>
  <!-- Currency -->
  <section class="currency__wrapper">
    <header class="currency__header">
      <span>Coins</span>
      <i
        class="fa-solid fa-info-circle"
        data-tooltip="Currency can only be increased or decreased, not directly set."
        data-tooltip-direction="UP"
      ></i>
    </header>

    <div class="currency__coins">
      {#each coins as [denom, value]}
        <div class="currency__coins__coin">
          <span>{denom}</span>

          <input
            class="a5e-input a5e-input--slim a5e-input--small"
            type="number"
            value={itemStore.currency[denom] ?? 0}
            onfocus={({ currentTarget }) => (currentTarget.value = "")}
            onblur={({ currentTarget }) => (currentTarget.value = `${value}`)}
            onchange={({ currentTarget }) => updateCurrency(denom, currentTarget.value)}
          />
        </div>
      {/each}
    </div>
  </section>

  <hr />

  <section class="section-wrapper">
    <DropArea type="uuid" documentType="Item" onDocumentDropped={(value) => add(value)} />

    <ul class="a5e-document-list">
      {#each docs as [docId, doc, quantity]}
        <li class="a5e-document-wrapper">
          <img class="a5e-document-img" src={doc.img} alt={doc.name} />

          <h3>{doc?.name}</h3>

          {#if doc.actor}
            <div class="a5e-quantity-wrapper">
              <input
                class="a5e-input a5e-input--slim a5e-input--small"
                type="number"
                id="{doc.uuid}-quantity"
                value={doc.system.quantity || 1}
                min="1"
                onchange={({ currentTarget }) => {
                  updateDocumentDataFromField(
                    doc,
                    `system.quantity`,
                    parseInt(currentTarget?.value ?? 1, 10),
                  );
                }}
              />
            </div>
          {:else}
            <div class="a5e-quantity-wrapper">
              <input
                class="a5e-input a5e-input--slim a5e-input--small"
                type="number"
                id="{doc.uuid}-quantity"
                value={quantity || doc.system.quantity || 1}
                min="1"
                onchange={({ currentTarget }) => {
                  updateDocumentDataFromField(
                    item,
                    `system.items.${docId}.quantity`,
                    parseInt(currentTarget?.value ?? 1, 10),
                  );
                }}
              />
            </div>
          {/if}

          <button
            type="button"
            class="a5e-button a5e-button--transparent delete-button"
            data-tooltip="A5E.buttons.tooltips.delete"
            data-tooltip-direction="UP"
            aria-label="Delete Equipment"
            onclick={() => deleteEquipment(doc.uuid)}
          >
            <i class="fa-solid fa-trash"></i>
          </button>
        </li>
      {/each}
    </ul>
  </section>
</article>

<style lang="scss">
  article {
    display: flex;
    flex-direction: column;
    gap: 1rem;

    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .currency {
    &__wrapper {
      font-size: var(--a5e-text-sm);
    }

    &__header {
      display: flex;
      align-items: center;
      gap: var(--a5e-spacing-sm);
      background-color: var(--a5e-color-primary);
      color: var(--a5e-text-color-white);
      padding-inline: var(--a5e-spacing-xs);
      padding-block: 0.125rem;
    }

    &__coins {
      display: flex;
      gap: var(--a5e-spacing-sm);
      padding: var(--a5e-spacing-xs);
      align-items: center;
      justify-content: space-between;

      &__coin {
        text-align: center;
        display: grid;
        gap: 0.125rem;

        & > span {
          text-transform: uppercase;
        }
      }
    }
  }

  .section-wrapper {
    display: flex;
    flex-direction: column;
    gap: 0.275rem;
    overflow-y: auto;
  }

  .a5e-document-list {
    display: flex;
    flex-direction: column;
    gap: var(--a5e-spacing-sm);
    padding: var(--a5e-spacing-none);
    margin: var(--a5e-spacing-none);
    list-style: none;
    overflow-y: auto;
  }

  .a5e-document-wrapper {
    display: flex;
    align-items: center;
    width: 100%;
    gap: var(--a5e-spacing-sm);
    padding: var(--a5e-spacing-xs);
    padding-right: 0.5rem;
    font-size: var(--a5e-text-sm);
    background: var(--a5e-background-light);
    border-radius: var(--a5e-border-radius-standard);
    border: 1px solid var(--a5e-color-border);

    h3 {
      margin: var(--a5e-spacing-none);
      flex: 1;
      font-size: var(--a5e-text-sm);
    }
  }

  .a5e-document-img {
    height: 2rem;
    width: 2rem;
    border-radius: var(--a5e-border-radius-standard);
  }

  .delete-button {
    margin-inline: auto 0.5rem;
    padding: var(--a5e-spacing-xs);
  }

  .a5e-quantity-wrapper {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .number-input {
    background: transparent;
    border: 1px solid var(--input-border-color, var(--a5e-color-border));
    height: 1.125rem;
    width: 7ch;
    font-size: var(--a5e-text-xs);
    text-align: center;

    &:hover {
      border: 1px solid var(--input-border-color, var(--a5e-color-border));
    }
  }
</style>
