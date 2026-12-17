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

/** Falls back to these when CONFIG isn't loaded, e.g. during pack migrations. */
const DEFAULT_TRIGGER_ACTIONS = ['tempHp', 'healing', 'damage', 'save', 'removeEffect'];

const triggerField = () =>
	new fields.SchemaField({
		_id: new fields.DocumentIdField({ required: true, initial: () => foundry.utils.randomID() }),
		event: new fields.StringField({
			required: true,
			nullable: false,
			blank: false,
			choices: ['turnStart', 'turnEnd'],
			initial: 'turnStart',
		}),

		/** Picks whose turn fires turn events. */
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
				choices: () =>
					Object.keys(globalThis.CONFIG?.A5E?.effectTriggerActions ?? {}).length
						? Object.keys(CONFIG.A5E.effectTriggerActions)
						: DEFAULT_TRIGGER_ACTIONS,
				initial: 'tempHp',
			}),

			formula: new fields.StringField({ required: true, nullable: false, initial: '' }),
			damageType: new fields.StringField({ required: true, nullable: true, initial: null }),
			ability: new fields.StringField({ required: true, nullable: false, initial: '' }),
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

/** Builds an unstored trigger from other fields. */
const derivedTrigger = (
	_id: string,
	event: string,
	action: { type: string; ability?: string; dc?: number | null },
) => ({
	_id,
	event,
	whose: 'self',
	action: {
		formula: '',
		damageType: null,
		ability: '',
		dc: null,
		dataTarget: 'source',
		...action,
	},
});

const baseSchema = () => ({
	changes: new fields.ArrayField(changeField()),
	grants: new fields.SchemaField({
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

	/** Stored triggers plus those derived from subtype fields. */
	get allTriggers(): this['triggers'] {
		return this.triggers;
	}

	getReplacementData(rollData: Record<string, unknown>): Record<string, unknown> {
		return rollData;
	}

	static #validateType(type: string): boolean {
		if (type.length < 3) throw new Error('must be at least three characters long');
		if (!/^custom\.-?\d+$/.test(type) && !type.split('.').every((s) => /^[a-z0-9]+$/i.test(s))) {
			throw new Error(
				'A change type must either be a sequence of dot-delimited, alpha-numeric substrings or of the form' +
					' "custom.{number}"',
			);
		}
		return true;
	}
}

export { A5EBaseData, changeField, derivedTrigger, triggerField };
