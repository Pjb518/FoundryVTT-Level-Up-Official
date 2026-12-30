/** Lists one of an item's Actions, or all of them without an id. */
function getActions(item: any, actionId: string | null): any[] {
	return actionId ? [item.actions.get(actionId)] : [...(item.actions?.values() ?? [])];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getActions };
