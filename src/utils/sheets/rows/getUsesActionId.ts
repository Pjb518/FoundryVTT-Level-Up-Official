/**
 * Gets the Action whose uses and spends a row shows.
 *
 * An item's row only borrows from a single Action, and only with no uses of its own.
 */
function getUsesActionId(item: any, actionId: string | null): string | null {
	if (actionId) return actionId;
	const max = item.system.uses?.max;
	// Reads an NPC's maximum of "0" as no uses of its own.
	const hasOwn = !!max && !(item.actor?.type === 'npc' && String(max) === '0');
	if (hasOwn || item.actions?.count !== 1) return null;

	return item.actions.keys().next().value;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getUsesActionId };
