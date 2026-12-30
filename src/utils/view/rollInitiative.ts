import { pressedKeys } from '#stores/pressedKeysStore.svelte.ts';

import { getKeyPressAsOptions } from './getKeyPressAsOptions.ts';

/** Rolls an actor's initiative with the held modifier keys, joining the combat if needed. */
function rollInitiative(actor: any) {
	const rollOptions = getKeyPressAsOptions(pressedKeys, {
		reverseAlt: game.settings.get('a5e', 'reverseInitiativeAltBehavior') as boolean,
	});

	actor.rollInitiative({ createCombatants: true, initiativeOptions: { rollOptions } });
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { rollInitiative };
