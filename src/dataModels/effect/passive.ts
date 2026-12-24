import { A5EBaseData } from './base.ts';

import fields = foundry.data.fields;

const passiveSchema = () => ({
	/**
	 * When the effect is on, based on the item's state. Only `object` items have an equip and
	 * attunement state; on any other item the effect is always on.
	 * - `always`: whenever the item is owned.
	 * - `carried`: while the item is carried or equipped.
	 * - `equipped`: while the item is equipped.
	 * - `attuned`: while the item is equipped and attuned.
	 */
	activeWhen: new fields.StringField({
		required: true,
		nullable: false,
		blank: false,
		choices: ['always', 'carried', 'equipped', 'attuned'],
		initial: 'equipped',
	}),

	/** The effect stays suppressed until the actor (or the item's class) reaches this level. */
	minLevel: new fields.SchemaField({
		value: new fields.NumberField({
			required: true,
			nullable: true,
			integer: true,
			min: 1,
			initial: null,
		}),
		source: new fields.StringField({
			required: true,
			nullable: false,
			blank: false,
			choices: ['character', 'class'],
			initial: 'character',
		}),
	}),
});

declare namespace A5EPassiveData {
	type Schema = A5EBaseData.Schema & ReturnType<typeof passiveSchema>;
	type BaseData = A5EBaseData.BaseData;
	type DerivedData = A5EBaseData.DerivedData;
}

/**
 * Always-on effects that live on an item and apply to the item's owner automatically.
 * `activeWhen` and `minLevel` decide when the effect is suppressed.
 */
class A5EPassiveData extends A5EBaseData<
	A5EPassiveData.Schema,
	A5EPassiveData.BaseData,
	A5EPassiveData.DerivedData
> {
	static override defineSchema(): A5EPassiveData.Schema {
		return {
			...super.defineSchema(),
			...passiveSchema(),
		};
	}

	/** The item this effect lives on. */
	get item(): Item.Implementation | null {
		const parent = this.parent?.parent;
		return parent instanceof Item ? (parent as Item.Implementation) : null;
	}

	/** Whether the item's equip / attunement state allows the effect. */
	get meetsItemState(): boolean {
		const { item } = this;
		if (item?.type !== 'object') return true;

		const { EQUIPPED_STATES } = CONFIG.A5E;
		const { equippedState, attuned } = item.system as any;

		switch (this.activeWhen) {
			case 'always':
				return true;
			case 'carried':
				return equippedState >= EQUIPPED_STATES.CARRIED;
			case 'attuned':
				return equippedState === EQUIPPED_STATES.EQUIPPED && !!attuned;
			default:
				return equippedState === EQUIPPED_STATES.EQUIPPED;
		}
	}

	/** Whether the owning actor has reached `minLevel`. */
	get meetsLevel(): boolean {
		const required = this.minLevel.value;
		if (!required) return true;

		const actor = this.item?.parent as any;
		if (!actor) return true;

		const levels = actor.levels ?? { character: actor.system?.details?.level ?? 0, classes: {} };
		if (this.minLevel.source === 'class') {
			const classSlug = (this.item?.system as any)?.class;
			if (classSlug) return (levels.classes?.[classSlug] ?? 0) >= required;
		}

		return (levels.character ?? 0) >= required;
	}

	/** Read by core `ActiveEffect#isSuppressed`. */
	get isSuppressed(): boolean {
		if (!this.meetsItemState || !this.meetsLevel) return true;
		return !!this.parent?.duration?.expired;
	}

	/** Exposes the parent item's roll data to change formulas as `@item`. */
	override getReplacementData(rollData: Record<string, unknown>): Record<string, unknown> {
		const { item } = this;
		if (!item) return rollData;
		return { ...rollData, item: item.getRollData() };
	}

	protected override async _preCreate(
		data: any,
		options: any,
		user: User.Stored,
	): Promise<boolean | undefined> {
		if ((await super._preCreate(data, options, user)) === false) return false;

		if (!this.item) {
			ui.notifications?.error('A5E.effects.passiveRequiresItem', { localize: true });
			return false;
		}

		// Passive effects always apply to the item's owner.
		this.parent.updateSource({ transfer: true });
	}
}

export { A5EPassiveData };
