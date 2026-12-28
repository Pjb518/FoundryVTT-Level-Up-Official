/** Splits a stack of Objects in two, and puts matching stacks together. */

/** Gets the first other stack that can join this one. */
function findTwin(item: any) {
	if (!item.actor) return undefined;

	return item.actor.itemTypes.object.find(
		(other: any) => other.system.quantity > 0 && item.isStackableWith(other),
	);
}

/** Moves part of a stack into a new one right after it. */
async function splitStack(item: any, amount: number) {
	const { actor } = item;
	const { quantity } = item.system;
	const taken = Math.clamp(Math.floor(amount), 1, quantity - 1);
	if (!actor || quantity < 2 || !Number.isFinite(taken)) return;

	const copy = item.toObject();
	delete copy._id;
	copy.sort = item.sort + 1;
	copy.system.quantity = taken;
	copy.system.favorite = false;

	// Creates the new stack first, so nothing is lost when that fails or is refused.
	const [created] = await actor.createEmbeddedDocuments('Item', [copy]);
	if (created) await item.update({ 'system.quantity': quantity - taken });
}

/** Adds another stack to this one, and points weapons that fired it here. */
async function combineStacks(item: any, other: any) {
	const { actor } = item;
	if (!actor || !item.isStackableWith(other)) return;

	const ammunition = actor.items.contents.flatMap((weapon: any) => {
		const update: Record<string, string> = {};

		for (const [actionId, action] of Object.entries<any>(weapon.system.actions ?? {})) {
			for (const [consumerId, consumer] of Object.entries<any>(action.consumers ?? {})) {
				if (consumer.type !== 'ammunition' || consumer.itemId !== other.id) continue;
				update[`system.actions.${actionId}.consumers.${consumerId}.itemId`] = item.id;
			}
		}

		return Object.keys(update).length ? [{ _id: weapon.id, ...update }] : [];
	});

	const update: Record<string, unknown> = {
		_id: item.id,
		'system.quantity': item.system.quantity + other.system.quantity,
	};
	if (other.system.favorite) update['system.favorite'] = true;

	await actor.updateEmbeddedDocuments('Item', [update, ...ammunition]);
	await other.delete();
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { combineStacks, findTwin, splitStack };
