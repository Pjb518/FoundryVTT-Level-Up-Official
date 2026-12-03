import * as R from 'remeda';
import {
	CURRENCY_DENOMINATIONS,
	Currency,
	type CurrencyDenomination,
} from '#documents/item/Currency.ts';

class ActorInventory extends foundry.utils.Collection<Item.OfType<'object'>> {
	/** Reference to parent actor */
	actor: Actor.Implementation;

	/** Reference to currency */
	currency: Currency;

	constructor(actor: Actor.Implementation, entries?: Item.OfType<'object'>[]) {
		// @ts-expect-error
		super(entries?.map((entry) => [entry.id, entry]));

		this.actor = actor;

		// @ts-expect-error
		this.currency = new Currency(this.actor.system.currency);
	}

	/** ---------------------------------- */
	// Getters
	/** ---------------------------------- */

	/** Get currency available on actor and items */
	get allCurrency() {
		let result = new Currency(this.currency.toObject());

		this.actor.itemTypes.object.forEach((i) => {
			if (i.system.objectType !== 'container') return;

			result = result.plus(i.system.currency ?? {});
		});

		return result;
	}

	/** Get total wealth of the actor */
	get totalWealth() {
		return 0;
	}

	/** Get a list of all attuned items on the actor */
	get attuned() {
		return this.filter((i) => i.system.attuned);
	}

	/** ---------------------------------- */
	// Helper Methods
	/** ---------------------------------- */

	/** Add currency to the actor */
	async addCurrency(currency: Partial<Record<CurrencyDenomination, number>>) {
		const result = this.currency.plus(currency);

		this.actor.update({
			system: { currency: result.toObject() },
		});
	}

	/** Remove currency for actor and containers */
	async removeCurrency(
		currency: Partial<Record<CurrencyDenomination, number>>,
		{ byValue = false }: { byValue?: boolean } = {},
	) {
		const availableCoins = this.allCurrency;
		const toRemove = new Currency(currency).copperValue;
		if (toRemove > availableCoins.copperValue) return false;

		const { denominationRates } = CONFIG.A5E;

		const addResult = R.mapToObj(CURRENCY_DENOMINATIONS, (d) => [d, 0]);
		const removeResult = R.mapToObj(CURRENCY_DENOMINATIONS, (d) => [d, 0]);

		// Step 1: Remove exact without conversion
		for (const type of CURRENCY_DENOMINATIONS) {
			const toRemove = Math.min(currency[type] ?? 0, availableCoins[type]);
			removeResult[type] = toRemove;
			availableCoins[type] -= toRemove;
		}

		let valueToRemove = new Currency(removeResult).copperValue;
		if (valueToRemove && !byValue) return false;

		if (byValue && valueToRemove) {
			// Step 2: Remove by Conversion but not breaking
			for (const [type, rate] of R.entries(denominationRates).toReversed()) {
				const toRemove = Math.min(availableCoins[type], Math.floor(valueToRemove / rate));
				if (!toRemove) continue;

				removeResult[type] += toRemove;
				availableCoins[type] -= toRemove;
				valueToRemove -= toRemove * rate;
			}

			// Step 3: Select coins to remove from smallest to largest so we don't break a coin that is already removed
			for (const [type, rate] of R.entries(R.pick(denominationRates, ['cp', 'sp', 'ep', 'gp']))) {
				if (type !== 'ep' && (valueToRemove / rate) % 10 > availableCoins[type]) {
					const toRemove = (valueToRemove / rate) % 10;
					valueToRemove += (10 - toRemove) * rate;
					addResult[type] += 10;
					removeResult[type] += toRemove;
				} else if (type === 'ep') {
				} else {
					const toRemove = (valueToRemove / rate) % 10;
					valueToRemove -= toRemove * rate;
					const newValue = availableCoins[type] - toRemove;
					const extra = Math.min(valueToRemove / rate, Math.trunc(newValue / 10)) * 10;
					removeResult[type] += toRemove + extra;
					valueToRemove -= extra * rate;
				}
			}

			removeResult.pp += valueToRemove / 1000;

			// Step 4: Simplify
			for (const type of CURRENCY_DENOMINATIONS) {
				const min = Math.min(addResult[type], removeResult[type]);
				addResult[type] -= min;
				removeResult[type] -= min;
			}
		}

		await this.addCurrency(addResult);

		// Step 5: Resolve
		const updates = this.actor.createGroupUpdate();

		// Remove from actor first, then containers
		// TODO:

		return true;
	}

	/** Find a stackable item in the inventory */
	findStackableItem(
		item: Item.OfType<'object'>,
		{ containerId = null }: { containerId?: string | null } = {},
	): Item.OfType<'object'> | null {
		const testItem =
			item instanceof Item.implementation
				? item.clone()
				: (new Item.implementation(foundry.utils.deepClone(item)) as Item.OfType<'object'>);
		if (!testItem.isType('object')) return null;

		const candidates = this.filter(
			(i) =>
				(containerId ? i.system.containerId === containerId : !i.system.containerId) &&
				i.isStackableWith(item),
		);

		if (candidates.length > 1) {
			// Prefer stacking with unequipped items
			const notEquipped = candidates.filter((item) => [0, 1].includes(item.system.equippedState));
			return notEquipped.length > 0 ? notEquipped[0] : candidates[0];
		}

		return candidates.at(0) ?? null;
	}

	/** Add items to the inventory */
	async add(
		itemOrItems: Item.OfType<'object'> | Item.OfType<'object'>[],
		{ stack = true, render = true, container, keepId, ...options }: AddItemOptions = {},
	) {
		const items = (Array.isArray(itemOrItems) ? itemOrItems : [itemOrItems]).map((i) =>
			i instanceof Item.implementation
				? i.clone()
				: (new Item.implementation(foundry.utils.deepClone(i)) as Item.OfType<'object'>),
		);

		const itemCreates: any[] = [];
		const newQuantities: Record<string, number> = {};
		const containerId = container?.id ?? options.containerId ?? '';
		const resultIds: string[] = [];

		for (const item of items) {
			if (!item.isType('object')) continue;

			if (stack) {
				// @ts-expect-error
				const source = ('_source' in item ? item._source : item) as Item.OfType<'object'>;
				const stackableItem = this.findStackableItem(source, { containerId });
				if (stackableItem) {
					resultIds.push(stackableItem.id!);
					newQuantities[stackableItem.id!] ??= stackableItem.system.quantity;
					newQuantities[stackableItem.id!] += item.system.quantity;
					continue;
				}
			}

			const source = (item?.toObject() ??
				foundry.utils.deepClone(item)) as unknown as Item.OfType<'object'>;

			// Update id
			source._id = keepId ? (source._id ?? foundry.utils.randomID()) : foundry.utils.randomID();

			// Container Check?

			itemCreates.push(source);
			resultIds.push(source._id);
		}

		const itemUpdates = Object.entries(newQuantities).map(([id, quantity]) => ({
			_id: id,
			'system.quantity': quantity,
		}));

		await this.actor.applyGroupUpdate({ itemCreates, itemUpdates }, { render, keepId: true });

		return resultIds.map((id) => this.actor.inventory.get(id, { strict: true }));
	}
}

type AddItemOptions = {
	stack?: boolean;
	render?: boolean;
	container?: Item.OfType<'object'>;
	containerId?: string;
	keepId?: boolean;
};

export { ActorInventory };
