import { migrationData } from '../common.ts';

import fields = foundry.data.fields;

/** Schema for a single effect change. Shared by `changes` and anything that stores change lists. */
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
			choices: ['origin', 'target'],
			initial: 'origin',
		}),
	});

const baseSchema = () => ({
	applyToSelf: new fields.BooleanField({
		required: true,
		nullable: false,
		initial: false,
	}),
	changes: new fields.ArrayField(changeField()),
	default: new fields.BooleanField({
		required: true,
		nullable: false,
		initial: true,
	}),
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

	/** The changes this effect applies. Subtypes may add derived changes on top of the stored ones. */
	getChanges(): this['changes'] {
		return this.changes;
	}

	/** Data used to resolve `@` references in this effect's change values. */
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

export { A5EBaseData, changeField };
