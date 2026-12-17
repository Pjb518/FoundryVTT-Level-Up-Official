import { A5EBaseData } from './base.ts';

import fields = foundry.data.fields;

const onUseSchema = () => ({
	/** Also apply this effect to the actor using the action. */
	applyToSelf: new fields.BooleanField({
		required: true,
		nullable: false,
		initial: false,
	}),

	/** Selected by default when the action is used. */
	default: new fields.BooleanField({
		required: true,
		nullable: false,
		initial: true,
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
