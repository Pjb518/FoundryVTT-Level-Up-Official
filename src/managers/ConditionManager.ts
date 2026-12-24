import isConditionImmune from '#utils/isConditionImmune.ts';

class ConditionManager {
	#conditions = new Map<string, Condition>();

	#ready = false;

	// Setup

	/** Builds the condition map from the bundled definitions. */
	init() {
		const customIcons = game.settings.get('a5e', 'customConditionIcons') ?? {};

		const sources = foundry.utils.deepClone(CONDITION_SOURCES) as ConditionSource[];

		for (const source of sources) {
			const id = source.statuses[0];
			const condition: Condition = { ...source, id };

			if (customIcons[id]) condition.img = customIcons[id];

			this.#conditions.set(id, condition);
		}

		this.#applyFatigueReplacement();
		this.#ready = true;
	}

	/** Serves exhaustion under the fatigue status id and drops strife when replacing. */
	#applyFatigueReplacement() {
		const exhaustion = this.#conditions.get('exhaustion');
		const fatigue = this.#conditions.get('fatigue');
		this.#conditions.delete('exhaustion');

		if (!game.settings.get('a5e', 'replaceFatigueAndStrife')) return;
		if (!exhaustion || !fatigue) return;

		this.#conditions.delete('strife');

		this.#conditions.set('fatigue', {
			...exhaustion,
			_id: fatigue._id,
			id: 'fatigue',
			img: fatigue.img,
			statuses: ['fatigue'],
		});
	}

	/** Replaces the core status effects with the conditions, sorted by name. */
	configureStatusEffects() {
		if (!this.#ready) throw new Error('Conditions are not ready yet.');

		const statusEffects = [...this.#conditions.values()].sort((a, b) =>
			a.name.localeCompare(b.name),
		);

		CONFIG.statusEffects.length = 0;
		CONFIG.statusEffects.push(...(statusEffects as any[]));
	}

	// Getters

	/** The live condition map keyed by status id. */
	get conditions() {
		return this.#conditions;
	}

	/** Returns a copy of the condition so callers can't change the shared definition. */
	get(conditionId: string): Condition | undefined {
		const condition = this.#conditions.get(conditionId);
		return condition ? foundry.utils.deepClone(condition) : undefined;
	}

	/** Whether the condition has levels. */
	isLeveled(conditionId: string): boolean {
		const level = this.#conditions.get(conditionId)?.system.level;
		return !!level && level.levelType !== 'none';
	}

	/** Returns the highest level of a condition, or null when uncapped or unleveled. */
	getMaxLevel(conditionId: string): number | null {
		return this.#conditions.get(conditionId)?.system.level?.max ?? null;
	}

	/** Maps condition ids to their display names, sorted by name. */
	getNames(): Record<string, string> {
		const sorted = [...this.#conditions.values()].sort((a, b) =>
			a.name.localeCompare(b.name, undefined, { numeric: true }),
		);

		return Object.fromEntries(sorted.map((c) => [c.id, c.name]));
	}

	/** Checks whether the actor is immune to gaining the condition */
	isImmune(actor: Actor, conditionId: string): boolean {
		const traits = (actor as any).system?.traits ?? {};
		const coveredBy = this.#conditions.get(conditionId)?.system.coveredBy;

		return isConditionImmune(conditionId, traits, coveredBy);
	}

	/** Warns and returns true when immunity blocks the condition. */
	blockIfImmune(actor: Actor, conditionId: string): boolean {
		if (!this.isImmune(actor, conditionId)) return false;

		const condition = _loc(this.#conditions.get(conditionId)?.name ?? conditionId);
		ui.notifications?.warn(_loc('A5E.effects.conditionImmune', { actor: actor.name, condition }));

		return true;
	}

	/** Returns the effect an actor has for a condition, if any. */
	getActorEffect(actor: Actor, id: string) {
		const condition = this.#conditions.get(id);
		return condition ? actor.effects.get(condition._id) : undefined;
	}

	/** Returns the condition effects on an actor. */
	getActorConditions(actor: Actor) {
		return [...actor.effects].filter((e) => e.type === 'condition');
	}
}

// Types

type ConditionSource = ActiveEffect.CreateData & {
	_id: string;
	name: string;
	img: string;
	statuses: string[];
	system: Record<string, any>;
};

type Condition = ConditionSource & { id: string };

export type { Condition, ConditionSource };

// Exports

export { ConditionManager };
