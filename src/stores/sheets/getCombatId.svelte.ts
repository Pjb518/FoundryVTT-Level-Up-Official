import { subscribeToHooks } from '#utils/subscribeToHooks.ts';

/** Finds the started combat the actor is in, and reads it again when a combat changes. */
function getCombatId(actor: any): string | null {
	subscribe();

	const started = game.combats?.find(
		(combat: any) =>
			combat.started &&
			// Compares the actor itself, so an unlinked token's combat stays with its token.
			combat.combatants.some((combatant: any) => combatant.actor?.uuid === actor.uuid),
	);

	return started?.id ?? null;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
const subscribe = subscribeToHooks([
	'createCombat',
	'updateCombat',
	'deleteCombat',
	'createCombatant',
	'updateCombatant',
	'deleteCombatant',
]);

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getCombatId };
