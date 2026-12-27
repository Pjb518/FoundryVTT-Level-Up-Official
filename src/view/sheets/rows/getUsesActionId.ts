/**
 * Gets the Action whose uses and spends a row shows.
 *
 * An item's row only borrows from a single Action, and only with no uses of its own.
 */
function getUsesActionId(item: any, actionId: string | null): string | null {
	if (actionId) return actionId;
	if (item.system.uses?.max || item.actions?.count !== 1) return null;

	return item.actions.keys().next().value;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getUsesActionId };
