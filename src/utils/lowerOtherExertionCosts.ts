/** Gives a grant's lower Exertion cost to the Actions besides the one it sets itself. */
function lowerOtherExertionCosts(
	actions: Record<string, any>,
	doneId: string | undefined,
	type: string,
	amount: number | null | undefined,
) {
	if (amount === null || amount === undefined) return;
	if (type !== 'exertionFixed' && type !== 'exertionReduce') return;

	for (const [actionId, action] of Object.entries(actions)) {
		if (actionId === doneId) continue;

		for (const consumer of Object.values<any>(action.consumers ?? {})) {
			if (consumer.type !== 'resource' || consumer.resource !== 'exertion') continue;

			const lowered = type === 'exertionFixed' ? amount : (consumer.quantity ?? 0) - amount;
			consumer.quantity = Math.max(0, lowered);
		}
	}
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { lowerOtherExertionCosts };
