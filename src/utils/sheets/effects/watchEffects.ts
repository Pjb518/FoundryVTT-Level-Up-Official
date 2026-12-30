import { subscribeToHooks } from '#utils/subscribeToHooks.ts';

/** Reads effects again when they, their items or the time changes. */
const watchEffects = subscribeToHooks([
	'createActiveEffect',
	'updateActiveEffect',
	'deleteActiveEffect',
	'createItem',
	'updateItem',
	'deleteItem',
	'updateActor',
	'updateWorldTime',
	'createCombat',
	'updateCombat',
	'deleteCombat',
]);

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { watchEffects };
