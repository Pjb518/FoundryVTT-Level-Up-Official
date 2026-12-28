/** Lists the item types that have a row. */
const FAVORITE_TYPES = ['feature', 'interaction', 'maneuver', 'object', 'spell'];

/**
 * Makes a dropped item a favorite, creating it first when it isn't the actor's own.
 *
 * Dropped on another favorite's row, it takes that place among them.
 */
async function addFavorite(
	actor: any,
	event: DragEvent,
	item: any,
	create: () => Promise<unknown>,
) {
	const row = (event.target as HTMLElement).closest<HTMLElement>(
		'[data-item-id]:not([data-sub-row])',
	);

	let dropped = item.parent?.uuid === actor.uuid ? actor.items.get(item.id) : null;

	if (!dropped) {
		const before = new Map<string, number>(actor.items.map((i: any) => [i.id, i.system.quantity]));
		await create();

		const matches = actor.items.filter((i: any) => i.type === item.type && i.name === item.name);
		// Lets an Object join a stack the actor already has, instead of being new.
		dropped =
			matches.find((i: any) => !before.has(i.id)) ??
			matches.find((i: any) => i.system.quantity > before.get(i.id)!);
	}

	if (!dropped) return null;

	const sorts = getSortUpdates(actor, dropped, row?.dataset.itemId);
	const own = sorts.find((update: any) => update._id === dropped.id);

	// Lists the item once, as Foundry keeps only the last update of each.
	await actor.updateEmbeddedDocuments('Item', [
		{ ...own, _id: dropped.id, 'system.favorite': true },
		...sorts.filter((update: any) => update !== own),
	]);

	return dropped;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getSortUpdates(actor: any, source: any, targetId: string | undefined) {
	const siblings = actor.items.filter((i: any) => i.system.favorite && i.id !== source.id);
	const target = siblings.find((i: any) => i.id === targetId);
	if (!target) return [];

	return foundry.utils
		.performIntegerSort(source, { target, siblings })
		.map(({ target: sorted, update }: any) => ({ ...update, _id: sorted.id }));
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { addFavorite, FAVORITE_TYPES };
