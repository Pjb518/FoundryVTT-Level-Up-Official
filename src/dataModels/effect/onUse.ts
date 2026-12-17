import { A5EBaseData } from './base.ts';

import fields = foundry.data.fields;

const onUseSchema = () => ({
	/** Who the effect is applied to when the action is used. */
	applyTo: new fields.StringField({
		required: true,
		nullable: false,
		blank: false,
		choices: ['targets', 'self', 'both'],
		initial: 'targets',
	}),

	/**
	 * Only apply the effect on a particular result of one of the action's rolls or prompts.
	 * `sourceId` is the id of that roll or prompt; it is ignored when `outcome` is `always`.
	 */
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

	/** Selected by default when the action is used. */
	default: new fields.BooleanField({
		required: true,
		nullable: false,
		initial: true,
	}),

	/** Use the effect's own duration, or take it from the action. */
	durationSource: new fields.StringField({
		required: true,
		nullable: false,
		blank: false,
		choices: ['effect', 'action'],
		initial: 'effect',
	}),

	/** Remove the effect when its origin stops concentrating. */
	endsWithConcentration: new fields.BooleanField({
		required: true,
		nullable: false,
		initial: false,
	}),

	/** Events that remove the effect. */
	removeOn: new fields.SetField(
		new fields.StringField({
			required: true,
			blank: false,
			choices: ['longRest', 'shortRest', 'endOfCombat'],
		}),
		{ initial: ['longRest'] },
	),

	/** Limited uses; the effect is removed when `value` reaches 0. `null` max means unlimited. */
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

/** Effects applied when an action is used. */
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
}

export { A5EOnUseData };
