<script lang="ts">
  import { getContext } from "svelte";
  import DropArea from "#view/snippets/DropArea.svelte";
  import Section from "#view/snippets/Section.svelte";

  type RiderKey = "conditions" | "effects" | "items";

  function save(key: RiderKey, next: string[]) {
    effect.update({ [`system.riders.${key}`]: next });
  }

  function add(key: RiderKey, value: string | null) {
    if (!value || riders[key].includes(value)) return;
    save(key, [...riders[key], value]);
  }

  function remove(key: RiderKey, value: string) {
    save(key, riders[key].filter((v) => v !== value));
  }

  function dropEffect(uuid: string) {
    const dropped = fromUuidSync(uuid) as ActiveEffect | null;
    if (dropped?.type === "passive") {
      ui.notifications.warn("A5E.effects.riders.invalidPassive", { localize: true });
      return;
    }

    add("effects", uuid);
  }

  function getDocuments(uuids: string[]) {
    return uuids.map((uuid) => {
      const doc = fromUuidSync(uuid) as { name?: string; img?: string } | null;
      return { uuid, name: doc?.name ?? uuid, img: doc?.img ?? "icons/svg/hazard.svg" };
    });
  }

  async function openDocument(uuid: string) {
    const doc = (await fromUuid(uuid)) as any;
    doc?.sheet?.render(true);
  }

  let effect: ActiveEffect.Implementation = getContext("effect");

  let riders = $derived({
    conditions: [...(effect.reactive.system.riders?.conditions ?? [])] as string[],
    effects: [...(effect.reactive.system.riders?.effects ?? [])] as string[],
    items: [...(effect.reactive.system.riders?.items ?? [])] as string[],
  });

  let effects = $derived(getDocuments(riders.effects));
  let items = $derived(getDocuments(riders.items));

  const conditionLabels: Record<string, string> = Object.fromEntries(
    Object.entries(CONFIG.A5E.conditions as Record<string, string>)
      .filter(([id]) => !/^generic\d+$/.test(id))
      .map(([id, label]) => [id, _loc(label)]),
  );

  let availableConditions = $derived(
    Object.entries(conditionLabels)
      .filter(([id]) => !riders.conditions.includes(id))
      .sort((a, b) => a[1].localeCompare(b[1])),
  );
</script>

{#snippet documentList(key: RiderKey, docs: { uuid: string; name: string; img: string }[])}
  {#if docs.length}
    <ul class="a5e-rider-list">
      {#each docs as doc (doc.uuid)}
        <li class="a5e-rider-list__item">
          <img class="a5e-rider-list__img" src={doc.img} alt={doc.name} />

          <button
            type="button"
            class="a5e-button a5e-button--transparent a5e-rider-list__name"
            onclick={() => openDocument(doc.uuid)}
          >
            {doc.name}
          </button>

          <button
            type="button"
            class="a5e-button a5e-button--transparent a5e-rider-list__delete"
            aria-label={_loc("A5E.effects.riders.remove")}
            onclick={() => remove(key, doc.uuid)}
          >
            <i class="fa-solid fa-trash"></i>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
{/snippet}

<section class="a5e-page-wrapper a5e-page-wrapper--scrollable">
  <p class="a5e-rider-hint">{_loc("A5E.effects.riders.hint")}</p>

  <Section heading="A5E.effects.riders.conditions">
    <div class="a5e-rider-conditions">
      {#each riders.conditions as id (id)}
        <span class="a5e-rider-tag">
          {conditionLabels[id] ?? id}

          <button
            type="button"
            class="a5e-button a5e-button--transparent"
            aria-label={_loc("A5E.effects.riders.remove")}
            onclick={() => remove("conditions", id)}
          >
            <i class="fa-solid fa-xmark"></i>
          </button>
        </span>
      {/each}

      <select
        class="a5e-input a5e-input--slim a5e-input--fit"
        value=""
        onchange={({ currentTarget }) => {
          add("conditions", currentTarget.value || null);
          currentTarget.value = "";
        }}
      >
        <option value="">{_loc("A5E.effects.riders.addCondition")}</option>

        {#each availableConditions as [id, label]}
          <option value={id}>{label}</option>
        {/each}
      </select>
    </div>
  </Section>

  <Section heading="A5E.effects.riders.effects">
    <DropArea
      type="uuid"
      documentType="ActiveEffect"
      onDocumentDropped={({ uuid }) => dropEffect(uuid)}
    />

    {@render documentList("effects", effects)}
  </Section>

  <Section heading="A5E.effects.riders.items">
    <DropArea
      type="uuid"
      documentType="Item"
      onDocumentDropped={({ uuid }) => add("items", uuid)}
    />

    {@render documentList("items", items)}
  </Section>
</section>

<style lang="scss">
  .a5e-rider-hint {
    margin: 0 0 var(--a5e-spacing-sm);
    font-size: var(--a5e-text-sm);
    color: var(--a5e-text-color-light, inherit);
  }

  .a5e-rider-conditions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--a5e-spacing-sm);
  }

  .a5e-rider-tag {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.125rem 0.375rem;
    border: 1px solid var(--a5e-border-color);
    border-radius: var(--a5e-border-radius-standard);
    font-size: var(--a5e-text-sm);
  }

  .a5e-rider-list {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin: var(--a5e-spacing-sm) 0 0;
    padding: 0;
    list-style: none;

    &__item {
      display: flex;
      align-items: center;
      gap: var(--a5e-spacing-sm);
    }

    &__img {
      width: 1.75rem;
      height: 1.75rem;
      border: 0;
      border-radius: var(--a5e-border-radius-standard);
    }

    &__name {
      flex: 1;
      justify-content: flex-start;
      text-align: left;
    }

    &__delete {
      color: var(--a5e-button-gray);
    }
  }
</style>
