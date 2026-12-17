import { A5EBaseData, derivedTrigger } from './base.ts';

import fields = foundry.data.fields;

/** Falls back to these when CONFIG isn't loaded, e.g. during pack migrations. */
const DEFAULT_REMOVE_ON_EVENTS = ['longRest', 'shortRest', 'combatEnd'];

const onUseSchema = () => ({
	applyTo: new fields.StringField({
		required: true,
		nullable: false,
		blank: false,
		choices: ['targets', 'self', 'both'],
		initial: 'targets',
	}),

	/** Ignores `sourceId` when `outcome` is `always`. */
	applyWhen: new fields.SchemaField({
		outcome: new fields.StringField({
			required: true,
			nullable: false,
			blank: false,
			choices: ['always', 'hit', 'miss', 'failedSave', 'successfulSave'],
			initial: 'always',
		}),
		sourceId: new fields.StringField({ required: true, nullable: true, initial: null }),
	}),

	/** Preselects the effect when the action is used. */
	default: new fields.BooleanField({
		required: true,
		nullable: false,
		initial: true,
	}),

	durationSource: new fields.StringField({
		required: true,
		nullable: false,
		blank: false,
		choices: ['effect', 'action'],
		initial: 'effect',
	}),

	endsWithConcentration: new fields.BooleanField({
		required: true,
		nullable: false,
		initial: false,
	}),

	removeOn: new fields.SetField(
		new fields.StringField({
			required: true,
			blank: false,
			choices: () =>
				Object.keys(globalThis.CONFIG?.A5E?.effectRemoveOnEvents ?? {}).length
					? Object.keys(CONFIG.A5E.effectRemoveOnEvents)
					: DEFAULT_REMOVE_ON_EVENTS,
		}),
		{ initial: ['longRest'] },
	),

	/** Removes the effect at 0 uses, with a null max meaning unlimited. */
	uses: new fields.SchemaField({
		value: new fields.NumberField({
			required: true,
			nullable: true,
			integer: true,
			min: 0,
			initial: null,
		}),
		max: new fields.NumberField({
			required: true,
			nullable: true,
			integer: true,
			min: 1,
			initial: null,
		}),
	}),
});

declare namespace A5EOnUseData {
	type Schema = A5EBaseData.Schema & ReturnType<typeof onUseSchema>;
	type BaseData = A5EBaseData.BaseData;
	type DerivedData = A5EBaseData.DerivedData;
}

class A5EOnUseData extends A5EBaseData<
	A5EOnUseData.Schema,
	A5EOnUseData.BaseData,
	A5EOnUseData.DerivedData
> {
	static override defineSchema(): A5EOnUseData.Schema {
		return {
			...super.defineSchema(),
			...onUseSchema(),
		};
	}

	/** Adds removal on each `removeOn` event. */
	override get allTriggers(): this['triggers'] {
		const derived = [...this.removeOn].map((event) =>
			derivedTrigger(`removeOn${event[0].toUpperCase()}${event.slice(1)}`, event, {
				type: 'removeEffect',
			}),
		);

		return [...this.triggers, ...derived] as this['triggers'];
	}
}

export { A5EOnUseData };
