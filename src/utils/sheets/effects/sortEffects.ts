/** Saves the order of effects, which may live on the actor or on its items. */
async function saveEffectOrder(updates: { effect: any; sort: number }[]) {
	const parents = new Map<any, { _id: string; sort: number }[]>();

	for (const { effect, sort } of updates) {
		const list = parents.get(effect.parent) ?? [];
		parents.set(effect.parent, [...list, { _id: effect.id, sort }]);
	}

	await Promise.all(
		[...parents].map(([parent, data]) => parent.updateEmbeddedDocuments('ActiveEffect', data)),
	);
}

/** Moves an effect before or after another in the same group, from a drop on its row. */
async function reorderEffect(effect: any, target: any, siblings: any[], sortBefore: boolean) {
	if (effect === target) return;

	const moved = foundry.utils.performIntegerSort(effect, {
		target,
		siblings: siblings.filter((sibling) => sibling !== effect),
		sortBefore,
	});

	await saveEffectOrder(
		moved.map(({ target: moving, update }: any) => ({ effect: moving, sort: update.sort })),
	);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { reorderEffect, saveEffectOrder };
