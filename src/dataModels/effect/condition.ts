import { A5EBaseData, changeField } from './base.ts';

import fields = foundry.data.fields;

const conditionSchema = () => ({
	/** Lists other immunities that also cover this condition */
	coveredBy: new fields.SchemaField({
		conditions: new fields.SetField(new fields.StringField({ required: true, blank: false })),
		damageTypes: new fields.SetField(new fields.StringField({ required: true, blank: false })),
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

	protected override _onCreate(data: any, options: any, userId: string) {
		super._onCreate(data, options, userId);

		if (game.user?.id === userId) this.#addProne();
	}

	/** Knocks an unconscious creature prone, which outlasts the unconsciousness */
	async #addProne() {
		const effect = this.parent as ActiveEffect.Implementation;
		const actor = effect.parent as any;

		if (!(actor instanceof Actor) || !effect.statuses.has('unconscious')) return;
		if (actor.statuses.has('prone')) return;

		// Checks first, so immunity doesn't raise a warning
		if (game.a5e.ConditionManager.isImmune(actor as any, 'prone')) return;

		await actor.toggleStatusEffect('prone', { active: true });
	}

	/** Stops level increases while the actor is immune. */
	protected override async _preUpdate(
		changes: any,
		options: any,
		user: User.Stored,
	): Promise<boolean | undefined> {
		if ((await super._preUpdate(changes, options, user)) === false) return false;

		const effect = this.parent as ActiveEffect.Implementation;
		const actor = effect.parent;
		const conditionId = effect.statuses.first();
		if (!(actor instanceof Actor) || !conditionId) return;
		if (!(changes.system?.level?.value > this.level.value)) return;

		if (game.a5e.ConditionManager.blockIfImmune(actor as any, conditionId)) return false;
	}

	get hasLevels(): boolean {
		return this.level.levelType !== 'none';
	}

	/** Sets the level of an effect. */
	async setLevel(level: number, updates: Record<string, unknown> = {}) {
		const effect = this.parent as ActiveEffect.Implementation;
		const { max } = this.level;
		const next = Math.min(Math.floor(level), max ?? Infinity);

		if (next <= 0) {
			await effect.delete();
			return false;
		}

		if (next === this.level.value && !Object.keys(updates).length) return effect;

		return effect.update({ ...updates, 'system.level.value': next } as any);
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

	/** Resolves source formulas in the level changes as well. */
	protected override _resolveSourceData(rollData: Record<string, unknown>) {
		super._resolveSourceData(rollData);

		let resolved = false;

		const levelChanges = Object.fromEntries(
			Object.entries(this.level.levelChanges).map(([level, changes]) => {
				const next = this._resolveChanges(changes as any[], rollData);

				if (next) resolved = true;
				return [level, next ?? changes];
			}),
		);

		if (resolved) this.parent.updateSource({ system: { level: { levelChanges } } } as any);
	}

	/** Exposes the current level to change formulas as @conditionLevel. */
	override getReplacementData(rollData: Record<string, unknown>): Record<string, unknown> {
		if (!this.hasLevels) return rollData;

		return { ...rollData, conditionLevel: this.level.value };
	}
}

export { A5EConditionData };
