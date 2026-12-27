/** Lists the conditions that get a tile, in A to Z order. Token markers are left out. */
function getConditionTiles(): Condition[] {
	return [...game.a5e.ConditionManager.conditions.values()]
		.filter(({ id }) => !id.startsWith('generic'))
		.sort((a, b) => _loc(a.name).localeCompare(_loc(b.name)));
}

function isConditionActive(actor: any, { _id, id }: Condition): boolean {
	return actor.effects.has(_id) || actor.statuses.has(id);
}

/** Counts the active tiles, plus active condition effects that have no tile. */
function countActiveConditions(actor: any): number {
	const tiles = getConditionTiles().filter((condition) => isConditionActive(actor, condition));

	const loose = [...actor.effects].filter(
		(effect: any) => effect.active && isLooseCondition(effect),
	);

	return tiles.length + loose.length;
}

/** Says whether an effect is a condition that no tile or token marker stands for. */
function isLooseCondition(effect: any): boolean {
	const manager = game.a5e.ConditionManager;

	return (
		effect.type === 'condition' &&
		![...effect.statuses].some((id: string) => manager.conditions.has(id))
	);
}

// ----------------------------------------------
// Types
// ----------------------------------------------

import type { Condition } from '#managers/ConditionManager.ts';

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { countActiveConditions, getConditionTiles, isConditionActive, isLooseCondition };
