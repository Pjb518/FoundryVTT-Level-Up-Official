import { fromUuids } from '#utils/uuidHelpers.ts';

type ObjectA5E = Item.OfType<'object'>;
type ContainerItemData = ObjectA5E['system']['items'][string];

class ContainerManager extends Collection<ObjectA5E> {
	#item: ObjectA5E;

	// rawData: Record<string, ObjectA5E['system']['items'][string]>

	constructor(item: ObjectA5E) {
		if (!item) {
			throw Error('Item is required to create a ContainerManager');
		}

		if (item.system?.objectType !== 'container') {
			throw Error('Item must be a container to create a ContainerManager');
		}

		// Check if the container has an actor. If it does we generate the items if not we check stored items.
		if (item.actor) {
			const items: [string, ObjectA5E][] = item.actor.inventory
				.filter((i) => i.system.containerId === item.uuid)
				.map((i) => [i.id!, i]);

			super(items);
		} else {
			const items = Object.values(item.system.items ?? {}).reduce(
				(acc, e) => {
					const i = fromUuidSync(e.uuid) as unknown as ObjectA5E;
					if (i?.type === 'object') acc.push([i.id!, i]);
					return acc;
				},
				[] as [string, ObjectA5E][],
			);

			super(items);
		}

		this.#item = item;
	}

	/** ---------------------------------- */
	//  Getters
	/** ---------------------------------- */

	/**
	 * Gets the items of the container.
	 * @deprecated
	 */
	get items(): ObjectA5E[] {
		const item = this.#item;
		const parent = item.parent;

		if (!parent) return [];
		if (parent.pack) return [];

		const docUuids = [...this.values()].map((e) => e.uuid);

		if (parent.isEmbedded) {
			const docs = docUuids.map((uuid) => fromUuidSync<ObjectA5E>(uuid));
			return docs.filter(Boolean) as ObjectA5E[];
		}

		const docs = docUuids.map((uuid) => fromUuidSync<ObjectA5E>(uuid));
		return docs.filter(Boolean) as ObjectA5E[];
	}

	/**
	 * Gets all the items of the container including sub containers.
	 *
	 * @deprecated
	 */
	get allItems(): ObjectA5E[] {
		const item = this.#item;
		const parent = item.parent;

		if (!parent) return [];
		if (parent.pack) return [];

		const items = this.items as ObjectA5E[];

		return items.reduce((docs, i) => {
			docs.push(i);

			if (i.system?.objectType === 'container') {
				docs.push(...((i.containerItems!.allItems ?? []) as ObjectA5E[]));
			}

			return docs;
		}, [] as ObjectA5E[]);
	}

	/** Gets the bulk count for each item in the container */
	get bulkyCount(): number {
		const contents = this.allItems as ObjectA5E[];

		return contents.reduce((acc, i) => {
			if (i.system?.bulky) return acc + 1;
			return acc;
		}, 0);
	}

	/** Gets the number of items in the container */
	get count(): number {
		const contents = this.allItems as ObjectA5E[];

		return contents.reduce((acc, i) => acc + i.system.quantity, 0);
	}

	/** Get raw data if any of items */
	get rawEntries() {
		return Object.entries(this.#item.system.items ?? {});
	}

	/** Gets the total weight of the container. Can be a promise if in pack  */
	get weight(): number {
		const hasWeightlessContents = this.#item.system?.capacity?.weightlessContents ?? false;
		if (hasWeightlessContents) return this.#item.system.weight;

		const contents = this.allItems as ObjectA5E[];

		const includeCurrency =
			this.#item.actor?.getFlag('a5e', 'trackCurrencyWeight') ??
			game.settings.get('a5e', 'currencyWeight');

		const coinWeight = Object.values(this.#item.system.currency ?? {}).reduce(
			(acc, curr) => acc + Number(curr),
		);

		const itemWeight = contents.reduce((acc, i) => {
			let weight = 0;

			if (i.system?.objectType === 'container') {
				weight = (i.containerItems!.weight as number) ?? 0;
			} else {
				weight = (i.system.quantity ?? 1) * (i.system.weight ?? 0);
			}

			return acc + weight;
		}, 0);

		return includeCurrency ? itemWeight + coinWeight * 0.02 : itemWeight;
	}

	/** Get Capacity data for a container */
	capacity() {
		const { value, type } = this.#item.system.capacity;

		const data = {
			max: value ?? Infinity,
			percentage: 0,
			unit: '',
			value: 0,
		};

		if (type === 'bulk') {
			data.value = this.bulkyCount;
			data.unit = 'bulk';
		} else if (type === 'weight') {
			data.value = this.weight;
			data.unit = 'lbs';
		} else if (type === 'count') {
			data.value = this.count;
			data.unit = 'items';
		}

		// Calculate percentage
		data.percentage = Math.round(Math.clamp(data.max ? (data.value / data.max) * 100 : 0, 0, 100));

		return data;
	}

	/** ---------------------------------- */
	//  Data Helper Methods
	/** ---------------------------------- */

	/** Add a reference to this container to import on create */
	async addRef(uuid: string, data = {} as ContainerItemData) {
		const obj = await fromUuid<ObjectA5E>(uuid);
		if (!obj) {
			ui.notifications.error(`Could not find object with uuid: ${uuid}`);
			return;
		}

		if (obj.type !== 'object') {
			ui.notifications.error(`Dropped Item is not an object.`);
			return;
		}

		foundry.utils.mergeObject(data, { uuid });
		data.quantity = obj.system?.quantity ?? 1;

		const key = foundry.utils.randomID();
		data._id = key;

		await this.#item.update({ [`system.items.${key}`]: data });
	}

	/** Move the contents out of this container */
	async ejectContents() {
		if (!this.#item.actor) return;

		const updates = [...this.values()].map((i) => ({
			_id: i.id,
			'system.containerId': this.#item.system.containerId ?? '',
		}));

		await this.#item.actor.updateEmbeddedDocuments('Item', updates, { render: false });
	}

	/** Removes a reference to this container to import on create */
	async removeRef(uuid: string) {
		const key = [...this.values()].find((i) => i.uuid === uuid)?._id;
		if (!key) return;

		await this.#item.update({ [`system.items.${key}`]: _del });
	}

	/** Remove all objects from a container */
	async removeAll() {
		if (!Object.keys(this.#item.system.items ?? {}).length) return;

		const updates = { 'system.items': _replace({}) };
		// @ts-expect-error
		await this.#item.update(updates);
	}

	/** ---------------------------------- */
	//  Static Methods
	/** ---------------------------------- */

	/** Create a container with its items on an actor */
	static async createOnActor(
		actor: Actor.Implementation,
		item: ObjectA5E,
		options: { containerId?: string } = {},
	) {
		if (item.system.objectType !== 'container') {
			ui.notifications.error('Unpacking item is not a container');
			return;
		}

		const entries = Object.values(item.system.items ?? {});
		const uuids = entries.map((e) => e.uuid);
		const items = (await fromUuids<ObjectA5E>(uuids)).filter(
			(i) => i.documentName === 'Item' && i.type === 'object',
		);

		if (entries.length !== items.length) {
			ui.notifications.warn(`A5E | Some items from ${item.name} were not found`);
		}

		// @ts-expect-error
		const createData: ObjectA5E[] = await items.reduce(async (promise: Promise<any[]>, i, idx) => {
			const prepared = await promise;
			const clone = i.toObject();
			const entry = entries[idx];

			clone.system.containerId = options.containerId ?? item.uuid ?? '';
			if (clone.system.objectType !== 'container') {
				clone.system.quantity = entry.quantity || entry.quantityOverride || 1;
			}

			prepared.push(clone);
			return prepared;
		}, []);

		return actor.createEmbeddedDocuments('Item', createData);
	}

	/** Adds a container to an actor with only its contents. */
	static async unpackOnActor(actor: Creature, item: ObjectA5E) {
		if (item.system.objectType !== 'container') {
			ui.notifications.error('Unpacking item is not a container.');
			return;
		}

		await this.createOnActor(actor, item, { containerId: '' });

		// Unpack Currency
		if (actor.isCreature()) {
			const currency = item.system.currency ?? {};
			const updatedCurrency = actor.inventory.currency.plus(currency);

			await actor.update({ system: { currency: updatedCurrency.toObject() } });
		}

		await item.delete();
	}

	/** Creates items from a container onto an Actor */
	static async unpackContainerOnActor(actor: Creature, item: ObjectA5E): Promise<void> {
		const containerData: ContainerItemData[] = Object.values(item.system.items ?? {});

		const items: ObjectA5E[] = [];

		await Promise.all(
			containerData.map(async ({ quantity, uuid }) => {
				const d = await fromUuid<Item.OfType<'object'>>(uuid);
				if (!d) return;

				const doc = d.toObject() as unknown as ObjectA5E;
				// @ts-expect-error
				delete doc._id;

				doc.system.containerId = '';
				doc.system.quantity = quantity || doc.system.quantity;

				// Update compendium source
				if (uuid.startsWith('Compendium')) doc._stats.compendiumSource = uuid;

				items.push(doc);
			}),
		);

		if (items.length > 0) await actor.createEmbeddedDocuments('Item', items);

		// Unpack any currency
		if (actor.isCreature()) {
			const currency = item.system.currency ?? {};
			const actorCurrency = actor.system.currency ?? {};
			const updatedCurrency: Record<string, any> = {};

			Object.keys(CONFIG.A5E.currencyDenominations).forEach((key) => {
				if (!currency[key]) return;
				updatedCurrency[key] = (actorCurrency[key] ?? 0) + currency[key];
			});

			// @ts-expect-error
			actor.update({ 'system.currency': updatedCurrency });
		}

		await item.delete();
	}

	/** Creates a container on the sidebar */
	static async createContainerOnSidebar(
		item: ObjectA5E,
		folderId: string | null = null,
	): Promise<any> {
		folderId = folderId || item.folder?._id || null;

		await item.containerItems?.clean();
		const containerData: ContainerItemData[] = foundry.utils.duplicate(
			Object.values(item.system.items),
		);

		// Empty container
		await item.containerItems?.removeAll();

		const items: ObjectA5E[] = [];

		await Promise.all(
			containerData.map(async ({ quantity, uuid }) => {
				const d = await fromUuid<Item.OfType<'object'>>(uuid);
				if (!d) return;

				const doc = d.toObject() as unknown as ObjectA5E;
				// @ts-expect-error
				delete doc._id;

				doc.system.containerId = item.uuid!;
				doc.system.quantity = quantity || doc.system.quantity;

				// Update compendium source
				if (uuid.startsWith('Compendium')) doc._stats.compendiumSource = uuid;

				// @ts-expect-error
				if (folderId) doc.folder = folderId;

				items.push(doc);
			}),
		);

		const ids = (await Item.createDocuments(items)).map((i: any) => i.uuid);
		await item.containerItems?.addMulti(ids);

		if (folderId) await item.update({ folder: folderId });
		return item;
	}

	/** A helper to help with updating container items */
	static async updateContainer(item: ObjectA5E, containerUuid: string) {
		if (containerUuid === item.uuid) return;

		// Clear out container
		if (!containerUuid) {
			const container = await fromUuid<ObjectA5E>(item.system.containerId);
			// @ts-expect-error
			await item.update({ 'system.containerId': '' });

			if (!container) return;
			await container.containerItems?.remove(item.uuid!);
			return;
		}

		// Remove from old container
		const old = await fromUuid<ObjectA5E>(item.system.containerId);
		if (old) await old.containerItems?.remove(item.uuid!);

		const container = await fromUuid<ObjectA5E>(containerUuid);

		if (
			container?.system?.objectType !== 'container' ||
			container?.parent?.id !== item.parent?.id
		) {
			// @ts-expect-error
			await item.update({ 'system.containerId': '' });
			return;
		}

		// @ts-expect-error
		await item.update({ 'system.containerId': containerUuid });
		await container.containerItems?.add(item.uuid!);
	}
}

declare namespace ContainerManager {
	type ContainerItemData = ObjectA5E['system']['items'][string];
}

export { ContainerManager };
