import { createSubscriber } from 'svelte/reactivity';

/** Finds the started combat the actor is in, and reads it again when a combat changes. */
function getFightId(actor: any): string | null {
	subscribe();

	const fight = game.combats?.find(
		(combat: any) =>
			combat.started &&
			// Compares the actor itself, so an unlinked token's fight stays with its token.
			combat.combatants.some((combatant: any) => combatant.actor?.uuid === actor.uuid),
	);

	return fight?.id ?? null;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
const subscribe = createSubscriber((update) => {
	const hooks = [
		'createCombat',
		'updateCombat',
		'deleteCombat',
		'createCombatant',
		'updateCombatant',
		'deleteCombatant',
	] as const;
	const ids = hooks.map((hook) => [hook, Hooks.on(hook, () => update())] as const);

	return () => {
		for (const [hook, id] of ids) Hooks.off(hook, id);
	};
});

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getFightId };
