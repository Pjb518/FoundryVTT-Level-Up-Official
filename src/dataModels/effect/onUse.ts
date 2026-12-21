import { A5EBaseData, triggerField } from './base.ts';

import fields = foundry.data.fields;

const onUseSchema = () => ({
	/** Removes the effect on a long rest by default. */
	triggers: new fields.ArrayField(triggerField(), {
		initial: () => [triggerField().clean({ event: 'longRest', action: { type: 'removeEffect' } })],
	}) as unknown as A5EBaseData.Schema['triggers'],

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

	protected override _onUpdate(changed: any, options: any, userId: string) {
		super._onUpdate(changed, options, userId);
		if (game.user?.id !== userId || !(this.parent.parent instanceof Actor)) return;

		const { value, max } = this.uses;
		if (max != null && value != null && value <= 0) this.parent.delete();
	}
}

export { A5EOnUseData };
