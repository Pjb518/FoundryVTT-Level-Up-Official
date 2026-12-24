import { migrationData } from '../common.ts';

import fields = foundry.data.fields;

const changeField = () =>
	new fields.SchemaField({
		key: new fields.StringField({ required: true }),
		// We can use this to get our custom types in
		type: new fields.StringField({
			required: true,
			blank: false,
			initial: 'add',
		}),
		value: new fields.AnyField({
			required: true,
			nullable: true,
			serializable: true,
			initial: '',
		}),
		phase: new fields.StringField({
			required: true,
			blank: false,
			initial: 'initial',
		}),
		priority: new fields.NumberField(),
		dataTarget: new fields.StringField({
			required: true,
			nullable: false,
			blank: false,
			choices: ['self', 'source'],
			initial: 'source',
		}),
	});

/** Reads choices from CONFIG.A5E lazily */
const configKeys = (key: string) => () => Object.keys(CONFIG.A5E[key] ?? {});

const triggerField = () =>
	new fields.SchemaField({
		_id: new fields.DocumentIdField({ required: true, initial: () => foundry.utils.randomID() }),
		event: new fields.StringField({
			required: true,
			nullable: false,
			blank: false,
			choices: configKeys('effectTriggerEvents'),
			initial: 'turnStart',
		}),

		/** Picks whose turn fires turn events. Other events ignore it. */
		whose: new fields.StringField({
			required: true,
			nullable: false,
			blank: false,
			choices: ['self', 'source'],
			initial: 'self',
		}),

		action: new fields.SchemaField({
			type: new fields.StringField({
				required: true,
				nullable: false,
				blank: false,
				choices: configKeys('effectTriggerActions'),
				initial: 'tempHp',
			}),

			formula: new fields.StringField({ required: true, nullable: false, initial: '' }),
			damageType: new fields.StringField({ required: true, nullable: true, initial: null }),
			ability: new fields.StringField({ required: true, nullable: false, initial: '' }),
			condition: new fields.StringField({ required: true, nullable: false, initial: '' }),
			macro: new fields.DocumentUUIDField({ type: 'Macro', nullable: true, initial: null }),
			dc: new fields.NumberField({
				required: true,
				nullable: true,
				integer: true,
				min: 1,
				initial: null,
			}),

			dataTarget: new fields.StringField({
				required: true,
				nullable: false,
				blank: false,
				choices: ['self', 'source'],
				initial: 'source',
			}),
		}),
	});

const baseSchema = () => ({
	changes: new fields.ArrayField(changeField()),
	riders: new fields.SchemaField({
		conditions: new fields.SetField(new fields.StringField({ required: true, blank: false })),
		effects: new fields.SetField(
			new fields.DocumentUUIDField({ type: 'ActiveEffect', nullable: false }),
		),
		items: new fields.SetField(new fields.DocumentUUIDField({ type: 'Item', nullable: false })),
	}),
	origin: new fields.SchemaField({
		actor: new fields.DocumentUUIDField({ type: 'Actor', nullable: true, initial: null }),
		item: new fields.DocumentUUIDField({ type: 'Item', nullable: true, initial: null }),
		action: new fields.StringField({ required: true, nullable: true, initial: null }),
		effect: new fields.DocumentUUIDField({ type: 'ActiveEffect', nullable: true, initial: null }),
		message: new fields.DocumentUUIDField({ type: 'ChatMessage', nullable: true, initial: null }),
		behavior: new fields.DocumentUUIDField({
			type: 'RegionBehavior',
			nullable: true,
			initial: null,
		}),
	}),
	triggers: new fields.ArrayField(triggerField()),
});

declare namespace A5EBaseData {
	type Schema = DataSchema & ReturnType<typeof baseSchema> & ReturnType<typeof migrationData>;
	type BaseData = Record<string, unknown>;
	type DerivedData = Record<string, unknown>;
}

class A5EBaseData<
	Schema extends A5EBaseData.Schema = A5EBaseData.Schema,
	BaseData extends A5EBaseData.BaseData = A5EBaseData.BaseData,
	DerivedData extends A5EBaseData.DerivedData = A5EBaseData.DerivedData,
> extends foundry.abstract.TypeDataModel<
	Schema,
	ActiveEffect.Implementation,
	BaseData,
	DerivedData
> {
	static override defineSchema(): A5EBaseData.Schema {
		return {
			...baseSchema(),
			...migrationData(),
		};
	}

	/** Returns stored changes, which subtypes extend. */
	getChanges(): this['changes'] {
		return this.changes;
	}

	getReplacementData(rollData: Record<string, unknown>): Record<string, unknown> {
		return rollData;
	}

	protected override async _preCreate(
		data: any,
		options: any,
		user: User.Stored,
	): Promise<boolean | undefined> {
		if ((await super._preCreate(data, options, user)) === false) return false;

		this.resolveSourceChanges();
	}

	protected override _onCreate(data: any, options: any, userId: string) {
		super._onCreate(data, options, userId);
		if (game.user?.id === userId) this.#applyRiders(options);
	}

	protected override _onDelete(options: any, userId: string) {
		super._onDelete(options, userId);

		// Queues removal, since effects deleted together can share a rider
		if (game.user?.id === userId)
			this.#getRiderTarget()?.riderQueue.add(() => this.#removeRiders());
	}

	/** Returns the actor that receives riders, or null when this effect can't have them */
	#getRiderTarget(): Actor.Implementation | null {
		const actor = this.parent.parent;
		if (!(actor instanceof Actor) || this.parent.type === 'passive') return null;

		return actor as Actor.Implementation;
	}

	/** Creates rider conditions, effects and items on the owning actor */
	async #applyRiders(options: any) {
		const actor = this.#getRiderTarget();
		if (!actor) return;

		// Stops effects that ride each other from looping
		const depth = (options?.a5eRiderDepth ?? 0) + 1;
		if (depth > 5) return;

		// Uses ids, which survive imports and copies
		const hostId = this.parent.id as string;
		const origin = { ...this.origin, effect: this.parent.uuid as string };
		const { conditions, effects, items } = this.riders;

		for (const statusId of conditions) {
			await actor.riderQueue.add(() => this.#addRiderCondition(actor, statusId, origin, hostId));
		}

		const effectData: any[] = [];

		for (const uuid of effects) {
			const effect = await fromUuid(uuid);

			if (!(effect instanceof ActiveEffect)) {
				ui.notifications?.warn(`Rider effect "${uuid}" could not be found.`);
				continue;
			}

			if (effect.type === 'passive') {
				ui.notifications?.warn(`Passive effect "${effect.name}" can't be a rider.`);
				continue;
			}

			const data = effect.toObject() as any;
			delete data._id;
			data.system.origin = origin;
			foundry.utils.setProperty(data, 'flags.a5e.riderOf', [hostId]);

			effectData.push(data);
		}

		if (effectData.length) {
			await actor.createEmbeddedDocuments('ActiveEffect', effectData, {
				a5eRiderDepth: depth,
			} as any);
		}

		const itemData: any[] = [];

		for (const uuid of items) {
			const item = await fromUuid(uuid);

			if (!(item instanceof Item)) {
				ui.notifications?.warn(`Rider item "${uuid}" could not be found.`);
				continue;
			}

			const data = game.items!.fromCompendium(item as any) as any;
			foundry.utils.setProperty(data, 'flags.a5e.riderOf', [hostId]);

			itemData.push(data);
		}

		if (itemData.length) await actor.createEmbeddedDocuments('Item', itemData);
	}

	/**
	 * Adds a rider condition, sharing it with other effects that carry it.
	 */
	async #addRiderCondition(
		actor: Actor.Implementation,
		statusId: string,
		origin: Record<string, unknown>,
		hostId: string,
	) {
		const manager = game.a5e.ConditionManager;
		const condition = manager.conditions.get(statusId);

		if (!condition) {
			ui.notifications?.warn(`Rider condition "${statusId}" could not be found.`);
			return;
		}

		const leveled = manager.isLeveled(statusId);
		const existing = actor.effects.get(condition._id);

		if (!existing) {
			const updates = { 'system.origin': origin, 'flags.a5e.riderOf': [hostId] };

			if (leveled) await (actor as any).changeConditionLevel(statusId, 1, { updates });
			else await (actor as any).toggleStatusEffect(statusId, { active: true, updates });

			return;
		}

		const hosts = A5EBaseData.#getHosts(existing);

		// Conditions applied directly stay untouched, unless they stack
		if (!leveled && !hosts.length) return;

		if (leveled && !(await (actor as any).changeConditionLevel(statusId, 1))) return;

		await A5EBaseData.#setHosts(actor.effects.get(condition._id), [...new Set([...hosts, hostId])]);
	}

	/** Removes this effect from its riders, deleting those no other effect carries */
	async #removeRiders() {
		const actor = this.#getRiderTarget();
		if (!actor) return;

		const hostId = this.parent.id as string;
		const isRider = (doc: any) => A5EBaseData.#getHosts(doc).includes(hostId);

		const effectIds: string[] = [];

		for (const effect of actor.effects.filter(isRider)) {
			const remaining = A5EBaseData.#getHosts(effect).filter((id) => id !== hostId);
			const status = effect.statuses.first();

			if (effect.type === 'condition' && (effect.system as any).hasLevels && status) {
				await (actor as any).changeConditionLevel(status, -1);
				await A5EBaseData.#setHosts(actor.effects.get(effect.id!), remaining);
			} else if (remaining.length) {
				await A5EBaseData.#setHosts(effect, remaining);
			} else {
				effectIds.push(effect.id!);
			}
		}

		if (effectIds.length) await actor.deleteEmbeddedDocuments('ActiveEffect', effectIds);

		const itemIds = actor.items.filter(isRider).map((item) => item.id!);
		if (itemIds.length) await actor.deleteEmbeddedDocuments('Item', itemIds);
	}

	/** Bakes source actor data into source changes when applied by another actor */
	resolveSourceChanges() {
		const target = this.parent.parent;
		const sourceUuid = this.origin.actor;
		if (!(target instanceof Actor) || !sourceUuid || sourceUuid === target.uuid) return;

		const source = fromUuidSync<Actor.Implementation>(sourceUuid);
		if (typeof source?.getRollData !== 'function') return;

		this._resolveSourceData(source.getRollData());
	}

	/** Resolves source formulas in the stored data, which subtypes extend. */
	protected _resolveSourceData(rollData: Record<string, unknown>) {
		const changes = this._resolveChanges(this.changes, rollData);
		if (changes) this.parent.updateSource({ system: { changes } } as any);
	}

	/** Returns changes with source formulas resolved, or null when none needed it. */
	protected _resolveChanges<T extends { value?: unknown; dataTarget?: string }>(
		changes: T[],
		rollData: Record<string, unknown>,
	): T[] | null {
		let resolved = false;

		const result = changes.map((change) => {
			const { value } = change;
			if (change.dataTarget !== 'source' || typeof value !== 'string' || !value.includes('@')) {
				return change;
			}

			resolved = true;
			return { ...change, value: Roll.replaceFormulaData(value, rollData) };
		});

		return resolved ? result : null;
	}

	/** Reads the ids of the effects a document rides on. */
	static #getHosts(doc: any): string[] {
		return doc.getFlag('a5e', 'riderOf') ?? [];
	}

	/** Writes the ids of the effects a document rides on. */
	static async #setHosts(doc: any, hosts: string[]) {
		await doc?.update({ 'flags.a5e.riderOf': hosts });
	}
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { A5EBaseData, changeField, configKeys, triggerField };
