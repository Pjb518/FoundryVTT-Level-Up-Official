import { A5EBaseData, changeField } from './base.ts';

import fields = foundry.data.fields;

const conditionSchema = () => ({
	removeOnDamage: new fields.BooleanField({ required: true, nullable: false, initial: false }),
	save: new fields.SchemaField({
		ability: new fields.StringField({ required: true, nullable: false, initial: '' }),
		dc: new fields.NumberField({
			required: true,
			nullable: true,
			integer: true,
			min: 1,
			initial: null,
		}),
		timing: new fields.StringField({
			required: true,
			nullable: false,
			blank: false,
			choices: ['startOfTurn', 'endOfTurn'],
			initial: 'endOfTurn',
		}),
	}),

	level: new fields.SchemaField({
		value: new fields.NumberField({
			required: true,
			nullable: false,
			integer: true,
			min: 1,
			initial: 1,
		}),
		/** null means the level has no cap. */
		max: new fields.NumberField({
			required: true,
			nullable: true,
			integer: true,
			min: 1,
			initial: null,
		}),
		levelChanges: new fields.TypedObjectField(new fields.ArrayField(changeField()), {
			validateKey: (key: string) => Number.isInteger(Number(key)) && Number(key) >= 1,
		}),
		/**
		 * - none: the condition has no levels.
		 * - additive: apply the changes of every level up to and including the current one.
		 * - override: apply only the changes of the highest defined level at or below the current one.
		 */
		levelType: new fields.StringField({
			required: true,
			nullable: false,
			blank: false,
			choices: ['none', 'additive', 'override'],
			initial: 'none',
		}),
	}),
});

declare namespace A5EConditionData {
	type Schema = A5EBaseData.Schema & ReturnType<typeof conditionSchema>;
	type BaseData = A5EBaseData.BaseData;
	type DerivedData = A5EBaseData.DerivedData;
}

/** Effects created from status effects / conditions. */
class A5EConditionData extends A5EBaseData<
	A5EConditionData.Schema,
	A5EConditionData.BaseData,
	A5EConditionData.DerivedData
> {
	static override defineSchema(): A5EConditionData.Schema {
		return {
			...super.defineSchema(),
			...conditionSchema(),
		};
	}

	static override validateJoint(data: any): void {
		const { value, max } = data?.level ?? {};
		if (max != null && value > max) {
			throw new Error(`level.value (${value}) cannot exceed level.max (${max})`);
		}
	}

	get hasLevels(): boolean {
		return this.level.levelType !== 'none';
	}

	/** Stored changes plus the changes granted by the current level. */
	override getChanges(): this['changes'] {
		if (!this.hasLevels) return this.changes;

		const { value, levelType, levelChanges } = this.level;
		const levels = Object.keys(levelChanges)
			.map(Number)
			.filter((lvl) => lvl <= value)
			.sort((a, b) => a - b);

		if (!levels.length) return this.changes;

		const applicable = levelType === 'additive' ? levels : [levels.at(-1) as number];
		const fromLevels = applicable.flatMap((lvl) => levelChanges[lvl] ?? []);

		return [...this.changes, ...fromLevels] as this['changes'];
	}

	/** Exposes the current level to change formulas as @conditionLevel. */
	override getReplacementData(rollData: Record<string, unknown>): Record<string, unknown> {
		if (!this.hasLevels) return rollData;

		return { ...rollData, conditionLevel: this.level.value };
	}
}

export { A5EConditionData };
