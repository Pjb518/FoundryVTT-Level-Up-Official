import { A5EBaseData } from './base.ts';

declare namespace A5EPassiveData {
	type Schema = A5EBaseData.Schema;
	type BaseData = A5EBaseData.BaseData;
	type DerivedData = A5EBaseData.DerivedData;
}

/**
 * Always-on effects that live on an item and apply to the item's owner automatically.
 * Effects on an `object` item are suppressed while it is not equipped.
 */
class A5EPassiveData extends A5EBaseData<
	A5EPassiveData.Schema,
	A5EPassiveData.BaseData,
	A5EPassiveData.DerivedData
> {
	static override defineSchema(): A5EPassiveData.Schema {
		return {
			...super.defineSchema(),
		};
	}

	/** The item this effect lives on. */
	get item(): Item.Implementation | null {
		const parent = this.parent?.parent;
		return parent instanceof Item ? (parent as Item.Implementation) : null;
	}

	/** Read by core `ActiveEffect#isSuppressed`. */
	get isSuppressed(): boolean {
		const { item } = this;
		if (item?.type === 'object') {
			if (item.system.equippedState !== CONFIG.A5E.EQUIPPED_STATES.EQUIPPED) return true;
		}

		return !!this.parent?.duration?.expired;
	}

	protected override async _preCreate(
		...args: Parameters<A5EBaseData['_preCreate']>
	): Promise<boolean | undefined> {
		if ((await super._preCreate(...args)) === false) return false;

		if (!this.item) {
			ui.notifications?.error('A5E.effects.passiveRequiresItem', { localize: true });
			return false;
		}

		// Passive effects always apply to the item's owner.
		this.parent.updateSource({ transfer: true });
	}
}

export { A5EPassiveData };
