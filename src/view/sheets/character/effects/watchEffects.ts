import { createSubscriber } from 'svelte/reactivity';

/** Reads effects again when they, their items or the time changes. */
const watchEffects = createSubscriber((update) => {
	const hooks = [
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
	] as const;
	const ids = hooks.map((hook) => [hook, Hooks.on(hook, () => update())] as const);

	return () => {
		for (const [hook, id] of ids) Hooks.off(hook, id);
	};
});

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { watchEffects };
