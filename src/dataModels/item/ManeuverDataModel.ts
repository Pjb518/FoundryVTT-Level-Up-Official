import { A5EBaseItemData } from './base.ts';
import type { ActionsData, UsesData } from './common.ts';
import { actions, uses } from './common.ts';

import fields = foundry.data.fields;

const schema = {
	concentration: new fields.BooleanField({ required: true, initial: false }),
	degree: new fields.NumberField({
		required: true,
		nullable: false,
		initial: 0,
		integer: true,
		min: 0,
	}),
	exertionCost: new fields.NumberField({
		required: true,
		initial: 0,
		integer: true,
		min: 0,
	}),
	isStance: new fields.BooleanField({ required: true, initial: false }),
	/** Keeps the cost from before a grant lowered it, so both can be shown. */
	originalExertionCost: new fields.NumberField({
		required: true,
		nullable: true,
		initial: null,
		integer: true,
		min: 0,
	}),
	prerequisite: new fields.StringField({ required: true, initial: '' }),
	requiresBloodied: new fields.BooleanField({ required: true, initial: false }),
	tradition: new fields.StringField({ required: true, initial: '' }),
};

declare namespace A5EManeuverData {
	type Schema = A5EBaseItemData.Schema & ActionsData & UsesData & typeof schema;
	type BaseData = A5EBaseItemData.BaseData;
	type DerivedData = A5EBaseItemData.DerivedData;
}

class A5EManeuverData extends A5EBaseItemData<
	A5EManeuverData.Schema,
	A5EManeuverData.BaseData,
	A5EManeuverData.DerivedData
> {
	/** @inheritDoc */
	static override defineSchema(): A5EManeuverData.Schema {
		// @ts-expect-error
		return {
			...super.defineSchema(),
			...actions(),
			...uses(),
			...schema,
		};
	}
}

// eslint-disable-next-line import/prefer-default-export
export { A5EManeuverData };
