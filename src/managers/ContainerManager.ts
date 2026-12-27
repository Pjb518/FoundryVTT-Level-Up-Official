import { fromUuids } from '#utils/uuidHelpers.ts';

type ObjectA5E = Item.OfType<'object'>;
type ContainerItemData = ObjectA5E['system']['items'][string];

class ContainerManager extends Collection<ObjectA5E> {
	#item: ObjectA5E;

	constructor(item: ObjectA5E) {
		if (!item) {
			throw new Error('Item is required to create a ContainerManager');
		}

		if (item.system?.objectType !== 'container') {
			throw new Error('Item must be a container to create a ContainerManager');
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
	 */
	get items(): ObjectA5E[] {
		const item = this.#item;
		const parent = item.parent;

		if (!parent) return [];
		if (parent.pack) return [];

		return [...this];
	}

	/**
	 * Gets all the items of the container including sub containers.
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

	/** Gets the weight the contents add to the container's own, none if they are weightless. */
	get weight(): number {
		const hasWeightlessContents = this.#item.system?.capacity?.weightlessContents ?? false;
		return hasWeightlessContents ? 0 : this.contentsWeight;
	}

	/** Gets the weight of everything inside, weightless or not. */
	get contentsWeight(): number {
		// Counts direct children only, as a container inside already counts what it holds.
		const contents = this.items;

		const includeCurrency =
			this.#item.actor?.getFlag('a5e', 'trackCurrencyWeight') ??
			game.settings.get('a5e', 'currencyWeight');

		const coinWeight = Object.values(this.#item.system.currency ?? {}).reduce(
			(acc, curr) => acc + Number(curr),
		);

		const itemWeight = contents.reduce((acc, i) => {
			const weight =
				i.system?.objectType === 'container'
					? i.weight
					: (i.system.quantity ?? 1) * (i.system.weight ?? 0);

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
			data.value = this.contentsWeight;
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
	static async unpackOnActor(actor: Actor.Implementation, item: ObjectA5E) {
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
}

declare namespace ContainerManager {
	type ContainerItemData = ObjectA5E['system']['items'][string];
}

export { ContainerManager };
